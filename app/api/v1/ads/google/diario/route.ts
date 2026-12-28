/**
 * POST /api/v1/ads/google/diario — el script de Google Ads envía aquí el gasto y
 * los resultados por día y campaña (`lib/plataformas-de-anuncio/google/diario.ts`).
 *
 * Bearer `dsk_…` con `mcp:write` (o sesión de quien gestiona). La organización
 * sale del token, nunca del cuerpo. Idempotente por naturaleza: la clave es
 * (organización, cuenta, día, campaña) y reenviar corrige la fila.
 */
import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { lerCorpoComTeto } from "@/lib/api/corpo-com-teto";
import { fail, ok } from "@/lib/api/wrappers";
import { audit } from "@/lib/audit";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { logger } from "@/lib/logger";
import { envioDiarioSchema, filasParaGuardar } from "@/lib/plataformas-de-anuncio/google/diario";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const TETO_DO_CORPO = 2 * 1024 * 1024;

export async function POST(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "ads_insights",
    role: "manager",
    scope: "mcp:write",
  });
  if (!authz.ok) return authz.response;
  if (authz.via === "session") {
    const denied = await requireSupportWrite();
    if (denied) return denied;
  }
  const teto = await tetoDeEscritaDoToken(authz, "ads_google_diario", requestId);
  if (teto) return teto;

  const leido = await lerCorpoComTeto(req, TETO_DO_CORPO, { requestId });
  if (!leido.ok) return leido.response;
  const envio = envioDiarioSchema.safeParse(await leido.corpo.json().catch(() => null));
  if (!envio.success) {
    return fail("validation_failed", "Datos de Google Ads inválidos.", 422, {
      requestId,
      details: { campos: envio.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) },
    });
  }

  const filas = filasParaGuardar(authz.organizationId, envio.data, new Date());
  // Service-role: la organización de cada fila viene de `authz`, nunca del cuerpo.
  const { error } = await createAdminClient()
    .from("google_ads_diario")
    .upsert(filas as never, { onConflict: "organization_id,customer_id,dia,campaign_id" });
  if (error) {
    logger.error("[google-diario] no se pudo guardar", { error: error.message, organizationId: authz.organizationId, requestId });
    return fail("internal_error", "No se pudieron guardar los datos.", 500, { requestId });
  }

  await audit({
    action: "ads.google_diario_recibido",
    actorUserId: authz.actor.type === "user" ? authz.actor.id : null,
    organizationId: authz.organizationId,
    resourceType: "google_ads_diario",
    resourceId: null,
    requestId,
    metadata: { customer_id: envio.data.cuenta, filas: filas.length },
  });
  return ok({ filas: filas.length }, { requestId });
}
