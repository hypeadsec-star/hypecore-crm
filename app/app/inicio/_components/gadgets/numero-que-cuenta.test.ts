import { describe, expect, it } from "vitest";

import { noMolde } from "./GadgetBase";

describe("noMolde — o número que sobe mantém o formato do idioma", () => {
  it("põe o separador de milhar só quando há dígitos à esquerda", () => {
    expect(noMolde("1.234", 1234)).toBe("1.234");
    expect(noMolde("1.234", 56)).toBe("56");
    expect(noMolde("1.234", 0)).toBe("0");
  });
  it("decimal segue o molde", () => {
    expect(noMolde("12,5", 125)).toBe("12,5");
    expect(noMolde("12,5", 63)).toBe("6,3");
  });
  it("número sem separador", () => {
    expect(noMolde("264", 264)).toBe("264");
    expect(noMolde("264", 7)).toBe("7");
  });
});
