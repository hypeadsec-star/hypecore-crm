import { describe, expect, it } from "vitest";

import { corpoDoProvedor, regraDeComentarioSchema } from "./comentarios";

const CONTA = "66b2e19d8c3f5a7e9d0b1c2d";

describe("comentários automáticos — regra da tela → corpo do provedor", () => {
  it("Instagram: DM obrigatório, respostas públicas viram reply + variações, botão só com https", () => {
    const regra = regraDeComentarioSchema.parse({
      nome: "Precio",
      conta_id: CONTA,
      rede: "instagram",
      palavras: ["precio", "info"],
      mensagem_dm: "¡Hola {{first_name}}! Te paso la info.",
      respostas_publicas: ["Te escribí por DM 😉", "Revisa tus mensajes ✨"],
      botao: { titulo: "Ver planes", url: "https://agenciahypecore.com" },
    });
    const corpo = corpoDoProvedor(regra, "perfil");
    expect(corpo).toMatchObject({
      profileId: "perfil",
      accountId: CONTA,
      keywords: ["precio", "info"],
      matchMode: "word",
      typoTolerance: true,
      dmMessage: "¡Hola {{first_name}}! Te paso la info.",
      commentReply: "Te escribí por DM 😉",
      commentReplyVariations: ["Revisa tus mensajes ✨"],
      buttons: [{ type: "url", title: "Ver planes", url: "https://agenciahypecore.com" }],
      isActive: false,
    });
    expect(corpo).not.toHaveProperty("platformPostId");
  });

  it("nasce desligada quando a tela não diz nada", () => {
    const r = regraDeComentarioSchema.parse({
      nome: "x", conta_id: CONTA, rede: "facebook", palavras: ["a"], mensagem_dm: "hola",
    });
    expect(r.ativa).toBe(false);
  });

  it("Instagram sem DM é recusado; TikTok sem resposta pública é recusado", () => {
    expect(
      regraDeComentarioSchema.safeParse({ nome: "x", conta_id: CONTA, rede: "instagram", palavras: ["a"] }).success,
    ).toBe(false);
    expect(
      regraDeComentarioSchema.safeParse({ nome: "x", conta_id: CONTA, rede: "tiktok", palavras: ["a"] }).success,
    ).toBe(false);
  });

  it("TikTok não leva DM nem botão ao provedor", () => {
    const regra = regraDeComentarioSchema.parse({
      nome: "x", conta_id: CONTA, rede: "tiktok", palavras: ["a"],
      mensagem_dm: "ignorado", respostas_publicas: ["¡Gracias!"],
      botao: { titulo: "Ver", url: "https://a.com" },
    });
    const corpo = corpoDoProvedor(regra, "p");
    expect(corpo).not.toHaveProperty("dmMessage");
    expect(corpo).not.toHaveProperty("buttons");
    expect(corpo.commentReply).toBe("¡Gracias!");
  });

  it("botão com http é recusado", () => {
    expect(
      regraDeComentarioSchema.safeParse({
        nome: "x", conta_id: CONTA, rede: "instagram", palavras: ["a"], mensagem_dm: "hola",
        botao: { titulo: "Ver", url: "http://a.com" },
      }).success,
    ).toBe(false);
  });
});
