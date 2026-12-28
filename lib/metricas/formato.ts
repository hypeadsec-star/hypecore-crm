/**
 * Cifras como se leen en Ecuador: «$4,21» y «2.355», no «4,21 $» ni «2355».
 * El español de España (el que da la interfaz) pone el signo detrás.
 */
export function tagDeCifras(tag: string): string {
  return tag === "es" || tag === "es-ES" ? "es-EC" : tag;
}

/** Dinero con dos decimales; ausente → raya. Una moneda inválida cae a número simple. */
export function dinero(valor: number | null, moneda: string, tag: string): string {
  if (valor === null || !Number.isFinite(valor)) return "—";
  const t = tagDeCifras(tag);
  try {
    return valor.toLocaleString(t, { style: "currency", currency: moneda, currencyDisplay: "narrowSymbol" });
  } catch {
    return valor.toLocaleString(t, { maximumFractionDigits: 2 });
  }
}
