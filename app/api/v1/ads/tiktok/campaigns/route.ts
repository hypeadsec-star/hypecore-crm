/**
 * GET /api/v1/ads/tiktok/campaigns — o desempenho por campanha do período.
 *
 * Uma chamada (paginada) ao relatório `report/integrated/get`. Sem cache e sem
 * persistência: o botão da tela se chama "Atualizar" e promete número de agora;
 * nada além do token cifrado é guardado. Read-only ⇒ sem audit. Piso `manager`.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { fail, ok } from "@/lib/api/wrappers";
import { normalizarAnunciantesTikTok } from "@/lib/plataformas-de-anuncio/conexao-de-leitura";
import { lerCredencialDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import {
  DATA_AAAA_MM_DD,
  MAXIMO_DE_DIAS_DO_PERIODO,
  diasDoPeriodo,
  periodoPadrao,
} from "@/lib/plataformas-de-anuncio/periodo";
import { lerDesempenho } from "@/lib/plataformas-de-anuncio/tiktok/insights";
import { createAdminClient } from "@/lib/supabase/admin";

import { respostaDeFalhaDaPlataforma, respostaSemConexaoDaPlataforma } from "../../_falha-de-plataforma";

export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    // Só dígitos, UM id: a tela escolhe uma conta por vez.
    account_id: z
      .string()
      .trim()
      .transform((v) => normalizarAnunciantesTikTok(v))
      .refine((v): v is string[] => v !== null && v.length === 1, "advertiser_id só com dígitos")
      .transform((v) => v[0] as string),
    from: z.string().regex(DATA_AAAA_MM_DD, "data no formato AAAA-MM-DD").optional(),
    to: z.string().regex(DATA_AAAA_MM_DD, "data no formato AAAA-MM-DD").optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: "o início do período não pode ser depois do fim",
    path: ["from"],
  })
  .refine((v) => !v.from || !v.to || diasDoPeriodo(v.from, v.to) <= MAXIMO_DE_DIAS_DO_PERIODO, {
    message: "o período não pode passar de 366 dias",
    path: ["to"],
  });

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

  const parsed = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return fail("validation_failed", "Parâmetros inválidos.", 422, {
      requestId,
      details: parsed.error.flatten(),
    });
  }

  const padrao = periodoPadrao();
  const de = parsed.data.from ?? padrao.from;
  const ate = parsed.data.to ?? padrao.to;

  const admin = createAdminClient();
  const credencial = await lerCredencialDeLeitura(admin, authz.organizationId, "tiktok_ads");
  if (!credencial.ok) return respostaSemConexaoDaPlataforma("tiktok_ads", credencial.motivo, { requestId });

  const leitura = await lerDesempenho(credencial.credencial.accessToken, parsed.data.account_id, de, ate);
  if (!leitura.ok) {
    return respostaDeFalhaDaPlataforma("tiktok_ads", leitura.falha, leitura.detalhe, { requestId });
  }

  return ok(
    {
      campanhas: leitura.dados,
      periodo: { from: de, to: ate },
      account_id: parsed.data.account_id,
      lido_em: new Date().toISOString(),
      avisos: leitura.aviso ? [leitura.aviso] : [],
    },
    { requestId },
  );
}
