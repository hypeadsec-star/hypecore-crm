/**
 * A LEITURA do desempenho ORGÂNICO da Meta: Páginas do Facebook e contas de
 * Instagram Business, com o MESMO token de leitura que a pauta paga usa.
 *
 * ─── O que muda em relação a `insights.ts` ──────────────────────────────────
 *
 * - **Outras permissões.** A pauta pede `ads_read`; aqui são
 *   `pages_show_list`, `pages_read_engagement`, `read_insights`,
 *   `instagram_basic` e `instagram_manage_insights`. O token de "usuário do
 *   sistema" da instalação pode carregar as duas famílias — por isso não existe
 *   segunda credencial.
 * - **Falha parcial é o normal.** Um token sem `read_insights` ainda lista as
 *   Páginas e lê as publicações. Cada leitura falha sozinha e vira um AVISO com a
 *   permissão que falta; a tela mostra o que veio e diz, em português, o que não.
 * - **Nada é guardado.** Esta versão não grava métrica em tabela: lê ao vivo e
 *   guarda só uma cópia curta em memória do processo, para a troca de aba e o
 *   "voltar" não gastarem cota. O botão Atualizar a ignora.
 *
 * O token viaja no HEADER, nunca na query (CLAUDE.md, anti-pattern 12). O token da
 * Página, lido de `me/accounts`, fica neste arquivo e nunca entra na resposta.
 *
 * A versão da Graph é a do eixo de anúncio (`baseDaGraphDeAnuncio`): uma subida de
 * versão é uma edição num lugar só.
 *
 * ─── Métricas, e por que as de sempre não estão aqui ────────────────────────
 *
 * A Meta aposentou `impressions` e `page_impressions*` em favor de "visualizações"
 * (`views`, `page_media_view`). Cada métrica é pedida SOZINHA: na Graph um nome
 * inválido derruba a resposta inteira (erro 100), e pedir as três juntas faria uma
 * métrica removida apagar as outras duas. Custa mais chamadas, mas é a única forma
 * de uma coluna não derrubar a tela.
 */
import type { z } from "zod";

import { logger } from "@/lib/logger";

import { montarUrl } from "./insights";
import {
  InsightsCrusSchema,
  JANELA_MAXIMA_DO_INSTAGRAM_EM_DIAS,
  ListaDePaginasSchema,
  MidiasIgCrusSchema,
  PaginaCruaSchema,
  PostsFbCrusSchema,
  avisoDeFalhaDaGraph,
  comoDataIso,
  fatiarJanela,
  insightsDaMidia,
  janelaDoPeriodo,
  melhoresDoFacebook,
  melhoresDoInstagram,
  normalizarPaginas,
  somarAusentes,
  somarSerie,
  type AvisoOrganico,
  type ContaIgOrganica,
  type InsightsDaMidia,
  type JanelaDeLeitura,
  type MetricasDoPeriodo,
  type OndeFalhou,
  type PaginaOrganica,
  type PublicacaoOrganica,
} from "./organico-normalizacao";

const TEMPO_LIMITE_MS = 20_000;
/** Quantas publicações a tela mostra, e quantas candidatas ganham leitura de insights. */
const MELHORES_NA_TELA = 6;
const CANDIDATAS_COM_INSIGHTS = 8;
const POSTS_LIDOS = 50;

export type LeituraOrganica<T> = { ok: true; dados: T } | { ok: false; aviso: AvisoOrganico };

const CAMPOS_DA_CONTA_IG = "id,username,name,followers_count,media_count,profile_picture_url";

/**
 * GET na Graph com o token no header e a resposta validada por Zod.
 *
 * Nunca lança: rede caída, corpo ilegível e esquema que não bate viram `aviso`.
 * O corpo da recusa da plataforma vai ao log (sem o token); a tela só recebe a
 * classe do problema.
 */
async function lerDaGraph<S extends z.ZodType>(
  caminho: string,
  parametros: Record<string, string>,
  token: string,
  esquema: S,
  onde: OndeFalhou,
): Promise<LeituraOrganica<z.infer<S>>> {
  let resposta: Response;
  try {
    resposta = await fetch(montarUrl(caminho, parametros), {
      method: "GET",
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    return { ok: false, aviso: { tipo: "indisponivel", onde } };
  }

  const texto = await resposta.text().catch(() => "");

  if (!resposta.ok) {
    let codigo: number | null = null;
    let subcodigo: number | undefined;
    let traza: string | undefined;
    let mensagem = texto.slice(0, 400);
    try {
      const json = JSON.parse(texto) as {
        error?: { code?: unknown; message?: unknown; error_subcode?: unknown; fbtrace_id?: unknown };
      };
      if (typeof json.error?.code === "number") codigo = json.error.code;
      if (typeof json.error?.error_subcode === "number") subcodigo = json.error.error_subcode;
      if (typeof json.error?.fbtrace_id === "string") traza = json.error.fbtrace_id.slice(0, 40);
      if (typeof json.error?.message === "string") mensagem = json.error.message;
    } catch {
      // Corpo que não é JSON num erro é gateway/WAF no meio: fica o texto cru.
    }
    const aviso = avisoDeFalhaDaGraph({ status: resposta.status, codigo, mensagem, onde });
    if (codigo !== null) {
      aviso.meta = {
        codigo,
        ...(subcodigo !== undefined ? { subcodigo } : {}),
        ...(traza ? { traza } : {}),
      };
    }
    logger.warn("[ads.meta.organico] leitura recusada", {
      onde,
      metrica: parametros.metric,
      status: resposta.status,
      codigo,
      subcodigo,
      traza,
      tipo: aviso.tipo,
    });
    return { ok: false, aviso };
  }

  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    return { ok: false, aviso: { tipo: "indisponivel", onde } };
  }
  const validado = esquema.safeParse(json);
  if (!validado.success) {
    logger.warn("[ads.meta.organico] resposta fora do esquema", { onde });
    return { ok: false, aviso: { tipo: "indisponivel", onde } };
  }
  return { ok: true, dados: validado.data as z.infer<S> };
}

// ─────────────────────────────────────────────────────────────────────────────
// Páginas
// ─────────────────────────────────────────────────────────────────────────────

const CAMPOS_DA_PAGINA = `id,name,access_token,followers_count,fan_count,picture{url},instagram_business_account{${CAMPOS_DA_CONTA_IG}}`;

/** As Páginas do Facebook (e o Instagram ligado a cada uma) que o token alcança. */
export async function listarPaginasOrganicas(
  token: string,
): Promise<LeituraOrganica<PaginaOrganica[]>> {
  const r = await lerDaGraph(
    "me/accounts",
    { fields: CAMPOS_DA_PAGINA, limit: "100" },
    token,
    ListaDePaginasSchema,
    "paginas",
  );
  if (!r.ok) return r;
  return { ok: true, dados: normalizarPaginas(r.dados.data) };
}

// ─────────────────────────────────────────────────────────────────────────────
// Desempenho
// ─────────────────────────────────────────────────────────────────────────────

export interface DesempenhoDaRede extends MetricasDoPeriodo {
  seguidores: number | null;
  melhores: PublicacaoOrganica[];
}

export interface DesempenhoOrganico {
  periodo: { dias: number; de: string; ate: string };
  pagina: { id: string; nome: string; seguidores: number | null; foto: string | null };
  facebook: DesempenhoDaRede;
  instagram: (DesempenhoDaRede & { conta: ContaIgOrganica }) | null;
  avisos: AvisoOrganico[];
  lido_em: string;
}

/** Soma a métrica de uma série diária do Facebook, em UMA chamada. */
async function metricaDaPagina(
  paginaId: string,
  metrica: string,
  janela: JanelaDeLeitura,
  token: string,
  avisos: AvisoOrganico[],
): Promise<number | null> {
  const r = await lerDaGraph(
    `${paginaId}/insights`,
    {
      metric: metrica,
      period: "day",
      since: String(janela.desde),
      until: String(janela.ate),
    },
    token,
    InsightsCrusSchema,
    "facebook_metricas",
  );
  if (!r.ok) {
    avisos.push(r.aviso);
    return null;
  }
  return somarSerie(r.dados, metrica);
}

/**
 * Uma métrica agregada do Instagram, somando as fatias de até 30 dias.
 *
 * Alcance somado entre fatias conta duas vezes quem apareceu em duas — por isso o
 * orquestrador avisa na tela quando a janela passa de 30 dias (`incompleto`).
 */
async function metricaDoInstagram(
  contaId: string,
  metrica: string,
  fatias: JanelaDeLeitura[],
  token: string,
  avisos: AvisoOrganico[],
): Promise<number | null> {
  const partes = await Promise.all(
    fatias.map(async (fatia) => {
      const r = await lerDaGraph(
        `${contaId}/insights`,
        {
          metric: metrica,
          metric_type: "total_value",
          period: "day",
          since: String(fatia.desde),
          until: String(fatia.ate),
        },
        token,
        InsightsCrusSchema,
        "instagram_metricas",
      );
      if (!r.ok) {
        avisos.push(r.aviso);
        return null;
      }
      return somarSerie(r.dados, metrica);
    }),
  );
  // Uma fatia que falhou deixa o total INCOMPLETO: melhor "sem número" que um
  // número menor com cara de certo.
  return partes.some((p) => p === null) ? null : somarAusentes(partes);
}

async function insightsDeUmaMidia(
  midiaId: string,
  token: string,
): Promise<InsightsDaMidia | null> {
  const r = await lerDaGraph(
    `${midiaId}/insights`,
    { metric: "reach,saved,shares" },
    token,
    InsightsCrusSchema,
    "instagram_posts",
  );
  if (r.ok) return insightsDaMidia(r.dados);
  // Um nome que o tipo da mídia não aceita (ex.: `shares` em certos formatos)
  // derruba o pedido inteiro com erro 100. Só quando o erro NÃO é de token, cota
  // ou permissão, tenta o alcance sozinho antes de desistir da mídia.
  if (r.aviso.tipo !== "indisponivel") return null;
  const so = await lerDaGraph(
    `${midiaId}/insights`,
    { metric: "reach" },
    token,
    InsightsCrusSchema,
    "instagram_posts",
  );
  return so.ok ? insightsDaMidia(so.dados) : null;
}

async function desempenhoDoInstagram(
  conta: ContaIgOrganica,
  janela: JanelaDeLeitura,
  token: string,
  avisos: AvisoOrganico[],
): Promise<DesempenhoDaRede & { conta: ContaIgOrganica }> {
  const fatias = fatiarJanela(janela, JANELA_MAXIMA_DO_INSTAGRAM_EM_DIAS);
  if (fatias.length > 1) avisos.push({ tipo: "incompleto", onde: "instagram_metricas" });

  const [alcance, visualizacoes, interacoes, midias] = await Promise.all([
    metricaDoInstagram(conta.id, "reach", fatias, token, avisos),
    metricaDoInstagram(conta.id, "views", fatias, token, avisos),
    metricaDoInstagram(conta.id, "total_interactions", fatias, token, avisos),
    lerDaGraph(
      `${conta.id}/media`,
      {
        fields:
          "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count",
        limit: String(POSTS_LIDOS),
      },
      token,
      MidiasIgCrusSchema,
      "instagram_posts",
    ),
  ]);

  let melhores: PublicacaoOrganica[] = [];
  if (midias.ok) {
    const doPeriodo = midias.dados.data.filter(
      (m) => !m.timestamp || Date.parse(m.timestamp) >= janela.desde * 1000,
    );
    // Pré-seleção barata (curtidas + comentários vêm de graça na listagem) para só
    // gastar chamada de insights nas candidatas.
    const candidatas = [...doPeriodo]
      .sort(
        (a, b) =>
          (b.like_count ?? 0) + (b.comments_count ?? 0) - ((a.like_count ?? 0) + (a.comments_count ?? 0)),
      )
      .slice(0, CANDIDATAS_COM_INSIGHTS);
    const lidos = await Promise.all(
      candidatas.map(async (m) => [m.id, await insightsDeUmaMidia(m.id, token)] as const),
    );
    const porId = new Map<string, InsightsDaMidia>();
    for (const [id, insights] of lidos) if (insights) porId.set(id, insights);
    if (lidos.length > 0 && porId.size === 0) {
      // Nenhuma candidata devolveu insight: o token provavelmente não tem a
      // permissão. A lista segue (curtidas e comentários), e a tela diz o que falta.
      avisos.push({
        tipo: "permissao",
        onde: "instagram_posts",
        permissao: "instagram_manage_insights",
      });
    }
    melhores = melhoresDoInstagram(candidatas, porId, MELHORES_NA_TELA);
  } else {
    avisos.push(midias.aviso);
  }

  return { conta, seguidores: conta.seguidores, alcance, visualizacoes, interacoes, melhores };
}

/**
 * Os campos dos posts, do mais completo ao mínimo. Visto numa Página própria
 * (HYPECORE, 13/12/2026): com o token de usuário do sistema e
 * `pages_read_engagement` concedido, a leitura dos posts seguia recusada por
 * permissão. A suspeita é `comments.summary` — comentário é conteúdo de
 * TERCEIRO e pode exigir `pages_read_user_content`, que o token de leitura não pede.
 * Em vez de exigir mais uma permissão, a leitura degrada: tira os comentários,
 * depois as reações, e só avisa se nem o post cru vier.
 */
const CAMPOS_DOS_POSTS = [
  "id,message,created_time,permalink_url,full_picture,reactions.summary(true).limit(0),comments.summary(true).limit(0),shares",
  "id,message,created_time,permalink_url,full_picture,reactions.summary(true).limit(0),shares",
  // 0.4.6: sem reações diretas, as reações saem da estatística do post (read_insights).
  "id,message,created_time,permalink_url,full_picture,shares,insights.metric(post_reactions_by_type_total)",
  "id,message,created_time,permalink_url,full_picture,shares",
] as const;

async function lerPostsDoFacebook(
  paginaId: string,
  janela: JanelaDeLeitura,
  token: string,
  avisos: AvisoOrganico[],
): Promise<LeituraOrganica<z.infer<typeof PostsFbCrusSchema>>> {
  let ultima: LeituraOrganica<z.infer<typeof PostsFbCrusSchema>> | null = null;
  for (const [nivel, fields] of CAMPOS_DOS_POSTS.entries()) {
    ultima = await lerDaGraph(
      `${paginaId}/posts`,
      { fields, since: String(janela.desde), until: String(janela.ate), limit: String(POSTS_LIDOS) },
      token,
      PostsFbCrusSchema,
      "facebook_posts",
    );
    // Degradou: a lista vem, mas a tela precisa dizer QUAL permissão devolve os
    // comentários (e as reações) — antes a degradação era muda e só aparecia "—".
    if (ultima.ok && nivel > 0) {
      avisos.push({ tipo: "permissao", onde: "facebook_posts", permissao: "pages_read_user_content" });
    }
    if (ultima.ok || ultima.aviso.tipo !== "permissao") return ultima;
  }
  return ultima!;
}

async function desempenhoDoFacebook(
  paginaId: string,
  seguidores: number | null,
  janela: JanelaDeLeitura,
  token: string,
  avisos: AvisoOrganico[],
): Promise<DesempenhoDaRede> {
  const [alcance, visualizacoes, interacoes, posts] = await Promise.all([
    metricaDaPagina(paginaId, "page_total_media_view_unique", janela, token, avisos),
    metricaDaPagina(paginaId, "page_media_view", janela, token, avisos),
    metricaDaPagina(paginaId, "page_post_engagements", janela, token, avisos),
    lerPostsDoFacebook(paginaId, janela, token, avisos),
  ]);

  let melhores: PublicacaoOrganica[] = [];
  if (posts.ok) melhores = melhoresDoFacebook(posts.dados.data, MELHORES_NA_TELA);
  else avisos.push(posts.aviso);

  return { seguidores, alcance, visualizacoes, interacoes, melhores };
}

/** Tira avisos repetidos (a mesma leitura que falhou em três métricas conta uma vez). */
function semRepetidos(avisos: AvisoOrganico[]): AvisoOrganico[] {
  const vistos = new Set<string>();
  return avisos.filter((a) => {
    const chave = `${a.tipo}:${a.onde}:${a.permissao ?? ""}`;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

/**
 * O desempenho de UMA Página (e do Instagram ligado a ela) no período.
 *
 * Uma leitura só do cadastro da Página com o token do usuário traz o token DA
 * Página — é ele que as métricas do Facebook exigem. Se a leitura do cadastro
 * falha, nada mais é tentado: sem Página, não há o que medir.
 */
export async function lerDesempenhoOrganico(
  token: string,
  paginaId: string,
  dias: number,
  agora: Date = new Date(),
): Promise<LeituraOrganica<DesempenhoOrganico>> {
  const cadastro = await lerDaGraph(
    paginaId,
    { fields: CAMPOS_DA_PAGINA },
    token,
    PaginaCruaSchema,
    "facebook_conta",
  );
  if (!cadastro.ok) return cadastro;

  const [pagina] = normalizarPaginas([cadastro.dados]);
  if (!pagina) return { ok: false, aviso: { tipo: "indisponivel", onde: "facebook_conta" } };
  const tokenDaPagina = cadastro.dados.access_token ?? token;

  const janela = janelaDoPeriodo(dias, agora);
  const avisos: AvisoOrganico[] = [];

  const [facebook, instagram] = await Promise.all([
    desempenhoDoFacebook(pagina.id, pagina.seguidores, janela, tokenDaPagina, avisos),
    pagina.instagram
      ? desempenhoDoInstagram(pagina.instagram, janela, tokenDaPagina, avisos)
      : Promise.resolve(null),
  ]);

  return {
    ok: true,
    dados: {
      periodo: { dias, de: comoDataIso(janela.desde), ate: comoDataIso(janela.ate - 1) },
      pagina: { id: pagina.id, nome: pagina.nome, seguidores: pagina.seguidores, foto: pagina.foto },
      facebook,
      instagram,
      avisos: semRepetidos(avisos),
      lido_em: agora.toISOString(),
    },
  };
}
