import { beforeEach, describe, expect, it, vi } from "vitest";

const { socialRequest, red } = vi.hoisted(() => ({ socialRequest: vi.fn(), red: { actual: "tiktok" } }));

vi.mock("./client", () => ({ socialRequest }));
vi.mock("../zernio/credentials", () => ({
  zernioBaseUrl: () => "https://proveedor.test/api",
  zernioCredsForAccountId: async () => ({ apiKey: "k", accountId: "c1" }),
}));
vi.mock("@/lib/supabase/admin", () => {
  const consulta: Record<string, unknown> = {
    maybeSingle: async () => ({ data: { metadata: { social_platform: red.actual } } }),
  };
  for (const m of ["select", "eq", "is"]) consulta[m] = () => consulta;
  return { createAdminClient: () => ({ from: () => consulta }) };
});

import { socialAdapter } from "./adapter";

const envio = (kind: string, media: unknown, body?: string) =>
  socialAdapter.send({
    organizationId: "org",
    sessionRef: "c1",
    providerConversationId: "conv",
    kind,
    media,
    body,
  } as unknown as Parameters<typeof socialAdapter.send>[0]);

const cuerpos = () => socialRequest.mock.calls.map((c) => c[2]);

describe("envío por TikTok", () => {
  beforeEach(() => {
    socialRequest.mockReset().mockResolvedValue({ data: { messageId: "m1" } });
    red.actual = "tiktok";
  });

  it("la imagen y su texto salen en dos mensajes", async () => {
    await envio("image", { url: "https://x.test/a.jpg", caption: "Mira esto" });
    expect(cuerpos()).toEqual([
      { accountId: "c1", attachmentUrl: "https://x.test/a.jpg", attachmentType: "image" },
      { accountId: "c1", message: "Mira esto" },
    ]);
  });

  it("si el texto aparte falla, el envío no se da por perdido: la imagen ya salió", async () => {
    socialRequest.mockResolvedValueOnce({ data: { messageId: "m1" } }).mockRejectedValueOnce(new Error("429"));
    await expect(envio("image", { url: "https://x.test/a.jpg", caption: "Mira" })).resolves.toBeTruthy();
  });

  it("audio y video se rechazan antes de llamar al proveedor", async () => {
    await expect(envio("audio", { url: "https://x.test/a.ogg" })).rejects.toThrow("O TikTok só aceita texto ou imagem");
    expect(socialRequest).not.toHaveBeenCalled();
  });

  it("en Instagram la imagen sigue llevando el texto en el mismo mensaje", async () => {
    red.actual = "instagram";
    await envio("image", { url: "https://x.test/a.jpg", caption: "Hola" });
    expect(cuerpos()).toEqual([
      { accountId: "c1", attachmentUrl: "https://x.test/a.jpg", attachmentType: "image", message: "Hola" },
    ]);
  });
});
