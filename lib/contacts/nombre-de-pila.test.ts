import { describe, expect, it } from "vitest";

import { nombreDePila } from "./nombre-de-pila";

describe("nombreDePila", () => {
  it.each([
    ["María José Pérez", "María"],
    ["JUAN carlos", "Juan"],
    ["🌸 Fer 🌸", "Fer"],
    ["Dra. Alejandra Fonseca", "Alejandra"],
  ])("%s es una persona", (entrada, nombre) => {
    expect(nombreDePila(entrada)).toEqual({ nombre, certeza: "persona" });
  });

  it.each(["Pizzería Don Luis", "Hypecore Agencia", "Clínica Santa María", "quito_style", "@tiendaec", "+593 96 314 2256", "Spa & Relax", "🔥🔥", "", null])(
    "%s nunca se usa para saludar",
    (entrada) => {
      expect(nombreDePila(entrada)).toEqual({ nombre: null, certeza: "no" });
    },
  );

  it.each(["Amawta", "Carla Estética", "Shakti"])("%s queda en duda: el asistente no lo usa", (entrada) => {
    expect(nombreDePila(entrada).certeza).toBe("dudoso");
  });
});
