import { expect, it } from "vitest";

import { dinero, tagDeCifras } from "./formato";

it("escribe el dinero como en Ecuador y no rompe con una moneda inválida", () => {
  expect(dinero(4.214, "USD", "es").replace(/\s/g, "")).toBe("$4,21");
  expect(dinero(null, "USD", "es")).toBe("—");
  expect(dinero(3, "no-es-moneda", "es")).toBe("3");
  expect((2355).toLocaleString(tagDeCifras("es"))).toBe("2.355");
});
