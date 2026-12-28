/**
 * GET /api/v1/organico/tiktok/desempenho — lo que TikTok entregó sin anuncio.
 *
 * Usa la conexión de Conexiones › Redes sociales (la misma de los mensajes), no la
 * de TikTok Ads. La organización es la de la sesión; el query solo elige el
 * período. Lectura en vivo con copia de 5 minutos en memoria (`refresh=1` la
 * ignora). Solo lectura ⇒ sin auditoría.
 *
 * Sin cuenta conectada responde 200 con `conectada: false`: no es una falla, es
 * un estado que la pantalla resuelve con un botón.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";

import { fail, ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { SocialError } from "@/lib/channels/social/client";
import { lerDesempenoDeTikTok, type DesempenoDeTikTok } from "@/lib/channels/social/desempenho-tiktok";
import { readSocialIntegration } from "@/lib/channels/social/store";
import { chaveOrganica, guardarNaCopia, lerDaCopia } from "@/lib/plataformas-de-anuncio/meta/organico-cache";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  days: z.enum(["7", "28", "90"]).default("28").transform(Number),
  refresh: z.enum(["0", "1"]).default("0"),
});

export async function GET(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  const authz = await requireRole("manager", { requestId, resource: "ads_insights" });
  if (!authz.ok) return authz.response;
  const organizationId = authz.org.orgId;

  const parsed = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return fail("validation_failed", "Parâmetros inválidos.", 422, {
      requestId,
      details: parsed.error.flatten(),
    });
  }
  const { days: dias, refresh } = parsed.data;
  const chave = chaveOrganica(organizationId, "tiktok", dias);
  if (refresh !== "1") {
    const copia = lerDaCopia<DesempenoDeTikTok>(chave);
    if (copia) return ok({ conectada: true, desempeno: copia }, { requestId });
  }

  try {
    const integracion = await readSocialIntegration(createAdminClient(), organizationId);
    const desempeno = integracion
      ? await lerDesempenoDeTikTok(integracion.key, integracion.profileId, dias)
      : null;
    if (!desempeno) return ok({ conectada: false, desempeno: null }, { requestId });
    guardarNaCopia(chave, desempeno);
    return ok({ conectada: true, desempeno }, { requestId });
  } catch (error) {
    const social = error instanceof SocialError ? error : null;
    return fail(
      social?.status === 429 ? "rate_limited" : "upstream_unavailable",
      social?.message ?? "Não foi possível ler o TikTok agora.",
      social?.status ?? 502,
      { requestId },
    );
  }
}
