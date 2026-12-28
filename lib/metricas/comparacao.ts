/**
 * HYPECORE 5.0 — las cuentas de las tarjetas de métricas. Puro, sin red ni DOM.
 *
 * Regla que atraviesa el archivo: AUSENTE NO ES CERO. Una métrica que la
 * plataforma no devolvió es `null` y la tarjeta muestra «—».
 */

/** Hacia dónde es buena noticia: más conversaciones sí, más costo no. */
export type MejorCuando = "sube" | "baja" | "neutro";

export interface Comparacion {
  /** Porcentaje entero, con signo. `null` = no hay con qué comparar. */
  porcentaje: number | null;
  lectura: "mejor" | "peor" | "igual" | "sin_base";
}

export function comparar(
  actual: number | null,
  anterior: number | null,
  mejorCuando: MejorCuando = "sube",
): Comparacion {
  if (actual === null || anterior === null || anterior === 0) {
    return { porcentaje: null, lectura: "sin_base" };
  }
  const porcentaje = Math.round(((actual - anterior) / anterior) * 100);
  if (porcentaje === 0 || mejorCuando === "neutro") return { porcentaje, lectura: "igual" };
  const subio = porcentaje > 0;
  return { porcentaje, lectura: subio === (mejorCuando === "sube") ? "mejor" : "peor" };
}

/** Suma ignorando los ausentes. Todos ausentes = `null`, nunca 0. */
export function sumar(valores: ReadonlyArray<number | null | undefined>): number | null {
  let total: number | null = null;
  for (const v of valores) if (typeof v === "number" && Number.isFinite(v)) total = (total ?? 0) + v;
  return total;
}

/** `null` sin numerador, sin denominador o con denominador 0. */
export function dividir(a: number | null, b: number | null): number | null {
  return a === null || b === null || b === 0 ? null : a / b;
}

/** Los `dias` que terminan en `hasta` (AAAA-MM-DD), en orden. */
export function listaDeDias(hasta: string, dias: number): string[] {
  const fin = Date.parse(`${hasta}T00:00:00Z`);
  return Array.from({ length: dias }, (_, i) =>
    new Date(fin - (dias - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  );
}
