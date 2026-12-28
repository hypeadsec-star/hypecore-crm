import { afterEach, describe, expect, it, vi } from "vitest";

import { lerDesempenoDeTikTok, montarDesempenoDeTikTok } from "./desempenho-tiktok";

const BASE = { hasta: "2026-12-26", dias: 7 };

describe("TikTok orgánico", () => {
  it("suma el período, lo separa del anterior y ordena los videos por reproducciones", () => {
    const r = montarDesempenoDeTikTok({
      ...BASE,
      cuentaCruda: { data: [{ metrics: { follower_count: 12, followers_gained: 5, followers_lost: 1 } }] },
      diarioCrudo: {
        data: [
          { date: "2026-12-26", metrics: { video_views: 40, likes: 3, comments: 1, shares: null, profile_views: 2 } },
          { date: "2026-12-15", metrics: { video_views: 10, likes: 1 } },
        ],
      },
      videosCrudos: {
        data: [
          { platformPostId: "a", metrics: { views: 5 }, post: { content: "Uno", thumbnailUrl: "javascript:alert(1)" } },
          { platformPostId: "b", metrics: { views: 9, likes: 2 }, platformPostUrl: "https://www.tiktok.com/@x/video/1" },
        ],
      },
    });
    expect(r.seguidores).toBe(12);
    expect(r.seguidoresNuevos).toBe(4);
    expect(r.actual).toEqual({ reproducciones: 40, interacciones: 4, visitasAlPerfil: 2 });
    expect(r.anterior.reproducciones).toBe(10);
    expect(r.dias).toHaveLength(7);
    expect(r.mejores.map((v) => v.id)).toEqual(["b", "a"]);
    // Una dirección que no es https no llega a un href ni a un src.
    expect(r.mejores[1]!.miniatura).toBeNull();
  });

  it("cuenta nueva sin datos: todo ausente, nada en cero y sin lanzar", () => {
    const r = montarDesempenoDeTikTok({ ...BASE, cuentaCruda: null, diarioCrudo: { data: [] }, videosCrudos: "x" });
    expect(r.seguidores).toBeNull();
    expect(r.actual.reproducciones).toBeNull();
    expect(r.mejores).toEqual([]);
  });
});

describe("TikTok orgánico: la lectura", () => {
  afterEach(() => vi.unstubAllGlobals());

  const cuentas = (platform: string) => ({
    accounts: [{ _id: "c1", platform, username: "hypecore.ec", isActive: true, profileId: "p1" }],
  });

  it("sin cuenta de TikTok en el perfil devuelve null y no pide métricas", async () => {
    const f = vi.fn(async () => Response.json(cuentas("instagram")));
    vi.stubGlobal("fetch", f);
    expect(await lerDesempenoDeTikTok("k", "p1", 7)).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("pide las métricas en la versión 2 con la clave en la cabecera, y avisa si una lectura falló", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(String(url));
        if (String(url).includes("/v1/accounts")) return Response.json(cuentas("tiktok"));
        if (String(url).includes("/metrics/posts")) return new Response("{}", { status: 412 });
        return Response.json({ data: [{ metrics: { follower_count: 1 } }] });
      }),
    );
    const r = await lerDesempenoDeTikTok("clave-secreta", "p1", 7);
    expect(r?.seguidores).toBe(1);
    expect(r?.incompleto).toBe(true);
    expect(urls.filter((u) => u.includes("/v2/metrics/"))).toHaveLength(3);
    expect(urls.join(" ")).not.toContain("clave-secreta");
  });
});
