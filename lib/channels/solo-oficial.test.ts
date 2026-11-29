import { afterEach, describe, expect, it, vi } from "vitest";

import { somenteApiOficial } from "./solo-oficial";

const CHAVE = "HYPECORE_PERMITIR_CANAIS_NAO_OFICIAIS";

describe("somenteApiOficial — HYPECORE conecta WhatsApp só pela API oficial", () => {
  const original = process.env[CHAVE];
  afterEach(() => {
    if (original === undefined) delete process.env[CHAVE];
    else process.env[CHAVE] = original;
  });

  it("sem a variável, a instalação é somente oficial", () => {
    delete process.env[CHAVE];
    expect(somenteApiOficial()).toBe(true);
  });

  it("qualquer valor que não seja `true` mantém somente oficial", () => {
    for (const v of ["", "1", "yes", "TRUE", "false"]) {
      process.env[CHAVE] = v;
      expect(somenteApiOficial()).toBe(true);
    }
  });

  it("só `true` religa os canais não oficiais", () => {
    process.env[CHAVE] = "true";
    expect(somenteApiOficial()).toBe(false);
    process.env[CHAVE] = "  true ";
    expect(somenteApiOficial()).toBe(false);
  });
});

describe("a trava na conexão por QR", () => {
  const original = process.env[CHAVE];
  afterEach(() => {
    if (original === undefined) delete process.env[CHAVE];
    else process.env[CHAVE] = original;
  });

  it("recusa com 403 ANTES de tocar no banco", async () => {
    delete process.env[CHAVE];
    const { connectWahaChannel, ChannelConnectionError } = await import("./connect-waha");
    const rpc = vi.fn();
    const db = { rpc } as never;
    const erro = await connectWahaChannel(db, db, {} as never, {
      organizationId: "00000000-0000-4000-8000-000000000001",
      idempotencyKey: "00000000-0000-4000-8000-000000000002",
      actorUserId: "00000000-0000-4000-8000-000000000003",
    } as never).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ChannelConnectionError);
    expect((erro as InstanceType<typeof ChannelConnectionError>).code).toBe("canal_nao_oficial_desativado");
    expect((erro as InstanceType<typeof ChannelConnectionError>).status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
  });
});
