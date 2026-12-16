import { describe, expect, it } from "vitest";

import { NAV_CATALOG } from "./catalogo";
import { aplicarMenuPessoal, fundirOrdem, lerMenuPessoal, moverNaOrdem } from "./menu-pessoal";

const d = (href: string) => ({ href });
const grupos = [
  { id: "a", items: [d("/app/inicio"), d("/app/inbox"), d("/app/radar")] },
  { id: "b", items: [d("/app/crm"), d("/app/contacts")] },
];
const alcancaveis = [...grupos.flatMap((g) => g.items), d("/app/ads/google")];

describe("menu pessoal (0.4.7)", () => {
  it("todo href do catálogo passa pelo schema", () => {
    for (const n of NAV_CATALOG) {
      const r = lerMenuPessoal({ atalhos: [n.href] });
      expect(r.atalhos, n.href).toEqual([n.href]);
    }
  });

  it("sem preferência, o menu é o de sempre", () => {
    const r = aplicarMenuPessoal(grupos, alcancaveis, lerMenuPessoal(null));
    expect(r.atalhos).toEqual([]);
    expect(r.grupos).toEqual(grupos);
  });

  it("atalho pode ser tela fora da barra, desde que alcançável; sai do grupo de origem", () => {
    const r = aplicarMenuPessoal(grupos, alcancaveis, lerMenuPessoal({ atalhos: ["/app/ads/google", "/app/radar"] }));
    expect(r.atalhos.map((x) => x.href)).toEqual(["/app/ads/google", "/app/radar"]);
    expect(r.grupos[0]!.items.map((x) => x.href)).toEqual(["/app/inicio", "/app/inbox"]);
  });

  it("⭐ nunca mostra tela que a pessoa não alcança", () => {
    const r = aplicarMenuPessoal(grupos, alcancaveis, lerMenuPessoal({ atalhos: ["/app/settings/billing"] }));
    expect(r.atalhos).toEqual([]);
  });

  it("oculta e reordena dentro do grupo", () => {
    const r = aplicarMenuPessoal(
      grupos,
      alcancaveis,
      lerMenuPessoal({ ocultos: ["/app/inbox"], ordem: ["/app/radar", "/app/contacts"] }),
    );
    expect(r.grupos[0]!.items.map((x) => x.href)).toEqual(["/app/radar", "/app/inicio"]);
    expect(r.grupos[1]!.items.map((x) => x.href)).toEqual(["/app/contacts", "/app/crm"]);
  });

  it("lixo no banco vira menu de sempre, sem lançar", () => {
    expect(lerMenuPessoal({ atalhos: "x" })).toEqual({ atalhos: [], ocultos: [], ordem: [] });
    expect(lerMenuPessoal({ atalhos: ["javascript:alert(1)"] }).atalhos).toEqual([]);
  });

  it("mover e fundir ordem", () => {
    expect(moverNaOrdem(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(moverNaOrdem(["a", "b"], "a", -1)).toEqual(["a", "b"]);
    expect(fundirOrdem(["x", "a", "b"], ["b", "a"])).toEqual(["b", "a", "x"]);
  });
});
