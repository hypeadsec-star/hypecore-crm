import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { NAV_CATALOG } from "@/lib/navigation/catalogo";
import { destinosDaInterface, homeDaInterface } from "@/lib/navigation/interface";
import { sidebarGroups, hubSections, searchable } from "@/lib/navigation/registry";

/**
 * O menu não oferece porta cuja tela responderia 404.
 *
 * O filtro do menu (`permitidos()`) lê `modulo` do catálogo; a tela decide por conta
 * própria, com `if (!(await moduloLigado(..., "x"))) notFound()` no `layout.tsx` ou na
 * `page.tsx`. Se as duas lerem módulos diferentes, o menu mostra um link que dá
 * "Página não encontrada". Aqui a condição da TELA é lida do código e comparada com a
 * da PORTA: a regra mora num lugar só (a tela) e o catálogo é obrigado a concordar.
 */
const BASE = path.join(process.cwd(), "app");
const CONSTANTES: Record<string, string> = { MODULO_SERVICOS: "catalogo_servicos" };

function modulosQueATelaExige(href: string): string[] {
  const partes = href.replace(/^\//, "").split("/");
  const achados = new Set<string>();
  // A tela e cada layout/pai até `app/app`: o `notFound()` de um layout vale para os filhos.
  for (let n = partes.length; n >= 1; n--) {
    const dir = path.join(BASE, ...partes.slice(0, n));
    for (const arquivo of ["layout.tsx", "page.tsx"]) {
      const caminho = path.join(dir, arquivo);
      if (!fs.existsSync(caminho)) continue;
      const src = fs.readFileSync(caminho, "utf8");
      if (!/notFound\(\)/.test(src)) continue;
      for (const m of src.matchAll(
        /moduloLigado\(\s*[^,()]*(?:\([^)]*\))?[^,]*,\s*("?)([\w]+)\1/g,
      )) {
        achados.add(m[1] ? m[2]! : (CONSTANTES[m[2]!] ?? m[2]!));
      }
    }
  }
  return [...achados];
}

describe("porta do menu x condição da tela", () => {
  // `agenciaOnly` nunca entra em menu nem hub (`permitidos()` o exclui): o cartão em
  // Configurações é desenhado à mão e guardado por `agencias` + vínculo de agência.
  const portas = (
    NAV_CATALOG as readonly {
      href: string;
      modulo?: string;
      capacidade?: string;
      agenciaOnly?: boolean;
    }[]
  ).filter((d) => d.href.startsWith("/app/") && !d.agenciaOnly);

  it("a leitura da tela enxerga os módulos que o catálogo conhece (sanidade)", () => {
    expect(modulosQueATelaExige("/app/companies")).toContain("crm_b2b");
    expect(modulosQueATelaExige("/app/servicos")).toContain("catalogo_servicos");
  });

  it.each(portas.map((d) => [d.href, d] as const))(
    "%s declara o módulo que a tela exige",
    (href, d) => {
      const exigidos = modulosQueATelaExige(href);
      // A capacidade da empresa (`propostas`, `cadencias`) já exige o módulo de mesmo nome
      // (`MODULO_DA_CAPACIDADE`); ela só filtra se o desenho do menu receber a lista dela.
      for (const m of exigidos) {
        expect([d.modulo, d.capacidade], `${href} exige ${m} e o catálogo não o declara`).toContain(
          m,
        );
      }
    },
  );
});

describe("módulo desligado não vira porta em nenhum desenho do menu", () => {
  const COM_MODULO: readonly string[] = NAV_CATALOG.filter((d) => "modulo" in d && d.modulo).map(
    (d) => d.href,
  );

  it("sidebar, hubs e busca não trazem porta de módulo quando a lista de ligados é vazia", () => {
    const todas = [
      ...sidebarGroups(false, "admin", undefined, [], []).flatMap((g) => g.items),
      ...searchable(false, "admin", undefined, [], []),
      ...(["crm", "ia", "analise", "organizacao"] as const).flatMap((g) =>
        hubSections(g, false, "admin", undefined, [], []).flatMap((s) => s.items),
      ),
    ].map((d) => d.href);
    expect(todas.filter((h) => COM_MODULO.includes(h))).toEqual([]);
  });

  it("a porta de capacidade (Modelos de proposta) some do hub quando a capacidade não vem", () => {
    const hrefs = hubSections("organizacao", false, "admin", undefined, [], []).flatMap((s) =>
      s.items.map((d) => d.href),
    );
    expect(hrefs).not.toContain("/app/settings/tenant/proposals/modelos");
  });

  it("a entrada do sistema nunca é uma porta de módulo desligado", () => {
    const escolhida = { preset: "completa", inicio: "/app/companies" } as const;
    expect(homeDaInterface(escolhida, false, "admin", [], [])).not.toBe("/app/companies");
    expect(destinosDaInterface(escolhida, false, "admin", [], []).map((d) => d.href)).not.toContain(
      "/app/companies",
    );
    // Com o módulo ligado a escolha vale, como sempre valeu.
    expect(homeDaInterface(escolhida, false, "admin", ["crm_b2b"], [])).toBe("/app/companies");
  });
});
