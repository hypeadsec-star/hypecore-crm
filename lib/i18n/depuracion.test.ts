import { describe, expect, it } from "vitest";

import { traduzir } from "./dicionario";

describe("frases que el motor dejó guardadas en portugués", () => {
  it("la línea de tiempo sale en español aunque el texto traiga nombres de etapas", () => {
    expect(traduzir("Movido de Nuevo contacto para Respondido", "es")).toBe("Pasó de Nuevo contacto a Respondido");
    expect(traduzir("Movido para Negociación", "es")).toBe("Pasó a Negociación");
    expect(traduzir("primeira mensagem recebida no chat do site", "es")).toBe("primer mensaje recibido en el chat de la web");
    expect(traduzir("Montando a lista", "es")).toBe("Armando la lista");
  });
  it("un texto escrito por el cliente no se toca", () => {
    expect(traduzir("Quiero moverme de Quito para Cuenca", "es")).toBe("Quiero moverme de Quito para Cuenca");
  });
});
