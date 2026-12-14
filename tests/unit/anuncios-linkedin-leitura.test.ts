import { describe, expect, it } from "vitest";

import {
  BASE_DA_API_DO_LINKEDIN,
  classificarErroLinkedIn,
  idDoUrn,
  montarTabela,
  montarUrlDeAnalytics,
  normalizarAnalytics,
  normalizarCampanhas,
  normalizarContas,
  statusDaConta,
} from "@/lib/plataformas-de-anuncio/linkedin/insights";

/**
 * A leitura do LinkedIn Ads, sem rede: fixtures no formato da Marketing API REST
 * (`adAccounts`, `adCampaigns`, `adAnalytics`) viram o formato da casa. Ids e
 * nomes são inventados.
 */

const FIXTURE_CONTAS = [
  { id: 510000001, name: "Clinica Exemplo", currency: "usd", status: "ACTIVE", type: "BUSINESS" },
  { id: "510000002", status: "CANCELED", currency: "BRL" },
  { id: 510000003, name: "Rascunho", status: "DRAFT" },
  { semId: true },
];

const FIXTURE_CAMPANHAS = [
  { id: 600000001, name: "Lead Gen Julho", status: "ACTIVE" },
  { id: 600000002, name: "Awareness", status: "PAUSED" },
  { id: 600000003, status: "ARCHIVED" },
];

const FIXTURE_ANALYTICS = [
  {
    impressions: 5000,
    clicks: 100,
    costInLocalCurrency: "250.75",
    externalWebsiteConversions: 4,
    oneClickLeads: 6,
    landingPageClicks: 80,
    approximateMemberReach: 3000,
    pivotValues: ["urn:li:sponsoredCampaign:600000001"],
  },
  {
    impressions: 1000,
    clicks: 0,
    costInLocalCurrency: "40",
    pivotValues: ["urn:li:sponsoredCampaign:600000002"],
  },
  {
    // Campanha que só existe no analytics (apagada entre as duas chamadas).
    impressions: 10,
    costInLocalCurrency: "1.5",
    pivotValues: ["urn:li:sponsoredCampaign:600000099"],
  },
  // Sem pivotValues: não dá para atribuir a campanha nenhuma.
  { impressions: 1 },
];

describe("normalizarContas (LinkedIn)", () => {
  it("normaliza id, nome, moeda e situação, e ignora elemento sem id", () => {
    expect(normalizarContas(FIXTURE_CONTAS)).toEqual([
      { id: "510000001", nome: "Clinica Exemplo", moeda: "USD", status: 1 },
      { id: "510000002", nome: "510000002", moeda: "BRL", status: 101 },
      { id: "510000003", nome: "Rascunho", moeda: "USD", status: 7 },
    ]);
  });

  it("mapeia a situação", () => {
    expect(statusDaConta("ACTIVE")).toBe(1);
    expect(statusDaConta("PENDING_DELETION")).toBe(100);
    expect(statusDaConta("REMOVED")).toBe(101);
    expect(statusDaConta("???")).toBe(2);
  });
});

describe("normalizarCampanhas e normalizarAnalytics (LinkedIn)", () => {
  it("lê nome e estado, com #id quando a campanha não tem nome", () => {
    expect(normalizarCampanhas(FIXTURE_CAMPANHAS)).toEqual([
      { id: "600000001", nome: "Lead Gen Julho", status: "ACTIVE" },
      { id: "600000002", nome: "Awareness", status: "PAUSED" },
      { id: "600000003", nome: "#600000003", status: "ARCHIVED" },
    ]);
  });

  it("indexa o analytics pelo id do URN e soma leads com conversões do site", () => {
    const medidas = normalizarAnalytics(FIXTURE_ANALYTICS);
    expect([...medidas.keys()]).toEqual(["600000001", "600000002", "600000099"]);
    expect(medidas.get("600000001")).toEqual({
      gasto: 250.75,
      impressoes: 5000,
      alcance: 3000,
      cliques: 100,
      resultados: 10,
    });
    // Sem nenhuma parcela medida, resultados é ausência — não zero.
    expect(medidas.get("600000002")?.resultados).toBeNull();
    expect(medidas.get("600000002")?.alcance).toBeNull();
  });

  it("extrai o id do URN", () => {
    expect(idDoUrn("urn:li:sponsoredCampaign:42")).toBe("42");
    expect(idDoUrn("42")).toBe("42");
  });
});

describe("montarTabela (LinkedIn)", () => {
  const linhas = montarTabela(
    normalizarCampanhas(FIXTURE_CAMPANHAS),
    normalizarAnalytics(FIXTURE_ANALYTICS),
  );

  it("parte do cadastro: campanha sem medida aparece, com ausência", () => {
    const arquivada = linhas.find((l) => l.campanhaId === "600000003")!;
    expect(arquivada.gasto).toBeNull();
    expect(arquivada.status).toBe("ARCHIVED");
    expect(arquivada.ctr).toBeNull();
  });

  it("inclui a campanha que só existe no analytics, como #id", () => {
    const orfa = linhas.find((l) => l.campanhaId === "600000099")!;
    expect(orfa.nome).toBe("#600000099");
    expect(orfa.status).toBeNull();
  });

  it("deriva CTR, CPC, CPM, frequência e custo por resultado", () => {
    const l = linhas.find((x) => x.campanhaId === "600000001")!;
    expect(l.ctr).toBeCloseTo(2); // 100 / 5000
    expect(l.cpc).toBeCloseTo(2.5075);
    expect(l.cpm).toBeCloseTo(50.15);
    expect(l.frequencia).toBeCloseTo(5000 / 3000);
    expect(l.custoPorResultado).toBeCloseTo(25.075);
    expect(l.reproducoes).toBeNull();
  });

  it("ordena por gasto", () => {
    expect(linhas.map((l) => l.campanhaId)).toEqual(["600000001", "600000002", "600000099", "600000003"]);
  });
});

describe("montarUrlDeAnalytics", () => {
  it("monta o dateRange e o accounts no formato Rest.li, com o URN codificado", () => {
    const url = montarUrlDeAnalytics("510000001", "2026-12-01", "2026-12-07", ["impressions", "clicks"]);
    expect(url).toBe(
      `${BASE_DA_API_DO_LINKEDIN}/adAnalytics?q=analytics&pivot=CAMPAIGN&timeGranularity=ALL` +
        "&dateRange=(start:(year:2026,month:12,day:1),end:(year:2026,month:12,day:7))" +
        "&accounts=List(urn%3Ali%3AsponsoredAccount%3A510000001)&fields=impressions,clicks",
    );
  });

  it("recusa data que não existe no calendário", () => {
    expect(montarUrlDeAnalytics("1", "2026-02-31", "2026-03-01", ["clicks"])).toBeNull();
    expect(montarUrlDeAnalytics("1", "2026-03-01", "ontem", ["clicks"])).toBeNull();
  });
});

describe("classificarErroLinkedIn", () => {
  it.each([
    [401, "token_invalido"],
    [403, "permissao_insuficiente"],
    [404, "conta_nao_encontrada"],
    [429, "limite_de_chamadas"],
    [400, "campo_invalido"],
    [426, "campo_invalido"],
    [500, "transitorio"],
    [502, "transitorio"],
  ] as const)("HTTP %s → %s", (status, esperado) => {
    expect(classificarErroLinkedIn(status)).toBe(esperado);
  });
});
