import { describe, expect, it } from "vitest";

import { comparar, dividir, listaDeDias, sumar } from "./comparacao";

describe("métricas: comparación con el período anterior", () => {
  it("más conversaciones es mejor; más costo es peor", () => {
    expect(comparar(12, 10)).toEqual({ porcentaje: 20, lectura: "mejor" });
    expect(comparar(12, 10, "baja")).toEqual({ porcentaje: 20, lectura: "peor" });
    expect(comparar(8, 10, "baja")).toEqual({ porcentaje: -20, lectura: "mejor" });
  });

  it("gastar más no es ni bueno ni malo", () => {
    expect(comparar(20, 10, "neutro")).toEqual({ porcentaje: 100, lectura: "igual" });
  });

  it("sin base no inventa un porcentaje", () => {
    expect(comparar(5, 0).porcentaje).toBeNull();
    expect(comparar(5, null).lectura).toBe("sin_base");
    expect(comparar(null, 5).lectura).toBe("sin_base");
  });

  it("ausente no es cero", () => {
    expect(sumar([null, undefined])).toBeNull();
    expect(sumar([null, 2, 3])).toBe(5);
    expect(dividir(21.07, 0)).toBeNull();
    expect(dividir(10, 4)).toBe(2.5);
  });

  it("arma los días en orden, cruzando el mes", () => {
    expect(listaDeDias("2027-01-02", 4)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });
});
