/**
 * Ningún modelo de seguimiento instalado en español deja texto en portugués
 * (0.4.3). Antes, el paciente recibía "Oi! Ficamos de acertar o horário…".
 */
import { describe, expect, it } from "vitest";
import { MODELOS_DE_FOLLOWUP } from "@/lib/followup/modelos";
import { traduzirGrafoDoModelo } from "@/lib/followup/instalar-modelo";
import { flowGraphSchema } from "@/lib/followup/graph-schema";
import { validateFlowForPublish } from "@/lib/followup/validate-publish";
import { traduzir } from "@/lib/i18n/dicionario";

const t = (texto: string) => traduzir(texto, "es");
type No = { label?: string; config?: Record<string, unknown> };

describe("modelos de seguimiento en español", () => {
  for (const modelo of MODELOS_DE_FOLLOWUP) {
    it(`${modelo.id}: nombre, etiquetas, mensajes y ramas traducidos`, () => {
      expect(t(modelo.nome)).not.toBe(modelo.nome);
      const grafo = traduzirGrafoDoModelo(modelo.grafo as { nodes: No[] }, t) as { nodes: No[] };
      const originais = (modelo.grafo as { nodes: No[] }).nodes;
      grafo.nodes.forEach((no, i) => {
        const orig = originais[i]!;
        // "Espera 2 horas" se escribe igual en los dos idiomas.
        if (orig.label && !/^(Início|Espera \d+ horas?)$/.test(orig.label)) expect(no.label, orig.label).not.toBe(orig.label);
        const body = orig.config?.body;
        if (typeof body === "string") expect(no.config?.body, body).not.toBe(body);
        const note = orig.config?.note;
        if (typeof note === "string") expect(no.config?.note, note).not.toBe(note);
        const ramos = (no.config?.branches ?? []) as Array<{ pattern?: string }>;
        for (const r of ramos) expect(["quiero", "reagend"]).toContain(r.pattern);
      });
    });

    it(`${modelo.id}: el grafo traducido sigue siendo publicable`, () => {
      const parsed = flowGraphSchema.safeParse(traduzirGrafoDoModelo(modelo.grafo as { nodes: No[] }, t));
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(validateFlowForPublish(parsed.data).ok).toBe(true);
    });
  }

  it("sin traductor (pt-BR) el grafo queda igual", () => {
    const m = MODELOS_DE_FOLLOWUP[0]!;
    expect(traduzirGrafoDoModelo(m.grafo as { nodes: No[] }, (x) => x)).toEqual(m.grafo);
  });
});
