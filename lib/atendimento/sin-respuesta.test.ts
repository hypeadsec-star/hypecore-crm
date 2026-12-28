import { describe, expect, it } from "vitest";

import { esperandoDesde, leerOpcionSinRespuesta, vencidas, vigilarSinRespuesta } from "./sin-respuesta";

const AHORA = Date.parse("2026-12-28T17:00:00Z");
const hace = (min: number) => new Date(AHORA - min * 60_000).toISOString();
const conv = (id: string, entro: number | null, salio: number | null, desde: number | null = entro) => ({
  id,
  last_inbound_at: entro === null ? null : hace(entro),
  last_outbound_at: salio === null ? null : hace(salio),
  awaiting_since: desde === null ? null : hace(desde),
});

describe("un cliente espera respuesta", () => {
  it("nace encendido a los 30 minutos y tolera basura", () => {
    expect(leerOpcionSinRespuesta(null)).toEqual({ ligado: true, minutos: 30 });
    expect(leerOpcionSinRespuesta({ aviso_sin_respuesta: { ligado: false, minutos: 7 } })).toEqual({ ligado: false, minutos: 30 });
  });
  it("cuenta desde el mensaje más antiguo sin responder; respondido no espera", () => {
    expect(esperandoDesde(conv("a", 5, 90, 60))).toBe(AHORA - 60 * 60_000);
    expect(esperandoDesde(conv("a", 60, 5))).toBeNull();
    expect(esperandoDesde(conv("a", null, null))).toBeNull();
  });
  it("vence al cumplir el plazo y deja de ser urgencia a las 24 horas", () => {
    const filas = [conv("justo", 30, null), conv("pronto", 29, null), conv("viejo", 25 * 60, null)];
    expect(vencidas(filas, 30, AHORA).map((c) => c.id)).toEqual(["justo"]);
  });
});

/** Doble mínimo del client: guarda los filtros de cada consulta y responde por tabla. */
function doble(respuestas: Record<string, unknown[]>) {
  const llamadas: Array<{ tabla: string; op: string; valor?: unknown; filtros: Array<[string, unknown]> }> = [];
  return {
    llamadas,
    from(tabla: string) {
      const l = { tabla, op: "select", valor: undefined as unknown, filtros: [] as Array<[string, unknown]> };
      llamadas.push(l);
      const c: Record<string, unknown> = {};
      for (const m of ["select", "order", "limit", "gte"]) c[m] = () => c;
      for (const m of ["eq", "in"]) c[m] = (k: string, v: unknown) => (l.filtros.push([k, v]), c);
      for (const m of ["insert", "update"]) c[m] = (v: unknown) => ((l.op = m), (l.valor = v), c);
      c.then = (r: (v: unknown) => unknown) =>
        r({ data: l.op === "select" ? (respuestas[tabla]?.shift() ?? []) : null, error: null });
      return c;
    },
  };
}
const ORG = { id: "org-1", locale: "es", settings: {} };

describe("la pasada del vigía", () => {
  it("abre un aviso por conversación, en el idioma de la empresa y con su organización", async () => {
    const db = doble({ agent_inbox_items: [[], []], conversations: [[conv("c1", 45, null)]] });
    expect(await vigilarSinRespuesta(db as never, ORG, AHORA)).toEqual({ abiertos: 1, cerrados: 0 });
    const alta = db.llamadas.find((l) => l.op === "insert")!;
    expect(alta.valor).toEqual([
      expect.objectContaining({ organization_id: "org-1", kind: "cliente_sin_respuesta", ref_id: "c1", title: "Un cliente espera respuesta hace más de 30 minutos" }),
    ]);
    for (const l of db.llamadas.filter((x) => x.op === "select")) expect(l.filtros).toContainEqual(["organization_id", "org-1"]);
  });
  it("no repite el aviso de la misma espera, aunque alguien lo haya cerrado", async () => {
    const db = doble({ agent_inbox_items: [[], [{ ref_id: "c1", created_at: hace(10) }]], conversations: [[conv("c1", 45, null)]] });
    expect((await vigilarSinRespuesta(db as never, ORG, AHORA)).abiertos).toBe(0);
  });
  it("cierra el aviso cuando ya se respondió", async () => {
    const db = doble({
      agent_inbox_items: [[{ id: "i1", ref_id: "c1" }]],
      conversations: [[{ ...conv("c1", 45, 2), status: "open" }], []],
    });
    expect(await vigilarSinRespuesta(db as never, ORG, AHORA)).toEqual({ abiertos: 0, cerrados: 1 });
  });
  it("apagado: cierra lo abierto y no abre nada", async () => {
    const db = doble({ agent_inbox_items: [[{ id: "i1", ref_id: "c1" }]], conversations: [[conv("c1", 45, null)]] });
    const org = { ...ORG, settings: { aviso_sin_respuesta: { ligado: false, minutos: 30 } } };
    expect(await vigilarSinRespuesta(db as never, org, AHORA)).toEqual({ abiertos: 0, cerrados: 1 });
  });
});
