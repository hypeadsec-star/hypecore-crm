/**
 * O DESEMPENHO ORGÂNICO DA META — a parte PURA: o formato do fio, a normalização
 * e a tradução de erro de permissão. Sem rede, sem relógio, sem banco.
 *
 * Irmão de `organico.ts` (que faz a chamada) e de `tabela-de-campanhas.ts` (que
 * faz o mesmo papel para a pauta paga). Separar as duas metades é o que permite
 * testar com respostas de exemplo da Graph, sem token e sem cota.
 *
 * ─── Regras que moram aqui ──────────────────────────────────────────────────
 *
 * 1. **Toda resposta externa passa por Zod.** A Graph muda campo entre versões
 *    sem aviso (a lição do cabeçalho de `insights.ts`); o que não bate com o
 *    esquema vira aviso na tela, nunca exceção.
 * 2. **Ausente não é zero.** Uma métrica que a plataforma não devolveu sai
 *    `null`. Uma tela que mostra "0 alcance" porque o token não tem
 *    `read_insights` mente — e é o erro invisível que o resto deste eixo evita.
 * 3. **O token da Página nunca sai daqui.** `normalizarPaginas` descarta
 *    `access_token`; quem precisa dele (o orquestrador, no servidor) o lê do
 *    dado cru, e nada disso chega à resposta que o navegador recebe.
 */
import { z } from "zod";

// ─────────────────────────────────────────────────────────────────────────────
// Permissões e avisos
// ─────────────────────────────────────────────────────────────────────────────

/** As permissões que a leitura orgânica pede ao token — a lista que a tela de Configurações cita. */
export const PERMISSOES_ORGANICAS = [
  "pages_show_list",
  "pages_read_engagement",
  "read_insights",
  "instagram_basic",
  "instagram_manage_insights",
  "pages_read_user_content",
] as const;
export type PermissaoOrganica = (typeof PERMISSOES_ORGANICAS)[number];

/** Em qual leitura a falha aconteceu — é o que a tela cita ao lado da frase. */
export type OndeFalhou =
  | "paginas"
  | "facebook_conta"
  | "facebook_metricas"
  | "facebook_posts"
  | "instagram_conta"
  | "instagram_metricas"
  | "instagram_posts";

/**
 * A permissão que cada leitura exige, e que a gente acusa quando a plataforma
 * recusa sem dizer qual faltou.
 */
export const PERMISSAO_PADRAO_DA_LEITURA: Record<OndeFalhou, PermissaoOrganica> = {
  paginas: "pages_show_list",
  facebook_conta: "pages_read_engagement",
  facebook_metricas: "read_insights",
  facebook_posts: "pages_read_engagement",
  instagram_conta: "instagram_basic",
  instagram_metricas: "instagram_manage_insights",
  instagram_posts: "instagram_basic",
};

export type TipoDeAviso = "permissao" | "token" | "limite" | "indisponivel" | "incompleto";

export interface AvisoOrganico {
  tipo: TipoDeAviso;
  onde: OndeFalhou;
  /** Só em `permissao`: qual permissão falta. */
  permissao?: PermissaoOrganica;
  /**
   * O que a plataforma disse, quando recusou com corpo de erro: o código, o
   * subcódigo e o rastro (`fbtrace_id`). Não leva a mensagem (pode citar ids) nem
   * o token. Existe para o operador distinguir "permissão" de "métrica aposentada"
   * de "limite" sem abrir o log do servidor — a classe do aviso sozinha esconde isso.
   */
  meta?: { codigo: number; subcodigo?: number; traza?: string };
}

/**
 * Códigos de permissão da Graph: 10 (negada), 3 (capacidade ausente) e a faixa
 * 200-299 (cada permissão tem o seu). O 100 só conta quando a MENSAGEM fala de
 * permissão — sozinho ele é campo inválido, que é bug nosso.
 */
function ehCodigoDePermissao(codigo: number | null, mensagem: string): boolean {
  if (codigo === null) return false;
  if (codigo === 10 || codigo === 3) return true;
  if (codigo >= 200 && codigo <= 299) return true;
  return codigo === 100 && /permission|permiss/i.test(mensagem);
}

const CODIGOS_DE_TOKEN = new Set([102, 190, 463, 467]);
const CODIGOS_DE_COTA = new Set([4, 17, 32, 613, 80000, 80001, 80002, 80003, 80004]);

const PERMISSAO_CITADA = new RegExp(`\\b(${PERMISSOES_ORGANICAS.join("|")})\\b`);

/**
 * A falha da Graph → o aviso da tela.
 *
 * A mensagem da plataforma costuma NOMEAR a permissão que falta ("requires the
 * 'pages_read_engagement' permission"); quando nomeia, a tela cita ESSA, e não a
 * padrão da leitura — o operador precisa saber qual marcar no token, não adivinhar.
 *
 * Nunca lança: erro desconhecido vira `indisponivel`, que a tela narra como
 * "tente de novo", sem culpar o token.
 */
export function avisoDeFalhaDaGraph(entrada: {
  status: number;
  codigo: number | null;
  mensagem: string;
  onde: OndeFalhou;
}): AvisoOrganico {
  const { status, codigo, mensagem, onde } = entrada;
  if (codigo !== null && CODIGOS_DE_TOKEN.has(codigo)) return { tipo: "token", onde };
  if (codigo !== null && CODIGOS_DE_COTA.has(codigo)) return { tipo: "limite", onde };
  if (ehCodigoDePermissao(codigo, mensagem)) {
    const citada = PERMISSAO_CITADA.exec(mensagem)?.[1] as PermissaoOrganica | undefined;
    return { tipo: "permissao", onde, permissao: citada ?? PERMISSAO_PADRAO_DA_LEITURA[onde] };
  }
  if (codigo === null && (status === 401 || status === 403)) return { tipo: "token", onde };
  return { tipo: "indisponivel", onde };
}

// ─────────────────────────────────────────────────────────────────────────────
// O formato do fio (Zod)
// ─────────────────────────────────────────────────────────────────────────────

const numeroOpcional = z.number().finite().optional();

const ContaIgCruaSchema = z.object({
  id: z.string(),
  username: z.string().optional(),
  name: z.string().optional(),
  followers_count: numeroOpcional,
  media_count: numeroOpcional,
  profile_picture_url: z.string().optional(),
});

export const PaginaCruaSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  access_token: z.string().optional(),
  followers_count: numeroOpcional,
  fan_count: numeroOpcional,
  picture: z.object({ data: z.object({ url: z.string().optional() }).optional() }).optional(),
  instagram_business_account: ContaIgCruaSchema.optional(),
});
export type PaginaCrua = z.infer<typeof PaginaCruaSchema>;

export const ListaDePaginasSchema = z.object({ data: z.array(PaginaCruaSchema).default([]) });

/** Uma série da Graph: `values` (período diário) ou `total_value` (métrica agregada). */
const SerieCruaSchema = z.object({
  name: z.string(),
  values: z.array(z.object({ value: z.unknown() })).optional(),
  total_value: z.object({ value: z.unknown() }).optional(),
});
export const InsightsCrusSchema = z.object({ data: z.array(SerieCruaSchema).default([]) });
export type InsightsCrus = z.infer<typeof InsightsCrusSchema>;

export const MidiasIgCrusSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        caption: z.string().optional(),
        media_type: z.string().optional(),
        media_product_type: z.string().optional(),
        permalink: z.string().optional(),
        thumbnail_url: z.string().optional(),
        media_url: z.string().optional(),
        timestamp: z.string().optional(),
        like_count: numeroOpcional,
        comments_count: numeroOpcional,
      }),
    )
    .default([]),
});
export type MidiaIgCrua = z.infer<typeof MidiasIgCrusSchema>["data"][number];

const ContagemSchema = z.object({ summary: z.object({ total_count: numeroOpcional }).optional() });

export const PostsFbCrusSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        message: z.string().optional(),
        created_time: z.string().optional(),
        permalink_url: z.string().optional(),
        full_picture: z.string().optional(),
        reactions: ContagemSchema.optional(),
        comments: ContagemSchema.optional(),
        shares: z.object({ count: numeroOpcional }).optional(),
        // Plano B das reações (0.4.6): a estatística do próprio post, que só pede
        // `read_insights`. Vem como mapa por tipo ({ like: 3, love: 1 }).
        insights: z
          .object({
            data: z
              .array(
                z.object({
                  name: z.string(),
                  values: z.array(z.object({ value: z.unknown() })).default([]),
                }),
              )
              .default([]),
          })
          .optional(),
      }),
    )
    .default([]),
});
export type PostFbCru = z.infer<typeof PostsFbCrusSchema>["data"][number];

// ─────────────────────────────────────────────────────────────────────────────
// O que a tela recebe
// ─────────────────────────────────────────────────────────────────────────────

export interface ContaIgOrganica {
  id: string;
  usuario: string | null;
  nome: string | null;
  seguidores: number | null;
  foto: string | null;
}

export interface PaginaOrganica {
  id: string;
  nome: string;
  seguidores: number | null;
  foto: string | null;
  instagram: ContaIgOrganica | null;
}

export interface PublicacaoOrganica {
  id: string;
  rede: "instagram" | "facebook";
  titulo: string | null;
  /** `IMAGE`, `VIDEO`, `CAROUSEL_ALBUM`, `REELS`… como veio; a tela decide o rótulo. */
  tipo: string | null;
  publicadoEm: string | null;
  miniatura: string | null;
  link: string | null;
  alcance: number | null;
  curtidas: number | null;
  comentarios: number | null;
  salvos: number | null;
  compartilhamentos: number | null;
  /** Soma do que se sabe: curtidas + comentários + salvos + compartilhamentos. */
  interacoes: number;
}

export interface MetricasDoPeriodo {
  alcance: number | null;
  visualizacoes: number | null;
  interacoes: number | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Normalização
// ─────────────────────────────────────────────────────────────────────────────

function comoNumero(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

/**
 * Soma uma série da Graph.
 *
 * `total_value` (métrica agregada do Instagram) vale por si; `values` (série
 * diária) soma os dias. Entrada sem número nenhum devolve `null` — NÃO zero:
 * "a plataforma não mediu" e "mediu e deu zero" são coisas diferentes.
 */
export function somarSerie(insights: InsightsCrus, nome: string): number | null {
  const serie = insights.data.find((s) => s.name === nome);
  if (!serie) return null;
  const total = comoNumero(serie.total_value?.value);
  if (total !== null) return total;
  const dias = (serie.values ?? []).map((v) => comoNumero(v.value)).filter((n): n is number => n !== null);
  if (dias.length === 0) return null;
  return dias.reduce((a, b) => a + b, 0);
}

/** Soma parcelas ignorando as ausentes; todas ausentes → `null`. */
export function somarAusentes(parcelas: ReadonlyArray<number | null>): number | null {
  const presentes = parcelas.filter((n): n is number => n !== null);
  if (presentes.length === 0) return null;
  return presentes.reduce((a, b) => a + b, 0);
}

/**
 * As Páginas e as contas de Instagram que o token alcança — SEM o token da Página.
 *
 * Seguidores: `followers_count` (o número que a plataforma mostra hoje) com
 * `fan_count` (curtidas da Página) só como último recurso.
 */
export function normalizarPaginas(bruto: PaginaCrua[]): PaginaOrganica[] {
  return bruto.map((p) => {
    const ig = p.instagram_business_account;
    return {
      id: p.id,
      nome: p.name ?? p.id,
      seguidores: p.followers_count ?? p.fan_count ?? null,
      foto: p.picture?.data?.url ?? null,
      instagram: ig
        ? {
            id: ig.id,
            usuario: ig.username ?? null,
            nome: ig.name ?? null,
            seguidores: ig.followers_count ?? null,
            foto: ig.profile_picture_url ?? null,
          }
        : null,
    };
  });
}

const TAMANHO_DO_TITULO = 140;

function resumo(texto: string | undefined): string | null {
  const limpo = texto?.replace(/\s+/g, " ").trim();
  if (!limpo) return null;
  return limpo.length > TAMANHO_DO_TITULO ? `${limpo.slice(0, TAMANHO_DO_TITULO - 1)}…` : limpo;
}

/** O que a Graph devolve para UMA mídia do Instagram: as séries `reach`, `saved`, `shares`. */
export interface InsightsDaMidia {
  alcance: number | null;
  salvos: number | null;
  compartilhamentos: number | null;
}

export function insightsDaMidia(insights: InsightsCrus): InsightsDaMidia {
  return {
    alcance: somarSerie(insights, "reach"),
    salvos: somarSerie(insights, "saved"),
    compartilhamentos: somarSerie(insights, "shares"),
  };
}

/**
 * As melhores publicações do Instagram, por interações (curtidas + comentários +
 * salvos + compartilhamentos). O que não tem insight entra com o que a mídia
 * mesma informa (curtidas e comentários) — a publicação não some da lista porque
 * uma leitura falhou, e `alcance`/`salvos` ficam `null`, não zero.
 */
export function melhoresDoInstagram(
  midias: MidiaIgCrua[],
  insights: ReadonlyMap<string, InsightsDaMidia>,
  limite: number,
): PublicacaoOrganica[] {
  return midias
    .map((m): PublicacaoOrganica => {
      const i = insights.get(m.id);
      const curtidas = m.like_count ?? null;
      const comentarios = m.comments_count ?? null;
      const salvos = i?.salvos ?? null;
      const compartilhamentos = i?.compartilhamentos ?? null;
      return {
        id: m.id,
        rede: "instagram",
        titulo: resumo(m.caption),
        tipo: m.media_product_type === "REELS" ? "REELS" : (m.media_type ?? null),
        publicadoEm: m.timestamp ?? null,
        // Vídeo traz a miniatura em `thumbnail_url`; imagem e carrossel, em `media_url`.
        miniatura: m.thumbnail_url ?? m.media_url ?? null,
        link: m.permalink ?? null,
        alcance: i?.alcance ?? null,
        curtidas,
        comentarios,
        salvos,
        compartilhamentos,
        interacoes: somarAusentes([curtidas, comentarios, salvos, compartilhamentos]) ?? 0,
      };
    })
    .sort((a, b) => b.interacoes - a.interacoes)
    .slice(0, limite);
}

/** As melhores publicações da Página do Facebook, por reações + comentários + compartilhamentos. */
/**
 * Soma as reações do post pela estatística `post_reactions_by_type_total`
 * ({ like: 3, love: 1 } → 4). `null` quando a estatística não veio — a tela
 * mostra "—", nunca um zero inventado.
 */
export function reacoesDasEstatisticas(p: PostFbCru): number | null {
  const metrica = p.insights?.data.find((m) => m.name === "post_reactions_by_type_total");
  const valor = metrica?.values[0]?.value;
  if (valor === undefined || valor === null) return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor !== "object") return null;
  let total = 0;
  for (const n of Object.values(valor as Record<string, unknown>)) {
    if (typeof n === "number" && Number.isFinite(n)) total += n;
  }
  return total;
}

export function melhoresDoFacebook(posts: PostFbCru[], limite: number): PublicacaoOrganica[] {
  return posts
    .map((p): PublicacaoOrganica => {
      const curtidas = p.reactions?.summary?.total_count ?? reacoesDasEstatisticas(p);
      const comentarios = p.comments?.summary?.total_count ?? null;
      const compartilhamentos = p.shares?.count ?? 0;
      return {
        id: p.id,
        rede: "facebook",
        titulo: resumo(p.message),
        tipo: null,
        publicadoEm: p.created_time ?? null,
        miniatura: p.full_picture ?? null,
        link: p.permalink_url ?? null,
        alcance: null,
        curtidas,
        comentarios,
        salvos: null,
        compartilhamentos,
        interacoes: somarAusentes([curtidas, comentarios, compartilhamentos]) ?? 0,
      };
    })
    .sort((a, b) => b.interacoes - a.interacoes)
    .slice(0, limite);
}

// ─────────────────────────────────────────────────────────────────────────────
// Período
// ─────────────────────────────────────────────────────────────────────────────

export const PERIODOS_ORGANICOS = [7, 28, 90] as const;
export type PeriodoOrganico = (typeof PERIODOS_ORGANICOS)[number];

const DIA_EM_SEGUNDOS = 86_400;
/** O Instagram recusa janela de insights maior que 30 dias numa chamada. */
export const JANELA_MAXIMA_DO_INSTAGRAM_EM_DIAS = 30;

export interface JanelaDeLeitura {
  /** Unix, em segundos, inclusive. */
  desde: number;
  /** Unix, em segundos, exclusivo — o início de HOJE (UTC): o dia corrente está incompleto. */
  ate: number;
}

/** Os últimos `dias` dias FECHADOS, terminando ontem (UTC). */
export function janelaDoPeriodo(dias: number, agora: Date): JanelaDeLeitura {
  const inicioDeHoje = Math.floor(agora.getTime() / 1000 / DIA_EM_SEGUNDOS) * DIA_EM_SEGUNDOS;
  return { desde: inicioDeHoje - dias * DIA_EM_SEGUNDOS, ate: inicioDeHoje };
}

/** A janela em fatias de até `maximoEmDias`, em ordem. Cobre a janela inteira, sem sobrepor. */
export function fatiarJanela(janela: JanelaDeLeitura, maximoEmDias: number): JanelaDeLeitura[] {
  const passo = maximoEmDias * DIA_EM_SEGUNDOS;
  const fatias: JanelaDeLeitura[] = [];
  for (let desde = janela.desde; desde < janela.ate; desde += passo) {
    fatias.push({ desde, ate: Math.min(desde + passo, janela.ate) });
  }
  return fatias;
}

/** `AAAA-MM-DD` em UTC, para mostrar o período na tela. */
export function comoDataIso(segundos: number): string {
  return new Date(segundos * 1000).toISOString().slice(0, 10);
}
