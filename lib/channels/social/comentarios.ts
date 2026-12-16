/**
 * HYPECORE 0.4.6 — comentários automáticos (palavra-chave → DM e resposta pública).
 *
 * O motor é do provedor (Zernio, `/v1/comment-automations`): ele já tem o app
 * aprovado pela Meta, escuta os comentários e manda a resposta privada (o DM que
 * abre a conversa) e a pública. O CRM só guarda as regras LÁ e as mostra aqui:
 * nenhuma cópia local, então nada fica divergente. O DM que nasce da regra chega
 * ao Inbox pelo webhook de mensagens que já existe (`lib/channels/zernio/webhook.ts`).
 *
 * Instagram e Facebook: DM + resposta pública opcional. TikTok (quando conectado):
 * só resposta pública — o provedor exige `commentReply` lá.
 */
import { z } from "zod";

import { socialRequest, SocialError } from "./client";

export const REDES_COM_COMENTARIO = ["instagram", "facebook", "tiktok"] as const;
export type RedeComComentario = (typeof REDES_COM_COMENTARIO)[number];

/** O provedor só entrega DM privado nestas; nas outras é só a resposta pública. */
export function redeComDm(rede: string): boolean {
  return rede === "instagram" || rede === "facebook";
}

const automacaoCruaSchema = z
  .object({
    id: z.string().optional(),
    _id: z.string().optional(),
    name: z.string().nullish(),
    platform: z.string().nullish(),
    accountId: z.union([z.string(), z.object({ _id: z.string() }).passthrough()]).nullish(),
    platformPostId: z.string().nullish(),
    keywords: z.array(z.string()).nullish(),
    matchMode: z.string().nullish(),
    dmMessage: z.string().nullish(),
    commentReply: z.string().nullish(),
    commentReplyVariations: z.array(z.string()).nullish(),
    isActive: z.boolean().nullish(),
    stats: z
      .object({
        totalTriggers: z.number().nullish(),
        dmsSent: z.number().nullish(),
        dmsFailed: z.number().nullish(),
      })
      .passthrough()
      .nullish(),
    createdAt: z.string().nullish(),
  })
  .passthrough();

export interface AutomacaoDeComentario {
  id: string;
  nome: string;
  rede: string | null;
  contaId: string | null;
  publicacaoId: string | null;
  palavras: string[];
  modo: "contains" | "word" | "exact";
  mensagemDm: string | null;
  respostasPublicas: string[];
  ativa: boolean;
  disparos: number | null;
  dmsEnviados: number | null;
  dmsFalharam: number | null;
}

function normalizar(a: z.infer<typeof automacaoCruaSchema>): AutomacaoDeComentario | null {
  const id = a.id ?? a._id;
  if (!id) return null;
  const respostas = [a.commentReply, ...(a.commentReplyVariations ?? [])].filter(
    (r): r is string => typeof r === "string" && r.trim().length > 0,
  );
  const modo = a.matchMode === "word" || a.matchMode === "exact" ? a.matchMode : "contains";
  return {
    id,
    nome: a.name ?? "",
    rede: a.platform ?? null,
    contaId: typeof a.accountId === "string" ? a.accountId : (a.accountId?._id ?? null),
    publicacaoId: a.platformPostId ?? null,
    palavras: a.keywords ?? [],
    modo,
    mensagemDm: a.dmMessage ?? null,
    respostasPublicas: [...new Set(respostas)],
    ativa: a.isActive !== false,
    disparos: a.stats?.totalTriggers ?? null,
    dmsEnviados: a.stats?.dmsSent ?? null,
    dmsFalharam: a.stats?.dmsFailed ?? null,
  };
}

export async function listarAutomacoes(
  chave: string,
  perfilId: string,
): Promise<AutomacaoDeComentario[]> {
  const cru = await socialRequest(chave, `comment-automations?profileId=${encodeURIComponent(perfilId)}`);
  const lista = z
    .object({ automations: z.array(automacaoCruaSchema).default([]) })
    .passthrough()
    .safeParse(cru);
  if (!lista.success) throw new SocialError("O provedor devolveu uma lista de automações inválida.");
  return lista.data.automations.map(normalizar).filter((a): a is AutomacaoDeComentario => a !== null);
}

/** O que a tela manda ao salvar uma regra. Validado na rota com Zod. */
export const regraDeComentarioSchema = z
  .object({
    nome: z.string().trim().min(1).max(80),
    conta_id: z.string().regex(/^[a-f0-9]{24}$/),
    rede: z.enum(REDES_COM_COMENTARIO),
    // Vazio = todas as publicações da conta (inclui as novas).
    publicacao_id: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_]{3,64}$/)
      .nullable()
      .default(null),
    palavras: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
    modo: z.enum(["contains", "word", "exact"]).default("word"),
    excluir: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    mensagem_dm: z.string().trim().max(1000).nullable().default(null),
    respostas_publicas: z.array(z.string().trim().min(1).max(300)).max(5).default([]),
    botao: z
      .object({ titulo: z.string().trim().min(1).max(20), url: z.url().max(500) })
      .nullable()
      .default(null),
    ativa: z.boolean().default(false),
  })
  .strict()
  .superRefine((r, ctx) => {
    if (redeComDm(r.rede) && !r.mensagem_dm)
      ctx.addIssue({ code: "custom", path: ["mensagem_dm"], message: "dm_obrigatorio" });
    if (!redeComDm(r.rede) && r.respostas_publicas.length === 0)
      ctx.addIssue({ code: "custom", path: ["respostas_publicas"], message: "resposta_obrigatoria" });
    if (r.botao && new URL(r.botao.url).protocol !== "https:")
      ctx.addIssue({ code: "custom", path: ["botao", "url"], message: "https" });
  });
export type RegraDeComentario = z.infer<typeof regraDeComentarioSchema>;

/** A regra da tela → o corpo do provedor. Pura, para o teste travar o mapeamento. */
export function corpoDoProvedor(regra: RegraDeComentario, perfilId: string): Record<string, unknown> {
  const [primeira, ...variacoes] = regra.respostas_publicas;
  return {
    profileId: perfilId,
    accountId: regra.conta_id,
    name: regra.nome,
    ...(regra.publicacao_id ? { platformPostId: regra.publicacao_id } : {}),
    keywords: regra.palavras,
    matchMode: regra.modo,
    ...(regra.modo === "word" ? { typoTolerance: true } : {}),
    excludeKeywords: regra.excluir,
    ...(redeComDm(regra.rede) && regra.mensagem_dm ? { dmMessage: regra.mensagem_dm } : {}),
    ...(regra.botao && redeComDm(regra.rede)
      ? { buttons: [{ type: "url", title: regra.botao.titulo, url: regra.botao.url }] }
      : {}),
    ...(primeira ? { commentReply: primeira } : {}),
    ...(variacoes.length ? { commentReplyVariations: variacoes } : {}),
    isActive: regra.ativa,
  };
}

const respostaDeUmaSchema = z
  .object({ automation: automacaoCruaSchema.optional() })
  .passthrough();

export async function criarAutomacao(
  chave: string,
  perfilId: string,
  regra: RegraDeComentario,
): Promise<AutomacaoDeComentario | null> {
  const cru = respostaDeUmaSchema.safeParse(
    await socialRequest(chave, "comment-automations", corpoDoProvedor(regra, perfilId)),
  );
  return cru.success && cru.data.automation ? normalizar(cru.data.automation) : null;
}

export async function atualizarAutomacao(
  chave: string,
  perfilId: string,
  id: string,
  regra: RegraDeComentario,
): Promise<void> {
  // A conta e o perfil não mudam depois de criada a regra: o PATCH não os leva.
  const { profileId: _perfil, accountId: _conta, ...corpo } = corpoDoProvedor(regra, perfilId);
  void _perfil;
  void _conta;
  await socialRequest(chave, `comment-automations/${encodeURIComponent(id)}`, corpo, "PATCH");
}

export async function ligarAutomacao(chave: string, id: string, ativa: boolean): Promise<void> {
  await socialRequest(chave, `comment-automations/${encodeURIComponent(id)}`, { isActive: ativa }, "PATCH");
}

export async function apagarAutomacao(chave: string, id: string): Promise<void> {
  await socialRequest(chave, `comment-automations/${encodeURIComponent(id)}`, undefined, "DELETE");
}

/** A regra é desta organização? O provedor lista só as do perfil dela. */
export async function automacaoDoPerfil(
  chave: string,
  perfilId: string,
  id: string,
): Promise<AutomacaoDeComentario | null> {
  return (await listarAutomacoes(chave, perfilId)).find((a) => a.id === id) ?? null;
}
