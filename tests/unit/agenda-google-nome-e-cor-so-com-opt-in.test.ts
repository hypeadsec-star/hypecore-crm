/**
 * O NOME E A COR DO EVENTO DO GOOGLE SÓ ENTRAM NO LOTE COM O OPT-IN DA CONEXÃO.
 *
 * Fixtures, sem rede. Prende o primeiro portão (o TypeScript do sincronizador);
 * o segundo — o `case when v_share` de `fn_google_calendar` — é prendido em
 * `ocupacao-do-google-nao-expoe-titulo.test.ts` (lê o SQL) e medido no banco em
 * `tests/invariants/agenda-nome-e-cor-do-google.test.ts`.
 */
import { describe, expect, it } from "vitest";

import { camposDeNomeECor } from "@/lib/agenda/google/calendar-executor";

describe("camposDeNomeECor", () => {
  const evento = { summary: "  Publicación AECCPRE – carrusel  ", colorId: "10" };

  it("sem opt-in o título e a cor saem NULOS — o comportamento da migration 0225", () => {
    expect(camposDeNomeECor(evento, false)).toEqual({ title: null, color_id: null });
  });

  it("com opt-in leva o título aparado e a cor", () => {
    expect(camposDeNomeECor(evento, true)).toEqual({
      title: "Publicación AECCPRE – carrusel",
      color_id: "10",
    });
  });

  it("limita o título a 200 caracteres", () => {
    const { title } = camposDeNomeECor({ summary: "x".repeat(500) }, true);
    expect(title).toHaveLength(200);
  });

  it("título vazio ou só espaços vira nulo, e cor ausente também", () => {
    expect(camposDeNomeECor({ summary: "   " }, true)).toEqual({ title: null, color_id: null });
    expect(camposDeNomeECor({ summary: null, colorId: null }, true)).toEqual({
      title: null,
      color_id: null,
    });
  });

  it("CONTROLE: o dublê distingue ligado de desligado", () => {
    expect(camposDeNomeECor(evento, true)).not.toEqual(camposDeNomeECor(evento, false));
  });
});
