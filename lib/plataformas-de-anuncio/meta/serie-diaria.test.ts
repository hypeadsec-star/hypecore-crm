import { describe, expect, it } from "vitest";

import { montarSerie, type FilaDiariaCruda } from "./serie-diaria";

const conversaciones = (n: number) => [
  { action_type: "link_click", value: "9" },
  { action_type: "onsite_conversion.messaging_conversation_started_7d", value: String(n) },
];

// Los números de la pauta 2027 del 21 al 27 de diciembre de 2026.
const FILAS: FilaDiariaCruda[] = [
  { date_start: "2026-12-21", spend: "4.21", impressions: "594", clicks: "13", actions: conversaciones(1) },
  { date_start: "2026-12-22", spend: "5.30", impressions: "509", clicks: "11", actions: conversaciones(1) },
  { date_start: "2026-12-23", spend: "5.63", impressions: "775", clicks: "20", actions: conversaciones(1) },
  { date_start: "2026-12-27", spend: "5.93", impressions: "477", clicks: "15", actions: conversaciones(2) },
];

describe("serie diaria de Meta", () => {
  it("suma el período y deja los días en pausa sin número", () => {
    const s = montarSerie(FILAS, "2026-12-27", 7);
    expect(s.dias.map((d) => d.dia)).toHaveLength(7);
    expect(s.actual.gasto).toBeCloseTo(21.07);
    expect(s.actual.conversaciones).toBe(5);
    expect(s.dias.filter((d) => d.gasto === null).map((d) => d.dia)).toEqual([
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
  });

  it("sin pauta antes, el período anterior no es cero", () => {
    expect(montarSerie(FILAS, "2026-12-27", 7).anterior.gasto).toBeNull();
  });

  it("un día que entregó sin conversaciones cuenta cero, no ausente", () => {
    const s = montarSerie([{ date_start: "2026-12-27", spend: "3", impressions: "100" }], "2026-12-27", 7);
    expect(s.dias.at(-1)?.conversaciones).toBe(0);
  });

  it("reparte bien entre período actual y anterior", () => {
    const s = montarSerie(FILAS, "2026-12-29", 7);
    expect(s.actual.conversaciones).toBe(3);
    expect(s.anterior.conversaciones).toBe(2);
  });
});
