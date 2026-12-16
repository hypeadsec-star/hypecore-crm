/**
 * HYPECORE 0.4.6 — /api/v1/channels/social/comentarios
 *
 * GET  → as regras de comentário automático do perfil social da organização.
 * POST → `{ action: "create" | "update" | "toggle" | "delete", ... }`.
 *
 * As regras moram no provedor (ver `lib/channels/social/comentarios.ts`). A
 * organização sai da sessão (`requireRole`), a chave e o perfil saem da linha
 * dela em `channel_integrations`, nunca do corpo. Toda regra tocada por id é
 * conferida contra a lista do PERFIL desta organização antes do efeito; a conta
 * de uma regra nova é conferida contra as contas do perfil e contra a rede.
 *
 * Nova regra nasce DESLIGADA por padrão: quem administra liga depois de revisar
 * (a mesma lógica do modo de prova dos canais). Audita criar, alterar, ligar e apagar.
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { checkRateLimit } from "@/lib/ai/dispatcher/rate-limit";
import { fail, ok } from "@/lib/api/wrappers";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/require-role";
import { mfaEmDivida } from "@/lib/auth/server";
import { listSocialAccounts, SocialError } from "@/lib/channels/social/client";
import {
  apagarAutomacao,
  atualizarAutomacao,
  automacaoDoPerfil,
  criarAutomacao,
  ligarAutomacao,
  listarAutomacoes,
  REDES_COM_COMENTARIO,
  regraDeComentarioSchema,
} from "@/lib/channels/social/comentarios";
import { readSocialIntegration } from "@/lib/channels/social/store";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
const ID = z.string().regex(/^[A-Za-z0-9_-]{6,64}$/);

const entradaSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), regra: regraDeComentarioSchema }).strict(),
  z.object({ action: z.literal("update"), id: ID, regra: regraDeComentarioSchema }).strict(),
  z.object({ action: z.literal("toggle"), id: ID, ativa: z.boolean() }).strict(),
  z.object({ action: z.literal("delete"), id: ID }).strict(),
]);

function falha(error: unknown, requestId: string) {
  return fail(
    "social_unavailable",
    error instanceof SocialError
      ? error.message
      : "Não foi possível concluir a operação nas redes sociais. Tente novamente.",
    error instanceof SocialError ? error.status : 502,
    { requestId, headers },
  );
}

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireRole("admin", { requestId, resource: "social_connections" });
  if (!auth.ok) return auth.response;
  try {
    const db = createAdminClient();
    const config = await readSocialIntegration(db, auth.org.orgId);
    if (!config) return ok({ configured: false, accounts: [], automations: [] }, { requestId, headers });
    const [contas, automacoes] = await Promise.all([
      listSocialAccounts(config.key, config.profileId),
      listarAutomacoes(config.key, config.profileId),
    ]);
    return ok(
      {
        configured: true,
        accounts: contas
          .filter((c) => (REDES_COM_COMENTARIO as readonly string[]).includes(c.platform))
          .map((c) => ({ id: c._id, platform: c.platform, username: c.username ?? c.displayName ?? c._id })),
        automations: automacoes,
      },
      { requestId, headers },
    );
  } catch (error) {
    return falha(error, requestId);
  }
}

export async function POST(req: Request) {
  const requestId = randomUUID();
  const support = await requireSupportWrite();
  if (support) return support;
  const auth = await requireRole("admin", { requestId, resource: "social_connections" });
  if (!auth.ok) return auth.response;
  if (await mfaEmDivida())
    return fail("mfa_required", "Confirme a verificação em duas etapas.", 403, { requestId, headers });
  const parsed = entradaSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail("validation_error", "Confira os dados da regra.", 400, {
      requestId,
      headers,
      details: parsed.error.issues.map((i) => ({ path: i.path.join("."), code: i.message })),
    });
  const limite = await checkRateLimit(`social-comentarios:${auth.org.orgId}`, 30, 60);
  if (!limite.allowed)
    return fail("rate_limited", "Aguarde um minuto antes de tentar novamente.", 429, {
      requestId,
      headers: { ...headers, "Retry-After": "60" },
    });
  const body = parsed.data;
  try {
    const db = createAdminClient();
    const config = await readSocialIntegration(db, auth.org.orgId);
    if (!config) throw new SocialError("Configure a integração primeiro.", 422);

    if (body.action !== "create") {
      const existente = await automacaoDoPerfil(config.key, config.profileId, body.id);
      if (!existente) throw new SocialError("Regra não encontrada neste perfil.", 404);
    }
    if (body.action === "create" || body.action === "update") {
      const contas = await listSocialAccounts(config.key, config.profileId);
      const conta = contas.find((c) => c._id === body.regra.conta_id);
      if (!conta || conta.platform !== body.regra.rede)
        throw new SocialError("Conta não encontrada neste perfil.", 422);
    }

    let resultado: unknown = null;
    if (body.action === "create") {
      resultado = await criarAutomacao(config.key, config.profileId, body.regra);
    } else if (body.action === "update") {
      await atualizarAutomacao(config.key, config.profileId, body.id, body.regra);
    } else if (body.action === "toggle") {
      await ligarAutomacao(config.key, body.id, body.ativa);
    } else {
      await apagarAutomacao(config.key, body.id);
    }

    void audit({
      action:
        body.action === "delete"
          ? "channel.social_comment_automation_deleted"
          : "channel.social_comment_automation_saved",
      organizationId: auth.org.orgId,
      actorUserId: auth.user.id,
      resourceType: "social_connections",
      requestId,
      // Ponteiros e forma, nunca o texto das mensagens.
      metadata: {
        operation: body.action,
        ...(body.action === "create" || body.action === "update"
          ? {
              account_id: body.regra.conta_id,
              rede: body.regra.rede,
              palavras: body.regra.palavras.length,
              ativa: body.regra.ativa,
            }
          : {}),
        ...(body.action !== "create" ? { automation_id: body.id } : {}),
        ...(body.action === "toggle" ? { ativa: body.ativa } : {}),
      },
    });
    return ok(resultado ?? { ok: true }, { requestId, headers });
  } catch (error) {
    return falha(error, requestId);
  }
}
