/**
 * URLs em espanhol sem renomear a árvore `app/`.
 *
 * O produto HYPECORE é vendido em espanhol, mas as pastas de `app/app/**` e
 * `app/admin/**` herdam o português do upstream (`/app/settings/atualizacao`).
 * Renomear a árvore quebraria o merge com o upstream, `lib/navigation/catalogo.ts`
 * e todo guarda que lê caminhos. Em vez disso há DUAS formas do mesmo caminho:
 *
 *   - INTERNA (pt): a que existe em disco, no catálogo, nos guardas, em
 *     `public-paths.ts`, no `x-pathname` e em `redirect()`/`router.push` de código;
 *   - PÚBLICA (es): a que a pessoa vê na barra de endereço.
 *
 * O `proxy.ts` faz a ponte: caminho em espanhol → `NextResponse.rewrite` para o
 * interno (a URL da barra não muda); navegação de DOCUMENTO por caminho em
 * português → redirect para a forma pública (favoritos antigos seguem valendo).
 * Tudo que a decisão precisa mora aqui, pura e sem import — o proxy roda no Edge.
 *
 * ─── Idioma ────────────────────────────────────────────────────────────────
 * O idioma da pessoa vive no banco (`organizations.locale`/preferência), e o
 * Edge não consulta banco; não há cookie de idioma. Por isso:
 *   - o REWRITE es → pt é SEMPRE aceito (inofensivo: palavra espanhola não é rota);
 *   - o REDIRECT pt → es liga por instalação: `URLS_EM_ESPANHOL` (padrão ligado
 *     neste fork; `false`/`0` desliga — instalação em português deve desligar);
 *   - os `href` renderizados saem em espanhol quando a interface da pessoa está
 *     em espanhol (`hrefEs(href, idioma)`, `useHrefEs()`).
 *
 * Segmentos dinâmicos (`[id]`, `[slug]`, `[modulo]`…) NUNCA são traduzidos: o
 * percurso sabe quais pastas têm filho dinâmico (`PAIS_DINAMICOS`, conferido contra
 * o disco por `slugs-es.test.ts`) e trata o segmento seguinte como valor.
 * Só `/app/**` e `/admin/**` entram; `/api`, `/_next` e o resto passam intactos.
 */

/** pt → es. Só segmentos que são de fato português e cuja forma espanhola difere. */
export const SLUGS_PT_PARA_ES = {
  atualizacao: "actualizacion",
  ajuda: "ayuda",
  analise: "analisis",
  aparencia: "apariencia",
  aplicativo: "aplicacion",
  atendimento: "atencion",
  automacoes: "automatizaciones",
  cadastro: "registro",
  cobranca: "cobros",
  configuracao: "configuracion",
  conversoes: "conversiones",
  extensoes: "extensiones",
  faturamento: "facturacion",
  "followup-por-etapa": "seguimiento-por-etapa",
  "integracao-dados": "integracion-de-datos",
  "links-de-contato": "enlaces-de-contacto",
  novo: "nuevo",
  operacao: "operacion",
  organizacoes: "organizaciones",
  ouvidoria: "quejas",
  painel: "panel",
  planos: "planes",
  relatorios: "reportes",
  servicos: "servicios",
  vendas: "ventas",
} as const satisfies Record<string, string>;

export const SLUGS_ES_PARA_PT: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(SLUGS_PT_PARA_ES).map(([pt, es]) => [es, pt]),
);

const PT_PARA_ES: Readonly<Record<string, string>> = SLUGS_PT_PARA_ES;

/**
 * Pastas (em português, `*` = valor dinâmico) que têm um filho `[param]`, e quais
 * irmãos ESTÁTICOS traduzidos convivem com ele (o Next prefere o estático:
 * `proposals/novo` vs `proposals/[id]`). Conferido contra o disco no teste.
 */
export const PAIS_DINAMICOS: Readonly<Record<string, readonly string[]>> = {
  "app/ai/agents": [],
  "app/ai/atendimento": [],
  "app/ai/followups": [],
  "app/ai/followups/enrollments": [],
  "app/ai/knowledge/sources": [],
  "app/ai/routers": [],
  "app/cadencias": [],
  "app/campaigns": [],
  "app/companies": [],
  "app/contacts": [],
  "app/extensions": [],
  "app/imports": [],
  "app/inbox": [],
  "app/integracao-dados": [],
  "app/leads": [],
  "app/lgpd/requests": [],
  "app/m": [],
  "app/operacao/relatorios": [],
  "app/ouvidoria": [],
  "app/people": [],
  "app/pipelines": [],
  "app/proposals": ["novo"],
  "app/settings/tenant/proposals/modelos": [],
  "app/webhooks/automacoes": [],
  "admin/audit": [],
  "admin/inbox": [],
  "admin/incidents": [],
  "admin/lgpd/requests": [],
  "admin/tenants": [],
  "admin/users": [],
};

const RAIZES = new Set(["app", "admin"]);

type Direcao = "para-es" | "para-pt";

function converterSegmentos(segmentos: string[], direcao: Direcao): string[] {
  const [raiz, ...resto] = segmentos;
  if (raiz === undefined || !RAIZES.has(raiz)) return segmentos;
  const tabela = direcao === "para-es" ? PT_PARA_ES : SLUGS_ES_PARA_PT;
  const saida: string[] = [raiz];
  // Chave em português com `*` no lugar dos valores — a mesma de PAIS_DINAMICOS.
  let chave = raiz;
  for (const seg of resto) {
    const estaticosDoPai = PAIS_DINAMICOS[chave];
    const emPt = direcao === "para-pt" ? (SLUGS_ES_PARA_PT[seg] ?? seg) : seg;
    if (estaticosDoPai && !estaticosDoPai.includes(emPt)) {
      // Valor dinâmico: fica como veio.
      saida.push(seg);
      chave += "/*";
      continue;
    }
    const traduzido = Object.prototype.hasOwnProperty.call(tabela, seg) ? tabela[seg] : seg;
    saida.push(traduzido ?? seg);
    chave += `/${emPt}`;
  }
  return saida;
}

function converterCaminho(caminho: string, direcao: Direcao): string {
  if (!caminho.startsWith("/app") && !caminho.startsWith("/admin")) return caminho;
  const partes = caminho.split("/");
  // partes[0] === "" (antes da primeira barra); preserva barra final.
  const segmentos = partes.slice(1);
  const convertidos = converterSegmentos(segmentos, direcao);
  return "/" + convertidos.join("/");
}

/** Caminho (sem query) → forma pública em espanhol. Idempotente. */
export function caminhoParaEs(caminho: string): string {
  return converterCaminho(caminho, "para-es");
}

/** Caminho (sem query) → forma interna em português. Idempotente. */
export function caminhoParaPt(caminho: string): string {
  return converterCaminho(caminho, "para-pt");
}

function separarSufixo(href: string): [string, string] {
  const i = href.search(/[?#]/);
  return i === -1 ? [href, ""] : [href.slice(0, i), href.slice(i)];
}

/** `href` interno (pt), com ou sem `?query#hash` → forma pública em espanhol. */
export function hrefParaEs(href: string): string {
  if (!href.startsWith("/")) return href;
  const [caminho, sufixo] = separarSufixo(href);
  return caminhoParaEs(caminho) + sufixo;
}

/** Inverso: o que a barra de endereço mostra → o caminho interno. */
export function hrefParaPt(href: string): string {
  if (!href.startsWith("/")) return href;
  const [caminho, sufixo] = separarSufixo(href);
  return caminhoParaPt(caminho) + sufixo;
}

/** Para uso em render: só traduz quando a interface está em espanhol. */
export function hrefEs(href: string, idioma: string | null | undefined): string {
  return idioma === "es" ? hrefParaEs(href) : href;
}

/** `URLS_EM_ESPANHOL` — padrão LIGADO; `false`/`0`/`off`/`no` desliga o redirect. */
export function urlsEmEspanholLigado(valor: string | undefined | null): boolean {
  if (valor == null) return true;
  return !/^(false|0|off|no|nao|não)$/i.test(valor.trim());
}

export type EntradaDaPonte = {
  metodo: string;
  pathname: string;
  /** Leitura de cabeçalho em minúsculas. */
  cabecalho: (nome: string) => string | null;
  /** Há `_rsc` na query (requisição de dados do cliente do Next). */
  temRsc: boolean;
  redirecionar: boolean;
};

export type DecisaoDaPonte =
  | { tipo: "nada" }
  | { tipo: "reescrever"; interno: string }
  | { tipo: "redirecionar"; publico: string };

/**
 * A decisão do proxy, pura.
 *
 * - `interno` = forma pt do caminho recebido; `publico` = forma es dele.
 * - Redireciona só navegação de DOCUMENTO (GET, `Accept: text/html`, sem
 *   `RSC`/`Next-Router-Prefetch`/`Next-Action`/`_rsc`) cujo caminho NÃO já é o
 *   público. Pedido de dados/prefetch/Server Action/API segue no caminho em que veio.
 * - Sem loop: depois do redirect o caminho É o público (`publico === pathname`),
 *   e a tradução é idempotente e as duas tabelas são disjuntas (teste).
 */
export function decidirPonteDeSlugs(e: EntradaDaPonte): DecisaoDaPonte {
  const { pathname } = e;
  if (!pathname.startsWith("/app") && !pathname.startsWith("/admin")) return { tipo: "nada" };
  const interno = caminhoParaPt(pathname);
  const publico = caminhoParaEs(interno);

  const ehDocumento =
    e.metodo === "GET" &&
    !e.temRsc &&
    !e.cabecalho("rsc") &&
    !e.cabecalho("next-router-prefetch") &&
    !e.cabecalho("next-action") &&
    (e.cabecalho("accept") ?? "").includes("text/html");

  if (e.redirecionar && ehDocumento && publico !== pathname) {
    return { tipo: "redirecionar", publico };
  }
  if (interno !== pathname) return { tipo: "reescrever", interno };
  return { tipo: "nada" };
}
