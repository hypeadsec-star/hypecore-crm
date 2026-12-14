import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  PAIS_DINAMICOS,
  SLUGS_ES_PARA_PT,
  SLUGS_PT_PARA_ES,
  caminhoParaEs,
  caminhoParaPt,
  decidirPonteDeSlugs,
  hrefEs,
  hrefParaEs,
  hrefParaPt,
  urlsEmEspanholLigado,
  type EntradaDaPonte,
} from "./slugs-es";

const RAIZ = join(__dirname, "..", "..", "app");

function pastas(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
}

/** Todos os nomes de pasta estáticos sob app/app e app/admin (sem grupos nem [param]). */
function segmentosEmDisco(): Set<string> {
  const nomes = new Set<string>();
  const andar = (dir: string) => {
    for (const nome of pastas(dir)) {
      if (!nome.startsWith("[") && !nome.startsWith("(")) nomes.add(nome);
      andar(join(dir, nome));
    }
  };
  andar(join(RAIZ, "app"));
  andar(join(RAIZ, "admin"));
  return nomes;
}

/** `chave` -> pastas estáticas filhas, para toda pasta com filho `[param]`. */
function paisDinamicosEmDisco(): Record<string, string[]> {
  const saida: Record<string, string[]> = {};
  const andar = (dir: string, chave: string) => {
    const filhas = pastas(dir);
    if (filhas.some((n) => n.startsWith("["))) {
      saida[chave] = filhas.filter((n) => n in SLUGS_PT_PARA_ES);
    }
    for (const nome of filhas) {
      if (nome.startsWith("[")) andar(join(dir, nome), `${chave}/*`);
      else if (nome.startsWith("(")) andar(join(dir, nome), chave);
      else andar(join(dir, nome), `${chave}/${nome}`);
    }
  };
  andar(join(RAIZ, "app"), "app");
  andar(join(RAIZ, "admin"), "admin");
  return saida;
}

describe("mapa de slugs pt <-> es", () => {
  it("é bijetivo", () => {
    const es = Object.values(SLUGS_PT_PARA_ES);
    expect(new Set(es).size).toBe(es.length);
    expect(Object.keys(SLUGS_ES_PARA_PT)).toHaveLength(es.length);
    for (const [pt, e] of Object.entries(SLUGS_PT_PARA_ES)) expect(SLUGS_ES_PARA_PT[e]).toBe(pt);
  });

  it("português e espanhol são disjuntos (garantia de que o redirect não faz loop)", () => {
    for (const es of Object.values(SLUGS_PT_PARA_ES)) expect(es in SLUGS_PT_PARA_ES).toBe(false);
  });

  it("todo segmento pt mapeado existe como pasta em app/", () => {
    const disco = segmentosEmDisco();
    for (const pt of Object.keys(SLUGS_PT_PARA_ES)) expect(disco.has(pt), pt).toBe(true);
  });

  it("nenhum segmento es colide com pasta existente", () => {
    const disco = segmentosEmDisco();
    for (const es of Object.values(SLUGS_PT_PARA_ES)) expect(disco.has(es), es).toBe(false);
  });

  it("PAIS_DINAMICOS espelha o disco", () => {
    expect(PAIS_DINAMICOS).toEqual(paisDinamicosEmDisco());
  });
});

describe("tradução de caminhos", () => {
  it("traduz os segmentos portugueses e preserva os neutros", () => {
    expect(caminhoParaEs("/app/settings/atualizacao")).toBe("/app/settings/actualizacion");
    expect(caminhoParaEs("/app/operacao/relatorios")).toBe("/app/operacion/reportes");
    expect(caminhoParaEs("/app/inbox")).toBe("/app/inbox");
    expect(caminhoParaEs("/admin/cobranca")).toBe("/admin/cobros");
  });

  it("volta ao interno e é idempotente nos dois sentidos", () => {
    expect(caminhoParaPt("/app/settings/actualizacion")).toBe("/app/settings/atualizacao");
    expect(caminhoParaPt("/app/settings/atualizacao")).toBe("/app/settings/atualizacao");
    expect(caminhoParaEs("/app/settings/actualizacion")).toBe("/app/settings/actualizacion");
  });

  it("ida e volta de toda rota mapeada", () => {
    for (const [pt, es] of Object.entries(SLUGS_PT_PARA_ES)) {
      expect(caminhoParaPt(caminhoParaEs(`/app/${pt}`))).toBe(`/app/${pt}`);
      expect(caminhoParaEs(`/app/${pt}`)).toBe(`/app/${es}`);
    }
  });

  it("não traduz valores dinâmicos, mas traduz irmãos estáticos e filhos de valores", () => {
    expect(caminhoParaEs("/app/m/vendas")).toBe("/app/m/vendas");
    expect(caminhoParaPt("/app/m/ventas")).toBe("/app/m/ventas");
    expect(caminhoParaEs("/app/proposals/novo")).toBe("/app/proposals/nuevo");
    expect(caminhoParaPt("/app/proposals/nuevo")).toBe("/app/proposals/novo");
    expect(caminhoParaEs("/app/proposals/abc-123")).toBe("/app/proposals/abc-123");
    expect(caminhoParaEs("/app/operacao/relatorios/2026-01-02")).toBe(
      "/app/operacion/reportes/2026-01-02",
    );
    expect(caminhoParaEs("/app/settings/tenant/proposals/modelos/marca")).toBe(
      "/app/settings/tenant/proposals/modelos/marca",
    );
    expect(caminhoParaEs("/app/ai/atendimento/atendimento")).toBe("/app/ai/atencion/atendimento");
  });

  it("só toca /app e /admin", () => {
    expect(caminhoParaEs("/api/v1/atualizacao")).toBe("/api/v1/atualizacao");
    expect(caminhoParaEs("/appx/atualizacao")).toBe("/appx/atualizacao");
    expect(caminhoParaEs("/login/continuar")).toBe("/login/continuar");
  });

  it("preserva query e hash em href", () => {
    expect(hrefParaEs("/app/vendas?x=atualizacao#a")).toBe("/app/ventas?x=atualizacao#a");
    expect(hrefParaPt("/app/ventas?x=1")).toBe("/app/vendas?x=1");
    expect(hrefParaEs("https://exemplo.com/app/vendas")).toBe("https://exemplo.com/app/vendas");
  });

  it("hrefEs só traduz com interface em espanhol", () => {
    expect(hrefEs("/app/vendas", "es")).toBe("/app/ventas");
    expect(hrefEs("/app/vendas", "pt-BR")).toBe("/app/vendas");
    expect(hrefEs("/app/vendas", undefined)).toBe("/app/vendas");
  });
});

describe("urlsEmEspanholLigado", () => {
  it("padrão ligado; false/0 desligam", () => {
    expect(urlsEmEspanholLigado(undefined)).toBe(true);
    expect(urlsEmEspanholLigado("")).toBe(true);
    expect(urlsEmEspanholLigado("true")).toBe(true);
    expect(urlsEmEspanholLigado("false")).toBe(false);
    expect(urlsEmEspanholLigado("0")).toBe(false);
  });
});

function entrada(p: Partial<EntradaDaPonte> & { cabecalhos?: Record<string, string> }): EntradaDaPonte {
  const cab = { accept: "text/html,application/xhtml+xml", ...(p.cabecalhos ?? {}) };
  return {
    metodo: "GET",
    pathname: "/app/inbox",
    temRsc: false,
    redirecionar: true,
    cabecalho: (n) => (cab as Record<string, string>)[n] ?? null,
    ...p,
  };
}

describe("decidirPonteDeSlugs", () => {
  it("caminho espanhol vira rewrite para o interno", () => {
    expect(decidirPonteDeSlugs(entrada({ pathname: "/app/settings/actualizacion" }))).toEqual({
      tipo: "reescrever",
      interno: "/app/settings/atualizacao",
    });
  });

  it("navegação de documento por caminho português redireciona para o público", () => {
    expect(decidirPonteDeSlugs(entrada({ pathname: "/app/settings/atualizacao" }))).toEqual({
      tipo: "redirecionar",
      publico: "/app/settings/actualizacion",
    });
  });

  it("misto vira o público inteiro", () => {
    expect(decidirPonteDeSlugs(entrada({ pathname: "/app/operacion/relatorios" }))).toEqual({
      tipo: "redirecionar",
      publico: "/app/operacion/reportes",
    });
  });

  it("não redireciona POST, RSC, prefetch, Server Action, _rsc nem não-HTML: só passa", () => {
    const pt = "/app/settings/atualizacao";
    expect(decidirPonteDeSlugs(entrada({ pathname: pt, metodo: "POST" }))).toEqual({ tipo: "nada" });
    expect(decidirPonteDeSlugs(entrada({ pathname: pt, cabecalhos: { rsc: "1" } }))).toEqual({ tipo: "nada" });
    expect(
      decidirPonteDeSlugs(entrada({ pathname: pt, cabecalhos: { "next-router-prefetch": "1" } })),
    ).toEqual({ tipo: "nada" });
    expect(
      decidirPonteDeSlugs(entrada({ pathname: pt, cabecalhos: { "next-action": "abc" } })),
    ).toEqual({ tipo: "nada" });
    expect(decidirPonteDeSlugs(entrada({ pathname: pt, temRsc: true }))).toEqual({ tipo: "nada" });
    expect(
      decidirPonteDeSlugs(entrada({ pathname: pt, cabecalhos: { accept: "application/json" } })),
    ).toEqual({ tipo: "nada" });
  });

  it("pedido de dados em caminho espanhol segue como rewrite (nunca redirect)", () => {
    expect(
      decidirPonteDeSlugs(
        entrada({ pathname: "/app/vendas".replace("vendas", "ventas"), cabecalhos: { rsc: "1" }, metodo: "GET" }),
      ),
    ).toEqual({ tipo: "reescrever", interno: "/app/vendas" });
    expect(
      decidirPonteDeSlugs(entrada({ pathname: "/app/ventas", metodo: "POST" })),
    ).toEqual({ tipo: "reescrever", interno: "/app/vendas" });
  });

  it("redirect desligado: português passa, espanhol ainda reescreve", () => {
    expect(
      decidirPonteDeSlugs(entrada({ pathname: "/app/vendas", redirecionar: false })),
    ).toEqual({ tipo: "nada" });
    expect(
      decidirPonteDeSlugs(entrada({ pathname: "/app/ventas", redirecionar: false })),
    ).toEqual({ tipo: "reescrever", interno: "/app/vendas" });
  });

  it("nunca mexe em /api, /_next e fora de /app e /admin", () => {
    for (const p of ["/api/v1/vendas", "/_next/data/x/atualizacao", "/login", "/"]) {
      expect(decidirPonteDeSlugs(entrada({ pathname: p }))).toEqual({ tipo: "nada" });
    }
  });

  it("sem loop: o destino de um redirect nunca redireciona de novo", () => {
    for (const pt of Object.keys(SLUGS_PT_PARA_ES)) {
      const d = decidirPonteDeSlugs(entrada({ pathname: `/app/${pt}` }));
      expect(d.tipo).toBe("redirecionar");
      if (d.tipo !== "redirecionar") continue;
      const seguinte = decidirPonteDeSlugs(entrada({ pathname: d.publico }));
      expect(seguinte.tipo).toBe("reescrever");
      if (seguinte.tipo === "reescrever") expect(seguinte.interno).toBe(`/app/${pt}`);
    }
  });

  it("caminho já neutro não faz nada", () => {
    expect(decidirPonteDeSlugs(entrada({ pathname: "/app/settings/security" }))).toEqual({ tipo: "nada" });
  });
});
