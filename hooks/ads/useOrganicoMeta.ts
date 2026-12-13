"use client";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "@/lib/api/client";
import type { DesempenhoOrganico } from "@/lib/plataformas-de-anuncio/meta/organico";
import type {
  AvisoOrganico,
  PaginaOrganica,
} from "@/lib/plataformas-de-anuncio/meta/organico-normalizacao";

/**
 * Os dois hooks da tela de Redes (orgânico).
 *
 * Mesma política de `useMetaAds`: `retry: false` (cada tentativa gasta cota da
 * plataforma e uma falha de token não se conserta repetindo) e nada de refetch ao
 * focar a janela — a tela promete leitura sob demanda, e o botão "Atualizar" é o
 * único gatilho que passa por cima da cópia curta do servidor.
 */

export interface PaginasResposta {
  paginas: PaginaOrganica[];
  avisos: AvisoOrganico[];
}

export function useOrganicoPaginas(enabled: boolean) {
  return useQuery({
    queryKey: ["organico", "meta", "paginas"],
    queryFn: async () =>
      apiClient.get<{ data: PaginasResposta }>("/api/v1/organico/meta/paginas", {
        timeoutMs: 30_000,
      }),
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function chaveDoDesempenho(paginaId: string | null, dias: number) {
  return ["organico", "meta", "desempenho", paginaId, dias] as const;
}

interface Parametros {
  paginaId: string | null;
  dias: number;
}

export function useOrganicoDesempenho({ paginaId, dias }: Parametros) {
  return useQuery({
    queryKey: chaveDoDesempenho(paginaId, dias),
    queryFn: async () => {
      const qs = new URLSearchParams({ page_id: paginaId as string, days: String(dias) });
      return apiClient.get<{ data: DesempenhoOrganico }>(
        `/api/v1/organico/meta/desempenho?${qs}`,
        // Dezenas de chamadas em paralelo à plataforma (cada uma com teto de 20s):
        // o padrão de 10s do apiClient abortaria uma leitura que ia dar certo.
        { timeoutMs: 60_000 },
      );
    },
    enabled: Boolean(paginaId),
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** O botão Atualizar: lê de novo ignorando a cópia do servidor. */
export async function atualizarDesempenho({ paginaId, dias }: { paginaId: string; dias: number }) {
  const qs = new URLSearchParams({ page_id: paginaId, days: String(dias), refresh: "1" });
  return apiClient.get<{ data: DesempenhoOrganico }>(`/api/v1/organico/meta/desempenho?${qs}`, {
    timeoutMs: 60_000,
  });
}
