/**
 * HYPECORE 0.4.7 — o MENU PESSOAL: cada pessoa arruma a própria barra lateral.
 *
 * Três gestos, e nenhum deles abre porta:
 *  - **fixar** um destino em "Meus atalhos", no topo — inclusive uma tela que não
 *    sobe ao menu por padrão (ex.: Google Ads), desde que a pessoa já a alcance;
 *  - **ocultar** um item da barra;
 *  - **reordenar** os itens dentro de cada grupo e os atalhos entre si.
 *
 * A entrada desta função já vem filtrada por papel, módulo e interface da empresa
 * e do vínculo (`sidebarGroups` / `destinosDaInterface`). Ela só REMOVE e
 * REORDENA o que recebeu: um href da preferência que não está entre os visíveis é
 * ignorado. Por construção, o menu pessoal nunca mostra uma tela que a pessoa não
 * podia abrir — e esconder um item não tira acesso, só tira do caminho.
 *
 * Guardado por pessoa E por empresa (`user_organizations.menu_pessoal`, migration
 * 9522): quem atende duas empresas arruma cada uma do seu jeito.
 */
import { z } from "zod";

export const MAX_ATALHOS = 8;

const HREF = z
  .string()
  .max(120)
  .regex(/^\/app(\/[a-z0-9][a-z0-9-]*)*$/);

export const menuPessoalSchema = z
  .object({
    atalhos: z.array(HREF).max(MAX_ATALHOS).default([]),
    ocultos: z.array(HREF).max(200).default([]),
    ordem: z.array(HREF).max(200).default([]),
  })
  .strict()
  .transform((m) => ({
    atalhos: [...new Set(m.atalhos)],
    ocultos: [...new Set(m.ocultos)],
    ordem: [...new Set(m.ordem)],
  }));
export type MenuPessoal = z.infer<typeof menuPessoalSchema>;

export const MENU_PESSOAL_VAZIO: MenuPessoal = { atalhos: [], ocultos: [], ordem: [] };

/** Lê o jsonb do banco sem nunca lançar: lixo = sem preferência (o menu de sempre). */
export function lerMenuPessoal(cru: unknown): MenuPessoal {
  const r = menuPessoalSchema.safeParse(cru ?? {});
  return r.success ? r.data : MENU_PESSOAL_VAZIO;
}

export function menuPessoalVazio(m: MenuPessoal): boolean {
  return m.atalhos.length === 0 && m.ocultos.length === 0 && m.ordem.length === 0;
}

interface ComHref {
  href: string;
}

/** Ordena pela posição em `ordem`; quem não está lá mantém a ordem original, depois. */
function ordenar<T extends ComHref>(itens: readonly T[], ordem: readonly string[]): T[] {
  const pos = new Map(ordem.map((h, i) => [h, i]));
  return itens
    .map((item, i) => ({ item, i }))
    .sort((a, b) => {
      const pa = pos.get(a.item.href);
      const pb = pos.get(b.item.href);
      if (pa !== undefined && pb !== undefined) return pa - pb;
      if (pa !== undefined) return -1;
      if (pb !== undefined) return 1;
      return a.i - b.i;
    })
    .map((x) => x.item);
}

/**
 * Aplica a preferência. `grupos` é a barra de sempre; `alcancaveis` são TODOS os
 * destinos que a pessoa pode abrir (a fonte dos atalhos). Devolve os atalhos na
 * ordem fixada e os grupos sem os ocultos e sem o que já está nos atalhos.
 */
export function aplicarMenuPessoal<T extends ComHref, G extends { items: T[] }>(
  grupos: readonly G[],
  alcancaveis: readonly T[],
  pref: MenuPessoal,
): { atalhos: T[]; grupos: G[] } {
  const porHref = new Map<string, T>();
  for (const d of alcancaveis) porHref.set(d.href, d);
  for (const g of grupos) for (const d of g.items) if (!porHref.has(d.href)) porHref.set(d.href, d);

  const atalhos = pref.atalhos.map((h) => porHref.get(h)).filter((d): d is T => d !== undefined);
  const fixados = new Set(atalhos.map((d) => d.href));
  const ocultos = new Set(pref.ocultos);

  return {
    atalhos,
    grupos: grupos.map((g) => ({
      ...g,
      items: ordenar(
        g.items.filter((d) => !ocultos.has(d.href) && !fixados.has(d.href)),
        pref.ordem,
      ),
    })),
  };
}

/** Move `href` uma posição dentro de `lista` (a ordem visível do grupo). */
export function moverNaOrdem(lista: readonly string[], href: string, passo: -1 | 1): string[] {
  const i = lista.indexOf(href);
  const j = i + passo;
  if (i < 0 || j < 0 || j >= lista.length) return [...lista];
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j]!, nova[i]!];
  return nova;
}

/** Junta a ordem nova de UM grupo à ordem global, sem perder a dos outros grupos. */
export function fundirOrdem(global: readonly string[], doGrupo: readonly string[]): string[] {
  const doGrupoSet = new Set(doGrupo);
  return [...doGrupo, ...global.filter((h) => !doGrupoSet.has(h))];
}
