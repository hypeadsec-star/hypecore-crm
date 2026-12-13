/**
 * GET /api/v1/ads/linkedin/accounts — as contas de anúncio do LinkedIn Ads que
 * o token alcança (nome, moeda e situação).
 *
 * Mesmas regras de `ads/meta/accounts`: piso `manager`, sessão OU token de
 * servidor (`mcp:read`) com a organização da sessão/linha do token — NUNCA do
 * query —, read-only ⇒ sem audit.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { ok } from "@/lib/api/wrappers";
import { lerCredencialDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { listarContas } from "@/lib/plataformas-de-anuncio/linkedin/insights";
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

  const admin = createAdminClient();
  const credencial = await lerCredencialDeLeitura(admin, authz.organizationId, "linkedin_ads");
  if (!credencial.ok) return respostaSemConexaoDaPlataforma("linkedin_ads", credencial.motivo, { requestId });

  const contas = await listarContas(credencial.credencial.accessToken);
  if (!contas.ok) {
    return respostaDeFalhaDaPlataforma("linkedin_ads", contas.falha, contas.detalhe, { requestId });
  }

  return ok(
    { contas: contas.dados, conta_padrao: credencial.credencial.contaPadrao },
    { requestId },
  );
}
