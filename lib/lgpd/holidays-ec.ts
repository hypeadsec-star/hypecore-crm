/**
 * Feriados nacionais del Ecuador — CALCULADOS, no listados a mano.
 * Los usa el cálculo del plazo de la LOPDP para saltar los días no hábiles
 * (mismo contrato que `holidays-pt.ts`: lista de `YYYY-MM-DD`).
 *
 * Son los feriados nacionales del Código del Trabajo (art. 65): Año Nuevo,
 * Carnaval (lunes y martes, Pascua − 48 y − 47), Viernes Santo (Pascua − 2),
 * Día del Trabajo, Batalla de Pichincha (24 de mayo), Primer Grito de
 * Independencia (10 de agosto), Independencia de Guayaquil (9 de octubre),
 * Día de los Difuntos (2 de noviembre), Independencia de Cuenca (3 de
 * noviembre) y Navidad.
 *
 * ⚠️ No modelado: el traslado de feriados a lunes/viernes que el Ministerio del
 * Trabajo decreta año a año (Ley de Feriados, 2016). Contar sin ese traslado
 * deja el plazo del producto algo MÁS CORTO que el real en esos años —el lado
 * seguro para un plazo legal—, pero el dueño debe confirmarlo con su asesor.
 */

import { diaEmTornoDaPascoa } from "./pascoa";

/** Primer año cubierto por el calendario generado. */
export const PRIMEIRO_ANO_COBERTO = 2000;

/** Último año cubierto; un test exige que alcance el año actual + 2. */
export const ULTIMO_ANO_COBERTO = 2100;

/** Feriados fijos — misma fecha todos los años (`MM-DD`). */
const FIXED_DATES = [
  "01-01", // Año Nuevo
  "05-01", // Día del Trabajo
  "05-24", // Batalla de Pichincha
  "08-10", // Primer Grito de Independencia
  "10-09", // Independencia de Guayaquil
  "11-02", // Día de los Difuntos
  "11-03", // Independencia de Cuenca
  "12-25", // Navidad
];

/** Los feriados de un año: ocho fijos, Carnaval (2 días) y Viernes Santo. */
export function feriadosDeEcuadorDelAno(ano: number): string[] {
  return [
    ...FIXED_DATES.map((md) => `${ano}-${md}`),
    diaEmTornoDaPascoa(ano, -48), // Lunes de Carnaval
    diaEmTornoDaPascoa(ano, -47), // Martes de Carnaval
    diaEmTornoDaPascoa(ano, -2), // Viernes Santo
  ];
}

export const HOLIDAYS_EC_ISO: string[] = (() => {
  const lista: string[] = [];
  for (let ano = PRIMEIRO_ANO_COBERTO; ano <= ULTIMO_ANO_COBERTO; ano++) {
    lista.push(...feriadosDeEcuadorDelAno(ano));
  }
  return lista;
})();
