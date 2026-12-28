/**
 * HYPECORE 0.5.1 — "mandamos um documento ao cliente" como gatilho de automação.
 *
 * Nasce dos dois lugares por onde um arquivo nosso sai: o CRM (`_handler` de
 * mensagens) e o WhatsApp do celular (`lib/waha/ingest.ts`). `message.sent` não
 * serve: é evento de registro, e passar a consumi-lo acordaria o motor em toda
 * mensagem que sai. Aqui só o documento emite.
 *
 * O `request_id` viaja no metadata: envio feito por uma regra (`rule:…`) é
 * reconhecido pelo motor e não dispara outra.
 *
 * NUNCA lança: o arquivo já saiu.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "@/lib/logger";
import type { GatilhoDeAutomacao } from "@/lib/schemas/webhooks";

export const EVENTO_DOCUMENTO_ENVIADO = "message.document_sent" satisfies GatilhoDeAutomacao;

export async function publicarDocumentoEnviado(
  admin: SupabaseClient,
  envio: {
    organizationId: string;
    messageId: string;
    conversationId: string;
    contactId: string | null;
    type: string;
    status: string;
    sentVia: string;
    requestId?: string;
  },
): Promise<boolean> {
  if (envio.type !== "document" || !envio.contactId || envio.status === "failed") return false;
  try {
    const { error } = await admin.rpc(
      "emit_event" as never,
      {
        p_event_type: EVENTO_DOCUMENTO_ENVIADO,
        p_entity_kind: "message",
        p_entity_id: envio.messageId,
        p_payload: {
          contact_id: envio.contactId,
          conversation_id: envio.conversationId,
          sent_via: envio.sentVia,
        },
        p_metadata: { request_id: envio.requestId ?? null },
        p_organization_id: envio.organizationId,
      } as never,
    );
    if (!error) return true;
    logger.warn("[documento-enviado] evento não publicado", {
      organization_id: envio.organizationId,
      message_id: envio.messageId,
      detail: error.message,
    });
  } catch (err) {
    logger.warn("[documento-enviado] falha ao publicar o evento", {
      organization_id: envio.organizationId,
      message_id: envio.messageId,
      detail: err instanceof Error ? err.message : String(err),
    });
  }
  return false;
}
