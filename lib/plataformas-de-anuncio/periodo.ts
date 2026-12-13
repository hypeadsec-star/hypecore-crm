/**
 * O período das leituras de TikTok Ads e LinkedIn Ads — as regras comuns.
 *
 * Mesma decisão da rota da Meta: o padrão são os últimos 7 dias terminando
 * ONTEM. Hoje não entra porque o dia corrente está incompleto e a plataforma
 * ainda reprocessa a atribuição dele por horas — um CPA que muda sozinho à tarde
 * ensina o operador a não confiar na tela.
 */
export const DATA_AAAA_MM_DD = /^\d{4}-\d{2}-\d{2}$/;

/** O maior intervalo aceito, em dias. As duas plataformas retêm 12 meses+. */
export const MAXIMO_DE_DIAS_DO_PERIODO = 366;

/** AAAA-MM-DD em UTC. */
export function comoData(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Últimos 7 dias, terminando ontem. */
export function periodoPadrao(agora: Date = new Date()): { from: string; to: string } {
  const ontem = new Date(agora.getTime() - 24 * 60 * 60 * 1000);
  const inicio = new Date(ontem.getTime() - 6 * 24 * 60 * 60 * 1000);
  return { from: comoData(inicio), to: comoData(ontem) };
}

/** Dias corridos entre duas datas AAAA-MM-DD (inclusive nas duas pontas). */
export function diasDoPeriodo(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.floor((b - a) / (24 * 60 * 60 * 1000)) + 1;
}
