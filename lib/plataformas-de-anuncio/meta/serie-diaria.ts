/**
 * HYPECORE 5.0 — la pauta de Meta DÍA POR DÍA, para las tarjetas y la gráfica.
 *
 * Puro: recibe las filas crudas de `insights` (nivel cuenta, `time_increment=1`)
 * y arma el período pedido más el anterior del mismo largo, para comparar. El
 * transporte vive en `./insights.ts` (`lerSerieDiaria`).
 *
 * Meta OMITE los días sin entrega. Aquí esos días quedan con todo en `null`:
 * «la pauta estuvo parada» no es lo mismo que «gastó y no trajo nada».
 */
import { listaDeDias, sumar } from "@/lib/metricas/comparacao";

import type { LinhaDeInsightCrua } from "./insights";

export interface DiaDePauta {
  dia: string;
  gasto: number | null;
  impresiones: number | null;
  clics: number | null;
  conversaciones: number | null;
}

export type TotalesDePauta = Omit<DiaDePauta, "dia">;

export interface SerieDePauta {
  dias: DiaDePauta[];
  actual: TotalesDePauta;
  anterior: TotalesDePauta;
}

export type FilaDiariaCruda = LinhaDeInsightCrua & { date_start?: string; clicks?: string };

/** La acción con la que Meta cuenta una conversación iniciada desde el anuncio. */
const CONVERSACION = "onsite_conversion.messaging_conversation_started_7d";

function numero(v: string | undefined): number | null {
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function totales(dias: readonly DiaDePauta[]): TotalesDePauta {
  return {
    gasto: sumar(dias.map((d) => d.gasto)),
    impresiones: sumar(dias.map((d) => d.impresiones)),
    clics: sumar(dias.map((d) => d.clics)),
    conversaciones: sumar(dias.map((d) => d.conversaciones)),
  };
}

export function montarSerie(filas: readonly FilaDiariaCruda[], hasta: string, dias: number): SerieDePauta {
  const porDia = new Map<string, DiaDePauta>();
  for (const f of filas) {
    if (!f.date_start) continue;
    const accion = f.actions?.find((a) => a.action_type === CONVERSACION);
    porDia.set(f.date_start, {
      dia: f.date_start,
      gasto: numero(f.spend),
      impresiones: numero(f.impressions),
      clics: numero(f.clicks),
      // El día SÍ entregó: sin la acción, fueron cero conversaciones de verdad.
      conversaciones: numero(accion?.value) ?? 0,
    });
  }
  const todos = listaDeDias(hasta, dias * 2).map(
    (dia): DiaDePauta =>
      porDia.get(dia) ?? { dia, gasto: null, impresiones: null, clics: null, conversaciones: null },
  );
  const actuales = todos.slice(dias);
  return { dias: actuales, actual: totales(actuales), anterior: totales(todos.slice(0, dias)) };
}
