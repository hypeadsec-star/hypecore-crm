/**
 * GET /api/v1/organico/meta/paginas — as Páginas do Facebook e as contas de
 * Instagram Business que o token de leitura da organização alcança.
 *
 * Usa o MESMO token de Configurações › Meta Ads (a pauta e o orgânico dividem a
 * credencial; ver `lib/plataformas-de-anuncio/meta/organico.ts`). Piso `manager`,
 * a régua da tela vizinha de Meta Ads. Só sessão: não há tool MCP nem porta de
 * token para esta leitura.
 *
 * A organização vem da sessão (`requireRole`), NUNCA do query. Read-only ⇒ sem audit.
 * O token da Página (`access_token` de `me/accounts`) é descartado na normalização
 * e nunca chega à resposta.
 *
 * Falta de permissão NÃO é erro HTTP: volta 200 com a lista vazia e o aviso nomeando
 * a permissão, para a tela dizer em português o que marcar no token. Token inválido
 * e cota seguem o mesmo contrato de `ads/meta/*`.
 */
import { randomUUID } from "node:crypto";

import { respostaDeFalha, respostaSemConexao } from "@/app/api/v1/ads/meta/_falha";
import { ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { lerCredencialDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { listarPaginasOrganicas } from "@/lib/plataformas-de-anuncio/meta/organico";
import { chaveOrganica, guardarNaCopia, lerDaCopia } from "@/lib/plataformas-de-anuncio/meta/organico-cache";
import type { AvisoOrganico, PaginaOrganica } from "@/lib/plataformas-de-anuncio/meta/organico-normalizacao";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

interface Corpo {
  paginas: PaginaOrganica[];
  avisos: AvisoOrganico[];
}

export async function GET(req: Request): Promise<Response> {
  const requestId = randomUUID();
  const authz = await requireRole("manager", { requestId, resource: "ads_insights" });
  if (!authz.ok) return authz.response;
  const organizationId = authz.org.orgId;

  const atualizar = new URL(req.url).searchParams.get("refresh") === "1";
  const chave = chaveOrganica(organizationId, "paginas");
  if (!atualizar) {
    const copia = lerDaCopia<Corpo>(chave);
    if (copia) return ok(copia, { requestId });
  }

  // Admin client: `ad_insights_connections` tem RLS ligada e zero policies. O
  // filtro de organização está dentro de `lerCredencialDeLeitura`.
  const admin = createAdminClient();
  const credencial = await lerCredencialDeLeitura(admin, organizationId, "meta_ads");
  if (!credencial.ok) return respostaSemConexao(credencial.motivo, { requestId });

  const lidas = await listarPaginasOrganicas(credencial.credencial.accessToken);
  if (!lidas.ok) {
    const { tipo } = lidas.aviso;
    if (tipo === "token") return respostaDeFalha("token_invalido", "token recusado", { requestId });
    if (tipo === "limite") return respostaDeFalha("limite_de_chamadas", "cota", { requestId });
    if (tipo === "indisponivel") return respostaDeFalha("transitorio", "indisponível", { requestId });
    // Permissão: resposta de sucesso com o aviso, para a tela explicar o que falta.
    return ok({ paginas: [], avisos: [lidas.aviso] } satisfies Corpo, { requestId });
  }

  const corpo: Corpo = { paginas: lidas.dados, avisos: [] };
  guardarNaCopia(chave, corpo);
  return ok(corpo, { requestId });
}
