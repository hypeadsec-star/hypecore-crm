/**
 * HYPECORE 0.5.1 — os endereços que o CLIENTE manda no chat vão sozinhos para
 * a aba Links da ficha.
 *
 * Só entra o que falta: `completarLinksDoContato` nunca toca no que a pessoa já
 * digitou. O que não dá para afirmar fica de fora, porque um link errado na
 * ficha é pior que nenhum: publicação solta (um reel não é o perfil), endereço
 * com caminho que não é de rede (uma notícia não é o site do cliente) e
 * `@usuario` no meio de uma frase.
 */
import type pg from "pg";

import type { Db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { completarLinksDoContato } from "@/lib/prospecting/links-do-candidato";
import { DOMINIOS_DE_REDE, ehAgregador, hostDeSite } from "@/lib/prospecting/site-classify";

import { normalizarLink, type LinksDoContato, type TipoDeLink } from "./links-de-contato";

const REDES: ReadonlyArray<readonly [string, TipoDeLink]> = [
  ...DOMINIOS_DE_REDE,
  ["fb.com", "facebook"],
  ["tiktok.com", "tiktok"],
  ["youtube.com", "youtube"],
];

/** Primeiro pedaço do caminho que é CONTEÚDO, e não perfil. */
const CONTEUDO = new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "tv",
  "share",
  "watch",
  "shorts",
  "embed",
  "photo",
  "photos",
  "video",
  "videos",
  "posts",
  "groups",
  "events",
  "login",
  "feed",
  "t",
]);

const URL_NO_TEXTO = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
/** Rede escrita sem `https://`: "instagram.com/loja". */
const REDE_NO_TEXTO =
  /(?<![\w.@/-])(?:instagram|facebook|fb|tiktok|youtube|linkedin)\.com\/[^\s<>"']+/gi;
/** A mensagem INTEIRA é um usuário. Com arroba no meio da frase não se adivinha. */
const SO_USUARIO = /^@([a-z0-9_.]{2,30})$/i;

function redeDoHost(host: string): TipoDeLink | null {
  for (const [dominio, tipo] of REDES) {
    if (host === dominio || host.endsWith(`.${dominio}`)) return tipo;
  }
  return null;
}

/** O endereço sem rastreio (`?igsh=`, `?cnvx=`) e sem barra final. */
function semRastreio(href: string): URL {
  const url = new URL(href);
  url.search = "";
  url.hash = "";
  return url;
}

export function linksDaMensagem(texto: string | null | undefined): LinksDoContato {
  const links: LinksDoContato = {};
  const bruto = (texto ?? "").trim();
  if (!bruto) return links;

  const usuario = SO_USUARIO.exec(bruto)?.[1];
  if (usuario) {
    // O Instagram é a rede em que "@usuario" sozinho é o jeito normal de responder.
    const dominio = REDES.find(([, tipo]) => tipo === "instagram")![0];
    return { instagram: `https://www.${dominio}/${usuario.replace(/\.+$/, "")}` };
  }

  const achados = [...(bruto.match(URL_NO_TEXTO) ?? []), ...(bruto.match(REDE_NO_TEXTO) ?? [])];
  for (const achado of achados) {
    const href = normalizarLink(achado.replace(/[),.;:!?\]]+$/, ""));
    const host = hostDeSite(href);
    if (!href || !host) continue;
    const partes = new URL(href).pathname.split("/").filter(Boolean);
    const rede = redeDoHost(host);
    if (rede) {
      // `profile.php?id=` é o perfil do Facebook sem nome: sem a busca ele some.
      if (partes[0] === "profile.php") {
        links[rede] ??= href;
        continue;
      }
      const primeira = partes[0]?.toLowerCase();
      if (!primeira || CONTEUDO.has(primeira)) continue;
      // `tiktok.com/@loja/video/1` é um vídeo, mas o perfil está no caminho.
      const perfil = primeira.startsWith("@") ? partes.slice(0, 1) : partes;
      if (perfil.length > 2 || (perfil[1] && CONTEUDO.has(perfil[1].toLowerCase()))) continue;
      const url = semRastreio(href);
      url.pathname = `/${perfil.join("/")}`;
      links[rede] ??= url.href;
    } else if (partes.length === 0 && !ehAgregador(href)) {
      links.site ??= semRastreio(href).href;
    }
  }
  return links;
}

/** NUNCA lança: a mensagem já está gravada, e a ficha é cortesia. */
export async function guardarLinksDaMensagem(
  db: Db,
  entrada: { organizationId: string; contactId: string; texto: string | null },
): Promise<boolean> {
  try {
    const links = linksDaMensagem(entrada.texto);
    if (Object.keys(links).length === 0) return false;
    // `completarLinksDoContato` fala com um client do pg; a porta devolve só linhas.
    const client = {
      query: async (sql: string, parametros: unknown[]) => {
        const linhas = await db.query(`${sql} returning id`, parametros);
        return { rowCount: linhas.length, rows: linhas };
      },
    } as unknown as pg.PoolClient;
    return await completarLinksDoContato(client, entrada.organizationId, entrada.contactId, links);
  } catch (err) {
    logger.warn("[links-da-mensagem] links do cliente não gravados na ficha", {
      organization_id: entrada.organizationId,
      contact_id: entrada.contactId,
      detail: err instanceof Error ? err.message.slice(0, 160) : "desconhecido",
    });
    return false;
  }
}
