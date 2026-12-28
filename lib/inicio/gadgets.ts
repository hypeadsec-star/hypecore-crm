/**
 * HYPECORE — a parte PURA dos gadgets da tela Início: quem vê o quê, como somar
 * o que as plataformas devolvem, como moldar barras e a agenda do dia, e como
 * ler/escrever a preferência de ordem e de ocultar. Sem rede, sem relógio
 * implícito, sem DOM — é o que os testes exercitam; os cartões em
 * `app/app/inicio/_components/gadgets/` só desenham o que sai daqui.
 *
 * Regra que atravessa o arquivo: AUSENTE NÃO É ZERO. Uma plataforma que não
 * devolveu cliques fica `null` e a tela mostra "—"; somar `null` como 0 faria
 * "sem medição" parecer "ninguém clicou".
 */
import type { Role } from "@/lib/auth/types";
import { ROLE_RANK } from "@/lib/auth/types";
import { diaLocal } from "@/lib/inicio/painel";
import { tagDeCifras } from "@/lib/metricas/formato";

// ─────────────────────────────────────────────────────────────────────────────
// Quem vê o quê
// ─────────────────────────────────────────────────────────────────────────────

export const IDS_DE_GADGET = [
  "publicidade",
  "redes",
  "funil",
  "conversas",
  "agenda",
  "agente",
] as const;
export type IdDeGadget = (typeof IDS_DE_GADGET)[number];

/**
 * O piso de cada gadget — o MESMO da tela (e da rota) que ele resume. Anúncios,
 * Redes e Agente de IA são `manager` (orçamento e custo são da empresa inteira,
 * como em `lib/navigation/catalogo.ts`); o resto é o que o painel do Início já
 * mostrava a quem lê (`agent`).
 */
export const PISO_DO_GADGET: Record<IdDeGadget, Role> = {
  publicidade: "manager",
  redes: "manager",
  funil: "agent",
  conversas: "agent",
  agenda: "agent",
  agente: "manager",
};

/** Os gadgets que este papel pode ver, na ordem padrão. O admin de plataforma passa por `platform`. */
export function gadgetsDoPapel(papel: Role, plataforma = false): IdDeGadget[] {
  return IDS_DE_GADGET.filter(
    (id) => plataforma || ROLE_RANK[papel] >= ROLE_RANK[PISO_DO_GADGET[id]],
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Preferência de ordem e de ocultar (localStorage)
// ─────────────────────────────────────────────────────────────────────────────

export interface PreferenciaDeGadgets {
  /** Ordem escolhida. Ids que não existem mais ou que o papel não vê são descartados na leitura. */
  ordem: IdDeGadget[];
  /** Ids ocultos pela pessoa. */
  ocultos: IdDeGadget[];
}

const VAZIA: PreferenciaDeGadgets = { ordem: [], ocultos: [] };

function soIds(valor: unknown, validos: readonly IdDeGadget[]): IdDeGadget[] {
  if (!Array.isArray(valor)) return [];
  const vistos = new Set<IdDeGadget>();
  for (const v of valor) {
    if (typeof v === "string" && (validos as readonly string[]).includes(v)) vistos.add(v as IdDeGadget);
  }
  return [...vistos];
}

/** Lê o JSON guardado. Nunca lança: lixo, JSON quebrado ou `null` viram a preferência vazia. */
export function lerPreferencia(
  bruto: string | null | undefined,
  validos: readonly IdDeGadget[] = IDS_DE_GADGET,
): PreferenciaDeGadgets {
  if (!bruto) return { ...VAZIA };
  try {
    const obj = JSON.parse(bruto) as unknown;
    if (!obj || typeof obj !== "object") return { ...VAZIA };
    const o = obj as Record<string, unknown>;
    return { ordem: soIds(o.ordem, validos), ocultos: soIds(o.ocultos, validos) };
  } catch {
    return { ...VAZIA };
  }
}

/**
 * A lista final: primeiro a ordem que a pessoa escolheu, depois os gadgets
 * novos (que ela nunca viu) na ordem padrão. Um gadget que o papel não vê nunca
 * entra, por mais que a preferência guardada o cite.
 */
export function ordenarGadgets(
  disponiveis: readonly IdDeGadget[],
  pref: PreferenciaDeGadgets,
): IdDeGadget[] {
  const escolhidos = pref.ordem.filter((id) => disponiveis.includes(id));
  const resto = disponiveis.filter((id) => !escolhidos.includes(id));
  return [...escolhidos, ...resto];
}

/** Troca `id` com o vizinho; nas pontas devolve a mesma ordem. */
export function moverGadget(
  ordem: readonly IdDeGadget[],
  id: IdDeGadget,
  direcao: -1 | 1,
): IdDeGadget[] {
  const i = ordem.indexOf(id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ordem.length) return [...ordem];
  const copia = [...ordem];
  [copia[i], copia[j]] = [copia[j] as IdDeGadget, copia[i] as IdDeGadget];
  return copia;
}

export function alternarOculto(pref: PreferenciaDeGadgets, id: IdDeGadget): PreferenciaDeGadgets {
  const oculto = pref.ocultos.includes(id);
  return { ...pref, ocultos: oculto ? pref.ocultos.filter((x) => x !== id) : [...pref.ocultos, id] };
}

// ─────────────────────────────────────────────────────────────────────────────
// Publicidade: somar plataformas e moldar as barras
// ─────────────────────────────────────────────────────────────────────────────

export type PlataformaDoGadget = "meta" | "google" | "tiktok" | "linkedin";

export interface LinhaBrutaDeAnuncio {
  gasto: number | null;
  impressoes: number | null;
  cliques: number | null;
  resultados: number | null;
}

export interface TotaisDeAnuncio {
  gasto: number | null;
  impressoes: number | null;
  cliques: number | null;
  resultados: number | null;
}

function somarPresentes(valores: ReadonlyArray<number | null | undefined>): number | null {
  let achou = false;
  let soma = 0;
  for (const v of valores) {
    if (typeof v === "number" && Number.isFinite(v)) {
      achou = true;
      soma += v;
    }
  }
  return achou ? soma : null;
}

/** Os cliques de volta a partir do CTR (%) — inteiro, porque clique é contagem. */
export function cliquesPeloCtr(impressoes: number | null, ctr: number | null): number | null {
  return impressoes === null || ctr === null ? null : Math.round((impressoes * ctr) / 100);
}

/** Soma as campanhas de UMA plataforma; coluna sem nenhum valor medido fica `null`. */
export function somarCampanhas(linhas: readonly LinhaBrutaDeAnuncio[]): TotaisDeAnuncio {
  return {
    gasto: somarPresentes(linhas.map((l) => l.gasto)),
    impressoes: somarPresentes(linhas.map((l) => l.impressoes)),
    cliques: somarPresentes(linhas.map((l) => l.cliques)),
    resultados: somarPresentes(linhas.map((l) => l.resultados)),
  };
}

export interface LinhaDoGadgetDePublicidade {
  plataforma: PlataformaDoGadget;
  moeda: string | null;
  gasto: number | null;
}

/**
 * A largura (0–100) da barra de gasto de cada plataforma. Só se comparam
 * plataformas na MESMA moeda: a moeda de quem mais gastou é a régua, e quem
 * está em outra moeda fica sem barra (`null`) — comparar 100 USD com 100 BRL
 * pela altura da barra seria mentir sem dizer.
 */
export function largurasDeGasto(
  linhas: readonly LinhaDoGadgetDePublicidade[],
): Record<PlataformaDoGadget, number | null> {
  const resultado: Record<PlataformaDoGadget, number | null> = {
    meta: null,
    google: null,
    tiktok: null,
    linkedin: null,
  };
  const comGasto = linhas.filter((l) => l.gasto !== null && l.moeda);
  const topo = [...comGasto].sort((a, b) => (b.gasto ?? 0) - (a.gasto ?? 0))[0];
  if (!topo) return resultado;
  const maximo = topo.gasto ?? 0;
  for (const l of comGasto) {
    if (l.moeda !== topo.moeda) continue;
    resultado[l.plataforma] = maximo <= 0 ? 0 : Math.max(l.gasto === 0 ? 0 : 3, Math.round(((l.gasto ?? 0) / maximo) * 100));
  }
  return resultado;
}

/** Os 7 dias que terminam ONTEM (o dia corrente está incompleto na plataforma), `AAAA-MM-DD` em UTC. */
export function ultimosSeteDias(agora: Date = new Date()): { de: string; ate: string } {
  return ultimosDias(7, agora);
}

/** Lo mismo para cualquier cantidad de días: N días que terminan AYER. */
export function ultimosDias(dias: number, agora: Date = new Date()): { de: string; ate: string } {
  const dia = 86_400_000;
  const fim = new Date(agora.getTime() - dia);
  const inicio = new Date(fim.getTime() - (dias - 1) * dia);
  return { de: inicio.toISOString().slice(0, 10), ate: fim.toISOString().slice(0, 10) };
}

/** Los mismos N días, inmediatamente antes: la base de la comparación. */
export function diasAnteriores(dias: number, agora: Date = new Date()): { de: string; ate: string } {
  return ultimosDias(dias, new Date(agora.getTime() - dias * 86_400_000));
}

/** Costo por lead: gasto entre leads que llegaron de un anuncio. Sin leads o sin gasto leído no hay número. */
export function custoPorLead(gasto: number | null, leads: number): number | null {
  if (gasto === null || !Number.isFinite(gasto) || leads <= 0) return null;
  return gasto / leads;
}

// ─────────────────────────────────────────────────────────────────────────────
// Funil
// ─────────────────────────────────────────────────────────────────────────────

export interface EtapaDoGadget {
  id: string;
  nome: string;
  quantidade: number;
  ganho: boolean;
  perdido: boolean;
}

export interface BarraDoFunil extends EtapaDoGadget {
  /** 0–100, relativa à maior etapa; mínimo 3 quando há negócios (uma barra de 0px some). */
  largura: number;
}

/**
 * Molda o funil: largura de cada etapa relativa à maior.
 *
 * HYPECORE 0.4.7: se quitó la «tasa de paso» entre etapas. Se calculaba con la
 * FOTO de hoy (cuántos hay en cada etapa), no con cuántos avanzaron, y por eso
 * mostraba cosas como 200 %.
 */
export function moldarFunil(etapas: readonly EtapaDoGadget[]): BarraDoFunil[] {
  const maior = Math.max(1, ...etapas.map((e) => e.quantidade));
  return etapas.map((e) => ({
    ...e,
    largura: e.quantidade === 0 ? 0 : Math.max(3, Math.round((e.quantidade / maior) * 100)),
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Agenda do dia
// ─────────────────────────────────────────────────────────────────────────────

export interface CitaDoGadget {
  id: string;
  titulo: string;
  inicio: string;
  contato: string | null;
}

export interface TarefaDoGadget {
  id: string;
  title: string;
  due_date: string | null;
}

export interface ItemDaAgenda {
  chave: string;
  tipo: "cita" | "tarefa";
  titulo: string;
  detalhe: string | null;
  /** ISO do compromisso/prazo. */
  quando: string;
  /** Tarefa cujo prazo já passou (de dia anterior). */
  atrasada: boolean;
  href: string;
}

/**
 * Junta as citas e as tarefas de HOJE (dia local da organização) numa lista só,
 * em ordem de horário, com as atrasadas primeiro, e corta em `limite`. Tarefa
 * sem prazo não entra: "hoje" é o que tem data.
 */
export function montarAgendaDeHoje(
  citas: readonly CitaDoGadget[],
  tarefas: readonly TarefaDoGadget[],
  agora: Date,
  fuso: string,
  limite = 5,
): ItemDaAgenda[] {
  const hoje = diaLocal(agora, fuso);
  const itens: ItemDaAgenda[] = [];
  for (const c of citas) {
    const d = new Date(c.inicio);
    if (Number.isNaN(d.getTime()) || diaLocal(d, fuso) !== hoje) continue;
    itens.push({
      chave: `cita-${c.id}`,
      tipo: "cita",
      titulo: c.contato ?? c.titulo,
      detalhe: c.contato && c.titulo ? c.titulo : null,
      quando: c.inicio,
      atrasada: false,
      href: "/app/agenda",
    });
  }
  for (const t of tarefas) {
    if (!t.due_date) continue;
    const d = new Date(t.due_date);
    if (Number.isNaN(d.getTime())) continue;
    const dia = diaLocal(d, fuso);
    if (dia > hoje) continue;
    itens.push({
      chave: `tarefa-${t.id}`,
      tipo: "tarefa",
      titulo: t.title,
      detalhe: null,
      quando: t.due_date,
      atrasada: dia < hoje,
      href: "/app/tasks",
    });
  }
  itens.sort((a, b) => {
    if (a.atrasada !== b.atrasada) return a.atrasada ? -1 : 1;
    return a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0;
  });
  return itens.slice(0, limite);
}

// ─────────────────────────────────────────────────────────────────────────────
// Conversas
// ─────────────────────────────────────────────────────────────────────────────

export interface CanalBruto {
  channel_session_id: string;
  channel_name: string | null;
  channel: string | null;
  is_archived: boolean;
  conversations_handled: number;
}

export interface BarraDeCanal {
  id: string;
  rotulo: string;
  tipo: string | null;
  quantidade: number;
  largura: number;
}

/** Os canais com movimento (arquivados e vazios saem), do maior ao menor, com a barra relativa ao maior. */
export function moldarCanais(
  linhas: readonly CanalBruto[],
  rotuloPadrao: (tipo: string | null) => string,
  limite = 4,
): BarraDeCanal[] {
  const vivos = linhas
    .filter((l) => !l.is_archived && l.conversations_handled > 0)
    .sort((a, b) => b.conversations_handled - a.conversations_handled)
    .slice(0, limite);
  const maior = Math.max(1, ...vivos.map((l) => l.conversations_handled));
  return vivos.map((l) => ({
    id: l.channel_session_id,
    rotulo: l.channel_name?.trim() || rotuloPadrao(l.channel),
    tipo: l.channel,
    quantidade: l.conversations_handled,
    largura: Math.max(3, Math.round((l.conversations_handled / maior) * 100)),
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Formatação
// ─────────────────────────────────────────────────────────────────────────────

/** 1.2 mil / 3,4 M — para o número caber num cartão pequeno. `null` vira "—". */
export function numeroCompacto(valor: number | null, tag: string): string {
  if (valor === null || !Number.isFinite(valor)) return "—";
  return new Intl.NumberFormat(tag, { notation: "compact", maximumFractionDigits: 1 }).format(valor);
}

/** Dinheiro sem centavos quando o valor é grande; moeda inválida cai para número simples. */
export function dinheiroCompacto(valor: number | null, moeda: string | null, tag: string): string {
  if (valor === null || !Number.isFinite(valor)) return "—";
  try {
    // «$4,21», como se lee en Ecuador: el español de España pone el signo detrás.
    return new Intl.NumberFormat(tagDeCifras(tag), {
      style: "currency",
      currency: moeda ?? "USD",
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: Math.abs(valor) >= 1000 ? 0 : 2,
    }).format(valor);
  } catch {
    return new Intl.NumberFormat(tag, { maximumFractionDigits: 2 }).format(valor);
  }
}

export type MomentoDoDia = "manha" | "tarde" | "noite";

/** Manhã até 11h59, tarde até 18h59, noite no resto — a hora é a do fuso da organização. */
export function momentoDoDia(agora: Date, fuso: string): MomentoDoDia {
  let hora = 12;
  try {
    hora = Number(
      new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: fuso }).format(agora),
    );
  } catch {
    hora = agora.getUTCHours();
  }
  if (hora >= 24) hora = 0;
  return hora < 12 ? "manha" : hora < 19 ? "tarde" : "noite";
}
