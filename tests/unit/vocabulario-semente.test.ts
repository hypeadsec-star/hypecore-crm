import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  CATEGORIAS_DE_PERDA_ES,
  ETIQUETAS_DE_CONVERSA_ES,
  ETIQUETAS_DE_CONVERSA_PT,
  categoriaDePerdaNoIdioma,
  ehEspanhol,
  etiquetasDeConversaDaSemente,
} from "@/lib/i18n/vocabulario-semente";
import { CATEGORIAS_DE_PERDA } from "@/lib/schemas/leads";

const raiz = process.cwd();

function migration9516(): string {
  const dir = join(raiz, "supabase", "migrations");
  const nome = readdirSync(dir).find((f) => /_9516_vocabulario_semeado_no_idioma_da_organizacao\.sql$/.test(f));
  if (!nome) throw new Error("migration 9516 não encontrada");
  return readFileSync(join(dir, nome), "utf8");
}

/** Os pares ('pt', 'es') do `values` da migration, sem repetir os do segundo UPDATE. */
function paresDoSql(sql: string): Array<[string, string]> {
  const primeiro = sql.split("-- As conversas que já usam a semente.")[0] as string;
  return [...primeiro.matchAll(/\('([^']+)',\s+'([^']+)'\)/g)].map((m) => [m[1] as string, m[2] as string]);
}

describe("vocabulário semeado no idioma da organização", () => {
  it("es nasce em espanhol e qualquer outro idioma segue com a semente portuguesa", () => {
    expect(etiquetasDeConversaDaSemente("es")).toEqual([...ETIQUETAS_DE_CONVERSA_ES]);
    expect(etiquetasDeConversaDaSemente("es-MX")).toEqual([...ETIQUETAS_DE_CONVERSA_ES]);
    expect(etiquetasDeConversaDaSemente("pt-BR")).toEqual([...ETIQUETAS_DE_CONVERSA_PT]);
    expect(etiquetasDeConversaDaSemente("en")).toEqual([...ETIQUETAS_DE_CONVERSA_PT]);
    expect(etiquetasDeConversaDaSemente(null)).toEqual([...ETIQUETAS_DE_CONVERSA_PT]);
  });

  it("devolve cópia: mexer no resultado não estraga a constante", () => {
    etiquetasDeConversaDaSemente("es").push("lixo");
    expect(etiquetasDeConversaDaSemente("es")).toHaveLength(ETIQUETAS_DE_CONVERSA_ES.length);
  });

  it("as listas andam par a par, sem repetição", () => {
    expect(ETIQUETAS_DE_CONVERSA_ES).toHaveLength(ETIQUETAS_DE_CONVERSA_PT.length);
    expect(new Set(ETIQUETAS_DE_CONVERSA_ES).size).toBe(ETIQUETAS_DE_CONVERSA_ES.length);
  });

  it("ehEspanhol reconhece es, es-XX e es_XX, e só eles", () => {
    for (const ok of ["es", "es-MX", "es_AR", "ES", " es "]) expect(ehEspanhol(ok)).toBe(true);
    for (const no of ["pt-BR", "en", "esperanto", "", null, undefined]) expect(ehEspanhol(no)).toBe(false);
  });

  it("categoria de perda: só as de fábrica são traduzidas, e só em es", () => {
    expect(categoriaDePerdaNoIdioma("Concorrência", "es")).toBe("Competencia");
    expect(categoriaDePerdaNoIdioma("Nós", "es")).toBe("Nosotros");
    expect(categoriaDePerdaNoIdioma("Ausência", "es")).toBe("Ausencia");
    expect(categoriaDePerdaNoIdioma("Risco", "es")).toBe("Risco");
    expect(categoriaDePerdaNoIdioma("constructor", "es")).toBe("constructor");
    expect(categoriaDePerdaNoIdioma("Concorrência", "pt-BR")).toBe("Concorrência");
    expect(categoriaDePerdaNoIdioma("Concorrência", "en")).toBe("Concorrência");
  });

  it("toda categoria de fábrica tem tradução", () => {
    for (const categoria of CATEGORIAS_DE_PERDA) expect(CATEGORIAS_DE_PERDA_ES).toHaveProperty(categoria);
  });

  it("a migration 9516 usa os MESMOS pares do TypeScript", () => {
    const pares = paresDoSql(migration9516());
    const esperado = ETIQUETAS_DE_CONVERSA_PT.map((pt, i) => [pt, ETIQUETAS_DE_CONVERSA_ES[i]]);
    expect(pares).toEqual(esperado);
  });

  it("o baseline espelha o corpo da migration 9516", () => {
    const sql = migration9516();
    // sonda-do-baseline: primeira-de-proposito — o alvo é o corpo da MIGRATION (`sql`), e o cabeçalho dela começa na primeira marca.
    const corpo = sql.slice(sql.indexOf("-- HYPECORE:"));
    const baseline = readFileSync(join(raiz, "supabase", "baseline.sql"), "utf8");
    expect(baseline).toContain("(migration 9516)");
    // `toContain` e não `endsWith`: o apêndice da 9516 deixou de ser o último quando
    // a 9517 entrou (migration posterior vai depois, como manda a doutrina).
    expect(baseline).toContain(corpo);
  });

  it("a migration só toca locale es e não usa transação", () => {
    const sql = migration9516();
    expect(sql).toMatch(/^-- manifest: /);
    expect(sql).not.toMatch(/^\s*(begin|commit)\s*;/im);
    expect(sql.match(/o\.locale like 'es%'/g)).toHaveLength(2);
  });
});
