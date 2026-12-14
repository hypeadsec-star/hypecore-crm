import { requireSupportWrite } from "@/lib/impersonate/support";
/**
 * MOSTRAR O NOME DOS MEUS EVENTOS DO GOOGLE NA AGENDA DO CRM (opt-in).
 *
 * ─── Por que isto é uma escolha, e não um default ──────────────────────────
 *
 * A agenda conectada é PESSOAL de quem a conectou e a tela da Agenda é
 * multi-tenant, vista por gestor. Desde a migration 0225 o sincronizador grava o
 * título nulo, de propósito (a razão inteira está em `app/app/agenda/page.tsx`).
 * Esta rota é o caminho que aquele comentário deixou aberto: a decisão é de
 * QUEM CONECTOU, por conexão, e nunca por padrão.
 *
 * ─── Quem pode ─────────────────────────────────────────────────────────────
 *
 * SÓ a dona da conexão — e nem `manager`/`admin` mudam a de outra pessoa. O
 * filtro é `user_id = quem chamou`, resolvido da sessão (nunca do corpo): quem
 * não tem conexão própria recebe 404. Expor o título do colega é justamente o
 * que a decisão de privacidade proíbe, então não há atalho de gestão aqui.
 *
 * ─── O que acontece ao ligar e ao desligar ─────────────────────────────────
 *
 * - LIGAR: a leitura das agendas dessa conexão é zerada (`sync_token` e cursor
 *   nulos, próxima tentativa agora) para o sincronizador refazer a janela e
 *   gravar os nomes. Sem isso a pessoa ligaria e continuaria vendo "Ocupado" até
 *   cada evento mudar no Google.
 * - DESLIGAR: o título e a cor já gravados são APAGADOS na hora. Revogar a
 *   permissão que deixa o dado guardado é pior que inútil; o sincronizador
 *   também regrava nulo, mas ele só passa pela janela, e o passado e os
 *   cancelados não passam (ver a migration 0261).
 */
import { type NextRequest } from "next/server";
import { z } from "zod";

import { fail, ok } from "@/lib/api/wrappers";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/require-role";
import { PROVEDOR_GOOGLE } from "@/lib/agenda/tipos";
import { createAdminClient } from "@/lib/supabase/admin";
import { traduzir } from "@/lib/i18n/dicionario";

export const dynamic = "force-dynamic";

const corpo = z.object({ ativo: z.boolean() }).strict();

export async function PUT(req: NextRequest): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const requestId = req.headers.get("x-request-id") ?? undefined;

  const autorizado = await requireRole("agent", { requestId, resource: "calendar_connections" });
  if (!autorizado.ok) return autorizado.response;
  const t = (texto: string) => traduzir(texto, autorizado.user.idioma);
  const { user, org } = autorizado;

  const lido = corpo.safeParse(await req.json().catch(() => null));
  if (!lido.success) {
    return fail("validation_failed", t("Corpo inválido para esta opção."), 422, { requestId });
  }
  const { ativo } = lido.data;

  const admin = createAdminClient();

  // `organization_id` da sessão e `user_id` da sessão: só a conexão de QUEM CHAMOU.
  const { data: conexoes, error: erroLeitura } = await admin
    .from("calendar_connections")
    .select("id")
    .eq("organization_id", org.orgId)
    .eq("user_id", user.id)
    .eq("provider", PROVEDOR_GOOGLE)
    .neq("status", "disconnected");
  if (erroLeitura) return fail("internal_error", erroLeitura.message, 500, { requestId });
  if (!conexoes || conexoes.length === 0) {
    return fail("not_found", t("Não há agenda do Google conectada para esta pessoa."), 404, {
      requestId,
    });
  }
  const ids = conexoes.map((c) => c.id);

  const { error: erroOpcao } = await admin
    .from("calendar_connections")
    .update({ share_event_titles: ativo })
    .eq("organization_id", org.orgId)
    .eq("user_id", user.id)
    .in("id", ids);
  if (erroOpcao) return fail("internal_error", erroOpcao.message, 500, { requestId });

  if (ativo) {
    // Refaz a leitura: a janela volta a ser lida inteira e o nome entra.
    const { error } = await admin
      .from("calendar_connection_calendars")
      .update({ sync_token: null, sync_cursor: null, sync_next_attempt_at: new Date().toISOString() })
      .eq("organization_id", org.orgId)
      .in("connection_id", ids);
    if (error) return fail("internal_error", error.message, 500, { requestId });
  } else {
    // Revogar apaga o que já foi guardado.
    const { error } = await admin
      .from("calendar_external_events")
      .update({ title: null, color_id: null })
      .eq("organization_id", org.orgId)
      .in("connection_id", ids);
    if (error) return fail("internal_error", error.message, 500, { requestId });
  }

  for (const id of ids) {
    await audit({
      action: "agenda.google.nomes_dos_eventos_alterado",
      organizationId: org.orgId,
      resourceType: "calendar_connections",
      resourceId: id,
      metadata: { user_id: user.id, ativo },
    });
  }

  return ok({ ativo, conexoes: ids.length }, { requestId });
}
