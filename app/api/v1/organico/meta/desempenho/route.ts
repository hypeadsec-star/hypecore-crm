/**
 * GET /api/v1/organico/meta/desempenho — o desempenho orgânico de UMA Página (e do
 * Instagram ligado a ela) em 7, 28 ou 90 dias.
 *
 * Mesma credencial, mesmo piso (`manager`) e mesma regra de organização de
 * `paginas`: a organização é a da sessão, nunca a do query. O `page_id` do query só
 * escolhe QUAL Página; quem diz se o token a alcança é a plataforma (um id que o
 * token não enxerga volta como falha de leitura, não como dado de outra empresa).
 *
 * Lê ao vivo; guarda uma cópia de 5 minutos em memória (`refresh=1` a ignora).
 * Nada é gravado em tabela. Falta de permissão não derruba a resposta: cada leitura
 * que falha vira um aviso com o nome da permissão, e o resto da tela segue.
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { respostaDeFalha, respostaSemConexao } from "@/app/api/v1/ads/meta/_falha";
import { fail, ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { lerCredencialDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { lerDesempenhoOrganico, type DesempenhoOrganico } from "@/lib/plataformas-de-anuncio/meta/organico";
import { chaveOrganica, guardarNaCopia, lerDaCopia } from "@/lib/plataformas-de-anuncio/meta/organico-cache";
import { PERIODOS_ORGANICOS } from "@/lib/plataformas-de-anuncio/meta/organico-normalizacao";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  page_id: z.string().regex(/^\d{1,25}$/, "id numérico da Página"),
  days: z.coerce
    .number()
    .int()
    .refine((d) => (PERIODOS_ORGANICOS as readonly number[]).includes(d), "7, 28 ou 90")
    .default(28),
  refresh: z.enum(["0", "1"]).default("0"),
});

export async function GET(req: Request): Promise<Response> {
  const requestId = randomUUID();
  const authz = await requireRole("manager", { requestId, resource: "ads_insights" });
  if (!authz.ok) return authz.response;
  const organizationId = authz.org.orgId;

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) {
    return fail("validation_failed", "Parâmetros inválidos.", 422, {
      requestId,
      details: parsed.error.flatten(),
    });
  }
  const { page_id: paginaId, days: dias, refresh } = parsed.data;

  const chave = chaveOrganica(organizationId, "desempenho", paginaId, dias);
  if (refresh !== "1") {
    const copia = lerDaCopia<DesempenhoOrganico>(chave);
    if (copia) return ok(copia, { requestId });
  }

  const admin = createAdminClient();
  const credencial = await lerCredencialDeLeitura(admin, organizationId, "meta_ads");
  if (!credencial.ok) return respostaSemConexao(credencial.motivo, { requestId });

  const lido = await lerDesempenhoOrganico(credencial.credencial.accessToken, paginaId, dias);
  if (!lido.ok) {
    const { tipo, permissao, onde, meta } = lido.aviso;
    if (tipo === "token") return respostaDeFalha("token_invalido", "token recusado", { requestId });
    if (tipo === "limite") return respostaDeFalha("limite_de_chamadas", "cota", { requestId });
    if (tipo === "permissao") {
      return fail(
        "organico_permissao_insuficiente",
        "O token não tem a permissão necessária para ler esta Página.",
        422,
        { requestId, details: { permissao, onde, meta } },
      );
    }
    return respostaDeFalha("transitorio", "indisponível", { requestId });
  }

  guardarNaCopia(chave, lido.dados);
  return ok(lido.dados, { requestId });
}
