import { afterEach, describe, expect, it, vi } from "vitest";

import { lerDesempenhoOrganico, listarPaginasOrganicas } from "@/lib/plataformas-de-anuncio/meta/organico";
import {
  chaveOrganica,
  esvaziarCopiaOrganica,
  guardarNaCopia,
  lerDaCopia,
} from "@/lib/plataformas-de-anuncio/meta/organico-cache";

/**
 * O RESOLVEDOR ORGÂNICO NUNCA LANÇA E NUNCA APAGA O QUE DEU CERTO.
 *
 * `fetch` é trocado por um roteador de fixtures: o teste não toca a Graph. O que
 * se prova é o contrato da tela — a falha de UMA leitura (token sem
 * `read_insights`) vira aviso com o nome da permissão, e as outras leituras
 * seguem e chegam preenchidas.
 */

const PAGINA = {
  id: "111",
  name: "Clínica Aurora",
  access_token: "EAAPAGINA",
  followers_count: 5000,
  instagram_business_account: { id: "999", username: "aurora", followers_count: 12000 },
};

function resposta(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), { status });
}

function erroDaGraph(code: number, message: string, status = 403): Response {
  return resposta({ error: { code, message, type: "OAuthException" } }, status);
}

function roteador(regras: Array<[RegExp, () => Response]>) {
  const chamadas: Array<{ url: string; auth: string | null }> = [];
  vi.stubGlobal("fetch", async (entrada: string | URL, init?: RequestInit) => {
    const url = String(entrada);
    const headers = new Headers(init?.headers);
    chamadas.push({ url, auth: headers.get("authorization") });
    for (const [padrao, fazer] of regras) if (padrao.test(url)) return fazer();
    return erroDaGraph(100, "rota sem fixture", 400);
  });
  return chamadas;
}

afterEach(() => {
  vi.unstubAllGlobals();
  esvaziarCopiaOrganica();
});

describe("listarPaginasOrganicas", () => {
  it("lista as Páginas sem o token delas e manda o token do usuário no header", async () => {
    const chamadas = roteador([[/\/me\/accounts/, () => resposta({ data: [PAGINA] })]]);
    const r = await listarPaginasOrganicas("TOKEN-USUARIO");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.dados[0]).toMatchObject({ id: "111", instagram: { usuario: "aurora" } });
      expect(JSON.stringify(r.dados)).not.toContain("EAAPAGINA");
    }
    expect(chamadas[0]?.auth).toBe("Bearer TOKEN-USUARIO");
    expect(chamadas[0]?.url).not.toContain("TOKEN-USUARIO");
  });

  it("sem pages_show_list vira aviso de permissão, não exceção", async () => {
    roteador([[/\/me\/accounts/, () => erroDaGraph(200, "(#200) Requires pages_show_list permission")]]);
    const r = await listarPaginasOrganicas("t");
    expect(r).toEqual({
      ok: false,
      aviso: { tipo: "permissao", onde: "paginas", permissao: "pages_show_list", meta: { codigo: 200 } },
    });
  });

  it("rede caída e resposta fora do esquema viram indisponível", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("ECONNRESET");
    });
    expect(await listarPaginasOrganicas("t")).toEqual({
      ok: false,
      aviso: { tipo: "indisponivel", onde: "paginas" },
    });
    roteador([[/\/me\/accounts/, () => resposta({ data: "isto não é lista" })]]);
    expect(await listarPaginasOrganicas("t")).toMatchObject({ ok: false });
  });
});

describe("lerDesempenhoOrganico", () => {
  const agora = new Date("2026-12-13T12:00:00Z");

  it("falta de read_insights não derruba as publicações: o aviso cita a permissão", async () => {
    roteador([
      [/\/111\/insights/, () => erroDaGraph(10, "(#10) requires the 'read_insights' permission")],
      [
        /\/111\/posts/,
        () =>
          resposta({
            data: [{ id: "p1", message: "Oi", reactions: { summary: { total_count: 9 } } }],
          }),
      ],
      [/\/999\/insights/, () => resposta({ data: [{ name: "reach", total_value: { value: 77 } }] })],
      [
        /\/999\/media/,
        () =>
          resposta({
            data: [{ id: "m1", like_count: 5, comments_count: 1, timestamp: "2026-12-10T10:00:00+0000" }],
          }),
      ],
      [/\/m1\/insights/, () => resposta({ data: [{ name: "reach", values: [{ value: 300 }] }] })],
      // O cadastro da Página: a rota mais curta vem por último para não casar antes.
      [/\/111\?/, () => resposta(PAGINA)],
    ]);

    const r = await lerDesempenhoOrganico("TOKEN", "111", 7, agora);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const d = r.dados;

    expect(d.facebook.alcance).toBeNull();
    expect(d.facebook.melhores[0]).toMatchObject({ id: "p1", curtidas: 9 });
    expect(d.avisos).toContainEqual({
      tipo: "permissao",
      onde: "facebook_metricas",
      permissao: "read_insights",
      meta: { codigo: 10 },
    });
    // O aviso repetido (três métricas falharam) aparece uma vez.
    expect(d.avisos.filter((a) => a.onde === "facebook_metricas")).toHaveLength(1);
    expect(d.instagram?.alcance).toBe(77);
    expect(d.instagram?.melhores[0]).toMatchObject({ id: "m1", alcance: 300 });
    expect(d.periodo).toEqual({ dias: 7, de: "2026-12-06", ate: "2026-12-12" });
    expect(JSON.stringify(d)).not.toContain("EAAPAGINA");
  });

  it("lê as métricas do Facebook com o token DA Página, e não com o do usuário", async () => {
    const chamadas = roteador([
      [/\/111\/insights/, () => resposta({ data: [] })],
      [/\/111\/posts/, () => resposta({ data: [] })],
      [/\/999\//, () => resposta({ data: [] })],
      [/\/111\?/, () => resposta(PAGINA)],
    ]);
    await lerDesempenhoOrganico("TOKEN-USUARIO", "111", 28, agora);
    const insightsDoFacebook = chamadas.filter((c) => /\/111\/insights/.test(c.url));
    expect(insightsDoFacebook.length).toBeGreaterThan(0);
    for (const c of insightsDoFacebook) expect(c.auth).toBe("Bearer EAAPAGINA");
    expect(chamadas.find((c) => /\/111\?/.test(c.url))?.auth).toBe("Bearer TOKEN-USUARIO");
  });

  it("post recusado por permissão tenta de novo sem comentários e entrega as publicações", async () => {
    const chamadas = roteador([
      [/\/111\/insights/, () => resposta({ data: [] })],
      [
        /\/111\/posts.*comments/,
        () => erroDaGraph(10, "(#10) This endpoint requires the 'pages_read_engagement' permission"),
      ],
      [
        /\/111\/posts/,
        () =>
          resposta({
            data: [{ id: "111_1", message: "Post da Página", created_time: "2026-12-10T10:00:00+0000" }],
          }),
      ],
      [/\/999\//, () => resposta({ data: [] })],
      [/\/111\?/, () => resposta(PAGINA)],
    ]);
    const r = await lerDesempenhoOrganico("TOKEN-USUARIO", "111", 28, agora);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.dados.facebook.melhores.map((m) => m.id)).toEqual(["111_1"]);
      expect(r.dados.avisos.some((a) => a.onde === "facebook_posts")).toBe(false);
    }
    expect(chamadas.filter((c) => /\/111\/posts/.test(c.url)).length).toBe(2);
  });

  it("90 dias pedem o Instagram em 3 blocos e avisam que o alcance soma blocos", async () => {
    const chamadas = roteador([
      [/\/999\/insights/, () => resposta({ data: [{ name: "reach", total_value: { value: 10 } }] })],
      [/\/111\/insights/, () => resposta({ data: [] })],
      [/\/(111\/posts|999\/media)/, () => resposta({ data: [] })],
      [/\/111\?/, () => resposta(PAGINA)],
    ]);
    const r = await lerDesempenhoOrganico("t", "111", 90, agora);
    expect(chamadas.filter((c) => /\/999\/insights.*metric=reach/.test(c.url))).toHaveLength(3);
    expect(r.ok && r.dados.avisos).toContainEqual({ tipo: "incompleto", onde: "instagram_metricas" });
  });

  it("Página que o token não alcança devolve falha estruturada, sem lançar", async () => {
    roteador([[/\/111\?/, () => erroDaGraph(190, "Invalid OAuth access token", 401)]]);
    expect(await lerDesempenhoOrganico("t", "111", 7, agora)).toEqual({
      ok: false,
      aviso: { tipo: "token", onde: "facebook_conta", meta: { codigo: 190 } },
    });
  });
});

describe("cópia curta em memória", () => {
  it("a chave leva a organização: duas empresas não dividem cópia", () => {
    const a = chaveOrganica("org-a", "desempenho", "111", 7);
    const b = chaveOrganica("org-b", "desempenho", "111", 7);
    guardarNaCopia(a, { v: 1 });
    expect(lerDaCopia(a)).toEqual({ v: 1 });
    expect(lerDaCopia(b)).toBeNull();
  });

  it("vence em 5 minutos", () => {
    const k = chaveOrganica("org-a", "paginas");
    guardarNaCopia(k, { v: 1 }, 1_000);
    expect(lerDaCopia(k, 1_000 + 4 * 60_000)).toEqual({ v: 1 });
    expect(lerDaCopia(k, 1_000 + 5 * 60_000 + 1)).toBeNull();
  });
});

describe("diagnóstico: o código da Meta chega ao aviso", () => {
  it("guarda código, subcódigo e rastro, sem a mensagem nem o token", async () => {
    vi.stubGlobal("fetch", async () =>
      resposta(
        { error: { code: 100, error_subcode: 33, message: "Unsupported get request", fbtrace_id: "AbC123" } },
        400,
      ),
    );
    const r = await listarPaginasOrganicas("TOKEN-SECRETO");
    expect(r).toMatchObject({
      ok: false,
      aviso: { tipo: "indisponivel", onde: "paginas", meta: { codigo: 100, subcodigo: 33, traza: "AbC123" } },
    });
    expect(JSON.stringify(r)).not.toContain("TOKEN-SECRETO");
    expect(JSON.stringify(r)).not.toContain("Unsupported");
  });
});

