/**
 * HYPECORE: esta instalação conecta WhatsApp SOMENTE pela API oficial da Meta.
 *
 * ─── Por quê ─────────────────────────────────────────────────────────────────
 *
 * Os caminhos por QR (sessão não oficial) e por provedor parceiro podem levar ao
 * bloqueio do número pela Meta. Para a HYPECORE e para os clientes que ela
 * atende, perder o número é perder a venda — então eles ficam fora da tela e a
 * API recusa conectar por eles. O código dos transportes continua no repositório
 * (herdado do DeskcommCRM) para não divergir do upstream; o que muda é a porta.
 *
 * ─── Como religar (não recomendado) ──────────────────────────────────────────
 *
 * `HYPECORE_PERMITIR_CANAIS_NAO_OFICIAIS=true` no `.env`. Ausente ou qualquer
 * outro valor = somente oficial. Leitura estrita de propósito: só o texto
 * `true` religa.
 */

/** A instalação recusa canais de WhatsApp que não sejam a API oficial da Meta? */
export function somenteApiOficial(): boolean {
  return process.env.HYPECORE_PERMITIR_CANAIS_NAO_OFICIAIS?.trim() !== "true";
}

/** Código de erro devolvido pela API quando alguém tenta conectar por outro caminho. */
export const ERRO_CANAL_NAO_OFICIAL = "canal_nao_oficial_desativado";

/** Mensagem (pt-BR é a chave do dicionário; a tradução mora em `lib/i18n/dicionario.ts`). */
export const MENSAGEM_CANAL_NAO_OFICIAL =
  "Esta instalação conecta o WhatsApp somente pela API oficial da Meta.";
