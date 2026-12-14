/**
 * HYPECORE (29/11/2026) — o MENU DE AGÊNCIA.
 *
 * Sete lugares fixos, na ordem em que uma agência trabalha o lead (anúncio →
 * conversa → funil → reunião → cliente), cada um respondendo a UMA pergunta. É
 * a maqueta que Pablo aprovou: sem cabeçalhos de grupo, e o resto das telas
 * atrás de "Mais" — nenhuma tela perde a porta.
 *
 * Não decide permissão: um lugar só aparece se ALGUMA das portas dele estiver
 * no conjunto visível que `sidebarGroups`/`destinosDaInterface` já resolveram
 * para o papel, os módulos e as áreas da empresa. Aqui só se desenha.
 */
import { NAV_DESTINATIONS, type NavDestination } from "./registry";

export type LugarDoMenu = {
  /** Chave de i18n (pt-BR), traduzida pelo `useT()`. */
  readonly rotulo: string;
  /** A pergunta que o lugar responde, numa frase (chave de i18n). */
  readonly descricao: string;
  /** Para onde o clique leva. */
  readonly href: string;
  /** As portas do catálogo que fazem este lugar existir — basta uma visível. */
  readonly portas: readonly string[];
  /** Prefixos de rota em que o lugar fica marcado como atual. */
  readonly ativoEm: readonly string[];
};

export const LUGARES_DA_AGENCIA: readonly LugarDoMenu[] = [
  { rotulo: "Início", descricao: "O que pede ação hoje e como vão os números.", href: "/app/inicio", portas: ["/app/inicio"], ativoEm: ["/app/inicio"] },
  { rotulo: "Chats", descricao: "As conversas com leads e clientes, num lugar só.", href: "/app/inbox", portas: ["/app/inbox"], ativoEm: ["/app/inbox"] },
  { rotulo: "Funil", descricao: "Em que etapa está cada lead, do primeiro contato ao contrato.", href: "/app/kanban", portas: ["/app/kanban"], ativoEm: ["/app/kanban", "/app/crm"] },
  { rotulo: "Agenda", descricao: "Os diagnósticos e reuniões marcados.", href: "/app/agenda", portas: ["/app/agenda"], ativoEm: ["/app/agenda"] },
  { rotulo: "Clientes", descricao: "A ficha de cada pessoa: dados, histórico e de qual anúncio veio.", href: "/app/contacts", portas: ["/app/contacts"], ativoEm: ["/app/contacts"] },
  {
    rotulo: "Campanhas",
    descricao: "Quanto custou cada lead no Meta Ads, Google Ads, TikTok Ads e LinkedIn Ads.",
    href: "/app/ads/meta",
    portas: ["/app/ads/meta", "/app/ads/google", "/app/ads/tiktok", "/app/ads/linkedin"],
    ativoEm: ["/app/ads"],
  },
  {
    rotulo: "Assistente IA",
    descricao: "O agente que responde, qualifica e agenda por você.",
    href: "/app/ai",
    portas: NAV_DESTINATIONS.filter((d) => d.group === "ia").map((d) => d.href),
    ativoEm: ["/app/ai"],
  },
];

export type ItemDoMenuDeAgencia = LugarDoMenu & {
  /** O destino do catálogo que dá ícone e contador ao lugar. */
  readonly destino: NavDestination;
};

/** Ícone e contador vêm da primeira porta do lugar que existe no catálogo. */
function destinoDoLugar(lugar: LugarDoMenu, visiveis: ReadonlySet<string>): NavDestination | undefined {
  const porta = lugar.portas.find((p) => visiveis.has(p));
  if (!porta) return undefined;
  if (lugar.href === "/app/ai") {
    // O hub de IA não é porta do catálogo: o ícone é o dos Agentes.
    return NAV_DESTINATIONS.find((d) => d.href === "/app/ai/agents") ?? NAV_DESTINATIONS.find((d) => d.href === porta);
  }
  return NAV_DESTINATIONS.find((d) => d.href === lugar.href) ?? NAV_DESTINATIONS.find((d) => d.href === porta);
}

/**
 * Separa o menu em dois: os lugares (na ordem fixa) e "Mais" — toda porta
 * visível do menu lateral que nenhum lugar cobre, na ordem de sempre.
 */
export function menuDeAgencia(itensDoMenu: readonly NavDestination[], visiveis: ReadonlySet<string>): {
  lugares: ItemDoMenuDeAgencia[];
  mais: NavDestination[];
} {
  const lugares: ItemDoMenuDeAgencia[] = [];
  for (const lugar of LUGARES_DA_AGENCIA) {
    const destino = destinoDoLugar(lugar, visiveis);
    if (destino) lugares.push({ ...lugar, destino });
  }
  const cobertas = new Set(lugares.flatMap((l) => [l.href, ...l.portas]));
  const mais = itensDoMenu.filter((d) => !cobertas.has(d.href));
  return { lugares, mais };
}

export function lugarEstaAtivo(lugar: LugarDoMenu, pathname: string): boolean {
  return lugar.ativoEm.some((p) => pathname === p || pathname.startsWith(p + "/"));
}
