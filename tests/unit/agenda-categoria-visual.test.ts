import { describe, expect, it } from "vitest";

import { categoriaDoTitulo, categoriaVisual } from "@/lib/agenda/categoria-visual";

describe("categoriaVisual — cor e ícone da agenda por tipo de atividade", () => {
  it.each([
    "Publicación AECCPRE – carrusel",
    "Post semanal Wayu",
    "Reel Belapiel",
    "Historia del lunes",
    "Stories Al Rojo Vivo",
    "Contenido de mayo",
    "Publicação do carrossel",
  ])("%s → publicação", (titulo) => {
    expect(categoriaDoTitulo(titulo)).toBe("publicacao");
  });

  it.each([
    "Reunión Wayu",
    "Reunion con Caro Almeida",
    "Llamada con Marjorie",
    "Call de seguimiento",
    "Meet con el equipo",
    "Diagnóstico Belapiel",
    "Reunião de alinhamento",
  ])("%s → reunião", (titulo) => {
    expect(categoriaDoTitulo(titulo)).toBe("reuniao");
  });

  it.each([
    "Entrega de propuesta Total Food",
    "Propuesta AdsLab V2",
    "Deadline informe mensual",
    "Vence la factura",
    "Entregável do mês",
  ])("%s → entrega", (titulo) => {
    expect(categoriaDoTitulo(titulo)).toBe("entrega");
  });

  it.each(["URGENTE: cambiar anuncio", "Urgent call", "Revisar pauta !!", "!! Pagar Meta Ads"])(
    "%s → urgente",
    (titulo) => {
      expect(categoriaDoTitulo(titulo)).toBe("urgente");
    },
  );

  it("urgente ganha de qualquer outra palavra", () => {
    expect(categoriaDoTitulo("Reunión urgente Wayu")).toBe("urgente");
    expect(categoriaDoTitulo("Publicación urgente")).toBe("urgente");
  });

  it("ignora acento e caixa", () => {
    expect(categoriaDoTitulo("PUBLICACIÓN")).toBe("publicacao");
    expect(categoriaDoTitulo("reunión")).toBe("reuniao");
  });

  it("casa por palavra (prefixo), não por pedaço solto", () => {
    expect(categoriaDoTitulo("Postergar tarea")).toBe("padrao");
    expect(categoriaDoTitulo("Impuestos")).toBe("padrao");
    expect(categoriaDoTitulo("Compost")).toBe("padrao");
  });

  it("sem palavra reconhecida é padrão — inclusive o rótulo de quem não optou", () => {
    expect(categoriaDoTitulo("Ocupado")).toBe("padrao");
    expect(categoriaDoTitulo("")).toBe("padrao");
    expect(categoriaDoTitulo(null)).toBe("padrao");
    expect(categoriaDoTitulo(undefined)).toBe("padrao");
    expect(categoriaDoTitulo("Agendamento")).toBe("padrao");
  });

  describe("cor do Google, só quando o título não disse nada", () => {
    it.each([
      ["11", "urgente"],
      ["10", "publicacao"],
      ["2", "publicacao"],
      ["5", "entrega"],
      ["6", "entrega"],
      ["1", "padrao"],
      ["9", "padrao"],
    ] as const)("colorId %s → %s", (cor, esperado) => {
      expect(categoriaVisual("Cosa sin palabra clave", cor)).toBe(esperado);
    });

    it("a palavra do título vence a cor", () => {
      expect(categoriaVisual("Reunión Wayu", "11")).toBe("reuniao");
    });

    it("sem cor e sem palavra, padrão", () => {
      expect(categoriaVisual("Ocupado", null)).toBe("padrao");
      expect(categoriaVisual("Ocupado", undefined)).toBe("padrao");
      expect(categoriaVisual("Ocupado", "")).toBe("padrao");
    });
  });
});
