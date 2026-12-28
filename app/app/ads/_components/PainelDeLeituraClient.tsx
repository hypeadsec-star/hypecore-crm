"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type PlataformaDoPainel,
  useCampanhasDoPainel,
  useContasDoPainel,
} from "@/hooks/ads/useAnunciosDeLeitura";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { ApiError } from "@/lib/api/types";
import { comoData } from "@/lib/plataformas-de-anuncio/periodo";

import { ResumenDeCampanhas } from "./ResumenDeCampanhas";
import { TabelaDeDesempenho } from "./TabelaDeDesempenho";

/**
 * O corpo das telas de TikTok Ads e LinkedIn Ads: escolher conta, escolher
 * período (7, 28 ou 90 dias), atualizar, ler.
 *
 * Irmão de `ads/meta/_components/MetaAdsClient.tsx`, e a falha aparece com FRASE
 * pelo mesmo motivo: as causas reais pedem ações OPOSTAS de quem lê (colar um
 * token novo, refazer a permissão, corrigir o id da conta, esperar a cota ou
 * avisar quem mantém o sistema), e um "erro ao carregar" genérico faria quem
 * esbarrou na cota ir gerar credencial nova.
 */

/** O `account_status` normalizado → o que a tela diz ao lado do nome da conta. */
const STATUS_DA_CONTA: Record<number, string> = {
  2: "desativada",
  7: "em análise",
  100: "encerramento pendente",
  101: "encerrada",
};

const PERIODOS = ["7", "28", "90"] as const;

/** Ontem — nunca hoje: o dia corrente está incompleto e a plataforma o reprocessa. */
function haDias(dias: number): { de: string; ate: string } {
  const fim = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const inicio = new Date(fim.getTime() - (dias - 1) * 24 * 60 * 60 * 1000);
  return { de: comoData(inicio), ate: comoData(fim) };
}

export function PainelDeLeituraClient({
  plataforma,
  contaPadrao,
}: {
  plataforma: PlataformaDoPainel;
  contaPadrao: string | null;
}) {
  const t = useT();
  const tag = useTagDeIdioma();

  // No TikTok a "conta padrão" guardada é uma LISTA separada por vírgula; a
  // primeira abre por padrão.
  const padrao = contaPadrao?.split(",")[0]?.trim() || null;

  const [conta, setConta] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<string>("7");
  const intervalo = useMemo(() => haDias(Number(periodo)), [periodo]);

  const contas = useContasDoPainel(plataforma, true);
  const listaDeContas = useMemo(() => contas.data?.data.contas ?? [], [contas.data]);

  // A conta efetiva: a escolhida, a padrão gravada, ou a primeira ATIVA — cair na
  // primeira ativa evita abrir numa conta encerrada, que devolveria tabela vazia
  // e passaria a impressão de integração quebrada.
  const contaEfetiva = useMemo(() => {
    if (conta) return conta;
    if (padrao) return padrao;
    return (listaDeContas.find((c) => c.status === 1) ?? listaDeContas[0])?.id ?? null;
  }, [conta, padrao, listaDeContas]);

  const moeda = listaDeContas.find((c) => c.id === contaEfetiva)?.moeda ?? "USD";

  const campanhas = useCampanhasDoPainel({
    plataforma,
    contaId: contaEfetiva,
    de: intervalo.de,
    ate: intervalo.ate,
  });

  /** Cada código vira a frase que diz O QUE FAZER, na plataforma certa. */
  function mensagemDoCodigo(codigo: string): string {
    const tiktok = plataforma === "tiktok";
    switch (codigo) {
      case "ads_token_invalido":
        return tiktok
          ? t(
              "O TikTok recusou o token de acesso — ele expirou ou foi revogado. Gere um novo em Configurações › TikTok Ads.",
            )
          : t(
              "O LinkedIn recusou o token de acesso — ele expirou (dura 60 dias) ou foi revogado. Gere um novo em Configurações › LinkedIn Ads.",
            );
      case "ads_permissao_insuficiente":
        return tiktok
          ? t(
              "O token não tem permissão para ler os relatórios desta conta do TikTok. Refaça a autorização do app incluindo a permissão de relatórios.",
            )
          : t(
              "O token não tem permissão de leitura de anúncios (r_ads e r_ads_reporting), ou o seu usuário não tem papel nesta conta. Refaça o token no LinkedIn Developers.",
            );
      case "ads_conta_nao_encontrada":
        return tiktok
          ? t(
              "O TikTok não encontrou esta conta, ou o token não a alcança. Confira o id do anunciante em Configurações › TikTok Ads.",
            )
          : t(
              "O LinkedIn não encontrou esta conta, ou o token não a alcança. Confira o id em Configurações › LinkedIn Ads.",
            );
      case "ads_conta_nao_informada":
        return t("Informe o id do anunciante do TikTok Ads em Configurações › TikTok Ads.");
      case "ads_limite_de_chamadas":
        return t(
          "A plataforma limitou as chamadas por excesso de consultas. Espere alguns minutos antes de atualizar de novo.",
        );
      case "ads_campo_invalido":
        return t(
          "A plataforma recusou um campo desta consulta. Isso é um problema do sistema, não da sua conta — avise quem mantém a instalação.",
        );
      case "ads_sem_conexao":
        return t("Nenhuma conta de anúncios conectada.");
      case "ads_cifra_indisponivel":
        return t(
          "A chave de criptografia da instalação não está disponível, então o token guardado não pode ser lido. Isso é configuração do servidor.",
        );
      case "upstream_unavailable":
        return t("Não consegui falar com a plataforma agora. Tente atualizar em instantes.");
      case "forbidden_role":
        return t("Seu papel não permite ver os dados de anúncios.");
      default:
        return t("Não consegui carregar os dados agora.");
    }
  }

  /**
   * Os avisos chegam do servidor em português (é a chave do dicionário). Cada
   * ramo escreve o literal para a varredura de cobertura enxergá-lo: `t(aviso)`
   * sobre variável sai em português para quem escolheu espanhol e é recusado
   * pelo guarda de chave construída em runtime. Aviso desconhecido sai como veio.
   */
  function textoDoAviso(recado: string): string {
    switch (recado) {
      case "A plataforma não devolveu frequência nem reproduções de vídeo para esta conta.":
        return t("A plataforma não devolveu frequência nem reproduções de vídeo para esta conta.");
      case "A plataforma não devolveu o alcance para este período.":
        return t("A plataforma não devolveu o alcance para este período.");
      case "Não foi possível ler os nomes das campanhas; elas aparecem pelo número.":
        return t("Não foi possível ler os nomes das campanhas; elas aparecem pelo número.");
      default:
        return recado;
    }
  }

  const erro = contas.error ?? campanhas.error;
  const carregando = contas.isLoading || campanhas.isFetching;
  const avisos = campanhas.data?.data.avisos ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="conta">{t("Conta de anúncios")}</Label>
          <Select
            value={contaEfetiva ?? ""}
            onValueChange={setConta}
            disabled={listaDeContas.length === 0}
          >
            <SelectTrigger id="conta" className="w-72">
              <SelectValue placeholder={t("Carregando…")} />
            </SelectTrigger>
            <SelectContent>
              {listaDeContas.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                  {c.status in STATUS_DA_CONTA ? ` — ${t(STATUS_DA_CONTA[c.status] as string)}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="periodo">{t("Período")}</Label>
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger id="periodo" className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODOS.map((dias) => (
                <SelectItem key={dias} value={dias}>
                  {dias === "7" && t("Últimos 7 dias")}
                  {dias === "28" && t("Últimos 28 dias")}
                  {dias === "90" && t("Últimos 90 dias")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* `disabled` enquanto busca: cada clique gasta cota da plataforma. */}
        <Button onClick={() => campanhas.refetch()} disabled={carregando || !contaEfetiva}>
          {carregando ? t("Atualizando…") : t("Atualizar")}
        </Button>
      </div>

      {erro && (
        <div role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm">
          <p className="font-medium">
            {erro instanceof ApiError ? mensagemDoCodigo(erro.code) : t("Não consegui carregar os dados agora.")}
          </p>
          {erro instanceof ApiError && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t("Código")}: {erro.code} · {t("Requisição")}: {erro.requestId}
            </p>
          )}
        </div>
      )}

      {campanhas.data && !erro && (
        <>
          {avisos.length > 0 && (
            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
              {avisos.map(textoDoAviso).join(" ")}
            </p>
          )}
          <ResumenDeCampanhas linhas={campanhas.data.data.campanhas} moeda={moeda} />
          <TabelaDeDesempenho linhas={campanhas.data.data.campanhas} moeda={moeda} />
          {/* Sem carimbo, uma tabela que falhou ao atualizar parece recém-atualizada. */}
          <p className="text-xs text-muted-foreground">
            {t("Período")}: {intervalo.de} {t("a")} {intervalo.ate} · {t("lido em")}{" "}
            {new Date(campanhas.data.data.lido_em).toLocaleString(tag)}
          </p>
        </>
      )}

      {campanhas.isLoading && !erro && (
        <p className="text-sm text-muted-foreground">{t("Carregando campanhas…")}</p>
      )}
    </div>
  );
}
