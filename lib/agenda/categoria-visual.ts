/**
 * A CATEGORIA VISUAL de um item da agenda — o que decide cor e ícone.
 *
 * Função pura: recebe o título (e, para evento do Google, o `colorId`) e devolve
 * uma de cinco categorias. Quem desenha traduz a categoria em token de cor e
 * ícone (`components/agenda/GradeDaAgenda.tsx`); aqui não há DOM nem cor.
 *
 * ─── A ordem das regras é a prioridade ───────────────────────────────────────
 * "Urgente" ganha de tudo ("Reunión urgente Wayu" é urgente); depois publicação,
 * reunião e entrega. Sem palavra reconhecida, vale a cor que a pessoa escolheu
 * no Google (`colorId`) — a palavra no título é intenção mais explícita que a
 * cor, então vem primeiro. Nada reconhecido: `padrao`.
 *
 * ─── Vocabulário: espanhol e português ───────────────────────────────────────
 * A agência escreve em espanhol; o produto nasceu em português. Comparação sem
 * acento e sem caixa, por PALAVRA INTEIRA (ou prefixo de palavra, onde a flexão
 * importa: "publicaciones", "reuniones"), para "post" não casar "postergar".
 */

export const CATEGORIAS_VISUAIS = ["urgente", "publicacao", "reuniao", "entrega", "padrao"] as const;
export type CategoriaVisual = (typeof CATEGORIAS_VISUAIS)[number];

/** Minúsculas, sem acento. `"Publicación"` → `"publicacion"`. */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/**
 * Cada regra: palavras que casam como PREFIXO de uma palavra do título
 * (`prefixos`: "reunion" casa "reuniones") e palavras CURTAS que só casam
 * inteiras, com `s` opcional (`exatas`: "post" casa "post" e "posts", mas não
 * "postergar" nem "posterior").
 */
const REGRAS: ReadonlyArray<{
  categoria: Exclude<CategoriaVisual, "padrao">;
  prefixos: readonly string[];
  exatas: readonly string[];
}> = [
  { categoria: "urgente", prefixos: ["urgente", "urgent", "urgencia"], exatas: ["asap"] },
  {
    categoria: "publicacao",
    prefixos: ["publicacion", "publicac", "publicar", "carrusel", "carrossel", "historia", "contenido", "conteudo", "tiktok"],
    exatas: ["post", "reel", "story", "stories", "feed", "publica"],
  },
  {
    categoria: "reuniao",
    prefixos: ["reunion", "reuniao", "llamada", "ligacao", "diagnostico", "videollamada", "entrevista", "consulta"],
    exatas: ["call", "meet", "zoom", "cita"],
  },
  {
    categoria: "entrega",
    prefixos: ["entrega", "entregable", "entregar", "propuesta", "proposta", "vencimiento", "vencimento", "plazo", "prazo"],
    exatas: ["deadline", "vence", "cierre"],
  },
];

/** `!!` é o grito universal de urgência — não é palavra, então tem regra própria. */
const GRITO = /!!/;

/**
 * Paleta de eventos do Google (`colorId`, 1–11), no que importa aqui:
 * 11 Tomato → urgente; 10 Basil e 2 Sage → publicação; 5 Banana e 6 Tangerine → entrega.
 * Outras cores não carregam sentido para a agência: `padrao`.
 */
const POR_COR_DO_GOOGLE: Readonly<Record<string, CategoriaVisual>> = {
  "11": "urgente",
  "10": "publicacao",
  "2": "publicacao",
  "5": "entrega",
  "6": "entrega",
};

export function categoriaDoTitulo(titulo: string | null | undefined): CategoriaVisual {
  const bruto = (titulo ?? "").trim();
  if (!bruto) return "padrao";
  if (GRITO.test(bruto)) return "urgente";
  const palavras = normalizar(bruto).split(/[^a-z0-9]+/).filter(Boolean);
  for (const { categoria, prefixos, exatas } of REGRAS) {
    const casa = (p: string) =>
      prefixos.some((prefixo) => p.startsWith(prefixo)) ||
      exatas.some((e) => p === e || p === `${e}s`);
    if (palavras.some(casa)) return categoria;
  }
  return "padrao";
}

/**
 * A categoria de um item. `corDoGoogle` só entra quando o título não disse nada.
 * Título "Ocupado" (o rótulo de quem não optou) cai em `padrao` por não ter
 * palavra reconhecida — e sem `colorId`, porque a cor também só é guardada com opt-in.
 */
export function categoriaVisual(
  titulo: string | null | undefined,
  corDoGoogle?: string | null,
): CategoriaVisual {
  const porTitulo = categoriaDoTitulo(titulo);
  if (porTitulo !== "padrao") return porTitulo;
  const cor = (corDoGoogle ?? "").trim();
  return POR_COR_DO_GOOGLE[cor] ?? "padrao";
}
