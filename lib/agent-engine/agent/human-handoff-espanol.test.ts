/**
 * El pedido explícito de una persona también se reconoce en español (0.4.3).
 * Antes, los patrones fijos solo entendían portugués ("falar com atendente"),
 * y un cliente que escribía "quiero hablar con una persona" dependía de que
 * el modelo lo notara.
 */
import { describe, expect, it } from "vitest";
import { detectHumanHandoffRequest } from "@/lib/agent-engine/agent/human-handoff";

describe("pedido de persona en español", () => {
  it.each([
    "quiero hablar con una persona",
    "Puedo hablar con un asesor?",
    "necesito hablar con alguien por favor",
    "quisiera comunicarme con un agente",
    "pásame con una persona",
    "comuníqueme con un asesor",
    "prefiero atención humana",
    "es una persona real?",
    "quiero un humano de verdad",
  ])("reconoce: %s", (mensaje) => {
    expect(detectHumanHandoffRequest(mensaje)).toBe(true);
  });

  it.each([
    "hola, cuánto cuesta el plan?",
    "tengo una clínica y quiero más pacientes",
    "hablamos mañana",
    "la persona que me atendió fue muy amable",
  ])("no confunde: %s", (mensaje) => {
    expect(detectHumanHandoffRequest(mensaje)).toBe(false);
  });

  it("sigue reconociendo el portugués", () => {
    expect(detectHumanHandoffRequest("quero falar com um atendente")).toBe(true);
  });
});

import { comLembreteDeIdioma, diretivaDeIdioma, DIRETIVA_DE_IDIOMA_PT } from "@/lib/agent-engine/agent/idioma-do-turno";

describe("recordatorio de idioma en las correcciones del envío (0.4.3)", () => {
  it("en español añade el recordatorio traducido al mensaje de error", () => {
    const r = comLembreteDeIdioma({ ok: false, error: { code: "x", message: "Reescreva." } }, "es");
    expect(r.error.message).toContain("Reescreva.");
    expect(r.error.message).toContain("Al reescribir, el mensaje al cliente va en el idioma de la conversación");
  });
  it("no toca un envío aceptado ni el portugués", () => {
    const ok = { ok: true, id: 1 };
    expect(comLembreteDeIdioma(ok, "es")).toBe(ok);
    const erro = { ok: false, error: { code: "x", message: "Reescreva." } };
    expect(comLembreteDeIdioma(erro, "pt-BR")).toBe(erro);
  });
  it("la directiva de idioma del sistema sale en español", () => {
    expect(diretivaDeIdioma("es")).not.toBe(DIRETIVA_DE_IDIOMA_PT);
    expect(diretivaDeIdioma("es").toLowerCase()).toContain("español");
  });
});
