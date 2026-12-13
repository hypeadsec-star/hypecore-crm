"use server";

import { ipDoCliente } from "@/lib/http/ip-do-cliente";
import { supportWriteError } from "@/lib/impersonate/support";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { audit } from "@/lib/audit";
import { loadAuthUser, mfaEmDivida, resolveActiveOrg } from "@/lib/auth/server";
import { podeAdministrarEmpresa } from "@/lib/auth/pode-administrar-empresa";
import {
  PLATAFORMAS_DE_LEITURA_CONECTAVEIS,
  entradaDeConexaoDeLeituraSchema,
  type EntradaDeConexaoDeLeitura,
  type PlataformaConectavel,
} from "@/lib/plataformas-de-anuncio/conexao-de-leitura";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptWebhookSecret } from "@/lib/webhooks/secrets";

/**
 * Conectar a conta de anúncios (Meta, TikTok ou LinkedIn) para LER as métricas — pela tela.
 *
 * Irmã de `updateAdPlatformConnection.ts`, que faz o mesmo para o eixo de
 * conversões, e separada dela pelas razões no cabeçalho da migration 0214 (a
 * decisiva: o índice único da 0213 é `(organization_id, platform)` e os dois
 * tokens têm escopos diferentes na plataforma).
 *
 * ─── O que isto fecha (invariante 6 da doutrina de restrição de canal) ──────
 *
 * "Nenhum mecanismo de backend pode depender de estado configurável que não
 * tenha tela para ver, tela para mudar, e caminho visível de falha." As rotas
 * `/api/v1/ads/meta/*` nasceriam violando isso: sem esta ação, a credencial
 * delas só existiria para quem sabe dar INSERT numa tabela.
 *
 * ─── Por que `admin` da ORGANIZAÇÃO ─────────────────────────────────────────
 *
 * Mesmo gate de `updateAdPlatformConnection.ts`, e pelo mesmo motivo: o objeto é
 * a conta de anúncios de um negócio. Numa agência que hospeda dois clientes na
 * mesma VPS, cada um tem a sua, e exigir platform admin faria o dono do próprio
 * tráfego depender de quem hospeda para uma decisão que é dele.
 *
 * O papel é `admin` mesmo o token sendo SÓ DE LEITURA. Ele expõe orçamento,
 * criativo e performance de toda a conta — dado que um concorrente pagaria para
 * ver —, e quem pode LER a tela (`manager`) não precisa poder trocar a
 * credencial que a alimenta.
 *
 * ─── NUNCA em claro ─────────────────────────────────────────────────────────
 *
 * Se `fn_encrypt_oauth` não puder cifrar, o save RECUSA. Cair para texto puro
 * trocaria "não dá para configurar" por "está configurado e desprotegido", e o
 * segundo não tem sintoma. Mesma decisão de `updateGoogleOAuth.ts`,
 * `updateAdPlatformConnection.ts` e `channels/official/route.ts`.
 */
export type UpdateAdInsightsConnectionResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "validation_failed"
        | "unauthenticated"
        | "forbidden_tenant"
        | "forbidden_role"
        | "mfa_required"
        | "cifra_indisponivel"
        | "erro_ao_gravar";
      details?: unknown;
    };

/**
 * O schema mora em `lib/plataformas-de-anuncio/conexao-de-leitura.ts`: um arquivo
 * `"use server"` só exporta funções assíncronas, e o schema precisa ser testado
 * sem Next. Meta, TikTok e LinkedIn passam pelo MESMO caminho — gate de papel,
 * MFA, cifra, upsert e auditoria — e só diferem no formato da conta padrão.
 * `google_ads` segue FORA do enum pela razão da 0204: aceitar o cadastro de uma
 * plataforma sem leitor deixaria o operador colar um token e esperar uma tabela
 * que nunca carregaria.
 */
const entradaSchema = entradaDeConexaoDeLeituraSchema;

const plataformaSchema = z.enum(PLATAFORMAS_DE_LEITURA_CONECTAVEIS);

/** As telas que a gravação invalida, por plataforma. */
const TELAS_DA_PLATAFORMA: Record<PlataformaConectavel, readonly string[]> = {
  meta_ads: ["/app/settings/meta-ads", "/app/ads/meta"],
  tiktok_ads: ["/app/settings/tiktok-ads", "/app/ads/tiktok"],
  linkedin_ads: ["/app/settings/linkedin-ads", "/app/ads/linkedin"],
};

function revalidarTelas(plataforma: PlataformaConectavel): void {
  for (const tela of TELAS_DA_PLATAFORMA[plataforma]) revalidatePath(tela);
}

export type AdInsightsConnectionInput = EntradaDeConexaoDeLeitura;

export async function updateAdInsightsConnection(
  input: AdInsightsConnectionInput,
): Promise<UpdateAdInsightsConnectionResult> {
  const parsed = entradaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed", details: parsed.error.flatten() };
  }

  const authUser = await loadAuthUser();
  if (!authUser) return { ok: false, error: "unauthenticated" };
  if (supportWriteError(authUser.support)) return { ok: false, error: "forbidden_role" };
  const activeOrg = await resolveActiveOrg(authUser);
  if (!activeOrg) return { ok: false, error: "forbidden_tenant" };
  if (!podeAdministrarEmpresa(authUser, activeOrg)) {
    return { ok: false, error: "forbidden_role" };
  }
  // Depois do papel, pelo mesmo motivo de `updateAdPlatformConnection.ts`: quem
  // nem tem o papel recebe a verdade sobre ele, não uma cobrança de segundo fator.
  if (await mfaEmDivida()) return { ok: false, error: "mfa_required" };

  const admin = createAdminClient();

  const { data: existente, error: erroDeLeitura } = await admin
    .from("ad_insights_connections")
    .select("id, default_account_id")
    .eq("organization_id", activeOrg.orgId)
    .eq("platform", parsed.data.platform)
    .maybeSingle();

  if (erroDeLeitura) {
    return { ok: false, error: "erro_ao_gravar", details: erroDeLeitura.message };
  }

  // Primeira conexão SEM token é `validation_failed`, não `erro_ao_gravar`: a
  // coluna é NOT NULL (0214) e o banco recusaria de qualquer jeito, mas com uma
  // mensagem de constraint que não diz a quem lê a tela o que fazer. O erro
  // certo é "o token é obrigatório da primeira vez".
  if (!existente && !parsed.data.access_token) {
    return {
      ok: false,
      error: "validation_failed",
      details: { access_token: ["obrigatório na primeira conexão"] },
    };
  }

  // TikTok não tem "contas que o token alcança": quem diz quais anunciantes ler
  // é quem conecta. Sem o id, a tela abriria vazia e a causa só apareceria como
  // erro de leitura — então o cadastro exige o id (o gravado, se não vier outro).
  if (parsed.data.platform === "tiktok_ads") {
    const gravado = (existente as { default_account_id?: string | null } | null)?.default_account_id;
    const efetivo = parsed.data.default_account_id === undefined ? gravado : parsed.data.default_account_id;
    if (!efetivo) {
      return {
        ok: false,
        error: "validation_failed",
        details: { default_account_id: ["informe ao menos um id de anunciante"] },
      };
    }
  }

  const valores: Record<string, unknown> = {
    organization_id: activeOrg.orgId,
    platform: parsed.data.platform,
    updated_by: authUser.id,
  };

  // `undefined` = não mexer; `null` = limpar a escolha de conta padrão. Os dois
  // são pedidos diferentes e o schema os distingue (`.nullable().optional()`).
  if (parsed.data.default_account_id !== undefined) {
    valores.default_account_id = parsed.data.default_account_id;
  }

  if (parsed.data.access_token) {
    const cifrado = await encryptWebhookSecret(admin, parsed.data.access_token);
    if (!cifrado) return { ok: false, error: "cifra_indisponivel" };
    valores.access_token_encrypted = cifrado;
  }

  // `upsert` e não `update`: a linha não existe em quem nunca conectou, e um
  // `update` casaria zero linhas devolvendo SUCESSO — a tela diria "salvo" e
  // nada seria gravado. Mesmo modo de falha que a #144 mediu em `organizations`.
  // O `onConflict` é o índice único `(organization_id, platform)` da 0214.
  const { error } = await admin
    .from("ad_insights_connections")
    .upsert(valores, { onConflict: "organization_id,platform" });

  if (error) return { ok: false, error: "erro_ao_gravar", details: error.message };

  const hdrs = await headers();
  await audit({
    action: "ad_insights_connection.updated",
    actorUserId: authUser.id,
    organizationId: activeOrg.orgId,
    resourceType: "ad_insights_connections",
    resourceId: null,
    requestId: hdrs.get("x-request-id") ?? undefined,
    ip: ipDoCliente(hdrs) ?? undefined,
    userAgent: hdrs.get("user-agent") ?? undefined,
    metadata: {
      platform: parsed.data.platform,
      // O QUE mudou, jamais o valor. O id da conta pode ir (é identificador,
      // não segredo); o token não entra nem em metadata.
      default_account_id: parsed.data.default_account_id ?? null,
      token_trocado: Boolean(parsed.data.access_token),
      primeira_conexao: !existente,
    },
  });

  revalidarTelas(parsed.data.platform);
  return { ok: true };
}

/**
 * Desconectar — apagar a linha.
 *
 * Não existe "pausar" nesta feature (a 0205 não tem `enabled`, e o porquê está
 * no cabeçalho dela): como nada roda sozinho, um estado "conectado mas
 * desligado" teria a mesma consequência visível de não estar conectado. Então
 * desconectar é apagar, e reconectar é colar o token de novo — o mesmo trabalho
 * que religar daria.
 */
export async function disconnectAdInsights(
  plataforma: PlataformaConectavel = "meta_ads",
): Promise<UpdateAdInsightsConnectionResult> {
  const alvo = plataformaSchema.safeParse(plataforma);
  if (!alvo.success) return { ok: false, error: "validation_failed" };
  const authUser = await loadAuthUser();
  if (!authUser) return { ok: false, error: "unauthenticated" };
  if (supportWriteError(authUser.support)) return { ok: false, error: "forbidden_role" };
  const activeOrg = await resolveActiveOrg(authUser);
  if (!activeOrg) return { ok: false, error: "forbidden_tenant" };
  if (!podeAdministrarEmpresa(authUser, activeOrg)) {
    return { ok: false, error: "forbidden_role" };
  }
  if (await mfaEmDivida()) return { ok: false, error: "mfa_required" };

  const admin = createAdminClient();
  const { error } = await admin
    .from("ad_insights_connections")
    .delete()
    .eq("organization_id", activeOrg.orgId)
    .eq("platform", alvo.data);

  if (error) return { ok: false, error: "erro_ao_gravar", details: error.message };

  const hdrs = await headers();
  await audit({
    action: "ad_insights_connection.deleted",
    actorUserId: authUser.id,
    organizationId: activeOrg.orgId,
    resourceType: "ad_insights_connections",
    resourceId: null,
    requestId: hdrs.get("x-request-id") ?? undefined,
    ip: ipDoCliente(hdrs) ?? undefined,
    userAgent: hdrs.get("user-agent") ?? undefined,
    metadata: { platform: alvo.data },
  });

  revalidarTelas(alvo.data);
  return { ok: true };
}
