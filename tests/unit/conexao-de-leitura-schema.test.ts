import { describe, expect, it } from "vitest";

import {
  entradaDeConexaoDeLeituraSchema as schema,
  normalizarAnunciantesTikTok,
  normalizarContaDeLeitura,
  normalizarContaLinkedIn,
} from "@/lib/plataformas-de-anuncio/conexao-de-leitura";
import { diasDoPeriodo, periodoPadrao } from "@/lib/plataformas-de-anuncio/periodo";

/** Token de mentira, só no tamanho que o schema exige. Nenhuma credencial real. */
const TOKEN = "t".repeat(30);

describe("schema da conexão de leitura", () => {
  it("aceita as três plataformas e rejeita google_ads (sem leitor)", () => {
    for (const platform of ["meta_ads", "tiktok_ads", "linkedin_ads"]) {
      expect(schema.safeParse({ platform, access_token: TOKEN }).success).toBe(true);
    }
    expect(schema.safeParse({ platform: "google_ads", access_token: TOKEN }).success).toBe(false);
    expect(schema.safeParse({ platform: "x", access_token: TOKEN }).success).toBe(false);
  });

  it("exige token de pelo menos 20 caracteres, mas deixa omiti-lo (manter o gravado)", () => {
    expect(schema.safeParse({ platform: "tiktok_ads", access_token: "curto" }).success).toBe(false);
    expect(schema.safeParse({ platform: "tiktok_ads" }).success).toBe(true);
  });

  it("distingue não mexer (undefined) de limpar (null ou vazio)", () => {
    const naoMexe = schema.parse({ platform: "linkedin_ads" });
    expect(naoMexe.default_account_id).toBeUndefined();
    expect(schema.parse({ platform: "linkedin_ads", default_account_id: null }).default_account_id).toBeNull();
    expect(schema.parse({ platform: "linkedin_ads", default_account_id: "  " }).default_account_id).toBeNull();
  });

  it("Meta aceita act_<id> e completa o prefixo de dígitos soltos", () => {
    expect(schema.parse({ platform: "meta_ads", default_account_id: "act_123" }).default_account_id).toBe("act_123");
    expect(schema.parse({ platform: "meta_ads", default_account_id: "123" }).default_account_id).toBe("act_123");
    expect(schema.safeParse({ platform: "meta_ads", default_account_id: "act_x" }).success).toBe(false);
  });

  it("TikTok: lista de ids só com dígitos, normalizada e sem repetição", () => {
    const r = schema.parse({ platform: "tiktok_ads", default_account_id: " 111 , 222;333\n111 " });
    expect(r.default_account_id).toBe("111,222,333");
    expect(schema.safeParse({ platform: "tiktok_ads", default_account_id: "12a" }).success).toBe(false);
    expect(schema.safeParse({ platform: "tiktok_ads", default_account_id: "act_123" }).success).toBe(false);
  });

  it("LinkedIn: aceita com ou sem prefixo e grava só o número", () => {
    for (const entrada of ["510000001", "urn:li:sponsoredAccount:510000001", "sponsoredAccount:510000001"]) {
      expect(schema.parse({ platform: "linkedin_ads", default_account_id: entrada }).default_account_id).toBe("510000001");
    }
    const ruim = schema.safeParse({ platform: "linkedin_ads", default_account_id: "urn:li:sponsoredCampaign:1" });
    expect(ruim.success).toBe(false);
    if (!ruim.success) expect(ruim.error.issues[0]?.path).toEqual(["default_account_id"]);
  });
});

describe("normalizadores de conta", () => {
  it("TikTok recusa lista vazia e acima do teto", () => {
    expect(normalizarAnunciantesTikTok("")).toBeNull();
    expect(normalizarAnunciantesTikTok(Array.from({ length: 21 }, (_, i) => String(i + 1)).join(","))).toBeNull();
    expect(normalizarAnunciantesTikTok("5")).toEqual(["5"]);
  });

  it("normalizarContaDeLeitura despacha por plataforma", () => {
    expect(normalizarContaDeLeitura("tiktok_ads", "1, 2")).toBe("1,2");
    expect(normalizarContaDeLeitura("linkedin_ads", "urn:li:sponsoredAccount:9")).toBe("9");
    expect(normalizarContaDeLeitura("meta_ads", "act_9")).toBe("act_9");
    expect(normalizarContaDeLeitura("meta_ads", "9")).toBe("act_9");
    expect(normalizarContaLinkedIn("abc")).toBeNull();
  });
});

describe("período", () => {
  it("o padrão são 7 dias terminando ontem", () => {
    const p = periodoPadrao(new Date("2026-12-13T15:00:00Z"));
    expect(p).toEqual({ from: "2026-12-06", to: "2026-12-12" });
    expect(diasDoPeriodo(p.from, p.to)).toBe(7);
  });
});
