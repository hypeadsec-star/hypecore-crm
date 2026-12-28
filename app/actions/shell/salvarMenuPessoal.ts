"use server";

/**
 * HYPECORE 0.4.7 — grava o menu pessoal da barra lateral (atalhos, ocultos,
 * ordem) DESTA pessoa NESTA empresa (`user_organizations.menu_pessoal`, 9522).
 *
 * Só apresentação: o menu é recalculado a partir das portas que a pessoa já tem
 * (`aplicarMenuPessoal`), então um href forjado aqui não abre nada. A escrita
 * filtra por `user_id` da sessão + `organization_id` da empresa ativa — nunca do
 * corpo — e por isso qualquer papel pode arrumar o próprio menu. Sem auditoria:
 * é preferência de tela da própria pessoa, não mutação de dado da empresa (o
 * mesmo critério do cookie de barra recolhida, `toggleSidebar`).
 */
import { revalidatePath } from "next/cache";

import { invalidarUsuario } from "@/lib/auth/cache-curto";
import { loadAuthUser, resolveActiveOrg } from "@/lib/auth/server";
import { supportWriteError } from "@/lib/impersonate/support";
import { logger } from "@/lib/logger";
import { menuPessoalSchema, menuPessoalVazio, type MenuPessoal } from "@/lib/navigation/menu-pessoal";
import { createAdminClient } from "@/lib/supabase/admin";

export type ResultadoDoMenuPessoal =
  | { ok: true; menu: MenuPessoal }
  | { ok: false; error: "validation_failed" | "unauthenticated" | "forbidden_tenant" | "forbidden_role" | "erro_ao_gravar" };

export async function salvarMenuPessoal(input: unknown): Promise<ResultadoDoMenuPessoal> {
  // Server Action é endpoint público: o tipo do parâmetro não chega ao servidor.
  const entrada = menuPessoalSchema.safeParse(input);
  if (!entrada.success) return { ok: false, error: "validation_failed" };

  const user = await loadAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };
  // Quem está em suporte vê o menu de outra pessoa: não arruma o dela.
  if (supportWriteError(user.support)) return { ok: false, error: "forbidden_role" };
  const org = await resolveActiveOrg(user);
  if (!org) return { ok: false, error: "forbidden_tenant" };

  if (org.interface_settings?.menuFijo) return { ok: false, error: "forbidden_role" };

  const menu = entrada.data;
  const admin = createAdminClient();
  const { error } = await admin
    .from("user_organizations")
    .update({ menu_pessoal: menuPessoalVazio(menu) ? null : menu })
    .eq("user_id", user.id)
    .eq("organization_id", org.orgId)
    .is("revoked_at", null);
  if (error) {
    logger.error("[menu-pessoal] gravação falhou", { err: error.message, orgId: org.orgId });
    return { ok: false, error: "erro_ao_gravar" };
  }
  invalidarUsuario(user.id);
  revalidatePath("/app", "layout");
  return { ok: true, menu };
}
