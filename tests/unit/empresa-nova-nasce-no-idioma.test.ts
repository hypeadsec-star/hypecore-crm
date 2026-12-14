/**
 * A EMPRESA NOVA NASCE NO IDIOMA DE QUEM SE CADASTROU.
 *
 * ─── O defeito ─────────────────────────────────────────────────────────────
 *
 * Quem se cadastrava numa tela em espanhol, confirmava o e-mail e caía num
 * onboarding inteiro em português: a organização nascia com os defaults da
 * coluna (`pt-BR`, `America/Sao_Paulo`, `BRL`), e a interface de quem não
 * escolheu idioma próprio segue o da organização.
 *
 * Este arquivo cobra as três metades:
 *   1. a REGRA (`perfilDaEmpresaNova`): idioma da tela, fuso do navegador,
 *      moeda do país — e o caminho `pt-BR` INTACTO;
 *   2. o PROVISIONAMENTO grava a regra no INSERT da organização;
 *   3. a entrada com Google leva as mesmas pistas pela URL de volta.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { perfilDaEmpresaNova, pistasParaGuardar } from "@/lib/auth/perfil-da-empresa-nova";
import { urlDeRetornoDoGoogle } from "@/lib/auth/entrada-com-google";
import { paisesOferecidos } from "@/lib/legal/perfil-do-pais";
import { MOEDAS_SERVIDAS } from "@/lib/money";
import { FUSOS_OFERECIDOS } from "@/lib/tempo/fusos";

describe("perfilDaEmpresaNova — a regra (HYPECORE: só Ecuador, só espanhol)", () => {
  it("⭐ toda empresa nasce es, EC, USD — qualquer que seja o idioma da tela ou do navegador", () => {
    const esperado = { locale: "es", timezone: "America/Guayaquil", currency: "USD", country: "EC" };
    expect(perfilDaEmpresaNova({})).toEqual(esperado);
    expect(perfilDaEmpresaNova({ idioma: "pt-BR", fuso: "America/Sao_Paulo", acceptLanguage: "pt-BR" }).locale).toBe("es");
    expect(perfilDaEmpresaNova({ idioma: "es", acceptLanguage: "es-MX,es;q=0.9" })).toEqual(esperado);
    expect(perfilDaEmpresaNova({ idioma: "xx", acceptLanguage: "pt-PT" })).toEqual(esperado);
  });

  it("o país gravado é sempre um que o seletor OFERECE (senão Configurações recusaria salvar)", () => {
    for (const fuso of FUSOS_OFERECIDOS.map((f) => f.codigo)) {
      const perfil = perfilDaEmpresaNova({ idioma: "es", fuso });
      expect(paisesOferecidos().map((p) => p.codigo), fuso).toContain(perfil.country);
    }
  });

  it("o fuso do navegador vale quando é um fuso que Configurações consegue mostrar", () => {
    expect(perfilDaEmpresaNova({ idioma: "es", fuso: "America/Bogota" }).timezone).toBe("America/Bogota");
    // recusado pelo Intl, ou válido mas fora das opções: cai em Guayaquil
    expect(perfilDaEmpresaNova({ idioma: "es", fuso: "America/Ciudad de México" }).timezone).toBe("America/Guayaquil");
    expect(perfilDaEmpresaNova({ idioma: "es", fuso: "America/Caracas" }).timezone).toBe("America/Guayaquil");
  });

  it("toda moeda gravada é servida, e todo fuso gravado é oferecido", () => {
    for (const codigo of FUSOS_OFERECIDOS.map((f) => f.codigo)) {
      const perfil = perfilDaEmpresaNova({ idioma: "es", fuso: codigo });
      expect(perfil.timezone, codigo).toBe(codigo);
      expect(MOEDAS_SERVIDAS as readonly string[], codigo).toContain(perfil.currency);
    }
  });

  it("pistasParaGuardar: só idioma servido e fuso que existe", () => {
    expect(pistasParaGuardar({ idioma: "es", fuso: "America/Mexico_City" })).toEqual({
      idioma: "es",
      fuso: "America/Mexico_City",
    });
    expect(pistasParaGuardar({ idioma: "xx-YY", fuso: "Lua/Base" })).toEqual({});
    expect(pistasParaGuardar({ idioma: 42, fuso: "x".repeat(200) })).toEqual({});
  });
});

describe("urlDeRetornoDoGoogle — as pistas atravessam o Google", () => {
  it("⭐ idioma e fuso vão na URL de volta, saneados", () => {
    const url = new URL(
      urlDeRetornoDoGoogle("https://crm.exemplo", { idioma: "es", fuso: "America/Mexico_City" }),
    );
    expect(url.searchParams.get("idioma")).toBe("es");
    expect(url.searchParams.get("fuso")).toBe("America/Mexico_City");
  });

  it("sem pistas (ou adulteradas), a URL é a de sempre", () => {
    expect(urlDeRetornoDoGoogle("https://crm.exemplo", {})).toBe(
      "https://crm.exemplo/auth/callback",
    );
    expect(urlDeRetornoDoGoogle("https://crm.exemplo", { idioma: "xx", fuso: "nada" })).toBe(
      "https://crm.exemplo/auth/callback",
    );
  });
});

// ── 2. o provisionamento ─────────────────────────────────────────────────────

interface Escrita {
  tabela: string;
  op: "insert" | "update" | "select";
  payload: Record<string, unknown> | null;
  filtros: Record<string, unknown>;
}
const escritas: Escrita[] = [];

function bancoFalso() {
  return {
    from: (tabela: string) => {
      const e: Escrita = { tabela, op: "select", payload: null, filtros: {} };
      const responder = () => {
        if (tabela === "user_organizations" && e.op === "select")
          return { data: null, error: null };
        if (tabela === "organizations" && e.op === "insert")
          return { data: { id: "org-nova", slug: "x" }, error: null };
        if (tabela === "crm_pipelines") return { data: { id: "funil-1" }, error: null };
        if (e.op === "update") return { data: [{ id: "linha" }], error: null };
        return { data: null, error: null };
      };
      const b = {
        select: () => b,
        insert: (p: Record<string, unknown>) => {
          e.op = "insert";
          e.payload = p;
          escritas.push(e);
          return b;
        },
        update: (p: Record<string, unknown>) => {
          e.op = "update";
          e.payload = p;
          escritas.push(e);
          return b;
        },
        eq: (c: string, v: unknown) => {
          e.filtros[c] = v;
          return b;
        },
        is: (c: string, v: unknown) => {
          e.filtros[c] = v;
          return b;
        },
        in: (c: string, v: unknown) => {
          e.filtros[`in:${c}`] = v;
          return b;
        },
        limit: () => b,
        single: async () => responder(),
        maybeSingle: async () => responder(),
        then: (ok: (r: unknown) => unknown) => Promise.resolve(responder()).then(ok),
      };
      return b;
    },
  };
}

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => bancoFalso() }));
vi.mock("@/lib/audit", () => ({ audit: vi.fn(async () => undefined) }));

describe("ensureTenantForUser — a empresa nasce com o perfil", () => {
  beforeEach(() => {
    escritas.length = 0;
  });

  it("⭐ cadastro em espanhol: o INSERT da organização leva es, EC, USD e o fuso do navegador", async () => {
    const { ensureTenantForUser } = await import("@/lib/auth/provision");
    await ensureTenantForUser({
      id: "u-1",
      email: "dueno@ferreteria.test",
      user_metadata: {
        org_name: "Ferretería",
        idioma_do_cadastro: "es",
        fuso_do_cadastro: "America/Bogota",
      },
    });

    const org = escritas.find((e) => e.tabela === "organizations" && e.op === "insert");
    expect(org?.payload).toMatchObject({
      locale: "es",
      timezone: "America/Bogota",
      currency: "USD",
      country: "EC",
    });
  });

  it("⭐ cadastro em português: a empresa nasce em espanhol e Ecuador do mesmo jeito", async () => {
    const { ensureTenantForUser } = await import("@/lib/auth/provision");
    await ensureTenantForUser({
      id: "u-2",
      email: "dono@loja.com.br",
      user_metadata: {
        org_name: "Loja",
        idioma_do_cadastro: "pt-BR",
        fuso_do_cadastro: "America/Sao_Paulo",
      },
    });

    const org = escritas.find((e) => e.tabela === "organizations" && e.op === "insert");
    expect(org?.payload).toMatchObject({ locale: "es", currency: "USD", country: "EC" });
  });

  it("conta antiga, sem pistas no metadado: nasce com o padrão do Ecuador", async () => {
    const { ensureTenantForUser } = await import("@/lib/auth/provision");
    await ensureTenantForUser(
      { id: "u-3", email: "x@y.test", user_metadata: { org_name: "X" } },
      { pistas: { acceptLanguage: "pt-BR,pt;q=0.9" } },
    );
    const org = escritas.find((e) => e.tabela === "organizations" && e.op === "insert");
    expect(org?.payload).toMatchObject({
      locale: "es",
      timezone: "America/Guayaquil",
      currency: "USD",
      country: "EC",
    });
  });

  it("a URL de volta do Google vale como pista de fuso", async () => {
    const { ensureTenantForUser } = await import("@/lib/auth/provision");
    await ensureTenantForUser(
      { id: "u-4", email: "g@y.test", user_metadata: { org_name: "G", idioma_do_cadastro: "es" } },
      { source: "signup", pistas: { idioma: "pt-BR", fuso: "Europe/Madrid" } },
    );
    const org = escritas.find((e) => e.tabela === "organizations" && e.op === "insert");
    expect(org?.payload).toMatchObject({ locale: "es", timezone: "Europe/Madrid", currency: "USD", country: "EC" });
  });
});
