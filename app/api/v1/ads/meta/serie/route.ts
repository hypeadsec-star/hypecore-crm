/**
 * GET /api/v1/ads/meta/serie — la pauta día por día, con el período anterior.
 *
 * Alimenta las tarjetas y la gráfica de Anuncios › Meta Ads. A diferencia de la
 * tabla, INCLUYE hoy: quien pauta quiere saber cómo va el día, y la pantalla lo
 * marca «en andamento». «Hoy» es el día de la organización, no el de UTC: a las
 * 19:00 en Ecuador UTC ya está en mañana.
 *
 * Solo lectura ⇒ sin auditoría. Mismo piso (`manager`) y misma credencial que
 * `campaigns`; la organización es la de la sesión, nunca la del query.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";

import { fail, ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { diaLocal } from "@/lib/inicio/painel";
import { listaDeDias } from "@/lib/metricas/comparacao";
import { lerCredencialDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { lerSerieDiaria } from "@/lib/plataformas-de-anuncio/meta/insights";
import { montarSerie } from "@/lib/plataformas-de-anuncio/meta/serie-diaria";
import { createAdminClient } from "@/lib/supabase/admin";
import { fusoUtilizavel } from "@/lib/tempo/fusos";

import { respostaDeFalha, respostaSemConexao } from "../_falha";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  account_id: z.string().regex(/^act_\d+$/, "conta no formato act_<id>"),
  days: z.enum(["7", "14", "30", "90"]).default("7").transform(Number),
});

export async function GET(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  const authz = await requireRole("manager", { requestId, resource: "ads_insights" });
  if (!authz.ok) return authz.response;

  const parsed = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return fail("validation_failed", "Parâmetros inválidos.", 422, {
      requestId,
      details: parsed.error.flatten(),
    });
  }
  const { account_id: contaId, days: dias } = parsed.data;

  const credencial = await lerCredencialDeLeitura(createAdminClient(), authz.org.orgId, "meta_ads");
  if (!credencial.ok) return respostaSemConexao(credencial.motivo, { requestId });

  const hoje = diaLocal(new Date(), fusoUtilizavel(authz.org.timezone));
  const leitura = await lerSerieDiaria(
    credencial.credencial.accessToken,
    contaId,
    listaDeDias(hoje, dias * 2)[0]!,
    hoje,
  );
  if (!leitura.ok) return respostaDeFalha(leitura.falha, leitura.detalhe, { requestId });

  return ok({ ...montarSerie(leitura.dados, hoje, dias), hoje }, { requestId });
}
