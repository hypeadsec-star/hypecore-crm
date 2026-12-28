import { describe, expect, it } from "vitest";

import { envioDiarioSchema, filasParaGuardar, resumirDiario, scriptDeGoogleAds, type FilaDiaria } from "./diario";

const fila = (dia: string, campana_id: string, costo: number, conversiones = 1) => ({
  dia, campana_id, campana: `C${campana_id}`, costo, impresiones: 100, clics: 10, conversiones,
});
const guardada = (dia: string, campaign_id: string, cost_cents: number, extra: Partial<FilaDiaria> = {}): FilaDiaria => ({
  customer_id: "1234567890", dia, campaign_id, campaign_name: `C${campaign_id}`, currency: "USD", cost_cents,
  impressions: 100, clicks: 10, conversions: 2, received_at: "2026-12-28T12:00:00Z", ...extra,
});

describe("Google Ads por día", () => {
  it("acepta la cuenta con guiones y rechaza montos negativos y el día mal escrito", () => {
    const base = { cuenta: "123-456-7890", moneda: "USD", filas: [fila("2026-12-27", "9", 4.21)] };
    expect(envioDiarioSchema.parse(base).cuenta).toBe("1234567890");
    expect(envioDiarioSchema.safeParse({ ...base, filas: [fila("2026-12-27", "9", -1)] }).success).toBe(false);
    expect(envioDiarioSchema.safeParse({ ...base, filas: [fila("27/12/2026", "9", 1)] }).success).toBe(false);
  });
  it("guarda centavos, con la organización que le dan y sin repetir campaña y día", () => {
    const envio = envioDiarioSchema.parse({ cuenta: "1234567890", moneda: "USD", filas: [fila("2026-12-27", "9", 1), fila("2026-12-27", "9", 4.21)] });
    const filas = filasParaGuardar("org-1", envio, new Date("2026-12-28T12:00:00Z"));
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ organization_id: "org-1", cost_cents: 421 });
  });
  it("compara contra el tramo anterior y deja en blanco el día sin gasto", () => {
    const r = resumirDiario([guardada("2026-12-28", "1", 300), guardada("2026-12-26", "2", 700), guardada("2026-12-20", "1", 500)], "2026-12-28", 7)!;
    expect(r.actual).toMatchObject({ costo: 10, conversiones: 4 });
    expect(r.anterior).toMatchObject({ costo: 5 });
    expect(r.dias).toHaveLength(7);
    expect(r.dias.at(-2)).toEqual({ dia: "2026-12-27", costo: null, conversiones: null });
    expect(r.campanas.map((c) => c.id)).toEqual(["2", "1"]);
  });
  it("sin filas no inventa ceros, y no mezcla dos cuentas", () => {
    expect(resumirDiario([], "2026-12-28", 7)).toBeNull();
    const otra = guardada("2026-12-28", "1", 9900, { customer_id: "9999999999", received_at: "2026-12-01T00:00:00Z" });
    expect(resumirDiario([guardada("2026-12-28", "1", 300), otra], "2026-12-28", 7)!.actual!.costo).toBe(3);
  });
  it("el script apunta al CRM, manda el token por cabecera y es JavaScript válido", () => {
    const s = scriptDeGoogleAds("https://crm.example.com");
    expect(s).toContain("https://crm.example.com/api/v1/ads/google/diario");
    expect(s).toContain("Authorization: 'Bearer ' + TOKEN");
    expect(() => new Function(s)).not.toThrow();
  });
});
