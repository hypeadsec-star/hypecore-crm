/**
 * HYPECORE 0.4.6 — a galeria de fotos dos agentes de IA.
 *
 * Retratos genéricos (pessoas que não existem), gerados com Nano Banana e servidos
 * pela própria instalação em `public/avatares/<id>.jpg`. Não é marca: é a cara do
 * assistente, e serve a qualquer empresa que use o CRM. A coluna `ai_agents.avatar`
 * guarda só o id daqui (migration 9521), nunca uma URL.
 *
 * Para acrescentar um rosto: a imagem em `public/avatares/<id>.jpg` (256×256) e a
 * linha abaixo. O teste `avatares.test.ts` reprova linha sem arquivo.
 */
export const AVATARES_DE_AGENTE = [{ id: "sofia", nome: "Sofía", genero: "f" }] as const satisfies readonly {
  id: string;
  nome: string;
  genero: "f" | "m";
}[];

export type IdDeAvatar = (typeof AVATARES_DE_AGENTE)[number]["id"];

export function ehAvatarValido(id: unknown): id is IdDeAvatar {
  return typeof id === "string" && AVATARES_DE_AGENTE.some((a) => a.id === id);
}

/** O caminho da imagem, ou null quando o id não é da galeria (foto antiga removida, digitação). */
export function urlDoAvatar(id: string | null | undefined): string | null {
  return ehAvatarValido(id) ? `/avatares/${id}.jpg` : null;
}
