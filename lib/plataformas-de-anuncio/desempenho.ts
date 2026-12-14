/**
 * Aritmética comum das leituras de TikTok Ads e LinkedIn Ads — pura, sem rede.
 *
 * As duas plataformas devolvem números como TEXTO (`"12.34"`), e às vezes um
 * traço (`"-"`) onde não houve medição. A regra de `LinhaDeDesempenho` vale
 * aqui: ausência é `null`, nunca `0`. "CTR 0,00%" numa campanha que não veiculou
 * seria uma afirmação falsa com aparência de dado.
 */
import type { LinhaDeDesempenho } from "./types";

/** `"12.34"`, `12.34` → `12.34`; `"-"`, `""`, `null`, `NaN` → `null`. */
export function numero(valor: unknown): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor !== "string") return null;
  const limpo = valor.trim();
  if (limpo === "" || limpo === "-") return null;
  const n = Number(limpo);
  return Number.isFinite(n) ? n : null;
}

function razao(numerador: number | null, denominador: number | null, escala = 1): number | null {
  if (numerador === null || denominador === null || denominador <= 0) return null;
  return (numerador / denominador) * escala;
}

export interface MedidasCruas {
  gasto: number | null;
  impressoes: number | null;
  alcance: number | null;
  cliques: number | null;
  /** Percentual já calculado pela plataforma, se ela o devolve. */
  ctr?: number | null;
  cpc?: number | null;
  cpm?: number | null;
  frequencia?: number | null;
  resultados: number | null;
  custoPorResultado?: number | null;
}

/**
 * Completa o que a plataforma não devolveu com a conta que ela faria.
 *
 * O número da plataforma vence quando existe (é o que o gerenciador dela
 * mostra); a derivação só ocupa o lugar do que veio ausente. `resultados` zero
 * não gera custo por resultado: dividir por zero é "sem medição", não infinito.
 */
export function montarLinha(
  base: Pick<LinhaDeDesempenho, "campanhaId" | "nome" | "status"> & { reproducoes?: number | null },
  m: MedidasCruas,
): LinhaDeDesempenho {
  const frequencia = m.frequencia ?? razao(m.impressoes, m.alcance);
  return {
    campanhaId: base.campanhaId,
    nome: base.nome,
    status: base.status,
    gasto: m.gasto,
    impressoes: m.impressoes,
    alcance: m.alcance,
    cliques: m.cliques,
    ctr: m.ctr ?? razao(m.cliques, m.impressoes, 100),
    cpc: m.cpc ?? razao(m.gasto, m.cliques),
    cpm: m.cpm ?? razao(m.gasto, m.impressoes, 1000),
    frequencia,
    resultados: m.resultados,
    custoPorResultado: m.custoPorResultado ?? razao(m.gasto, m.resultados),
    reproducoes: base.reproducoes ?? null,
  };
}

/** Maior gasto primeiro; sem gasto por último; nome desempata. */
export function ordenarPorGasto(linhas: LinhaDeDesempenho[]): LinhaDeDesempenho[] {
  return [...linhas].sort((a, b) => {
    const ga = a.gasto ?? -1;
    const gb = b.gasto ?? -1;
    if (ga !== gb) return gb - ga;
    return a.nome.localeCompare(b.nome);
  });
}

/** `YYYY-MM-DD` → `{ ano, mes, dia }`; `null` se não for uma data de calendário. */
export function partesDaData(valor: string): { ano: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])] as [number, number, number];
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return { ano, mes, dia };
}
