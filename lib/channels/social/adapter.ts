import { MAX_MEDIA_BYTES, MediaTooLargeError } from "@/lib/messaging/media/types";
import { z } from "zod";
import { assertSafeOutboundUrl } from "@/lib/automation/outbound-url";
import { assertDestinoResolvidoSeguro } from "@/lib/automation/outbound-ip";
import { zernioBaseUrl } from "../zernio/credentials";
import { createAdminClient } from "@/lib/supabase/admin";
import { zernioAdapter } from "../adapters/zernio";
import { zernioCredsForAccountId } from "../zernio/credentials";
import { socialMessageId, SOCIAL_PROVIDER } from "./catalog";
import { socialRequest } from "./client";
import { FalhaDeEnvioDoCanal } from "../falha-de-envio";
import type { ChannelAdapter } from "../types";
import { logger } from "@/lib/logger";

/** La red de esta cuenta (`metadata.social_platform`), o null si no se pudo leer. */
async function redDeLaSesion(organizationId: string, accountId: string): Promise<string | null> {
  // Saber la red solo afina el envío: si la lectura falla, se envía como en las
  // demás redes en vez de tumbar el mensaje.
  try {
    const { data } = await createAdminClient()
      .from("channel_sessions")
      .select("metadata")
      .eq("organization_id", organizationId)
      .eq("provider", SOCIAL_PROVIDER)
      .eq("zernio_account_id", accountId)
      .is("archived_at", null)
      .maybeSingle();
    const red = (data?.metadata as Record<string, unknown> | null)?.social_platform;
    return typeof red === "string" ? red : null;
  } catch {
    logger.warn("social: no se pudo leer la red de la cuenta", { organization_id: organizationId });
    return null;
  }
}

export const socialAdapter: ChannelAdapter = {
  ...zernioAdapter,
  provider: SOCIAL_PROVIDER,
  // Recipient routing is exclusively the stored providerConversationId, never a phone.
  resolveRecipient: (input) => (input.isGroup ? null : "provider-thread"),
  templates: undefined,
  // A ponte de conversão do espalhamento acima é de WhatsApp
  // (`/v1/whatsapp/conversions`). Herdada, ela fazia a escolha do canal da venda
  // parar numa conversa de Instagram/Facebook e pular a de WhatsApp que tem ponte.
  reportConversion: undefined,
  async checkHealth(input) {
    const db = createAdminClient();
    const { data } = await db
      .from("channel_sessions")
      .select("metadata")
      .eq("organization_id", input.organizationId)
      .eq("provider", SOCIAL_PROVIDER)
      .eq("zernio_account_id", input.sessionRef)
      .is("archived_at", null)
      .maybeSingle();
    if (!(data?.metadata as Record<string, unknown>)?.social_webhook_id)
      return { reachable: true, status: "FAILED", detail: "recebimento_nao_configurado" };
    const creds = await zernioCredsForAccountId(db, {
      organizationId: input.organizationId,
      accountId: input.sessionRef,
    });
    if (!creds) return { reachable: true, status: "FAILED", detail: "credencial_indisponivel" };
    try {
      const result = z
        .object({ status: z.string() })
        .parse(
          await socialRequest(
            creds.apiKey,
            `accounts/${encodeURIComponent(input.sessionRef)}/health`,
          ),
        );
      return result.status === "healthy"
        ? { reachable: true, status: "WORKING", detail: null }
        : { reachable: true, status: "FAILED", detail: "conta_requer_atencao" };
    } catch {
      return { reachable: false, status: null, detail: "provedor_indisponivel" };
    }
  },
  async fetchInboundMedia(input) {
    const url = new URL(input.url);
    assertSafeOutboundUrl(url.toString());
    await assertDestinoResolvidoSeguro(url.hostname);
    const creds = await zernioCredsForAccountId(createAdminClient(), {
      organizationId: input.organizationId,
      accountId: input.sessionRef,
    });
    if (!creds) throw new Error("Credencial indisponível para baixar a mídia.");
    // Only the provider's own media endpoint receives its API key, never a CDN or redirect.
    const providerMedia =
      url.origin === new URL(zernioBaseUrl()).origin && url.pathname.startsWith("/api/v1/");
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
      headers: providerMedia ? { Authorization: `Bearer ${creds.apiKey}` } : {},
    });
    if (!response.ok) throw new Error(`Falha ao baixar mídia (HTTP ${response.status}).`);
    if (Number(response.headers.get("content-length") ?? 0) > MAX_MEDIA_BYTES) {
      await response.body?.cancel();
      throw new MediaTooLargeError();
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = response.body?.getReader();
    if (!reader) throw new Error("A mídia retornou um corpo vazio.");
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_MEDIA_BYTES) {
          await reader.cancel();
          throw new MediaTooLargeError();
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const buffer = Buffer.concat(chunks);
    return {
      buffer,
      mime:
        response.headers.get("content-type")?.split(";")[0] ??
        input.hintMime ??
        "application/octet-stream",
    };
  },
  async sendTemplate() {
    throw new Error("Esta rede não usa modelos de WhatsApp.");
  },
  async send(envelope) {
    // As recusas abaixo são DEFINITIVAS para esta mensagem (`../falha-de-envio.ts`):
    // re-tentar o turno só repetiria o mesmo balão vermelho. A recusa HTTP do
    // provedor chega classificada pelo `upstreamStatus` de `socialRequest`.
    if (!envelope.providerConversationId)
      throw new FalhaDeEnvioDoCanal("Aguarde uma mensagem do cliente para responder nesta rede.", "permanente");
    if (!["text", "image", "video", "audio"].includes(envelope.kind))
      throw new FalhaDeEnvioDoCanal("Este tipo de mensagem ainda não é suportado nesta rede.", "permanente");
    const creds = await zernioCredsForAccountId(createAdminClient(), {
      organizationId: envelope.organizationId,
      accountId: envelope.sessionRef,
    });
    if (!creds) throw new FalhaDeEnvioDoCanal("Reconecte esta conta em Redes sociais.", "permanente");
    const rota = `inbox/conversations/${encodeURIComponent(envelope.providerConversationId)}/messages`;
    // TikTok recibe texto O una imagen, nunca los dos en el mismo mensaje, y nada
    // de audio ni video. Solo se pregunta por la red cuando hay adjunto: el texto
    // simple es igual en todas.
    const tiktok =
      envelope.media != null &&
      (await redDeLaSesion(envelope.organizationId, envelope.sessionRef)) === "tiktok";
    if (tiktok && envelope.kind !== "image")
      throw new FalhaDeEnvioDoCanal("O TikTok só aceita texto ou imagem nas mensagens.", "permanente");
    await envelope.beforeSend?.();
    const leyendaAparte = tiktok ? envelope.media?.caption?.trim() : undefined;
    const result = await socialRequest(creds.apiKey, rota, {
      accountId: creds.accountId,
      ...(envelope.media
        ? {
            attachmentUrl: envelope.media.url,
            attachmentType: envelope.kind,
            ...(envelope.media.caption && !leyendaAparte ? { message: envelope.media.caption } : {}),
          }
        : { message: envelope.body ?? "" }),
    });
    // La imagen ya salió: si la leyenda falla no se lanza, porque reintentar el
    // turno mandaría la imagen dos veces. Queda en el registro.
    if (leyendaAparte) {
      try {
        await socialRequest(creds.apiKey, rota, { accountId: creds.accountId, message: leyendaAparte });
      } catch (erro) {
        logger.warn("social: la leyenda de la imagen no salió", {
          organization_id: envelope.organizationId,
          erro: erro instanceof Error ? erro.message : String(erro),
        });
      }
    }
    const parsed = z.object({ data: z.object({ messageId: z.string().min(1) }) }).safeParse(result);
    // O provedor respondeu sem o id: a mensagem PODE ter saído. Re-tentar
    // arriscaria mandá-la duas vezes — e mandar duas vezes é pior que não
    // mandar. Fica permanente, e quem opera confere a conversa (a frase diz).
    if (!parsed.success)
      throw new FalhaDeEnvioDoCanal(
        "Envio sem confirmação do provedor. Confira a conversa antes de tentar novamente.",
        "permanente",
      );
    return { externalId: socialMessageId(creds.accountId, parsed.data.data.messageId) };
  },
};
