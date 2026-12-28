"use client";

/**
 * HYPECORE — as leituras dos gadgets do Início, todas pelos ENDPOINTS QUE JÁ
 * EXISTEM (nenhuma rota nova): `/api/v1/ads/*`, `/api/v1/organico/meta/*`,
 * `/api/v1/conversations/counts`, `/api/v1/tasks`,
 * `/api/v1/ai/agents`, e as server actions de leitura do Google Ads.
 *
 * Mesma política das telas irmãs: `retry: false` (uma falha de token não se
 * conserta repetindo, e cada tentativa gasta cota da plataforma) e nada de
 * refetch ao focar a janela. O `staleTime` de 5 minutos existe porque o Início
 * é a tela mais aberta do produto: sem ele, cada volta ao painel dispararia as
 * leituras de plataforma de novo. O botão "Atualizar" de cada tela continua
 * sendo o caminho do número de agora.
 *
 * As chaves começam em `["inicio", …]`, separadas das das telas completas
 * (que usam `staleTime: 0`): compartilhar a chave faria o Início herdar a
 * frescura exigida lá, ou a tela completa herdar a cópia de 5 minutos daqui.
 */
import { useQuery } from "@tanstack/react-query";

import { carregarDiarioGoogle, carregarMidiaGoogle, listarContasMidiaGoogle } from "@/app/app/ads/google/actions";
import { apiClient } from "@/lib/api/client";
import {
  cliquesPeloCtr,
  diasAnteriores,
  type LinhaBrutaDeAnuncio,
  type PlataformaDoGadget,
  type TarefaDoGadget,
  ultimosDias,
} from "@/lib/inicio/gadgets";
import type { DesempenhoOrganico } from "@/lib/plataformas-de-anuncio/meta/organico";
import type { PaginaOrganica } from "@/lib/plataformas-de-anuncio/meta/organico-normalizacao";
import type { ContaDeAnuncio, LinhaDeCampanha, LinhaDeDesempenho } from "@/lib/plataformas-de-anuncio/types";

const CINCO_MINUTOS = 5 * 60_000;
const SEM_REPETIR = { retry: false, refetchOnWindowFocus: false, staleTime: CINCO_MINUTOS } as const;

export interface LeituraDePlataforma {
  plataforma: PlataformaDoGadget;
  /** `null` até a leitura chegar (ou quando falhou). */
  linhas: LinhaBrutaDeAnuncio[] | null;
  moeda: string | null;
  contaNome: string | null;
  carregando: boolean;
  /** O que a tela mostra: ainda não conectado, falhou, ou nada a dizer. */
  erro: unknown;
}

/** A conta que abre por padrão: a gravada, ou a primeira ATIVA, ou a primeira. */
function escolherConta(contas: ContaDeAnuncio[], padrao: string | null): ContaDeAnuncio | null {
  const primeiraDoPadrao = padrao?.split(",")[0]?.trim();
  return (
    contas.find((c) => c.id === primeiraDoPadrao) ??
    contas.find((c) => c.status === 1) ??
    contas[0] ??
    null
  );
}

function periodoDoGadget(dias = 7) {
  return ultimosDias(dias);
}

/** Meta, TikTok e LinkedIn: mesma forma (contas → campanhas), formatos de linha diferentes. */
export function useLeituraRest(plataforma: "meta" | "tiktok" | "linkedin", habilitada: boolean, dias = 7, anterior = false): LeituraDePlataforma {
  const contas = useQuery({
    queryKey: ["inicio", "ads", plataforma, "contas"],
    queryFn: async () =>
      apiClient.get<{ data: { contas: ContaDeAnuncio[]; conta_padrao: string | null } }>(
        `/api/v1/ads/${plataforma}/accounts`,
      ),
    enabled: habilitada,
    ...SEM_REPETIR,
  });
  const conta = escolherConta(contas.data?.data.contas ?? [], contas.data?.data.conta_padrao ?? null);
  const { de, ate } = anterior ? diasAnteriores(dias) : periodoDoGadget(dias);

  const campanhas = useQuery({
    queryKey: ["inicio", "ads", plataforma, "campanhas", conta?.id ?? null, de, ate],
    queryFn: async () => {
      const qs = new URLSearchParams({ account_id: conta?.id as string, from: de, to: ate });
      return apiClient.get<{ data: { campanhas: Array<LinhaDeCampanha | LinhaDeDesempenho> } }>(
        `/api/v1/ads/${plataforma}/campaigns?${qs}`,
        // O teto do servidor é 20 s por chamada à plataforma; o padrão do cliente (10 s) abortaria antes.
        { timeoutMs: 45_000 },
      );
    },
    enabled: habilitada && Boolean(conta),
    ...SEM_REPETIR,
  });

  const linhas: LinhaBrutaDeAnuncio[] | null = campanhas.data
    ? campanhas.data.data.campanhas.map((c) =>
        "resultado" in c
          ? // Meta não manda o total de cliques, mas manda o CTR sobre as impressões (cliques
            // ÷ impressões × 100): a conta de volta dá o total. Sem CTR, fica ausente ("—").
            { gasto: c.gasto, impressoes: c.impressoes, cliques: cliquesPeloCtr(c.impressoes, c.ctr), resultados: c.resultado.valor }
          : { gasto: c.gasto, impressoes: c.impressoes, cliques: c.cliques, resultados: c.resultados },
      )
    : null;

  return {
    plataforma,
    linhas,
    moeda: conta?.moeda ?? null,
    contaNome: conta?.nome ?? null,
    carregando: habilitada && (contas.isLoading || campanhas.isLoading),
    // Conta lida mas sem nenhuma conta de anúncios: a plataforma está conectada, o que falta é conta.
    erro: contas.error ?? campanhas.error,
  };
}

/** Google Ads vem por server action (não há rota REST): contas de relatório → campanhas. */
export function useLeituraGoogle(habilitada: boolean): LeituraDePlataforma {
  const leitura = useQuery({
    queryKey: ["inicio", "ads", "google"],
    queryFn: async () => {
      const lista = await listarContasMidiaGoogle();
      if (!lista.ok) throw new Error("google_contas");
      const conta = lista.contas[0];
      if (!conta) {
        const diario = await carregarDiarioGoogle(7);
        if (!diario) return { semConexao: true as const };
        return {
          semConexao: false as const,
          nome: "Google Ads",
          campanhas: diario.campanas.map((c) => ({
            custo: c.costo, impressoes: c.impresiones, cliques: c.clics, conversoes: c.conversiones, moeda: diario.moneda,
          })),
        };
      }
      const { de, ate } = periodoDoGadget();
      const r = await carregarMidiaGoogle({ de, ate }, conta.customerId);
      if (!r.ok) throw new Error(r.abrirConfiguracoes ? "google_reconectar" : "google_leitura");
      return { semConexao: false as const, campanhas: r.campanhas, nome: conta.label };
    },
    enabled: habilitada,
    ...SEM_REPETIR,
  });
  const dados = leitura.data && !leitura.data.semConexao ? leitura.data : null;
  return {
    plataforma: "google",
    linhas: dados
      ? dados.campanhas.map((c) => ({
          gasto: c.custo,
          impressoes: c.impressoes,
          cliques: c.cliques,
          resultados: c.conversoes,
        }))
      : null,
    moeda: dados?.campanhas.find((c) => c.moeda)?.moeda ?? null,
    contaNome: dados?.nome ?? null,
    carregando: habilitada && leitura.isLoading,
    erro: leitura.data?.semConexao ? new SemConexaoGoogle() : leitura.error,
  };
}

/** Marca "Google ainda não conectado" sem confundir com falha de leitura. */
export class SemConexaoGoogle extends Error {
  constructor() {
    super("google_sem_conexao");
  }
}

// ─── Redes (orgânico) ────────────────────────────────────────────────────────

export function useRedes(habilitada: boolean, paginaEscolhida: string | null) {
  const paginas = useQuery({
    queryKey: ["inicio", "organico", "paginas"],
    queryFn: async () =>
      apiClient.get<{ data: { paginas: PaginaOrganica[] } }>("/api/v1/organico/meta/paginas", { timeoutMs: 30_000 }),
    enabled: habilitada,
    ...SEM_REPETIR,
  });
  const lista = paginas.data?.data.paginas ?? [];
  const pagina = lista.find((p) => p.id === paginaEscolhida) ?? lista[0] ?? null;
  const desempenho = useQuery({
    queryKey: ["inicio", "organico", "desempenho", pagina?.id ?? null, 7],
    queryFn: async () => {
      const qs = new URLSearchParams({ page_id: pagina?.id as string, days: "7" });
      return apiClient.get<{ data: DesempenhoOrganico }>(`/api/v1/organico/meta/desempenho?${qs}`, {
        timeoutMs: 60_000,
      });
    },
    enabled: habilitada && Boolean(pagina),
    ...SEM_REPETIR,
  });
  return {
    paginas: lista,
    pagina,
    desempenho: desempenho.data?.data ?? null,
    carregando: habilitada && (paginas.isLoading || (Boolean(pagina) && desempenho.isLoading)),
    erro: paginas.error ?? desempenho.error,
  };
}

// ─── Conversas ───────────────────────────────────────────────────────────────

export interface ContagensDoInbox {
  fila?: number;
  automatico?: number;
  mine: number;
  all: number;
}

/** As contagens do Inbox; `naoLidas` aplica o mesmo filtro da lista (o badge conta o que a aba mostra). */
export function useContagensDoInbox(naoLidas = false) {
  return useQuery({
    queryKey: ["inicio", "conversas", "contagens", naoLidas],
    queryFn: async () =>
      apiClient.get<{ data: ContagensDoInbox }>(
        naoLidas ? "/api/v1/conversations/counts?unread=true" : "/api/v1/conversations/counts",
      ),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
}

// ─── Agenda ──────────────────────────────────────────────────────────────────

export function useTarefasDeHoje() {
  return useQuery({
    queryKey: ["inicio", "agenda", "tarefas"],
    queryFn: async () =>
      apiClient.get<{ data: { tasks: TarefaDoGadget[] } }>("/api/v1/tasks?aberto=true&assigned_to=me&limite=50"),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
}

// ─── Agente de IA ────────────────────────────────────────────────────────────

export interface AgenteResumido {
  id: string;
  name: string;
  kind?: string | null;
  paused_at?: string | null;
  archived_at?: string | null;
  published_version_id?: string | null;
}

export function useAgentesDeIA(habilitada: boolean) {
  return useQuery({
    queryKey: ["inicio", "ia", "agentes"],
    queryFn: async () => apiClient.get<{ data: AgenteResumido[] }>("/api/v1/ai/agents"),
    enabled: habilitada,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: CINCO_MINUTOS,
  });
}

/** Quantos avisos do agente pedem gente (Central de avisos) — o mais próximo de "passou para humano" que o produto mede. */
export function useAvisosDoAgente(habilitada: boolean) {
  return useQuery({
    queryKey: ["inicio", "ia", "avisos"],
    queryFn: async () =>
      apiClient.get<{ data: { open_count: number } }>("/api/v1/ai/inbox?status=open&limit=1"),
    enabled: habilitada,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
}
