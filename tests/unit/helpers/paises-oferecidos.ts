import { afterEach, beforeEach } from "vitest";

import { PAISES_OFERECIDOS } from "@/lib/legal/perfil-do-pais";

/**
 * Em produção o seletor de país oferece só Ecuador (decisão do dono da
 * HYPECORE). Os testes que provam o MECANISMO do seletor — fuso sugerido,
 * rótulos da organização, aviso de revisão por IA — precisam de mais de um país;
 * este helper oferece `codigos` enquanto cada caso roda e devolve a lista de
 * produção depois, para um teste não vazar o país para o seguinte.
 */
export function oferecerPaisesNoTeste(...codigos: string[]): void {
  beforeEach(() => {
    for (const codigo of codigos) if (!PAISES_OFERECIDOS.includes(codigo)) PAISES_OFERECIDOS.push(codigo);
  });
  afterEach(() => {
    PAISES_OFERECIDOS.splice(0, PAISES_OFERECIDOS.length, "EC");
  });
}
