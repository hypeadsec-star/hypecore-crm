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
