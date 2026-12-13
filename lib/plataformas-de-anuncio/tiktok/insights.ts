/**
 * A LEITURA de métricas do TikTok Ads (Marketing API, versão 1.3) — só leitura.
 *
 * Irmão de `meta/insights.ts`: tudo que sabe o formato do fio do TikTok mora
 * aqui, e este arquivo NÃO persiste nada. As partes puras (`normalizarContas`,
 * `normalizarRelatorio`, `classificarErroTikTok`) são testadas com fixtures, sem
 * rede.
 *
 * ─── O que a API do TikTok tem de diferente ─────────────────────────────────
 *
 * 1. O erro NÃO vem pelo status HTTP: a resposta é `200` com
 *    `{ code: 40105, message: "…" }`. Quem só olha `response.ok` leria um token
 *    vencido como sucesso e quebraria mais adiante, num `data` ausente. Sucesso é
 *    `code === 0`.
 * 2. O token vai no cabeçalho `Access-Token` — nunca na query (anti-pattern 12).
 * 3. Os parâmetros de lista (`dimensions`, `metrics`, `advertiser_ids`) são JSON
 *    dentro da query string.
 * 4. Todos os números chegam como texto, e `"-"` onde não houve medição.
 * 5. Não há endpoint de "contas que o token alcança" sem as credenciais do app
 *    (`app_id` + `secret`). Por isso quem conecta informa os `advertiser_id`
 *    (guardados em `default_account_id`, separados por vírgula) e a lista de
 *    contas sai de `advertiser/info`.
 */
import { z } from "zod";

import { logger } from "@/lib/logger";

import { montarLinha, numero, ordenarPorGasto } from "../desempenho";
import type {
  ContaDeAnuncio,
  FalhaDeLeitura,
  LinhaDeDesempenho,
  ResultadoDeLeitura,
} from "../types";

/**
 * A versão da Marketing API do TikTok (`1.3`) — NÃO é a da Graph da Meta. Escrita
 * como número separado do endereço porque a catraca
 * `tests/unit/versao-da-graph-num-lugar-so.test.ts` procura `/vN.N` em código de
 * produção e não distingue o TikTok da Graph; o segmento é montado aqui, num
 * lugar só, e subir de versão é editar esta constante.
 */
export const VERSAO_DA_API_DO_TIKTOK = "1.3";
export const BASE_DA_API_DO_TIKTOK = `https://business-api.tiktok.com/open_api/v${VERSAO_DA_API_DO_TIKTOK}`;

const TEMPO_LIMITE_MS = 20_000;
const TAMANHO_DA_PAGINA = 200;
const MAXIMO_DE_PAGINAS = 10;

/** Métricas que toda leitura pede. */
export const METRICAS_BASICAS = [
  "campaign_name",
  "spend",
  "impressions",
  "reach",
  "clicks",
  "ctr",
  "cpc",
  "cpm",
  "conversion",
  "cost_per_conversion",
] as const;

/**
 * Métricas que a plataforma pode recusar conforme o tipo de conta/campanha
 * (`frequency` só existe para alcance e frequência). Pedidas na primeira
 * tentativa; se o TikTok recusar o conjunto, a leitura é REPETIDA sem elas — o
 * mesmo desenho que `meta/insights.ts` usa para o Connect rate.
 */
export const METRICAS_OPCIONAIS = ["video_play_actions", "frequency"] as const;

// ─────────────────────────────────────────────────────────────────────────────
// O formato do fio
// ─────────────────────────────────────────────────────────────────────────────

const envelopeSchema = z.object({
  code: z.number(),
  message: z.string().optional(),
  data: z.unknown().optional(),
});

const anuncianteSchema = z.object({
  advertiser_id: z.union([z.string(), z.number()]),
  name: z.string().optional(),
  currency: z.string().optional(),
  status: z.string().optional(),
});

const listaDeAnunciantesSchema = z.union([
  z.object({ list: z.array(anuncianteSchema) }),
  z.array(anuncianteSchema),
]);

const linhaDoRelatorioSchema = z.object({
  dimensions: z.object({ campaign_id: z.union([z.string(), z.number()]) }).passthrough(),
  metrics: z.record(z.string(), z.unknown()).default({}),
});

const relatorioSchema = z.object({
  list: z.array(linhaDoRelatorioSchema).default([]),
  page_info: z
    .object({
      page: z.number().optional(),
      total_page: z.number().optional(),
    })
    .optional(),
});

// ─────────────────────────────────────────────────────────────────────────────
// Classificação de erro
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Classifica uma falha do TikTok. `codigo` é o `code` do corpo (não o status
 * HTTP); a MENSAGEM entra porque os códigos de autenticação do TikTok se
 * sobrepõem (40100–40105 cobrem token vazio, inválido, vencido e sem escopo),
 * e é o texto que separa "cole um token novo" de "o token não alcança esta
 * conta".
 */
export function classificarErroTikTok(
  status: number,
  codigo: number | null,
  mensagem: string,
): FalhaDeLeitura {
  const texto = mensagem.toLowerCase();

  if (status === 429 || codigo === 40100 || /too many requests|rate limit|frequency limit/.test(texto)) {
    return "limite_de_chamadas";
  }
  if (status >= 500 || (codigo !== null && codigo >= 50000)) return "transitorio";

  // A conta vem ANTES do campo inválido: o TikTok responde "invalid advertiser_id"
  // com o mesmo 40002 de um campo recusado, e mandar o operador "avisar quem
  // mantém a instalação" quando o conserto é um dígito na configuração
  // desperdiça o dia dele.
  if (/advertiser/.test(texto) && /(not exist|not found|invalid|no permission|not authorized)/.test(texto)) {
    return /permission|authoriz/.test(texto) ? "permissao_insuficiente" : "conta_nao_encontrada";
  }

  if (/access.?token|token/.test(texto) && /(invalid|expired|empty|revoked|missing|not exist)/.test(texto)) {
    return "token_invalido";
  }
  if (status === 401 || codigo === 40102 || codigo === 40103 || codigo === 40104 || codigo === 40105) {
    return "token_invalido";
  }
  if (status === 403 || codigo === 40101 || /permission|scope|authori[sz]/.test(texto)) {
    return "permissao_insuficiente";
  }
  if (codigo === 40001 || codigo === 40002) return "campo_invalido";
  return "transitorio";
}

// ─────────────────────────────────────────────────────────────────────────────
// Normalização — pura
// ─────────────────────────────────────────────────────────────────────────────

/**
 * O `status` do anunciante → o inteiro que a tela já sabe rotular
 * (1 = ativa, 2 = desativada, 7 = em análise, 101 = encerrada).
 */
export function statusDoAnunciante(status: string | undefined): number {
  const s = (status ?? "").toUpperCase();
  if (s === "STATUS_ENABLE") return 1;
  if (s.startsWith("STATUS_PENDING") || s === "STATUS_WAIT_FOR_BPM_AUDIT" || s === "STATUS_CONTRACT_PENDING") {
    return 7;
  }
  if (s === "STATUS_CLOSE") return 101;
  return 2;
}

export function normalizarContas(dados: unknown): ContaDeAnuncio[] {
  const parsed = listaDeAnunciantesSchema.safeParse(dados);
  if (!parsed.success) return [];
  const lista = Array.isArray(parsed.data) ? parsed.data : parsed.data.list;
  return lista.map((a) => ({
    id: String(a.advertiser_id),
    nome: a.name?.trim() || String(a.advertiser_id),
    moeda: a.currency?.trim().toUpperCase() || "USD",
    status: statusDoAnunciante(a.status),
  }));
}

export function normalizarRelatorio(dados: unknown): LinhaDeDesempenho[] {
  const parsed = relatorioSchema.safeParse(dados);
  if (!parsed.success) return [];
  return ordenarPorGasto(
    parsed.data.list.map((linha) => {
      const m = linha.metrics;
      const id = String(linha.dimensions.campaign_id);
      const nome = typeof m.campaign_name === "string" && m.campaign_name.trim() ? m.campaign_name.trim() : `#${id}`;
      return montarLinha(
        { campanhaId: id, nome, status: null, reproducoes: numero(m.video_play_actions) },
        {
          gasto: numero(m.spend),
          impressoes: numero(m.impressions),
          alcance: numero(m.reach),
          cliques: numero(m.clicks),
          // O `ctr` do TikTok já é percentual ("1.23" = 1,23%).
          ctr: numero(m.ctr),
          cpc: numero(m.cpc),
          cpm: numero(m.cpm),
          frequencia: numero(m.frequency),
          resultados: numero(m.conversion),
          custoPorResultado: numero(m.cost_per_conversion),
        },
      );
    }),
  );
}

/** Total de páginas anunciado pelo relatório (1 se ele não disser). */
export function totalDePaginas(dados: unknown): number {
  const parsed = relatorioSchema.safeParse(dados);
  return parsed.success ? Math.max(1, parsed.data.page_info?.total_page ?? 1) : 1;
}

// ─────────────────────────────────────────────────────────────────────────────
// O transporte
// ─────────────────────────────────────────────────────────────────────────────

type Retorno = { ok: true; data: unknown } | { ok: false; falha: FalhaDeLeitura; detalhe: string };

async function chamar(
  caminho: string,
  token: string,
  parametros: Record<string, string>,
  contexto: string,
): Promise<Retorno> {
  const url = `${BASE_DA_API_DO_TIKTOK}/${caminho}?${new URLSearchParams(parametros).toString()}`;

  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: "GET",
      headers: { "Access-Token": token },
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch (erro) {
    return {
      ok: false,
      falha: "transitorio",
      detalhe: erro instanceof Error ? erro.message : "falha de rede",
    };
  }

  const texto = await resposta.text().catch(() => "");
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    const falha = classificarErroTikTok(resposta.status, null, "");
    return { ok: false, falha, detalhe: texto.slice(0, 200) || "resposta ilegível da plataforma" };
  }

  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) {
    return { ok: false, falha: "transitorio", detalhe: "resposta fora do formato esperado" };
  }

  if (envelope.data.code !== 0 || !resposta.ok) {
    const mensagem = envelope.data.message ?? "";
    const falha = classificarErroTikTok(resposta.status, envelope.data.code, mensagem);
    // A mensagem da plataforma vai ao log; o token e a URL, nunca.
    logger.warn("[ads.tiktok.insights] leitura recusada", {
      contexto,
      status: resposta.status,
      codigo: envelope.data.code,
      falha,
    });
    return { ok: false, falha, detalhe: mensagem || `código ${envelope.data.code}` };
  }
  return { ok: true, data: envelope.data.data };
}

/** As contas (anunciantes) pedidas em `ids`, com nome e moeda. */
export async function listarContas(
  token: string,
  ids: string[],
): Promise<ResultadoDeLeitura<ContaDeAnuncio[]>> {
  const r = await chamar(
    "advertiser/info/",
    token,
    {
      advertiser_ids: JSON.stringify(ids),
      fields: JSON.stringify(["advertiser_id", "name", "currency", "status"]),
    },
    "advertiser/info",
  );
  if (!r.ok) return r;
  const contas = normalizarContas(r.data);
  // Pediu N ids e voltou vazio: o token não alcança nenhuma (ou o id não existe).
  if (contas.length === 0) {
    return { ok: false, falha: "conta_nao_encontrada", detalhe: "nenhum anunciante devolvido" };
  }
  return { ok: true, dados: contas };
}

async function lerPaginas(
  token: string,
  advertiserId: string,
  de: string,
  ate: string,
  metricas: readonly string[],
): Promise<ResultadoDeLeitura<LinhaDeDesempenho[]>> {
  const linhas: LinhaDeDesempenho[] = [];
  let pagina = 1;
  let total = 1;
  while (pagina <= total && pagina <= MAXIMO_DE_PAGINAS) {
    const r = await chamar(
      "report/integrated/get/",
      token,
      {
        advertiser_id: advertiserId,
        report_type: "BASIC",
        data_level: "AUCTION_CAMPAIGN",
        dimensions: JSON.stringify(["campaign_id"]),
        metrics: JSON.stringify(metricas),
        start_date: de,
        end_date: ate,
        page: String(pagina),
        page_size: String(TAMANHO_DA_PAGINA),
      },
      "report/integrated",
    );
    if (!r.ok) return r;
    linhas.push(...normalizarRelatorio(r.data));
    total = totalDePaginas(r.data);
    pagina += 1;
  }
  return { ok: true, dados: ordenarPorGasto(linhas) };
}

/**
 * O desempenho por campanha no período.
 *
 * Se a plataforma recusar o conjunto completo de métricas (`campo_invalido`), a
 * leitura é repetida só com as básicas e a resposta leva um `aviso`: o número
 * que falta é AUSENTE, e a tela precisa poder dizer isso.
 */
export async function lerDesempenho(
  token: string,
  advertiserId: string,
  de: string,
  ate: string,
): Promise<ResultadoDeLeitura<LinhaDeDesempenho[]>> {
  const completo = await lerPaginas(token, advertiserId, de, ate, [
    ...METRICAS_BASICAS,
    ...METRICAS_OPCIONAIS,
  ]);
  if (completo.ok || completo.falha !== "campo_invalido") return completo;

  const basico = await lerPaginas(token, advertiserId, de, ate, METRICAS_BASICAS);
  if (!basico.ok) return basico;
  return {
    ok: true,
    dados: basico.dados,
    aviso: "A plataforma não devolveu frequência nem reproduções de vídeo para esta conta.",
  };
}
