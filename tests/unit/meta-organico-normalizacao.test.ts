import { describe, expect, it } from "vitest";

import {
  InsightsCrusSchema,
  ListaDePaginasSchema,
  MidiasIgCrusSchema,
  PostsFbCrusSchema,
  avisoDeFalhaDaGraph,
  fatiarJanela,
  insightsDaMidia,
  janelaDoPeriodo,
  melhoresDoFacebook,
  melhoresDoInstagram,
  normalizarPaginas,
  somarAusentes,
  somarSerie,
  type InsightsDaMidia,
} from "@/lib/plataformas-de-anuncio/meta/organico-normalizacao";

/**
 * A LEITURA ORGÂNICA NORMALIZA A GRAPH SEM MENTIR, E DIZ QUAL PERMISSÃO FALTA.
 *
 * As fixtures têm o formato das respostas da Graph (`me/accounts`, `insights`,
 * `media`, `posts`). O que o teste fixa é o contrato que a tela usa: ausente é
 * `null` (nunca zero), o token da Página nunca sai, e uma recusa de permissão vira
 * aviso com a permissão certa — a da mensagem da plataforma quando ela a cita.
 */

const ME_ACCOUNTS = {
  data: [
    {
      id: "111",
      name: "Clínica Aurora",
      access_token: "EAAPAGINA-SEGREDO",
      followers_count: 5400,
      fan_count: 5100,
      picture: { data: { url: "https://cdn.exemplo/aurora.jpg" } },
      instagram_business_account: {
        id: "999",
        username: "clinica.aurora",
        name: "Clínica Aurora",
        followers_count: 12800,
        profile_picture_url: "https://cdn.exemplo/ig.jpg",
      },
    },
    { id: "222", name: "Bar Sin Instagram", fan_count: 300 },
    { id: "333" },
  ],
  paging: { cursors: { before: "a", after: "b" } },
};

describe("normalizarPaginas", () => {
  const paginas = normalizarPaginas(ListaDePaginasSchema.parse(ME_ACCOUNTS).data);

  it("junta a Página e o Instagram ligado a ela", () => {
    expect(paginas[0]).toEqual({
      id: "111",
      nome: "Clínica Aurora",
      seguidores: 5400,
      foto: "https://cdn.exemplo/aurora.jpg",
      instagram: {
        id: "999",
        usuario: "clinica.aurora",
        nome: "Clínica Aurora",
        seguidores: 12800,
        foto: "https://cdn.exemplo/ig.jpg",
      },
    });
  });

  it("cai em fan_count sem followers_count e deixa o Instagram nulo quando não há", () => {
    expect(paginas[1]).toMatchObject({ seguidores: 300, instagram: null });
  });

  it("Página sem nome nem números usa o id e devolve null — não zero", () => {
    expect(paginas[2]).toMatchObject({ nome: "333", seguidores: null, foto: null });
  });

  it("o token da Página NUNCA sai na resposta normalizada", () => {
    expect(JSON.stringify(paginas)).not.toContain("EAAPAGINA-SEGREDO");
    expect(JSON.stringify(paginas)).not.toContain("access_token");
  });
});

describe("somarSerie", () => {
  it("soma a série diária (Facebook)", () => {
    const i = InsightsCrusSchema.parse({
      data: [
        {
          name: "page_media_view",
          period: "day",
          values: [
            { value: 100, end_time: "2026-12-01T08:00:00+0000" },
            { value: 250, end_time: "2026-12-02T08:00:00+0000" },
          ],
        },
      ],
    });
    expect(somarSerie(i, "page_media_view")).toBe(350);
  });

  it("lê total_value (Instagram) e prefere ele à série", () => {
    const i = InsightsCrusSchema.parse({
      data: [{ name: "reach", period: "day", total_value: { value: 4321 } }],
    });
    expect(somarSerie(i, "reach")).toBe(4321);
  });

  it("zero real é zero; ausência é null", () => {
    const zero = InsightsCrusSchema.parse({
      data: [{ name: "views", total_value: { value: 0 } }],
    });
    expect(somarSerie(zero, "views")).toBe(0);
    expect(somarSerie(zero, "reach")).toBeNull();
    expect(somarSerie(InsightsCrusSchema.parse({ data: [] }), "reach")).toBeNull();
  });

  it("valor que não é número (breakdown, string) não vira número", () => {
    const i = InsightsCrusSchema.parse({
      data: [{ name: "page_post_engagements", values: [{ value: { like: 3 } }, { value: "7" }] }],
    });
    expect(somarSerie(i, "page_post_engagements")).toBeNull();
  });
});

describe("somarAusentes", () => {
  it("ignora ausentes, mas tudo ausente continua ausente", () => {
    expect(somarAusentes([3, null, 4])).toBe(7);
    expect(somarAusentes([null, null])).toBeNull();
    expect(somarAusentes([])).toBeNull();
  });
});

describe("melhoresDoInstagram", () => {
  const midias = MidiasIgCrusSchema.parse({
    data: [
      {
        id: "m1",
        caption: "  Antes e depois\n\ndo tratamento  ",
        media_type: "IMAGE",
        permalink: "https://instagram.com/p/m1",
        media_url: "https://cdn.exemplo/m1.jpg",
        timestamp: "2026-12-05T10:00:00+0000",
        like_count: 100,
        comments_count: 10,
      },
      {
        id: "m2",
        media_type: "VIDEO",
        media_product_type: "REELS",
        permalink: "https://instagram.com/reel/m2",
        thumbnail_url: "https://cdn.exemplo/m2-thumb.jpg",
        media_url: "https://cdn.exemplo/m2.mp4",
        like_count: 40,
        comments_count: 5,
      },
      { id: "m3", like_count: 1 },
    ],
  });

  const insights = new Map<string, InsightsDaMidia>([
    ["m2", { alcance: 9000, salvos: 300, compartilhamentos: 120 }],
    ["m1", { alcance: 2000, salvos: 20, compartilhamentos: 5 }],
  ]);

  it("ordena por interações (curtidas + comentários + salvos + compartilhamentos)", () => {
    const r = melhoresDoInstagram(midias.data, insights, 3);
    expect(r.map((p) => p.id)).toEqual(["m2", "m1", "m3"]);
    expect(r[0]).toMatchObject({ interacoes: 465, alcance: 9000, tipo: "REELS" });
    expect(r[1]).toMatchObject({ interacoes: 135 });
  });

  it("usa a miniatura do vídeo e normaliza o texto", () => {
    const r = melhoresDoInstagram(midias.data, insights, 3);
    expect(r[0]?.miniatura).toBe("https://cdn.exemplo/m2-thumb.jpg");
    expect(r[1]?.titulo).toBe("Antes e depois do tratamento");
  });

  it("sem insight a publicação fica na lista com alcance e salvos null — não zero", () => {
    const r = melhoresDoInstagram(midias.data, insights, 3);
    expect(r[2]).toMatchObject({ id: "m3", alcance: null, salvos: null, interacoes: 1 });
  });

  it("respeita o limite", () => {
    expect(melhoresDoInstagram(midias.data, insights, 1)).toHaveLength(1);
  });
});

describe("insightsDaMidia", () => {
  it("lê reach, saved e shares da resposta de insights da mídia", () => {
    const i = InsightsCrusSchema.parse({
      data: [
        { name: "reach", period: "lifetime", values: [{ value: 800 }] },
        { name: "saved", period: "lifetime", values: [{ value: 12 }] },
      ],
    });
    expect(insightsDaMidia(i)).toEqual({ alcance: 800, salvos: 12, compartilhamentos: null });
  });
});

describe("melhoresDoFacebook", () => {
  const posts = PostsFbCrusSchema.parse({
    data: [
      {
        id: "p1",
        message: "Promoção de verão",
        created_time: "2026-12-03T12:00:00+0000",
        permalink_url: "https://facebook.com/p1",
        full_picture: "https://cdn.exemplo/p1.jpg",
        reactions: { summary: { total_count: 30 } },
        comments: { summary: { total_count: 4 } },
        shares: { count: 6 },
      },
      { id: "p2", message: "Sem engajamento" },
      {
        id: "p3",
        reactions: { summary: { total_count: 90 } },
        comments: { summary: { total_count: 1 } },
      },
    ],
  });

  it("ordena por reações + comentários + compartilhamentos", () => {
    const r = melhoresDoFacebook(posts.data, 3);
    expect(r.map((p) => p.id)).toEqual(["p3", "p1", "p2"]);
    expect(r[1]).toMatchObject({
      interacoes: 40,
      link: "https://facebook.com/p1",
      miniatura: "https://cdn.exemplo/p1.jpg",
    });
  });

  it("post sem contagem entra com curtidas e comentários null", () => {
    const p2 = melhoresDoFacebook(posts.data, 3).find((p) => p.id === "p2");
    expect(p2).toMatchObject({ curtidas: null, comentarios: null, interacoes: 0 });
  });
});

describe("período", () => {
  const agora = new Date("2026-12-13T15:30:00Z");

  it("termina no início de hoje (UTC) e volta N dias", () => {
    const j = janelaDoPeriodo(7, agora);
    expect(new Date(j.ate * 1000).toISOString()).toBe("2026-12-13T00:00:00.000Z");
    expect(new Date(j.desde * 1000).toISOString()).toBe("2026-12-06T00:00:00.000Z");
  });

  it("fatia 90 dias em 3 blocos de 30, sem sobrepor nem deixar buraco", () => {
    const j = janelaDoPeriodo(90, agora);
    const fatias = fatiarJanela(j, 30);
    expect(fatias).toHaveLength(3);
    expect(fatias[0]?.desde).toBe(j.desde);
    expect(fatias[2]?.ate).toBe(j.ate);
    for (let i = 1; i < fatias.length; i++) expect(fatias[i]?.desde).toBe(fatias[i - 1]?.ate);
  });

  it("28 dias cabem numa fatia só", () => {
    expect(fatiarJanela(janelaDoPeriodo(28, agora), 30)).toHaveLength(1);
  });
});

describe("avisoDeFalhaDaGraph — a permissão que falta", () => {
  it("cita a permissão que a própria plataforma nomeia", () => {
    const a = avisoDeFalhaDaGraph({
      status: 403,
      codigo: 10,
      mensagem:
        "(#10) This endpoint requires the 'pages_read_engagement' permission or the 'Page Public Content Access' feature.",
      onde: "facebook_posts",
    });
    expect(a).toEqual({ tipo: "permissao", onde: "facebook_posts", permissao: "pages_read_engagement" });
  });

  it("sem permissão na mensagem, acusa a padrão da leitura", () => {
    expect(
      avisoDeFalhaDaGraph({ status: 400, codigo: 200, mensagem: "Permissions error", onde: "facebook_metricas" }),
    ).toEqual({ tipo: "permissao", onde: "facebook_metricas", permissao: "read_insights" });
    expect(
      avisoDeFalhaDaGraph({ status: 400, codigo: 10, mensagem: "x", onde: "instagram_metricas" }),
    ).toMatchObject({ permissao: "instagram_manage_insights" });
    expect(
      avisoDeFalhaDaGraph({ status: 400, codigo: 10, mensagem: "x", onde: "paginas" }),
    ).toMatchObject({ permissao: "pages_show_list" });
  });

  it("a faixa 200-299 e o código 3 são permissão", () => {
    for (const codigo of [3, 200, 230, 299]) {
      expect(
        avisoDeFalhaDaGraph({ status: 403, codigo, mensagem: "", onde: "instagram_conta" }).tipo,
      ).toBe("permissao");
    }
  });

  it("100 só é permissão quando a mensagem fala de permissão", () => {
    expect(
      avisoDeFalhaDaGraph({
        status: 400,
        codigo: 100,
        mensagem: "(#100) Insufficient permission to read instagram_basic",
        onde: "instagram_conta",
      }),
    ).toEqual({ tipo: "permissao", onde: "instagram_conta", permissao: "instagram_basic" });
    expect(
      avisoDeFalhaDaGraph({
        status: 400,
        codigo: 100,
        mensagem: "(#100) The value must be a valid insights metric",
        onde: "facebook_metricas",
      }).tipo,
    ).toBe("indisponivel");
  });

  it("token, cota e instabilidade são classes diferentes", () => {
    const base = { mensagem: "", onde: "paginas" } as const;
    expect(avisoDeFalhaDaGraph({ ...base, status: 400, codigo: 190 }).tipo).toBe("token");
    expect(avisoDeFalhaDaGraph({ ...base, status: 401, codigo: null }).tipo).toBe("token");
    expect(avisoDeFalhaDaGraph({ ...base, status: 400, codigo: 4 }).tipo).toBe("limite");
    expect(avisoDeFalhaDaGraph({ ...base, status: 400, codigo: 80002 }).tipo).toBe("limite");
    expect(avisoDeFalhaDaGraph({ ...base, status: 503, codigo: null }).tipo).toBe("indisponivel");
  });

  it("nunca lança com entrada estranha", () => {
    expect(() =>
      avisoDeFalhaDaGraph({ status: 0, codigo: NaN, mensagem: "\u0000", onde: "paginas" }),
    ).not.toThrow();
  });
});
