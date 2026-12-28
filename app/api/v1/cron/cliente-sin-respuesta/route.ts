/**
 * GET/POST /api/v1/cron/cliente-sin-respuesta — cada 5 minutos, abre (y cierra)
 * el aviso «un cliente espera respuesta» de cada empresa. La regla vive en
 * `lib/atendimento/sin-respuesta.ts`; el celular lo recibe por el mismo camino
 * de los avisos que piden gente (`lib/notifications/push-dos-avisos.ts`).
 *
 * Auth: el contrato de los demás crons (`autorizaCron`, fail-closed).
 */
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";

import { fail, ok } from "@/lib/api/wrappers";
import { vigilarSinRespuesta } from "@/lib/atendimento/sin-respuesta";
import { autorizaCron } from "@/lib/auth/cron-auth";
import { logger } from "@/lib/logger";
import { idsDeOrgsParadas } from "@/lib/organizacao/operante";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function handle(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  if (!autorizaCron(req)) return fail("forbidden", "Cron secret missing or invalid.", 403, { requestId });

  const admin = createAdminClient();
  const { data, error } = await admin.from("organizations").select("id, locale, settings").limit(1000);
  if (error) {
    logger.error("[cliente-sin-respuesta] lectura de empresas falló", { error: error.message, requestId });
    return fail("internal_error", "Failed to list organizations.", 500, { requestId });
  }
  const paradas = new Set(await idsDeOrgsParadas(admin));
  const total = { organizations: 0, abiertos: 0, cerrados: 0, con_error: 0 };
  for (const org of (data ?? []) as Array<{ id: string; locale: string | null; settings: unknown }>) {
    if (paradas.has(org.id)) continue;
    total.organizations += 1;
    try {
      const r = await vigilarSinRespuesta(admin, org);
      total.abiertos += r.abiertos;
      total.cerrados += r.cerrados;
    } catch (e) {
      // Una empresa que falla no deja sin vigía a las demás.
      total.con_error += 1;
      logger.error("[cliente-sin-respuesta] empresa falló", {
        organizationId: org.id,
        error: e instanceof Error ? e.message : String(e),
        requestId,
      });
    }
  }
  return ok(total, { requestId });
}

export const GET = handle;
export const POST = handle;
