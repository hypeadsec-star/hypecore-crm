/**
 * HYPECORE 5.0 — Google Ads por día, sin la API de Google Ads.
 *
 * La API exige un token de desarrollador aprobado por Google. Un script pegado en
 * la propia cuenta no: lee el rendimiento y lo envía al CRM una vez al día. Aquí
 * viven la forma de lo que llega, la lectura para la pantalla y el texto del
 * script. Reenviar un día lo corrige (upsert), nunca lo suma dos veces.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { listaDeDias } from "@/lib/metricas/comparacao";

/** 90 días × 40 campañas caben de sobra; más que eso es otro uso. */
export const TOPE_DE_FILAS = 4000;

export const filaDiariaSchema = z.object({
  dia: z.iso.date(),
  campana_id: z.string().regex(/^\d{1,20}$/),
  campana: z.string().trim().min(1).max(300),
  costo: z.number().finite().min(0).max(10_000_000),
  impresiones: z.number().int().min(0),
  clics: z.number().int().min(0),
  conversiones: z.number().finite().min(0).max(100_000_000),
});

export const envioDiarioSchema = z.object({
  cuenta: z
    .string()
    .transform((v) => v.replace(/-/g, ""))
    .pipe(z.string().regex(/^\d{10}$/)),
  moneda: z.string().regex(/^[A-Z]{3}$/),
  filas: z.array(filaDiariaSchema).min(1).max(TOPE_DE_FILAS),
});
export type EnvioDiario = z.infer<typeof envioDiarioSchema>;

/** Las filas de la tabla. Si una campaña llega repetida el mismo día, vale la última. */
export function filasParaGuardar(organizationId: string, envio: EnvioDiario, ahora: Date) {
  const unicas = new Map<string, Record<string, unknown>>();
  for (const f of envio.filas) {
    unicas.set(`${f.dia}/${f.campana_id}`, {
      organization_id: organizationId,
      customer_id: envio.cuenta,
      dia: f.dia,
      campaign_id: f.campana_id,
      campaign_name: f.campana,
      currency: envio.moneda,
      cost_cents: Math.round(f.costo * 100),
      impressions: f.impresiones,
      clicks: f.clics,
      conversions: Math.round(f.conversiones * 100) / 100,
      received_at: ahora.toISOString(),
    });
  }
  return [...unicas.values()];
}

export interface FilaDiaria {
  customer_id: string;
  dia: string;
  campaign_id: string;
  campaign_name: string;
  currency: string;
  cost_cents: number;
  impressions: number;
  clicks: number;
  conversions: number;
  received_at: string;
}

export interface TotalesDiarios {
  costo: number;
  impresiones: number;
  clics: number;
  conversiones: number;
}

export interface ResumenDiarioDeGoogle {
  cuenta: string;
  moneda: string;
  recibidoEn: string;
  hoy: string;
  /** `null` = no llegó nada en ese tramo: ausente no es cero. */
  actual: TotalesDiarios | null;
  anterior: TotalesDiarios | null;
  dias: Array<{ dia: string; costo: number | null; conversiones: number | null }>;
  campanas: Array<{ id: string; nombre: string } & TotalesDiarios>;
}

const VACIO: TotalesDiarios = { costo: 0, impresiones: 0, clics: 0, conversiones: 0 };
function sumar(a: TotalesDiarios, f: FilaDiaria): TotalesDiarios {
  return {
    costo: a.costo + Number(f.cost_cents) / 100,
    impresiones: a.impresiones + Number(f.impressions),
    clics: a.clics + Number(f.clicks),
    conversiones: a.conversiones + Number(f.conversions),
  };
}

/** Puro: arma el resumen de los últimos `dias` contra los `dias` anteriores. */
export function resumirDiario(filas: readonly FilaDiaria[], hoy: string, dias: number): ResumenDiarioDeGoogle | null {
  if (filas.length === 0) return null;
  const reciente = filas.reduce((a, b) => (b.received_at > a.received_at ? b : a));
  const deLaCuenta = filas.filter((f) => f.customer_id === reciente.customer_id);
  const ventana = listaDeDias(hoy, dias * 2);
  const corte = ventana[dias]!;
  const actuales = deLaCuenta.filter((f) => f.dia >= corte && f.dia <= hoy);
  const previas = deLaCuenta.filter((f) => f.dia >= ventana[0]! && f.dia < corte);
  const porDia = new Map<string, TotalesDiarios>();
  const porCampana = new Map<string, { id: string; nombre: string } & TotalesDiarios>();
  for (const f of actuales) {
    porDia.set(f.dia, sumar(porDia.get(f.dia) ?? VACIO, f));
    const c = porCampana.get(f.campaign_id);
    porCampana.set(f.campaign_id, { id: f.campaign_id, nombre: f.campaign_name, ...sumar(c ?? VACIO, f) });
  }
  return {
    cuenta: reciente.customer_id,
    moneda: reciente.currency,
    recibidoEn: reciente.received_at,
    hoy,
    actual: actuales.length ? actuales.reduce(sumar, VACIO) : null,
    anterior: previas.length ? previas.reduce(sumar, VACIO) : null,
    dias: ventana.slice(dias).map((dia) => {
      const d = porDia.get(dia);
      return { dia, costo: d && d.costo > 0 ? d.costo : null, conversiones: d && d.costo > 0 ? d.conversiones : null };
    }),
    campanas: [...porCampana.values()].sort((a, b) => b.costo - a.costo),
  };
}

/** ⚠️ `organizationId` sale de la sesión; el filtro va explícito aunque haya RLS. */
export async function leerDiarioDeGoogle(
  db: SupabaseClient,
  organizationId: string,
  hoy: string,
  dias: number,
): Promise<ResumenDiarioDeGoogle | null> {
  const desde = listaDeDias(hoy, dias * 2)[0]!;
  const filas: FilaDiaria[] = [];
  // PostgREST corta en 1000 filas sin avisar: se lee por páginas.
  for (let pagina = 0; pagina < 20; pagina++) {
    const { data, error } = await db
      .from("google_ads_diario")
      .select("customer_id, dia, campaign_id, campaign_name, currency, cost_cents, impressions, clicks, conversions, received_at")
      .eq("organization_id", organizationId)
      .gte("dia", desde)
      .lte("dia", hoy)
      .order("dia")
      .order("customer_id")
      .order("campaign_id")
      .range(pagina * 1000, pagina * 1000 + 999);
    if (error) throw new Error(error.message);
    filas.push(...((data ?? []) as FilaDiaria[]));
    if ((data ?? []).length < 1000) break;
  }
  return resumirDiario(filas, hoy, dias);
}

/** El script que se pega en Google Ads › Herramientas › Secuencias de comandos. */
export function scriptDeGoogleAds(urlDelCrm: string): string {
  return `// HYPECORE CRM: envía el rendimiento de los últimos 30 días.
// 1) Pega tu token del CRM entre las comillas. 2) Autoriza. 3) Prográmalo cada día.
var TOKEN = 'PEGA_AQUI_TU_TOKEN';
var URL_CRM = '${urlDelCrm}/api/v1/ads/google/diario';

function main() {
  var cuenta = AdsApp.currentAccount();
  var zona = cuenta.getTimeZone();
  var dia = 24 * 60 * 60 * 1000;
  var hoy = new Date();
  var hasta = Utilities.formatDate(hoy, zona, 'yyyy-MM-dd');
  var desde = Utilities.formatDate(new Date(hoy.getTime() - 29 * dia), zona, 'yyyy-MM-dd');
  var filas = [];
  var lector = AdsApp.search(
    'SELECT campaign.id, campaign.name, segments.date, metrics.cost_micros, ' +
    'metrics.impressions, metrics.clicks, metrics.conversions FROM campaign ' +
    "WHERE segments.date BETWEEN '" + desde + "' AND '" + hasta + "' AND metrics.impressions > 0"
  );
  while (lector.hasNext()) {
    var f = lector.next();
    filas.push({
      dia: f.segments.date,
      campana_id: String(f.campaign.id),
      campana: f.campaign.name,
      costo: Number(f.metrics.costMicros || 0) / 1000000,
      impresiones: Number(f.metrics.impressions || 0),
      clics: Number(f.metrics.clicks || 0),
      conversiones: Number(f.metrics.conversions || 0)
    });
  }
  if (filas.length === 0) { Logger.log('Sin actividad en los últimos 30 días.'); return; }
  for (var i = 0; i < filas.length; i += 1000) {
    var respuesta = UrlFetchApp.fetch(URL_CRM, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + TOKEN },
      payload: JSON.stringify({
        cuenta: cuenta.getCustomerId(),
        moneda: cuenta.getCurrencyCode(),
        filas: filas.slice(i, i + 1000)
      }),
      muteHttpExceptions: true
    });
    if (respuesta.getResponseCode() !== 200) {
      throw new Error('El CRM respondió ' + respuesta.getResponseCode() + ': ' + respuesta.getContentText());
    }
  }
  Logger.log('Listo: ' + filas.length + ' filas enviadas.');
}
`;
}
