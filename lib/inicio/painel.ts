/**
 * HYPECORE — os números da tela Inicio (`/app/inicio`).
 *
 * ─── O que responde ──────────────────────────────────────────────────────────
 *
 * A pergunta do dono que abre o CRM de manhã: "o anúncio está trazendo gente, a
 * gente está respondendo, e isso está virando diagnóstico e cliente?". Por isso
 * a tela junta, num período (7, 30 ou 90 dias):
 *
 *   - conversas novas por dia (série) e o total;
 *   - contatos novos e de qual anúncio vieram (primeiro toque, gravado em
 *     `contacts.source_metadata` por `lib/leads/atribuicao-de-anuncio.ts`);
 *   - o funil padrão por etapa (negócios ABERTOS hoje, não no período);
 *   - citas criadas no período, e as próximas;
 *   - negócios ganhos no período.
 *
 * ─── Tenancy ─────────────────────────────────────────────────────────────────
 *
 * Recebe o cliente do USUÁRIO (RLS ligada) e ainda filtra `organization_id` em
 * toda consulta, com a organização resolvida da sessão pelo chamador — nunca de
 * parâmetro de URL.
 *
 * ─── Limite honesto ──────────────────────────────────────────────────────────
 *
 * As contagens agregam em memória sobre no máximo `TETO_DE_LINHAS` linhas por
 * consulta. Para o volume de uma agência é folga; passou disso, o painel diz
 * `truncado: true` e a tela avisa que o número é um piso — melhor que um número
 * errado calado. O dia seguinte disto é uma função SQL agregada.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const PERIODOS_DO_INICIO = [7, 30, 90] as const;
export type PeriodoDoInicio = (typeof PERIODOS_DO_INICIO)[number];

const TETO_DE_LINHAS = 5000;

/** O período pedido na URL, ou 30 dias. Nunca lança. */
export function periodoDoInicio(valor: unknown): PeriodoDoInicio {
  const n = Number(Array.isArray(valor) ? valor[0] : valor);
  return (PERIODOS_DO_INICIO as readonly number[]).includes(n) ? (n as PeriodoDoInicio) : 30;
}

export interface PontoDaSerie {
  /** Dia local da organização, `YYYY-MM-DD`. */
  dia: string;
  conversas: number;
  contatos: number;
}

export interface EtapaDoFunil {
  id: string;
  nome: string;
  cor: string | null;
  quantidade: number;
  ganho: boolean;
  perdido: boolean;
}

export interface OrigemDosContatos {
  /** Título do anúncio, ou `null` para quem chegou sem anúncio (orgânico). */
  anuncio: string | null;
  adId: string | null;
  plataforma: string | null;
  contatos: number;
}

export interface ProximaCita {
  id: string;
  titulo: string;
  inicio: string;
  contato: string | null;
}

/**
 * "Para hoy" — o que pede ação AGORA, independente do período escolhido.
 * Cada número abre a tela onde a ação acontece.
 */
export interface ParaHoje {
  /** Conversas abertas em que a última mensagem é do cliente. */
  chatsEsperando: number;
  /** Desde quando espera o cliente que espera há mais tempo (ISO), ou `null`. */
  esperaMaisAntiga: string | null;
  /** Citas que começam hoje (dia local), ainda por vir ou já passadas. */
  citasHoje: number;
  /** A próxima cita de hoje que ainda não começou (ISO), ou `null`. */
  proximaCitaHoje: string | null;
  /** Negócios abertos sem nenhuma mudança há `DIAS_PARADO` dias ou mais. */
  negociosParados: number;
}

/** A partir de quantos dias sem movimento um negócio aberto conta como parado. */
export const DIAS_PARADO = 3;

/** Conversas em que a bola está com a equipe: a última mensagem é do cliente. */
export function contarEsperando(
  linhas: ReadonlyArray<{ last_inbound_at: string | null; last_outbound_at: string | null; awaiting_since?: string | null }>,
): { quantidade: number; maisAntiga: string | null } {
  let quantidade = 0;
  let maisAntiga: string | null = null;
  for (const l of linhas) {
    if (!l.last_inbound_at) continue;
    if (l.last_outbound_at && l.last_outbound_at >= l.last_inbound_at) continue;
    quantidade += 1;
    const desde = l.awaiting_since ?? l.last_inbound_at;
    if (!maisAntiga || desde < maisAntiga) maisAntiga = desde;
  }
  return { quantidade, maisAntiga };
}

export interface CanalDaSemana {
  canal: string | null;
  quantidade: number;
}

/** Cuenta conversaciones por canal, de mayor a menor. */
export function contarPorCanal(linhas: ReadonlyArray<{ channel: string | null }>): CanalDaSemana[] {
  const mapa = new Map<string | null, number>();
  for (const l of linhas) mapa.set(l.channel, (mapa.get(l.channel) ?? 0) + 1);
  return [...mapa].map(([canal, quantidade]) => ({ canal, quantidade })).sort((a, b) => b.quantidade - a.quantidade);
}

export interface PainelDoInicio {
  periodo: PeriodoDoInicio;
  paraHoje: ParaHoje;
  fuso: string;
  totais: {
    conversas: number;
    contatos: number;
    contatosDeAnuncio: number;
    citas: number;
    ganhos: number;
    valorGanhoCents: number;
  };
  /** Mesmo período imediatamente anterior — para a seta de tendência. */
  anteriores: { conversas: number; contatos: number; citas: number; ganhos: number; leadsDeMeta: number };
  serie: PontoDaSerie[];
  funil: { id: string; nome: string; etapas: EtapaDoFunil[] } | null;
  origens: OrigemDosContatos[];
  proximasCitas: ProximaCita[];
  /** Conversas com mensagem do cliente nos últimos 7 dias, por canal — inclui as que a IA atende sozinha. */
  canais: CanalDaSemana[];
  truncado: boolean;
}

/** `YYYY-MM-DD` do instante no fuso da organização. */
export function diaLocal(instante: Date, fuso: string): string {
  // en-CA formata como ISO (2026-11-28), sem depender de reordenar partes.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instante);
}

/** Os `dias` dias locais que terminam em `agora` (inclusive), do mais antigo ao mais novo. */
export function diasDoPeriodo(agora: Date, dias: number, fuso: string): string[] {
  const out: string[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    out.push(diaLocal(new Date(agora.getTime() - i * 86_400_000), fuso));
  }
  // Na virada de horário de verão dois instantes podem cair no mesmo dia local.
  return [...new Set(out)];
}

function texto(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

/** Agrupa contatos pelo anúncio de primeiro toque; sem anúncio = orgânico. */
export function agruparOrigens(
  linhas: ReadonlyArray<{ source_metadata: unknown }>,
): OrigemDosContatos[] {
  const mapa = new Map<string, OrigemDosContatos>();
  for (const l of linhas) {
    const m = (l.source_metadata && typeof l.source_metadata === "object" ? l.source_metadata : {}) as Record<
      string,
      unknown
    >;
    const plataforma = texto(m.ad_platform);
    const adId = plataforma ? texto(m.ad_id) : null;
    const anuncio = plataforma ? (texto(m.ad_title) ?? (adId ? `#${adId}` : null)) : null;
    const chave = plataforma ? `${plataforma}|${adId ?? anuncio ?? "?"}` : "organico";
    const atual = mapa.get(chave);
    if (atual) atual.contatos += 1;
    else mapa.set(chave, { anuncio, adId, plataforma, contatos: 1 });
  }
  return [...mapa.values()].sort((a, b) => b.contatos - a.contatos);
}

/** Leads que llegaron de un anuncio de Meta: el denominador del costo por lead. */
export function leadsDeMeta(origens: readonly OrigemDosContatos[]): number {
  return origens
    .filter((o) => /^(meta|facebook|instagram)/i.test(o.plataforma ?? ""))
    .reduce((n, o) => n + o.contatos, 0);
}

/** Conta por dia local. */
export function contarPorDia(instantes: ReadonlyArray<string | null>, fuso: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const i of instantes) {
    if (!i) continue;
    const d = new Date(i);
    if (Number.isNaN(d.getTime())) continue;
    const dia = diaLocal(d, fuso);
    m.set(dia, (m.get(dia) ?? 0) + 1);
  }
  return m;
}

export async function lerPainelDoInicio(
  db: SupabaseClient,
  opts: { orgId: string; periodo: PeriodoDoInicio; fuso: string; agora?: Date },
): Promise<PainelDoInicio> {
  const agora = opts.agora ?? new Date();
  const { orgId, periodo, fuso } = opts;
  const desde = new Date(agora.getTime() - periodo * 86_400_000).toISOString();
  const desdeAnterior = new Date(agora.getTime() - 2 * periodo * 86_400_000).toISOString();
  const ate = agora.toISOString();

  const paradoDesde = new Date(agora.getTime() - DIAS_PARADO * 86_400_000).toISOString();
  const [conversas, contatos, citas, ganhos, proximas, funis, abertas, citasPerto, parados, daSemana] = await Promise.all([
    db
      .from("conversations")
      .select("created_at")
      .eq("organization_id", orgId)
      .eq("is_group", false)
      .gte("created_at", desdeAnterior)
      .lte("created_at", ate)
      .limit(TETO_DE_LINHAS),
    db
      .from("contacts")
      .select("created_at, source_metadata")
      .eq("organization_id", orgId)
      .eq("is_personal", false)
      .is("is_merged_into", null)
      .gte("created_at", desdeAnterior)
      .lte("created_at", ate)
      .limit(TETO_DE_LINHAS),
    db
      .from("calendar_appointments")
      .select("created_at, status")
      .eq("organization_id", orgId)
      .gte("created_at", desdeAnterior)
      .lte("created_at", ate)
      .limit(TETO_DE_LINHAS),
    db
      .from("crm_leads")
      .select("closed_at, value_cents")
      .eq("organization_id", orgId)
      .eq("status", "won")
      .gte("closed_at", desdeAnterior)
      .lte("closed_at", ate)
      .limit(TETO_DE_LINHAS),
    db
      .from("calendar_appointments")
      .select("id, title, starts_at, contacts(display_name, name)")
      .eq("organization_id", orgId)
      .gte("starts_at", ate)
      .not("status", "in", "(cancelled,canceled)")
      .order("starts_at", { ascending: true })
      .limit(5),
    db
      .from("crm_pipelines")
      .select("id, name, is_default, position")
      .eq("organization_id", orgId)
      .eq("is_archived", false)
      .order("position", { ascending: true })
      .limit(20),
    db
      .from("conversations")
      .select("last_inbound_at, last_outbound_at, awaiting_since")
      .eq("organization_id", orgId)
      .eq("is_group", false)
      .eq("status", "open")
      .not("last_inbound_at", "is", null)
      .order("last_inbound_at", { ascending: false })
      .limit(TETO_DE_LINHAS),
    db
      .from("calendar_appointments")
      .select("starts_at")
      .eq("organization_id", orgId)
      .gte("starts_at", new Date(agora.getTime() - 86_400_000).toISOString())
      .lte("starts_at", new Date(agora.getTime() + 86_400_000).toISOString())
      .not("status", "in", "(cancelled,canceled)")
      .order("starts_at", { ascending: true })
      .limit(200),
    db
      .from("crm_leads")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .eq("status", "open")
      .lt("updated_at", paradoDesde),
    // Por canal: la cuenta de `/metrics/channels` solo ve chats asignados a una
    // PERSONA, así que con la IA atendiendo siempre daba cero.
    db
      .from("conversations")
      .select("channel")
      .eq("organization_id", orgId)
      .eq("is_group", false)
      .gte("last_inbound_at", new Date(agora.getTime() - 7 * 86_400_000).toISOString())
      .limit(TETO_DE_LINHAS),
  ]);

  const hoje = diaLocal(agora, fuso);
  const esperando = contarEsperando(
    (abertas.data ?? []) as Array<{ last_inbound_at: string | null; last_outbound_at: string | null; awaiting_since: string | null }>,
  );
  const citasDeHoje = ((citasPerto.data ?? []) as Array<{ starts_at: string }>).filter(
    (c) => diaLocal(new Date(c.starts_at), fuso) === hoje,
  );
  const paraHoje: ParaHoje = {
    chatsEsperando: esperando.quantidade,
    esperaMaisAntiga: esperando.maisAntiga,
    citasHoje: citasDeHoje.length,
    proximaCitaHoje: citasDeHoje.find((c) => c.starts_at >= ate)?.starts_at ?? null,
    negociosParados: parados.count ?? 0,
  };

  const linhasDeConversa = (conversas.data ?? []) as Array<{ created_at: string }>;
  const linhasDeContato = (contatos.data ?? []) as Array<{ created_at: string; source_metadata: unknown }>;
  const linhasDeCita = (citas.data ?? []) as Array<{ created_at: string; status: string }>;
  const linhasDeGanho = (ganhos.data ?? []) as Array<{ closed_at: string; value_cents: number | null }>;
  const truncado = [linhasDeConversa, linhasDeContato, linhasDeCita, linhasDeGanho].some(
    (l) => l.length >= TETO_DE_LINHAS,
  );

  const noPeriodo = (iso: string | null) => !!iso && iso >= desde;
  const noAnterior = (iso: string | null) => !!iso && iso < desde;

  const conversasAtuais = linhasDeConversa.filter((l) => noPeriodo(l.created_at));
  const contatosAtuais = linhasDeContato.filter((l) => noPeriodo(l.created_at));
  const citasAtuais = linhasDeCita.filter((l) => noPeriodo(l.created_at));
  const ganhosAtuais = linhasDeGanho.filter((l) => noPeriodo(l.closed_at));

  const conversasPorDia = contarPorDia(conversasAtuais.map((l) => l.created_at), fuso);
  const contatosPorDia = contarPorDia(contatosAtuais.map((l) => l.created_at), fuso);
  const serie = diasDoPeriodo(agora, periodo, fuso).map((dia) => ({
    dia,
    conversas: conversasPorDia.get(dia) ?? 0,
    contatos: contatosPorDia.get(dia) ?? 0,
  }));

  const origens = agruparOrigens(contatosAtuais);

  // O funil padrão (ou o primeiro), com os negócios ABERTOS e os fechados no período.
  const listaDeFunis = (funis.data ?? []) as Array<{ id: string; name: string; is_default: boolean | null }>;
  const funilEscolhido = listaDeFunis.find((f) => f.is_default) ?? listaDeFunis[0] ?? null;
  let funil: PainelDoInicio["funil"] = null;
  if (funilEscolhido) {
    const [etapas, negocios] = await Promise.all([
      db
        .from("crm_stages")
        .select("id, name, color, position, is_won, is_lost, is_archived")
        .eq("organization_id", orgId)
        .eq("pipeline_id", funilEscolhido.id)
        .eq("is_archived", false)
        .order("position", { ascending: true }),
      db
        .from("crm_leads")
        .select("stage_id, status, closed_at")
        .eq("organization_id", orgId)
        .eq("pipeline_id", funilEscolhido.id)
        .or(`status.eq.open,closed_at.gte.${desde}`)
        .limit(TETO_DE_LINHAS),
    ]);
    const porEtapa = new Map<string, number>();
    for (const n of (negocios.data ?? []) as Array<{ stage_id: string | null }>) {
      if (n.stage_id) porEtapa.set(n.stage_id, (porEtapa.get(n.stage_id) ?? 0) + 1);
    }
    funil = {
      id: funilEscolhido.id,
      nome: funilEscolhido.name,
      etapas: (
        (etapas.data ?? []) as Array<{ id: string; name: string; color: string | null; is_won: boolean; is_lost: boolean }>
      ).map((e) => ({
        id: e.id,
        nome: e.name,
        cor: e.color,
        quantidade: porEtapa.get(e.id) ?? 0,
        ganho: !!e.is_won,
        perdido: !!e.is_lost,
      })),
    };
  }

  const proximasCitas = (
    (proximas.data ?? []) as unknown as Array<{
      id: string;
      title: string | null;
      starts_at: string;
      contacts: { display_name: string | null; name: string | null } | null;
    }>
  ).map((c) => ({
    id: c.id,
    titulo: c.title ?? "",
    inicio: c.starts_at,
    contato: c.contacts?.display_name ?? c.contacts?.name ?? null,
  }));

  return {
    periodo,
    paraHoje,
    fuso,
    totais: {
      conversas: conversasAtuais.length,
      contatos: contatosAtuais.length,
      contatosDeAnuncio: contatosAtuais.length - (origens.find((o) => o.plataforma === null)?.contatos ?? 0),
      citas: citasAtuais.length,
      ganhos: ganhosAtuais.length,
      valorGanhoCents: ganhosAtuais.reduce((s, g) => s + (g.value_cents ?? 0), 0),
    },
    anteriores: {
      conversas: linhasDeConversa.filter((l) => noAnterior(l.created_at)).length,
      contatos: linhasDeContato.filter((l) => noAnterior(l.created_at)).length,
      citas: linhasDeCita.filter((l) => noAnterior(l.created_at)).length,
      ganhos: linhasDeGanho.filter((l) => noAnterior(l.closed_at)).length,
      leadsDeMeta: leadsDeMeta(agruparOrigens(linhasDeContato.filter((l) => noAnterior(l.created_at)))),
    },
    serie,
    funil,
    origens,
    proximasCitas,
    canais: contarPorCanal((daSemana.data ?? []) as Array<{ channel: string | null }>),
    truncado,
  };
}
