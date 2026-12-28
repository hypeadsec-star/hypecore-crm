/**
 * HYPECORE 5.0 — «un cliente lleva rato esperando respuesta».
 *
 * El Inicio ya contaba los chats en espera, pero solo a quien lo abría. Este
 * vigía abre UN aviso por espera en la Central (y de ahí sale al celular), y lo
 * cierra solo cuando alguien —persona o IA— responde.
 *
 * La espera se mide con `conversations.awaiting_since`: el mensaje MÁS ANTIGUO
 * que nadie contestó, la misma columna que ordena la Fila. Puro abajo, base de
 * datos arriba no: quien consulta es `vigilarSinRespuesta`.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { traduzir } from "@/lib/i18n/dicionario";
import { normalizarIdioma } from "@/lib/i18n/idiomas";
import { logger } from "@/lib/logger";

export const KIND_SIN_RESPUESTA = "cliente_sin_respuesta" as const;
export const MINUTOS_SIN_RESPUESTA = [15, 30, 60, 120] as const;
export type MinutosSinRespuesta = (typeof MINUTOS_SIN_RESPUESTA)[number];

/** Más viejo que esto no es urgencia, es rezago: para eso está el Radar. */
const VENTANA_HORAS = 24;
/** Tope por empresa y por pasada: la siguiente toma el resto. */
const TOPE = 200;
/** Estados en los que alguien todavía debe una respuesta. */
const ABIERTAS = ["open", "pending", "claimed", "ai_handling"];

export interface OpcionSinRespuesta {
  ligado: boolean;
  minutos: MinutosSinRespuesta;
}

/** `settings.aviso_sin_respuesta`. Ausente = encendido a los 30 minutos. */
export function leerOpcionSinRespuesta(settings: unknown): OpcionSinRespuesta {
  const bloque = (settings as { aviso_sin_respuesta?: unknown } | null | undefined)?.aviso_sin_respuesta as
    | { ligado?: unknown; minutos?: unknown }
    | null
    | undefined;
  const minutos = MINUTOS_SIN_RESPUESTA.find((m) => m === bloque?.minutos) ?? 30;
  return { ligado: bloque?.ligado !== false, minutos };
}

export interface ConversacionEnEspera {
  id: string;
  last_inbound_at: string | null;
  last_outbound_at: string | null;
  awaiting_since: string | null;
}

const instante = (iso: string | null) => (iso ? Date.parse(iso) : Number.NaN);

/** Desde cuándo espera el cliente, en ms; `null` si la pelota está de su lado. */
export function esperandoDesde(c: ConversacionEnEspera): number | null {
  const entro = instante(c.last_inbound_at);
  if (Number.isNaN(entro)) return null;
  const salio = instante(c.last_outbound_at);
  if (!Number.isNaN(salio) && salio >= entro) return null;
  const desde = instante(c.awaiting_since);
  return Number.isNaN(desde) ? entro : Math.min(desde, entro);
}

/** Las que ya pasaron el plazo y siguen siendo de hoy. */
export function vencidas(
  conversaciones: readonly ConversacionEnEspera[],
  minutos: number,
  ahora: number,
): Array<{ id: string; desde: number }> {
  return conversaciones.flatMap((c) => {
    const desde = esperandoDesde(c);
    if (desde === null) return [];
    const espera = ahora - desde;
    return espera >= minutos * 60_000 && espera <= VENTANA_HORAS * 3_600_000 ? [{ id: c.id, desde }] : [];
  });
}

export interface ResultadoSinRespuesta {
  abiertos: number;
  cerrados: number;
}

/** Una pasada para UNA empresa. ⚠️ client service-role: la organización va en cada consulta. */
export async function vigilarSinRespuesta(
  admin: SupabaseClient,
  org: { id: string; locale: string | null; settings: unknown },
  ahora = Date.now(),
): Promise<ResultadoSinRespuesta> {
  const opcion = leerOpcionSinRespuesta(org.settings);
  const { data: abiertosCrudos, error: errorAbiertos } = await admin
    .from("agent_inbox_items")
    .select("id, ref_id")
    .eq("organization_id", org.id)
    .eq("kind", KIND_SIN_RESPUESTA)
    .eq("status", "open")
    .limit(TOPE);
  if (errorAbiertos) throw new Error(errorAbiertos.message);
  const abiertos = (abiertosCrudos ?? []) as Array<{ id: string; ref_id: string | null }>;

  // 1) Cerrar lo que ya se respondió (o todo, si la empresa apagó el aviso).
  let porCerrar = abiertos.map((a) => a.id);
  const refs = abiertos.flatMap((a) => (a.ref_id ? [a.ref_id] : []));
  if (opcion.ligado && refs.length > 0) {
    const { data, error } = await admin
      .from("conversations")
      .select("id, status, last_inbound_at, last_outbound_at, awaiting_since")
      .eq("organization_id", org.id)
      .in("id", refs);
    if (error) throw new Error(error.message);
    const siguen = new Set(
      ((data ?? []) as Array<ConversacionEnEspera & { status: string }>)
        .filter((c) => ABIERTAS.includes(c.status) && esperandoDesde(c) !== null)
        .map((c) => c.id),
    );
    porCerrar = abiertos.filter((a) => !a.ref_id || !siguen.has(a.ref_id)).map((a) => a.id);
  }
  if (porCerrar.length > 0) {
    const { error } = await admin
      .from("agent_inbox_items")
      .update({ status: "resolved", resolved_at: new Date(ahora).toISOString() })
      .eq("organization_id", org.id)
      .in("id", porCerrar);
    if (error) throw new Error(error.message);
  }
  if (!opcion.ligado) return { abiertos: 0, cerrados: porCerrar.length };

  // 2) Abrir los que vencieron.
  const { data: filas, error } = await admin
    .from("conversations")
    .select("id, last_inbound_at, last_outbound_at, awaiting_since")
    .eq("organization_id", org.id)
    .eq("is_group", false)
    .in("status", ABIERTAS)
    .gte("last_inbound_at", new Date(ahora - VENTANA_HORAS * 3_600_000).toISOString())
    .order("awaiting_since", { ascending: true })
    .limit(TOPE * 5);
  if (error) throw new Error(error.message);
  const tarde = vencidas((filas ?? []) as ConversacionEnEspera[], opcion.minutos, ahora).slice(0, TOPE);
  if (tarde.length === 0) return { abiertos: 0, cerrados: porCerrar.length };

  // Un aviso por ESPERA: si ya se avisó de esta (aunque alguien lo haya cerrado
  // a mano), no se repite. Una espera nueva empieza después y sí avisa.
  const { data: previos, error: errorPrevios } = await admin
    .from("agent_inbox_items")
    .select("ref_id, created_at")
    .eq("organization_id", org.id)
    .eq("kind", KIND_SIN_RESPUESTA)
    .in("ref_id", tarde.map((c) => c.id));
  if (errorPrevios) throw new Error(errorPrevios.message);
  const ultimo = new Map<string, number>();
  for (const p of (previos ?? []) as Array<{ ref_id: string; created_at: string }>) {
    ultimo.set(p.ref_id, Math.max(ultimo.get(p.ref_id) ?? 0, Date.parse(p.created_at)));
  }
  const nuevos = tarde.filter((c) => (ultimo.get(c.id) ?? 0) < c.desde);
  if (nuevos.length === 0) return { abiertos: 0, cerrados: porCerrar.length };

  const idioma = normalizarIdioma(org.locale);
  const { error: errorAlta } = await admin.from("agent_inbox_items").insert(
    nuevos.map((c) => ({
      organization_id: org.id,
      kind: KIND_SIN_RESPUESTA,
      severity: "warn",
      title: traduzir("Um cliente espera resposta há mais de {n} minutos", idioma).replace("{n}", String(opcion.minutos)),
      body: traduzir("Ninguém respondeu a última mensagem dele. Abra a conversa: este aviso se fecha sozinho quando alguém responder.", idioma),
      ref_kind: "conversation",
      ref_id: c.id,
    })),
  );
  // 23505: otra pasada llegó antes (índice único parcial). No es una falla.
  if (errorAlta && errorAlta.code !== "23505") throw new Error(errorAlta.message);
  if (errorAlta) logger.warn("[cliente-sin-respuesta] aviso ya abierto por otra pasada", { organizationId: org.id });
  return { abiertos: errorAlta ? 0 : nuevos.length, cerrados: porCerrar.length };
}
