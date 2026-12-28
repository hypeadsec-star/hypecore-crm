import { describe, expect, it, vi } from "vitest";

import { ENTIDADE_ESPERADA_POR_GATILHO } from "@/lib/schemas/webhooks";

import { publicarDocumentoEnviado } from "./evento-de-documento-enviado";

const envio = {
  organizationId: "o",
  messageId: "m",
  conversationId: "v",
  contactId: "c",
  type: "document",
  status: "sent",
  sentVia: "external_device",
  requestId: "r",
};

describe("publicarDocumentoEnviado", () => {
  it("o documento emite o gatilho que o motor escuta, com o contato no payload", async () => {
    const rpc = vi.fn(async () => ({ error: null }));
    expect(await publicarDocumentoEnviado({ rpc } as never, envio)).toBe(true);
    const args = (rpc.mock.calls[0] as unknown[])[1] as Record<string, unknown>;
    expect(ENTIDADE_ESPERADA_POR_GATILHO).toHaveProperty(
      [args.p_event_type as string],
      args.p_entity_kind,
    );
    expect(args).toMatchObject({
      p_organization_id: "o",
      p_payload: { contact_id: "c", conversation_id: "v" },
      p_metadata: { request_id: "r" },
    });
  });

  it.each([{ type: "audio" }, { type: "text" }, { status: "failed" }, { contactId: null }])(
    "não emite com %j",
    async (mudanca) => {
      const rpc = vi.fn();
      expect(await publicarDocumentoEnviado({ rpc } as never, { ...envio, ...mudanca })).toBe(
        false,
      );
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  it("falha do banco não sobe", async () => {
    const rpc = vi.fn(async () => {
      throw new Error("fora");
    });
    expect(await publicarDocumentoEnviado({ rpc } as never, envio)).toBe(false);
  });
});
