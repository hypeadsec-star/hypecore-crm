/**
 * GET /api/v1/ads/tiktok/accounts — as contas de anunciante do TikTok Ads
 * conectadas (nome, moeda e situação).
 *
 * O TikTok não lista "as contas que o token alcança" sem as credenciais do app,
 * então a lista parte dos `advertiser_id` informados em Configurações (guardados
 * em `default_account_id`, separados por vírgula) e a plataforma devolve nome e
 * moeda de cada um.
 *
 * Mesmas regras de `ads/meta/accounts`: piso `manager`, sessão OU token de
 * servidor (`mcp:read`) com a organização da sessão/linha do token — NUNCA do
 * query —, read-only ⇒ sem audit.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { fail, ok } from "@/lib/api/wrappers";
import { normalizarAnunciantesTikTok } from "@/lib/plataformas-de-anuncio/conexao-de-leitura";
import { lerCredencialDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { listarContas } from "@/lib/plataformas-de-anuncio/tiktok/insights";
import { createAdminClient } from "@/lib/supabase/admin";

import { respostaDeFalhaDaPlataforma, respostaSemConexaoDaPlataforma } from "../../_falha-de-plataforma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();

  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "ads_insights",
    role: "manager",
    scope: "mcp:read",
  });
  if (!authz.ok) return authz.response;
  const teto = await tetoDeEscritaDoToken(authz, "ads_insights", requestId);
  if (teto) return teto;

  // Admin client: `ad_insights_connections` tem RLS ligada e ZERO policies.
  const admin = createAdminClient();
  const credencial = await lerCredencialDeLeitura(admin, authz.organizationId, "tiktok_ads");
  if (!credencial.ok) return respostaSemConexaoDaPlataforma("tiktok_ads", credencial.motivo, { requestId });

  const ids = credencial.credencial.contaPadrao
    ? normalizarAnunciantesTikTok(credencial.credencial.contaPadrao)
    : null;
  if (!ids) {
    return fail(
      "ads_conta_nao_informada",
      "Informe o id do anunciante do TikTok Ads em Configurações › TikTok Ads.",
      422,
      { requestId },
    );
  }

  const contas = await listarContas(credencial.credencial.accessToken, ids);
  if (!contas.ok) {
    return respostaDeFalhaDaPlataforma("tiktok_ads", contas.falha, contas.detalhe, { requestId });
  }

  return ok(
    { contas: contas.dados, conta_padrao: ids[0] ?? null },
    { requestId },
  );
}
