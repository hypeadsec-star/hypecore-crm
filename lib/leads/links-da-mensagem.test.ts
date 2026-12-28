import { describe, expect, it, vi } from "vitest";

import { guardarLinksDaMensagem, linksDaMensagem } from "./links-da-mensagem";

describe("linksDaMensagem", () => {
  it("guarda o perfil sem o rastreio (o caso real do restaurante)", () => {
    expect(linksDaMensagem("https://www.instagram.com/fuegos.ec?cnvx=MWRt==")).toEqual({
      instagram: "https://www.instagram.com/fuegos.ec",
    });
  });

  it("reconhece rede sem https, várias numa mensagem e o usuário sozinho", () => {
    expect(
      linksDaMensagem("mira instagram.com/loja y https://www.tiktok.com/@loja/video/123."),
    ).toEqual({
      instagram: "https://instagram.com/loja",
      tiktok: "https://www.tiktok.com/@loja",
    });
    expect(linksDaMensagem("@fuegos.ec")).toEqual({
      instagram: "https://www.instagram.com/fuegos.ec",
    });
  });

  it("o site só entra pela raiz", () => {
    expect(linksDaMensagem("mi web es https://loja.com.ec")).toEqual({
      site: "https://loja.com.ec/",
    });
    expect(linksDaMensagem("https://diario.com/noticia/1")).toEqual({});
  });

  it.each([
    "Si pregunta y conecta",
    "https://www.instagram.com/reel/ABC/",
    "https://www.instagram.com/loja/reel/ABC/",
    "escríbeme a ana@gmail.com",
    "https://wa.me/593999",
    "mi hermano es @juan y tiene otro",
    "",
  ])("não inventa link em %j", (texto) => {
    expect(linksDaMensagem(texto)).toEqual({});
  });
});

describe("guardarLinksDaMensagem", () => {
  const alvo = { organizationId: "o", contactId: "c" };

  it("não toca no banco quando não há link, e grava só na organização certa", async () => {
    const query = vi.fn(async () => [{ id: "c" }]);
    expect(await guardarLinksDaMensagem({ query } as never, { ...alvo, texto: "hola" })).toBe(
      false,
    );
    expect(query).not.toHaveBeenCalled();
    expect(await guardarLinksDaMensagem({ query } as never, { ...alvo, texto: "@loja" })).toBe(
      true,
    );
    expect((query.mock.calls[0] as unknown[])[1]).toEqual([
      "o",
      "c",
      JSON.stringify({ link_instagram: "https://www.instagram.com/loja" }),
      ["link_instagram"],
    ]);
  });

  it("banco fora não derruba a entrada da mensagem", async () => {
    const query = vi.fn(async () => {
      throw new Error("fora");
    });
    expect(await guardarLinksDaMensagem({ query } as never, { ...alvo, texto: "@loja" })).toBe(
      false,
    );
  });
});
