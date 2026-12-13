/**
 * A LEITURA de métricas do LinkedIn Ads (Marketing API REST) — só leitura.
 *
 * Irmão de `meta/insights.ts` e de `tiktok/insights.ts`: tudo que sabe o
 * formato do fio do LinkedIn mora aqui, e nada é persistido. As partes puras
 * (`normalizarContas`, `normalizarCampanhas`, `normalizarAnalytics`,
 * `montarTabela`, `classificarErroLinkedIn`, `montarUrlDeAnalytics`) são testadas
 * com fixtures, sem rede.
 *
 * ─── O que a API do LinkedIn tem de diferente ───────────────────────────────
 *
 * 1. A versão vai num CABEÇALHO (`LinkedIn-Version: AAAAMM`), e uma versão some
 *    da API depois de cerca de um ano (HTTP 426). Subir é uma edição deliberada
 *    de `VERSAO_DA_API_DO_LINKEDIN`.
 * 2. `adAnalytics` devolve só ids (`pivotValues: ["urn:li:sponsoredCampaign:1"]`);
 *    o NOME da campanha vem de outra chamada (`adAccounts/{id}/adCampaigns`).
 *    As duas rodam em paralelo; se só a dos nomes falhar, a tabela sai com
 *    `#id` e um aviso — o número é o que importa e ele chegou.
 * 3. O Rest.li não aceita a query comum: `dateRange=(start:(year:…))` e
 *    `accounts=List(urn%3Ali%3A…)` levam parênteses e vírgulas LITERAIS, e o
 *    URN dentro de `List()` vai codificado. Por isso a URL é montada à mão
 *    (`montarUrlDeAnalytics`) e não com `URLSearchParams`.
 * 4. Não existe "resultado" único: a coluna soma `oneClickLeads` (formulário
 *    nativo) e `externalWebsiteConversions` (conversão no site), as duas formas
 *    de uma campanha entregar lead.
 * 5. O token OAuth do LinkedIn dura 60 dias e não tem refresh para a maioria dos
 *    apps: o erro de token vencido é o mais comum desta tela, e a mensagem diz
 *    para gerar outro.
 */
import { z } from "zod";

import { logger } from "@/lib/logger";

import { montarLinha, numero, ordenarPorGasto, partesDaData } from "../desempenho";
import type {
  ContaDeAnuncio,
  FalhaDeLeitura,
  LinhaDeDesempenho,
  ResultadoDeLeitura,
} from "../types";

export const BASE_DA_API_DO_LINKEDIN = "https://api.linkedin.com/rest";
export const VERSAO_DA_API_DO_LINKEDIN = "202511";

const TEMPO_LIMITE_MS = 20_000;
const MAXIMO_DE_PAGINAS = 10;

const CAMPOS_BASICOS = [
  "impressions",
  "clicks",
  "costInLocalCurrency",
  "externalWebsiteConversions",
  "oneClickLeads",
  "landingPageClicks",
  "pivotValues",
] as const;
/** Recusado em intervalos longos ou por tipo de conta: a leitura repete sem ele. */
const CAMPOS_OPCIONAIS = ["approximateMemberReach"] as const;

// ─────────────────────────────────────────────────────────────────────────────
// O formato do fio
// ─────────────────────────────────────────────────────────────────────────────

const contaSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string().optional(),
  currency: z.string().optional(),
  status: z.string().optional(),
});

const campanhaSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string().optional(),
  status: z.string().optional(),
});

const analyticsSchema = z.object({
  impressions: z.unknown().optional(),
  clicks: z.unknown().optional(),
  costInLocalCurrency: z.unknown().optional(),
  externalWebsiteConversions: z.unknown().optional(),
  oneClickLeads: z.unknown().optional(),
  landingPageClicks: z.unknown().optional(),
  approximateMemberReach: z.unknown().optional(),
  pivotValues: z.array(z.string()).optional(),
});

const paginaSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    elements: z.array(item).default([]),
    metadata: z.object({ nextPageToken: z.string().optional() }).optional(),
  });

// ─────────────────────────────────────────────────────────────────────────────
// Classificação de erro
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Status HTTP do LinkedIn → classe de falha. O LinkedIn separa bem por status:
 * 401 é token (vencido, revogado ou inválido), 403 é permissão (o app não tem o
 * produto de anúncios ou o usuário não é papel da conta), 404 é a conta, 429 é
 * cota, 400 é parâmetro e 426 é versão aposentada — as duas últimas são bug
 * nosso, não de quem opera.
 */
export function classificarErroLinkedIn(status: number): FalhaDeLeitura {
  if (status === 401) return "token_invalido";
  if (status === 403) return "permissao_insuficiente";
  if (status === 404) return "conta_nao_encontrada";
  if (status === 429) return "limite_de_chamadas";
  if (status === 400 || status === 426) return "campo_invalido";
  return "transitorio";
}

// ─────────────────────────────────────────────────────────────────────────────
// Normalização — pura
// ─────────────────────────────────────────────────────────────────────────────

/** `urn:li:sponsoredCampaign:123` → `123`. */
export function idDoUrn(urn: string): string {
  return urn.slice(urn.lastIndexOf(":") + 1);
}

export function statusDaConta(status: string | undefined): number {
  switch ((status ?? "").toUpperCase()) {
    case "ACTIVE":
      return 1;
    case "DRAFT":
      return 7;
    case "PENDING_DELETION":
      return 100;
    case "CANCELED":
    case "REMOVED":
      return 101;
    default:
      return 2;
  }
}

export function normalizarContas(elementos: unknown[]): ContaDeAnuncio[] {
  const contas: ContaDeAnuncio[] = [];
  for (const el of elementos) {
    const p = contaSchema.safeParse(el);
    if (!p.success) continue;
    contas.push({
      id: String(p.data.id),
      nome: p.data.name?.trim() || String(p.data.id),
      moeda: p.data.currency?.trim().toUpperCase() || "USD",
      status: statusDaConta(p.data.status),
    });
  }
  return contas;
}

export interface CampanhaDoLinkedIn {
  id: string;
  nome: string;
  status: string | null;
}

export function normalizarCampanhas(elementos: unknown[]): CampanhaDoLinkedIn[] {
  const campanhas: CampanhaDoLinkedIn[] = [];
  for (const el of elementos) {
    const p = campanhaSchema.safeParse(el);
    if (!p.success) continue;
    campanhas.push({
      id: String(p.data.id),
      nome: p.data.name?.trim() || `#${p.data.id}`,
      status: p.data.status ?? null,
    });
  }
  return campanhas;
}

export interface MedidasDeCampanha {
  gasto: number | null;
  impressoes: number | null;
  alcance: number | null;
  cliques: number | null;
  resultados: number | null;
}

/** Soma que só é `null` quando NENHUMA parcela foi medida. */
function somar(...partes: (number | null)[]): number | null {
  const medidas = partes.filter((p): p is number => p !== null);
  return medidas.length === 0 ? null : medidas.reduce((a, b) => a + b, 0);
}

/** `adAnalytics` → medidas por id de campanha. */
export function normalizarAnalytics(elementos: unknown[]): Map<string, MedidasDeCampanha> {
  const porCampanha = new Map<string, MedidasDeCampanha>();
  for (const el of elementos) {
    const p = analyticsSchema.safeParse(el);
    const urn = p.success ? p.data.pivotValues?.[0] : undefined;
    if (!p.success || !urn) continue;
    porCampanha.set(idDoUrn(urn), {
      gasto: numero(p.data.costInLocalCurrency),
      impressoes: numero(p.data.impressions),
      alcance: numero(p.data.approximateMemberReach),
      cliques: numero(p.data.clicks),
      resultados: somar(numero(p.data.oneClickLeads), numero(p.data.externalWebsiteConversions)),
    });
  }
  return porCampanha;
}

/**
 * Cruza o cadastro (nome, status) com as medidas.
 *
 * Parte do cadastro: campanha sem veiculação no período aparece, com "—" nas
 * métricas, em vez de sumir — sumir faria a conta parecer ter menos campanhas do
 * que tem. Campanha que só existe no analytics (apagada entre as duas chamadas)
 * entra como `#id`.
 */
export function montarTabela(
  campanhas: CampanhaDoLinkedIn[],
  medidas: Map<string, MedidasDeCampanha>,
): LinhaDeDesempenho[] {
  const vistos = new Set<string>();
  const linhas: LinhaDeDesempenho[] = [];
  const nova = (id: string, nome: string, status: string | null) => {
    vistos.add(id);
    const m = medidas.get(id);
    linhas.push(
      montarLinha(
        { campanhaId: id, nome, status },
        {
          gasto: m?.gasto ?? null,
          impressoes: m?.impressoes ?? null,
          alcance: m?.alcance ?? null,
          cliques: m?.cliques ?? null,
          resultados: m?.resultados ?? null,
        },
      ),
    );
  };
  for (const c of campanhas) nova(c.id, c.nome, c.status);
  for (const id of medidas.keys()) if (!vistos.has(id)) nova(id, `#${id}`, null);
  return ordenarPorGasto(linhas);
}

/**
 * A URL de `adAnalytics`, montada à mão (ver o item 3 do cabeçalho).
 * `null` se alguma das datas não é uma data de calendário.
 */
export function montarUrlDeAnalytics(
  contaId: string,
  de: string,
  ate: string,
  campos: readonly string[],
): string | null {
  const i = partesDaData(de);
  const f = partesDaData(ate);
  if (!i || !f) return null;
  const intervalo = `(start:(year:${i.ano},month:${i.mes},day:${i.dia}),end:(year:${f.ano},month:${f.mes},day:${f.dia}))`;
  const conta = encodeURIComponent(`urn:li:sponsoredAccount:${contaId}`);
  return (
    `${BASE_DA_API_DO_LINKEDIN}/adAnalytics?q=analytics&pivot=CAMPAIGN&timeGranularity=ALL` +
    `&dateRange=${intervalo}&accounts=List(${conta})&fields=${campos.join(",")}`
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// O transporte
// ─────────────────────────────────────────────────────────────────────────────

type Retorno = { ok: true; data: unknown } | { ok: false; falha: FalhaDeLeitura; detalhe: string };

async function chamar(url: string, token: string, contexto: string): Promise<Retorno> {
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${token}`,
        "LinkedIn-Version": VERSAO_DA_API_DO_LINKEDIN,
        "X-Restli-Protocol-Version": "2.0.0",
      },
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
  if (!resposta.ok) {
    let mensagem = texto.slice(0, 300);
    try {
      const json = JSON.parse(texto) as { message?: string };
      if (json.message) mensagem = json.message;
    } catch {
      // Corpo não-JSON num erro é gateway no meio; fica o texto cru.
    }
    const falha = classificarErroLinkedIn(resposta.status);
    logger.warn("[ads.linkedin.insights] leitura recusada", {
      contexto,
      status: resposta.status,
      falha,
    });
    return { ok: false, falha, detalhe: mensagem || `HTTP ${resposta.status}` };
  }
  try {
    return { ok: true, data: JSON.parse(texto) };
  } catch {
    return { ok: false, falha: "transitorio", detalhe: "resposta ilegível da plataforma" };
  }
}

/** Segue `metadata.nextPageToken` (paginação por cursor do `q=search`). */
async function listarPaginas(
  urlInicial: string,
  token: string,
  contexto: string,
): Promise<ResultadoDeLeitura<unknown[]>> {
  const todos: unknown[] = [];
  let url = urlInicial;
  for (let pagina = 0; pagina < MAXIMO_DE_PAGINAS; pagina += 1) {
    const r = await chamar(url, token, contexto);
    if (!r.ok) return r;
    const p = paginaSchema(z.unknown()).safeParse(r.data);
    if (!p.success) return { ok: false, falha: "transitorio", detalhe: "resposta fora do formato esperado" };
    todos.push(...p.data.elements);
    const proximo = p.data.metadata?.nextPageToken;
    if (!proximo) break;
    url = `${urlInicial}&pageToken=${encodeURIComponent(proximo)}`;
  }
  return { ok: true, dados: todos };
}

/** As contas de anúncio que o token alcança. */
export async function listarContas(token: string): Promise<ResultadoDeLeitura<ContaDeAnuncio[]>> {
  const r = await listarPaginas(`${BASE_DA_API_DO_LINKEDIN}/adAccounts?q=search&pageSize=100`, token, "adAccounts");
  if (!r.ok) return r;
  return { ok: true, dados: normalizarContas(r.dados) };
}

async function lerAnalytics(
  token: string,
  contaId: string,
  de: string,
  ate: string,
  campos: readonly string[],
): Promise<ResultadoDeLeitura<Map<string, MedidasDeCampanha>>> {
  const url = montarUrlDeAnalytics(contaId, de, ate, campos);
  if (!url) return { ok: false, falha: "campo_invalido", detalhe: "período inválido" };
  const r = await chamar(url, token, "adAnalytics");
  if (!r.ok) return r;
  const p = paginaSchema(z.unknown()).safeParse(r.data);
  if (!p.success) return { ok: false, falha: "transitorio", detalhe: "resposta fora do formato esperado" };
  return { ok: true, dados: normalizarAnalytics(p.data.elements) };
}

/**
 * O desempenho por campanha no período: analytics + nomes, em paralelo.
 *
 * A falha do analytics manda (o número é o produto). Se só os nomes falharem, a
 * tabela sai com `#id` e um `aviso`. Se o analytics recusar o campo de alcance,
 * repete sem ele — o alcance fica ausente, não zero.
 */
export async function lerDesempenho(
  token: string,
  contaId: string,
  de: string,
  ate: string,
): Promise<ResultadoDeLeitura<LinhaDeDesempenho[]>> {
  const urlDasCampanhas = `${BASE_DA_API_DO_LINKEDIN}/adAccounts/${encodeURIComponent(contaId)}/adCampaigns?q=search&pageSize=100`;
  const [nomes, completo] = await Promise.all([
    listarPaginas(urlDasCampanhas, token, "adCampaigns"),
    lerAnalytics(token, contaId, de, ate, [...CAMPOS_BASICOS, ...CAMPOS_OPCIONAIS]),
  ]);

  let analytics = completo;
  const avisos: string[] = [];
  if (!completo.ok && completo.falha === "campo_invalido") {
    analytics = await lerAnalytics(token, contaId, de, ate, CAMPOS_BASICOS);
    if (analytics.ok) avisos.push("A plataforma não devolveu o alcance para este período.");
  }
  if (!analytics.ok) return analytics;

  let campanhas: CampanhaDoLinkedIn[] = [];
  if (nomes.ok) {
    campanhas = normalizarCampanhas(nomes.dados);
  } else {
    avisos.push("Não foi possível ler os nomes das campanhas; elas aparecem pelo número.");
  }

  return {
    ok: true,
    dados: montarTabela(campanhas, analytics.dados),
    ...(avisos.length ? { aviso: avisos.join(" ") } : {}),
  };
}
