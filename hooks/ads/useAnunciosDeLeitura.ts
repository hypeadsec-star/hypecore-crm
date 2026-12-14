"use client";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "@/lib/api/client";
import type { ContaDeAnuncio, LinhaDeDesempenho } from "@/lib/plataformas-de-anuncio/types";

/**
 * Os dois hooks das telas de TikTok Ads e LinkedIn Ads.
 *
 * Mesmas decisões de `useMetaAds.ts`, pelas mesmas razões: `retry: false` (uma
 * falha de token não é consertada por tentativa nenhuma, e cada tentativa gasta
 * cota da plataforma), `staleTime: 0` nas campanhas e nenhum refetch automático
 * (o botão "Atualizar" é o único gatilho — a tela promete número de agora, e um
 * refetch ao voltar de outra aba mudaria números embaixo do olho de quem
 * comparava duas linhas).
 */
export type PlataformaDoPainel = "tiktok" | "linkedin";

export interface ContasDoPainel {
  contas: ContaDeAnuncio[];
  conta_padrao: string | null;
}

export interface CampanhasDoPainel {
  campanhas: LinhaDeDesempenho[];
  periodo: { from: string; to: string };
  account_id: string;
  lido_em: string;
  /** Ressalvas da leitura: número ausente não é zero, e a tela diz por quê. */
  avisos: string[];
}

export function useContasDoPainel(plataforma: PlataformaDoPainel, enabled: boolean) {
  return useQuery({
    queryKey: ["ads", plataforma, "accounts"],
    queryFn: async () => apiClient.get<{ data: ContasDoPainel }>(`/api/v1/ads/${plataforma}/accounts`),
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

interface Parametros {
  plataforma: PlataformaDoPainel;
  contaId: string | null;
  de: string;
  ate: string;
}

export function useCampanhasDoPainel({ plataforma, contaId, de, ate }: Parametros) {
  return useQuery({
    queryKey: ["ads", plataforma, "campaigns", contaId, de, ate],
    queryFn: async () => {
      const qs = new URLSearchParams({ account_id: contaId as string, from: de, to: ate });
      return apiClient.get<{ data: CampanhasDoPainel }>(`/api/v1/ads/${plataforma}/campaigns?${qs}`, {
        // O `DEFAULT_TIMEOUT_MS` do apiClient (10s) é menor que o teto do
        // servidor (20s por chamada à plataforma): com o padrão, uma conta grande
        // abortaria no cliente enquanto o servidor ainda esperava.
        timeoutMs: 45_000,
      });
    },
    enabled: Boolean(contaId),
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
