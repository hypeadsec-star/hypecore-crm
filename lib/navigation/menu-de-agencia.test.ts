import { describe, expect, it } from "vitest";

import { lerInterface, combinarInterfaces } from "./interface";
import { lugarEstaAtivo, menuDeAgencia, LUGARES_DA_AGENCIA } from "./menu-de-agencia";
import { NAV_DESTINATIONS } from "./registry";

const porHref = (h: string) => NAV_DESTINATIONS.find((d) => d.href === h)!;

describe("menu de agência (HYPECORE)", () => {
  it("só mostra o lugar cuja porta está visível, na ordem fixa", () => {
    const visiveis = new Set(["/app/inbox", "/app/inicio", "/app/contacts"]);
    const { lugares } = menuDeAgencia([], visiveis);
    expect(lugares.map((l) => l.href)).toEqual(["/app/inicio", "/app/inbox", "/app/contacts"]);
  });

  it("Campanhas aparece com Google mesmo sem Meta, e Assistente IA com qualquer tela de IA", () => {
    const { lugares } = menuDeAgencia([], new Set(["/app/ads/google", "/app/ai/followups"]));
    expect(lugares.map((l) => l.rotulo)).toEqual(["Campanhas", "Assistente IA"]);
  });

  it("toda porta do menu que nenhum lugar cobre vai para Mais", () => {
    const itens = ["/app/inbox", "/app/tasks", "/app/ai/agents"].map(porHref);
    const { mais } = menuDeAgencia(itens, new Set(["/app/inbox", "/app/tasks", "/app/ai/agents"]));
    expect(mais.map((d) => d.href)).toEqual(["/app/tasks"]);
  });

  it("marca o lugar atual também nas telas de dentro", () => {
    const chats = LUGARES_DA_AGENCIA.find((l) => l.href === "/app/inbox")!;
    expect(lugarEstaAtivo(chats, "/app/inbox/123")).toBe(true);
    expect(lugarEstaAtivo(chats, "/app/inboxes")).toBe(false);
  });

  it("a escolha é da EMPRESA: sobrevive à leitura e à combinação com o vínculo", () => {
    expect(lerInterface({ preset: "completa", menu: "agencia" }).settings.menu).toBe("agencia");
    expect(lerInterface({ preset: "completa", menu: "outro" }).settings.menu).toBeUndefined();
    expect(combinarInterfaces({ preset: "completa", menu: "agencia" }, { preset: "simplificada" }).menu).toBe("agencia");
    expect(combinarInterfaces({ preset: "completa" }, { preset: "completa", menu: "agencia" }).menu).toBeUndefined();
  });
});
