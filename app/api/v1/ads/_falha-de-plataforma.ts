/**
 * A tradução de uma falha de leitura em resposta HTTP, para as plataformas que
 * NÃO são a Meta (TikTok Ads e LinkedIn Ads).
 *
 * Irmã de `meta/_falha.ts` e com a mesma regra de ouro: NENHUMA devolve 401. O
 * token que falhou é o da PLATAFORMA, não a sessão de quem olha a tela, e um 401
 * seria lido pelo interceptor do `apiClient` como "sua sessão caiu" — expulsando
 * para o login um usuário autenticado cujo problema é uma credencial guardada em
 * Configurações. `limite_de_chamadas` também é 422 e não 429, pela razão escrita
 * em `meta/_falha.ts`: o `apiClient` re-tenta 429 sozinho e cada tentativa gasta
 * cota.
 *
 * O `code` é o mesmo da Meta (`ads_token_invalido`, …) de propósito: a tela
 * escolhe a frase por ele, e a MESMA causa tem de produzir o MESMO código em
 * qualquer plataforma. A frase do `message` nomeia a plataforma e a tela de
 * Configurações certa.
 */
import { fail, type ApiError } from "@/lib/api/wrappers";
import type { NextResponse } from "next/server";
import type { FalhaDeLeitura } from "@/lib/plataformas-de-anuncio/types";

export type PlataformaDoPainel = "tiktok_ads" | "linkedin_ads";

interface Opcoes {
  requestId?: string;
}

const NOME: Record<PlataformaDoPainel, { produto: string; tela: string }> = {
  tiktok_ads: { produto: "TikTok Ads", tela: "Configurações › TikTok Ads" },
  linkedin_ads: { produto: "LinkedIn Ads", tela: "Configurações › LinkedIn Ads" },
};

export function respostaDeFalhaDaPlataforma(
  plataforma: PlataformaDoPainel,
  falha: FalhaDeLeitura,
  detalhe: string,
  { requestId }: Opcoes = {},
): NextResponse<ApiError> {
  const { produto, tela } = NOME[plataforma];
  switch (falha) {
    case "token_invalido":
      return fail(
        "ads_token_invalido",
        `${produto} recusou o token de acesso. Gere um novo em ${tela}.`,
        422,
        { requestId, details: detalhe },
      );
    case "permissao_insuficiente":
      return fail(
        "ads_permissao_insuficiente",
        `O token não tem permissão para ler os anúncios desta conta em ${produto}.`,
        422,
        { requestId, details: detalhe },
      );
    case "conta_nao_encontrada":
      return fail(
        "ads_conta_nao_encontrada",
        `${produto} não encontrou esta conta, ou o token não a alcança. Confira o id em ${tela}.`,
        422,
        { requestId, details: detalhe },
      );
    case "limite_de_chamadas":
      return fail(
        "ads_limite_de_chamadas",
        `${produto} limitou as chamadas. Espere alguns minutos e atualize de novo.`,
        422,
        { requestId, details: detalhe },
      );
    case "campo_invalido":
      return fail(
        "ads_campo_invalido",
        `${produto} recusou um campo desta consulta. Isso é um problema do sistema, não da sua conta — avise quem mantém a instalação.`,
        502,
        { requestId, details: detalhe },
      );
    case "transitorio":
      return fail(
        "upstream_unavailable",
        `Não consegui falar com ${produto} agora. Tente atualizar em instantes.`,
        502,
        { requestId, details: detalhe },
      );
  }
}

/** Ausência de credencial: falha de configuração, não de leitura. */
export function respostaSemConexaoDaPlataforma(
  plataforma: PlataformaDoPainel,
  motivo: "sem_conexao" | "cifra_indisponivel",
  { requestId }: Opcoes = {},
): NextResponse<ApiError> {
  if (motivo === "cifra_indisponivel") {
    return fail(
      "ads_cifra_indisponivel",
      "A chave de criptografia da instalação não está disponível, então o token guardado não pode ser lido. Isso é configuração do servidor.",
      503,
      { requestId },
    );
  }
  return fail(
    "ads_sem_conexao",
    `Nenhuma conta de ${NOME[plataforma].produto} conectada. Conecte em ${NOME[plataforma].tela}.`,
    422,
    { requestId },
  );
}
