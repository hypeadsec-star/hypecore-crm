/**
 * GET /api/v1/leads/:id/emails — HYPECORE 0.4.6
 *
 * Os e-mails de cadência deste negócio: quantos saíram, quantas vezes foram
 * abertos e quantos cliques tiveram, por cadência. Só leitura, sessão do
 * navegador: a RLS de `email_cadence_enrollments` recorta a organização, e a
 * consulta ainda filtra `organization_id` explicitamente (a do negócio, lida pela
 * mesma sessão) — a regra do CLAUDE.md para leitura que cruza tabelas.
 *
 * "Abriu" vem do pixel (`webhooks/cadencia-pixel`), que só existe quando o
 * contato consentiu o rastreio (`rastreio_consentido`). Sem consentimento a tela
 * diz "sem rastreio", nunca "não abriu".
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";

import { fail, ok } from "@/lib/api/wrappers";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx): Promise<Response> {
  const requestId = randomUUID();
  const { id } = await ctx.params;
  if (!UUID_RX.test(id)) return fail("invalid_request", "id inválido.", 400, { requestId });

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return fail("unauthenticated", "Auth required.", 401, { requestId });

  const { data: negocio } = await supabase
    .from("crm_leads")
    .select("id, organization_id")
    .eq("id", id)
    .maybeSingle();
  if (!negocio) return fail("not_found", "Negócio não encontrado.", 404, { requestId });

  const { data, error } = await supabase
    .from("email_cadence_enrollments")
    .select(
      "id, status, emails_enviados, aberturas, cliques, primeira_abertura_em, ultimo_email_em, rastreio_consentido, email_cadences(name)",
    )
    .eq("lead_id", id)
    .eq("organization_id", negocio.organization_id)
    .order("ultimo_email_em", { ascending: false, nullsFirst: false })
    .limit(20);
  if (error) return fail("internal_error", "Não consegui ler os e-mails agora.", 500, { requestId });

  const linhas = (data ?? []).map((l) => {
    const cad = l.email_cadences as { name?: string } | { name?: string }[] | null;
    const nome = Array.isArray(cad) ? cad[0]?.name : cad?.name;
    return {
      id: l.id,
      cadencia: nome ?? null,
      status: l.status,
      enviados: l.emails_enviados,
      aberturas: l.aberturas,
      cliques: l.cliques,
      primeira_abertura_em: l.primeira_abertura_em,
      ultimo_email_em: l.ultimo_email_em,
      rastreio: l.rastreio_consentido,
    };
  });
  return ok({ inscricoes: linhas }, { requestId, headers: { "Cache-Control": "no-store" } });
}
