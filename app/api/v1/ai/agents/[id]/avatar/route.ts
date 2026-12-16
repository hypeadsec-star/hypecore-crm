/**
 * POST /api/v1/ai/agents/:id/avatar (admin) — HYPECORE 0.4.6
 *
 * Troca a foto do agente: `{ avatar: "<id da galeria>" | null }`. Só ids de
 * `lib/ai/agents/avatares.ts` passam (Zod + allowlist); o CHECK da coluna
 * (migration 9521) é a segunda barreira. Não é versionado: a foto não muda como
 * o agente responde, então não passa por rascunho nem publicação.
 *
 * Sessão OU token de integração, como os irmãos `pause` e `publish`: a
 * organização sai de `authz.organizationId`, nunca do corpo, e o UPDATE filtra
 * `organization_id` porque o cliente é a service role.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { fail, ok } from "@/lib/api/wrappers";
import { audit } from "@/lib/audit";
import { ehAvatarValido } from "@/lib/ai/agents/avatares";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const corpoSchema = z
  .object({ avatar: z.string().refine(ehAvatarValido, "avatar_fora_da_galeria").nullable() })
  .strict();

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const requestId = randomUUID();
  const { id } = await ctx.params;
  if (!UUID_RX.test(id)) return fail("invalid_request", "id inválido.", 400, { requestId });

  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "ai_agents",
    role: "admin",
    scope: "config:write",
    tokenRole: "admin",
  });
  if (!authz.ok) return authz.response;
  const teto = await tetoDeEscritaDoToken(authz, "ai_agents", requestId);
  if (teto) return teto;

  const parsed = corpoSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("validation_error", "Foto fora da galeria.", 400, { requestId });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("ai_agents")
    .update({ avatar: parsed.data.avatar })
    .eq("id", id)
    .eq("organization_id", authz.organizationId)
    .select("id, avatar")
    .maybeSingle();
  if (error) return fail("internal_error", "Não consegui trocar a foto agora.", 500, { requestId });
  if (!data) return fail("not_found", "Agente não encontrado.", 404, { requestId });

  void audit({
    action: "ai_agent.avatar_changed",
    organizationId: authz.organizationId,
    actorUserId: authz.actor.type === "user" ? authz.actor.id : null,
    resourceType: "ai_agents",
    resourceId: id,
    requestId,
    metadata: { avatar: parsed.data.avatar },
  });
  return ok({ id: data.id, avatar: data.avatar }, { requestId });
}
