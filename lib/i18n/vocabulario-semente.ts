/**
 * O VOCABULÁRIO QUE O PRODUTO SEMEIA NO BANCO, NO IDIOMA DA ORGANIZAÇÃO.
 *
 * Tradução de tela não alcança linha gravada: as etiquetas oficiais de conversa
 * (`organizations.settings.canonical_conversation_tags`, semeadas pela migration
 * 0033) saíam em português mesmo numa organização em espanhol, e as categorias
 * de perda de fábrica (`CATEGORIAS_DE_PERDA`) apareciam cruas nos filtros e no
 * relatório de Perdas.
 *
 * Este arquivo é a ÚNICA fonte desses pares no TypeScript. O espelho SQL está na
 * migration 9515 (e no apêndice do `baseline.sql`), que só troca valor IDÊNTICO
 * à semente portuguesa em organização `es` — o que alguém digitou não casa.
 * `tests/unit/vocabulario-semente.test.ts` vigia que as duas listas andem juntas.
 *
 * Só `es` tem lista própria. Qualquer outro idioma (pt-BR, en…) recebe a semente
 * portuguesa, EXATAMENTE como antes.
 */
import type { Idioma } from "./idiomas";

/** A semente portuguesa da migration 0033, na ordem em que ela grava. */
export const ETIQUETAS_DE_CONVERSA_PT = [
  "dúvida",
  "reclamação",
  "troca",
  "devolução",
  "elogio",
  "orçamento",
  "pós-venda",
  "urgente",
] as const;

/** O par, posição a posição, de `ETIQUETAS_DE_CONVERSA_PT`. */
export const ETIQUETAS_DE_CONVERSA_ES = [
  "duda",
  "reclamo",
  "cambio",
  "devolución",
  "elogio",
  "cotización",
  "posventa",
  "urgente",
] as const;

/** As categorias de perda de fábrica (`CATEGORIAS_DE_PERDA`) em espanhol. */
export const CATEGORIAS_DE_PERDA_ES: Readonly<Record<string, string>> = {
  Cliente: "Cliente",
  Concorrência: "Competencia",
  Mérito: "Mérito",
  Nós: "Nosotros",
  Ausência: "Ausencia",
};

/** `es`, `es-MX`, `es_AR`… — a mesma régua do SQL (`locale like 'es%'`). */
export function ehEspanhol(idioma: string | null | undefined): boolean {
  return /^es([-_]|$)/i.test((idioma ?? "").trim());
}

/** A lista de etiquetas oficiais de conversa que uma organização nova recebe. */
export function etiquetasDeConversaDaSemente(idioma: Idioma | string | null | undefined): string[] {
  return [...(ehEspanhol(idioma) ? ETIQUETAS_DE_CONVERSA_ES : ETIQUETAS_DE_CONVERSA_PT)];
}

/**
 * A categoria de perda como a pessoa a lê. Só as cinco de fábrica são
 * traduzidas; a que a organização cadastrou é dado e sai como está.
 */
export function categoriaDePerdaNoIdioma(
  categoria: string,
  idioma: Idioma | string | null | undefined,
): string {
  if (!ehEspanhol(idioma)) return categoria;
  return Object.prototype.hasOwnProperty.call(CATEGORIAS_DE_PERDA_ES, categoria)
    ? (CATEGORIAS_DE_PERDA_ES[categoria] as string)
    : categoria;
}
