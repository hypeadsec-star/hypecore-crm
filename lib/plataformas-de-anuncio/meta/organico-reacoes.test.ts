import { describe, expect, it } from "vitest";

import { melhoresDoFacebook, reacoesDasEstatisticas } from "./organico-normalizacao";

describe("reações do Facebook pela estatística do post (0.4.6)", () => {
  it("soma o mapa por tipo", () => {
    const post = {
      id: "1",
      insights: { data: [{ name: "post_reactions_by_type_total", values: [{ value: { like: 3, love: 1 } }] }] },
    };
    expect(reacoesDasEstatisticas(post)).toBe(4);
    expect(melhoresDoFacebook([post], 3)[0]!.curtidas).toBe(4);
  });
  it("sem estatística é null, não zero", () => {
    expect(reacoesDasEstatisticas({ id: "2" })).toBeNull();
  });
  it("a contagem direta ainda vence", () => {
    const post = {
      id: "3",
      reactions: { summary: { total_count: 9 } },
      insights: { data: [{ name: "post_reactions_by_type_total", values: [{ value: { like: 1 } }] }] },
    };
    expect(melhoresDoFacebook([post], 3)[0]!.curtidas).toBe(9);
  });
});
