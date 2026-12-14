/**
 * O TÍTULO DA ABA SEGUE O IDIOMA DE QUEM ABRE A TELA.
 *
 * As telas declaravam `export const metadata = { title: "Início" }` — um objeto fixo, montado no build, que não sabe
 * o idioma de ninguém. Com a organização em espanhol, o corpo saía em espanhol e a aba seguia em português. Este
 * arquivo vigia as duas pontas: nenhuma tela de produto volta ao título fixo, e todo título declarado pelo helper tem
 * espanhol no dicionário.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { DICIONARIO } from "@/lib/i18n/dicionario";

import { arquivosDeCodigo, caminhoRelativo } from "./helpers/varrer-codigo";

const m = vi.hoisted(() => ({
  user: null as null | { idioma: string },
  falha: false,
  acceptLanguage: null as string | null,
}));

vi.mock("@/lib/auth/server", () => ({
  loadAuthUser: async () => {
    if (m.falha) throw new Error("leitura falhou");
    return m.user;
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(m.acceptLanguage ? { "accept-language": m.acceptLanguage } : {}),
}));

const RAIZ = join(__dirname, "..", "..");

/** As vitrines internas (noindex, sem porta na navegação) — as mesmas de `i18n-espanhol-cobre-a-tela`. */
const FORA_DO_PRODUTO = ["app/design/", "app/vitrine-agenda/"];

const telas = arquivosDeCodigo(["app"])
  .map((abs) => ({ abs, rel: caminhoRelativo(abs) }))
  .filter(({ rel }) => /\/(page|layout)\.tsx$/.test(rel))
  .filter(({ rel }) => !FORA_DO_PRODUTO.some((prefixo) => rel.startsWith(prefixo)));

describe("título da aba no idioma", () => {
  beforeEach(() => {
    m.user = null;
    m.falha = false;
    m.acceptLanguage = null;
  });

  it("nenhuma tela de produto declara título fixo em `export const metadata`", () => {
    const fixos = telas
      .filter(({ abs }) => /export const metadata\b[^;]*\btitle\s*:/s.test(readFileSync(abs, "utf8")))
      .map(({ rel }) => rel);
    expect(fixos, "use `export const generateMetadata = () => tituloDaTela((t) => t(\"…\"))`").toEqual([]);
  });

  it("todo título passado a `tituloDaTela` tem espanhol no dicionário", () => {
    const semEspanhol: string[] = [];
    let total = 0;
    for (const { abs, rel } of telas) {
      const src = readFileSync(abs, "utf8");
      for (const achado of src.matchAll(/tituloDaTela\(\(t\) => t\(("(?:[^"\\]|\\.)*")\)\)/g)) {
        total += 1;
        const titulo = JSON.parse(achado[1]!) as string;
        if (!DICIONARIO[titulo]?.es) semEspanhol.push(`${rel}: ${titulo}`);
      }
    }
    expect(total, "guarda de vacuidade: o padrão do helper sumiu das telas?").toBeGreaterThan(50);
    expect(semEspanhol).toEqual([]);
  });

  it("com sessão, usa o idioma resolvido da pessoa/organização", async () => {
    m.user = { idioma: "es" };
    const { tituloDaTela } = await import("@/lib/i18n/titulo-da-tela");
    expect((await tituloDaTela((t) => t("Início"))).title).toBe("Inicio");
  });

  it("sem sessão, segue o navegador do visitante", async () => {
    m.acceptLanguage = "es-CO,es;q=0.9";
    const { tituloDaTela } = await import("@/lib/i18n/titulo-da-tela");
    expect((await tituloDaTela((t) => t("Termos de Uso"))).title).toBe(DICIONARIO["Termos de Uso"]!.es);
  });

  it("leitura da sessão falhando não derruba o título", async () => {
    m.falha = true;
    const { tituloDaTela } = await import("@/lib/i18n/titulo-da-tela");
    // A interface é só em espanhol: nem a sessão ilegível devolve português.
    expect((await tituloDaTela((t) => t("Equipe"))).title).toBe("Equipo");
  });

  it("o layout raiz não afirma país na descrição e traduz o título padrão", () => {
    const layout = readFileSync(join(RAIZ, "app/layout.tsx"), "utf8");
    expect(layout).not.toMatch(/brasileir/);
    expect(layout).toContain('t("atendimento e vendas por WhatsApp com agentes de IA")');
    expect(DICIONARIO["atendimento e vendas por WhatsApp com agentes de IA"]?.es).toBeTruthy();
  });
});
