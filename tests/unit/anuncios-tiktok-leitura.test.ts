import { describe, expect, it } from "vitest";

import { montarLinha, numero, ordenarPorGasto, partesDaData } from "@/lib/plataformas-de-anuncio/desempenho";
import {
  classificarErroTikTok,
  normalizarContas,
  normalizarRelatorio,
  statusDoAnunciante,
  totalDePaginas,
} from "@/lib/plataformas-de-anuncio/tiktok/insights";

/**
 * A leitura do TikTok Ads, sem rede: o que a API devolve (fixtures no formato da
 * Marketing API v1.3) vira o formato da casa. As fixtures usam ids e nomes
 * inventados — nenhum dado de conta real.
 */

const FIXTURE_ANUNCIANTES = {
  list: [
    { advertiser_id: "7000000000000000001", name: "Clinica Exemplo", currency: "usd", status: "STATUS_ENABLE" },
    { advertiser_id: 7000002, currency: "BRL", status: "STATUS_DISABLE" },
    { advertiser_id: "7000000000000000003", name: "Em revisao", status: "STATUS_PENDING_CONFIRM" },
  ],
};

const FIXTURE_RELATORIO = {
  list: [
    {
      dimensions: { campaign_id: "1001" },
      metrics: {
        campaign_name: "Reels Verano",
        spend: "120.50",
        impressions: "10000",
        reach: "8000",
        clicks: "250",
        ctr: "2.50",
        cpc: "0.48",
        cpm: "12.05",
        conversion: "10",
        cost_per_conversion: "12.05",
        video_play_actions: "6500",
        frequency: "1.25",
      },
    },
    {
      // Campanha que não veiculou: o TikTok manda "-" nas razões.
      dimensions: { campaign_id: "1002" },
      metrics: {
        campaign_name: "Pausada",
        spend: "0.00",
        impressions: "0",
        reach: "0",
        clicks: "0",
        ctr: "-",
        cpc: "-",
        cpm: "-",
        conversion: "0",
        cost_per_conversion: "-",
      },
    },
    {
      // Sem nome e sem razões: o que falta é derivado do que veio.
      dimensions: { campaign_id: "1003" },
      metrics: { spend: "300", impressions: "20000", clicks: "400", conversion: "6" },
    },
  ],
  page_info: { page: 1, page_size: 200, total_number: 3, total_page: 1 },
};

describe("numero", () => {
  it("lê texto numérico e rejeita traço, vazio e lixo", () => {
    expect(numero("12.34")).toBe(12.34);
    expect(numero(7)).toBe(7);
    expect(numero("-")).toBeNull();
    expect(numero("")).toBeNull();
    expect(numero(undefined)).toBeNull();
    expect(numero("abc")).toBeNull();
    expect(numero(Number.NaN)).toBeNull();
  });
});

describe("normalizarContas (TikTok)", () => {
  it("normaliza id, nome, moeda e situação", () => {
    const contas = normalizarContas(FIXTURE_ANUNCIANTES);
    expect(contas).toEqual([
      { id: "7000000000000000001", nome: "Clinica Exemplo", moeda: "USD", status: 1 },
      { id: "7000002", nome: "7000002", moeda: "BRL", status: 2 },
      { id: "7000000000000000003", nome: "Em revisao", moeda: "USD", status: 7 },
    ]);
  });

  it("aceita a lista nua e devolve vazio para formato desconhecido", () => {
    expect(normalizarContas(FIXTURE_ANUNCIANTES.list)).toHaveLength(3);
    expect(normalizarContas({ outra: "coisa" })).toEqual([]);
    expect(normalizarContas(null)).toEqual([]);
  });

  it("mapeia o status do anunciante", () => {
    expect(statusDoAnunciante("STATUS_ENABLE")).toBe(1);
    expect(statusDoAnunciante("STATUS_CLOSE")).toBe(101);
    expect(statusDoAnunciante("STATUS_LIMIT")).toBe(2);
    expect(statusDoAnunciante(undefined)).toBe(2);
  });
});

describe("normalizarRelatorio (TikTok)", () => {
  const linhas = normalizarRelatorio(FIXTURE_RELATORIO);

  it("ordena por gasto, maior primeiro", () => {
    expect(linhas.map((l) => l.campanhaId)).toEqual(["1003", "1001", "1002"]);
  });

  it("usa o número da plataforma quando ele existe", () => {
    const l = linhas.find((x) => x.campanhaId === "1001")!;
    expect(l).toMatchObject({
      nome: "Reels Verano",
      gasto: 120.5,
      impressoes: 10000,
      alcance: 8000,
      cliques: 250,
      ctr: 2.5,
      cpc: 0.48,
      cpm: 12.05,
      frequencia: 1.25,
      resultados: 10,
      custoPorResultado: 12.05,
      reproducoes: 6500,
    });
  });

  it("deriva o que falta e usa #id sem nome", () => {
    const l = linhas.find((x) => x.campanhaId === "1003")!;
    expect(l.nome).toBe("#1003");
    expect(l.ctr).toBeCloseTo(2); // 400 / 20000
    expect(l.cpc).toBeCloseTo(0.75); // 300 / 400
    expect(l.cpm).toBeCloseTo(15); // 300 / 20000 * 1000
    expect(l.custoPorResultado).toBeCloseTo(50); // 300 / 6
    expect(l.alcance).toBeNull();
    expect(l.frequencia).toBeNull();
    expect(l.reproducoes).toBeNull();
  });

  it("campanha sem veiculação fica com ausência, não zero inventado", () => {
    const l = linhas.find((x) => x.campanhaId === "1002")!;
    expect(l.ctr).toBeNull();
    expect(l.cpc).toBeNull();
    expect(l.cpm).toBeNull();
    expect(l.custoPorResultado).toBeNull();
    expect(l.gasto).toBe(0);
  });

  it("devolve vazio para formato desconhecido e lê o total de páginas", () => {
    expect(normalizarRelatorio({ list: "x" })).toEqual([]);
    expect(totalDePaginas(FIXTURE_RELATORIO)).toBe(1);
    expect(totalDePaginas({ list: [], page_info: { total_page: 4 } })).toBe(4);
    expect(totalDePaginas("lixo")).toBe(1);
  });
});

describe("classificarErroTikTok", () => {
  it.each([
    [200, 40105, "Access token is invalid or expired", "token_invalido"],
    [200, 40104, "Access-Token is empty", "token_invalido"],
    [401, null, "", "token_invalido"],
    [200, 40100, "Too many requests", "limite_de_chamadas"],
    [429, null, "", "limite_de_chamadas"],
    [200, 40002, "Invalid advertiser_id: 123", "conta_nao_encontrada"],
    [200, 40001, "advertiser does not exist", "conta_nao_encontrada"],
    [200, 40001, "No permission to operate advertiser", "permissao_insuficiente"],
    [403, null, "", "permissao_insuficiente"],
    [200, 40002, "metrics: frequency is not supported", "campo_invalido"],
    [200, 50000, "System error", "transitorio"],
    [503, null, "", "transitorio"],
  ] as const)("status %s código %s %j → %s", (status, codigo, mensagem, esperado) => {
    expect(classificarErroTikTok(status, codigo, mensagem)).toBe(esperado);
  });
});

describe("montarLinha / ordenarPorGasto / partesDaData", () => {
  it("não divide por zero", () => {
    const l = montarLinha(
      { campanhaId: "1", nome: "x", status: null },
      { gasto: 10, impressoes: 0, alcance: 0, cliques: 0, resultados: 0 },
    );
    expect(l.ctr).toBeNull();
    expect(l.cpc).toBeNull();
    expect(l.cpm).toBeNull();
    expect(l.frequencia).toBeNull();
    expect(l.custoPorResultado).toBeNull();
  });

  it("ordena sem gasto por último e desempata por nome", () => {
    const base = { status: null, impressoes: null, alcance: null, cliques: null, ctr: null, cpc: null, cpm: null, frequencia: null, resultados: null, custoPorResultado: null, reproducoes: null };
    const ordem = ordenarPorGasto([
      { ...base, campanhaId: "a", nome: "B", gasto: null },
      { ...base, campanhaId: "b", nome: "A", gasto: null },
      { ...base, campanhaId: "c", nome: "C", gasto: 5 },
    ]).map((l) => l.campanhaId);
    expect(ordem).toEqual(["c", "b", "a"]);
  });

  it("só aceita data de calendário", () => {
    expect(partesDaData("2026-12-01")).toEqual({ ano: 2026, mes: 12, dia: 1 });
    expect(partesDaData("2026-02-31")).toBeNull();
    expect(partesDaData("01/12/2026")).toBeNull();
  });
});
