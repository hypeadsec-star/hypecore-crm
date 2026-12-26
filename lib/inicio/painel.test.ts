import { describe, expect, it } from "vitest";

import { contarEsperando, contarPorCanal } from "./painel";

describe("Para hoy — chats esperando", () => {
  it("conta só onde a última mensagem é do cliente, e acha a espera mais antiga", () => {
    const r = contarEsperando([
      { last_inbound_at: "2026-11-29T10:00:00Z", last_outbound_at: "2026-11-29T09:00:00Z", awaiting_since: "2026-11-29T09:30:00Z" },
      { last_inbound_at: "2026-11-29T11:00:00Z", last_outbound_at: null },
      { last_inbound_at: "2026-11-29T08:00:00Z", last_outbound_at: "2026-11-29T08:05:00Z" },
      { last_inbound_at: null, last_outbound_at: null },
    ]);
    expect(r).toEqual({ quantidade: 2, maisAntiga: "2026-11-29T09:30:00Z" });
  });
});

describe("contarPorCanal", () => {
  it("cuenta cada canal, atienda una persona o la IA, de mayor a menor", () => {
    expect(contarPorCanal([{ channel: "whatsapp" }, { channel: "webchat" }, { channel: "webchat" }])).toEqual([
      { canal: "webchat", quantidade: 2 },
      { canal: "whatsapp", quantidade: 1 },
    ]);
  });
});
