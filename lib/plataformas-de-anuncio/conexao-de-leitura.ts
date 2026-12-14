/**
 * O contrato de ENTRADA da conexão de leitura — um schema para as três
 * plataformas, mais a normalização do id da conta padrão.
 *
 * Mora aqui e não na Server Action porque um arquivo `"use server"` só pode
 * exportar funções assíncronas, e este schema precisa ser testado sem Next.
 *
 * ─── Por que a conta é normalizada NA ENTRADA ───────────────────────────────
 *
 * O operador cola o que a plataforma mostra, e cada uma mostra de um jeito:
 * o TikTok dá o número cru, o LinkedIn mostra `urn:li:sponsoredAccount:123` na
 * API e `123` na URL do gerenciador. Aceitar os dois formatos e gravar UM só
 * evita que a conta selecionada na tela não bate com a chave do cache do
 * cliente — o mesmo problema que fez a rota da Meta exigir `act_`.
 *
 * `default_account_id` é texto livre no banco (sem FK: o identificador é da
 * plataforma). No TikTok guarda uma LISTA de advertiser ids separados por
 * vírgula — o TikTok não tem um endpoint de "contas que o token alcança" sem as
 * credenciais do app, então quem diz quais contas ler é quem conecta.
 */
import { z } from "zod";

export const PLATAFORMAS_DE_LEITURA_CONECTAVEIS = ["meta_ads", "tiktok_ads", "linkedin_ads"] as const;
export type PlataformaConectavel = (typeof PLATAFORMAS_DE_LEITURA_CONECTAVEIS)[number];

/** Teto de contas do TikTok numa conexão: o endpoint de info aceita 100 ids. */
export const MAXIMO_DE_ANUNCIANTES_TIKTOK = 20;

const SO_DIGITOS = /^\d{1,32}$/;

/**
 * `act_123` → `act_123`; `123` → `act_123` (quem copia do Gerenciador de
 * Anúncios cola só os dígitos); qualquer outra coisa → `null`.
 */
export function normalizarContaMeta(valor: string): string | null {
  const v = valor.trim();
  if (/^\d{1,32}$/.test(v)) return `act_${v}`;
  return /^act_\d+$/.test(v) ? v : null;
}

/**
 * Lista de advertiser ids do TikTok: separa por vírgula, ponto e vírgula,
 * espaço ou quebra de linha; só dígitos; sem repetição. `null` se qualquer item
 * não for um id.
 */
export function normalizarAnunciantesTikTok(valor: string): string[] | null {
  const itens = valor
    .split(/[\s,;]+/)
    .map((i) => i.trim())
    .filter(Boolean);
  if (itens.length === 0 || itens.length > MAXIMO_DE_ANUNCIANTES_TIKTOK) return null;
  if (!itens.every((i) => SO_DIGITOS.test(i))) return null;
  return [...new Set(itens)];
}

/** Aceita `123`, `sponsoredAccount:123` e `urn:li:sponsoredAccount:123`. */
export function normalizarContaLinkedIn(valor: string): string | null {
  const limpo = valor.trim().replace(/^urn:li:sponsoredAccount:/i, "").replace(/^sponsoredAccount:/i, "");
  return SO_DIGITOS.test(limpo) ? limpo : null;
}

/** O que a rota recebe de `account_id`, nos dois formatos, já em formato canônico. */
export function normalizarContaDeLeitura(plataforma: PlataformaConectavel, valor: string): string | null {
  switch (plataforma) {
    case "meta_ads":
      return normalizarContaMeta(valor);
    case "tiktok_ads": {
      const lista = normalizarAnunciantesTikTok(valor);
      return lista ? lista.join(",") : null;
    }
    case "linkedin_ads":
      return normalizarContaLinkedIn(valor);
  }
}

const MENSAGEM_DE_CONTA: Record<PlataformaConectavel, string> = {
  meta_ads: "conta no formato act_<id>",
  tiktok_ads: "ids de anunciante só com dígitos, separados por vírgula",
  linkedin_ads: "id da conta só com dígitos (ou urn:li:sponsoredAccount:<id>)",
};

export const entradaDeConexaoDeLeituraSchema = z
  .object({
    platform: z.enum(PLATAFORMAS_DE_LEITURA_CONECTAVEIS),
    /**
     * OPCIONAL: trocar a conta padrão sem redigitar o token, que a tela nunca
     * mostra de volta. Vazio = "mantenha o que está gravado", NUNCA "apague".
     * Na primeira conexão quem o exige é a Server Action.
     */
    access_token: z.string().trim().min(20).max(2000).optional(),
    default_account_id: z.string().trim().max(1000).nullable().optional(),
  })
  .transform((entrada, ctx) => {
    const bruto = entrada.default_account_id;
    // `undefined` = não mexer; `null`/vazio = limpar a escolha.
    if (bruto === undefined) return { ...entrada, default_account_id: undefined };
    if (bruto === null || bruto === "") return { ...entrada, default_account_id: null };

    const canonico = normalizarContaDeLeitura(entrada.platform, bruto);
    if (!canonico) {
      ctx.addIssue({
        code: "custom",
        path: ["default_account_id"],
        message: MENSAGEM_DE_CONTA[entrada.platform],
      });
      return z.NEVER;
    }
    return { ...entrada, default_account_id: canonico };
  });

export type EntradaDeConexaoDeLeitura = z.input<typeof entradaDeConexaoDeLeituraSchema>;
