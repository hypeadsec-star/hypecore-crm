"use server";

/**
 * HYPECORE 5.0 — cambiar el PROPIO correo de acceso.
 *
 * No cambia nada aquí: pide a GoTrue el enlace de confirmación, y el correo solo
 * cambia cuando se abre. Se exige la contraseña actual porque una sesión abierta
 * en un equipo ajeno no debe bastar para llevarse la cuenta (el correo nuevo
 * recibe la recuperación de contraseña).
 */
import { createClient as clienteSuelto } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { z } from "zod";

import { audit, hashEmail } from "@/lib/audit";
import { invalidarUsuario } from "@/lib/auth/cache-curto";
import { AUTH_LIMITS, authRateLimited } from "@/lib/auth/rate-limit";
import { loadAuthUser, mfaEmDivida } from "@/lib/auth/server";
import { semSmtpNaInstalacao } from "@/lib/email/estado";
import { env } from "@/lib/env";
import { ipDoCliente } from "@/lib/http/ip-do-cliente";
import { supportWriteError } from "@/lib/impersonate/support";
import { createClient } from "@/lib/supabase/server";

const entradaSchema = z.object({
  correo: z.string().trim().toLowerCase().email().max(254),
  contrasena: z.string().min(1).max(200),
});

export type ResultadoDelCambioDeCorreo =
  | { ok: true }
  | {
      ok: false;
      error:
        | "validation_error"
        | "unauthenticated"
        | "forbidden"
        | "mfa_required"
        | "mismo_correo"
        | "rate_limited"
        | "smtp_not_configured"
        | "contrasena_incorrecta"
        | "correo_en_uso"
        | "request_failed";
    };

export async function solicitarCambioDeCorreo(input: unknown): Promise<ResultadoDelCambioDeCorreo> {
  const entrada = entradaSchema.safeParse(input);
  if (!entrada.success) return { ok: false, error: "validation_error" };

  const usuario = await loadAuthUser();
  if (!usuario) return { ok: false, error: "unauthenticated" };
  if (supportWriteError(usuario.support)) return { ok: false, error: "forbidden" };
  if (await mfaEmDivida()) return { ok: false, error: "mfa_required" };
  const { correo, contrasena } = entrada.data;
  if (correo === usuario.email.toLowerCase()) return { ok: false, error: "mismo_correo" };
  // El mismo balde del restablecimiento: los dos mandan correo a quien se escriba.
  if (await authRateLimited("reset", usuario.email, AUTH_LIMITS.reset)) return { ok: false, error: "rate_limited" };
  if (await semSmtpNaInstalacao()) return { ok: false, error: "smtp_not_configured" };

  const hdrs = await headers();
  const contexto = {
    actorUserId: usuario.id,
    requestId: hdrs.get("x-request-id"),
    ip: ipDoCliente(hdrs),
    userAgent: hdrs.get("user-agent") ?? null,
  };

  // Cliente aparte, sin cookies: comprobar la contraseña no toca la sesión en curso.
  const prueba = clienteSuelto(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: errorClave } = await prueba.auth.signInWithPassword({ email: usuario.email, password: contrasena });
  if (errorClave) {
    await audit({ action: "auth.email_change_failed", metadata: { reason: "contrasena_incorrecta" }, ...contexto });
    return { ok: false, error: errorClave.status === 429 ? "rate_limited" : "contrasena_incorrecta" };
  }
  await prueba.auth.signOut({ scope: "local" });

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(
    { email: correo },
    { emailRedirectTo: `${env.NEXT_PUBLIC_APP_URL}/auth/confirm?type=email_change` },
  );
  invalidarUsuario(usuario.id);
  if (error) {
    await audit({ action: "auth.email_change_failed", metadata: { reason: error.code ?? "gotrue" }, ...contexto });
    if (error.status === 429) return { ok: false, error: "rate_limited" };
    if (error.code === "email_exists") return { ok: false, error: "correo_en_uso" };
    return { ok: false, error: "request_failed" };
  }
  await audit({ action: "auth.email_change_requested", metadata: { email_hash: hashEmail(correo) }, ...contexto });
  return { ok: true };
}
