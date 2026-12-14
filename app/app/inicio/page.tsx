import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { somenteApiOficial } from "@/lib/channels/solo-oficial";
import { ROLE_RANK } from "@/lib/auth/types";
import { gadgetsDoPapel } from "@/lib/inicio/gadgets";
import { traduzir } from "@/lib/i18n/dicionario";
import { lerPainelDoInicio, periodoDoInicio } from "@/lib/inicio/painel";
import { NAV_GROUPS } from "@/lib/navigation/catalogo";
import { destinosDaInterface } from "@/lib/navigation/interface";
import { menuDeAgencia } from "@/lib/navigation/menu-de-agencia";
import { existeConexaoDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fusoUtilizavel } from "@/lib/tempo/fusos";

import { PainelDeInicio, type PortaDoMapa } from "./_components/PainelDeInicio";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const dynamic = "force-dynamic";
export const generateMetadata = () => tituloDaTela((t) => t("Início"));

/**
 * HYPECORE — a primeira tela depois do login: os números do período e o mapa
 * do menu em palavras simples. Os dados vêm de `lib/inicio/painel.ts`; a
 * organização vem da sessão, nunca da URL (só o período vem da URL).
 */
export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app/settings/profile");
  const idioma = user.idioma;
  const t = (texto: string) => traduzir(texto, idioma);
  const plataforma = user.is_platform_admin && !user.support;
  const podeLer = plataforma || ROLE_RANK[activeOrg.role] >= ROLE_RANK.agent;

  const periodo = periodoDoInicio((await searchParams).dias);
  const fuso = fusoUtilizavel(activeOrg.timezone);
  const painel = podeLer
    ? await lerPainelDoInicio(await createClient(), { orgId: activeOrg.orgId, periodo, fuso })
    : null;

  // O mapa: as portas que esta pessoa vê no menu lateral, com a frase de cada uma.
  const rotuloDoGrupo = new Map(NAV_GROUPS.map((g) => [g.id, g.label]));
  const visiveis = destinosDaInterface(activeOrg.interface_settings, plataforma, activeOrg.role);
  const agencia = activeOrg.interface_settings?.menu === "agencia";
  // Menu de agência: o mapa são os sete lugares, cada um com a pergunta que responde.
  const mapaDaAgencia: PortaDoMapa[] = agencia
    ? menuDeAgencia([], new Set(visiveis.map((d) => d.href)))
        .lugares.filter((l) => l.href !== "/app/inicio")
        .map((l) => ({
          href: l.href,
          rotulo: t(l.rotulo),
          descricao: t(l.descricao),
          icone: l.destino.href,
          grupo: t("Os sete lugares"),
          grupoId: "agencia",
        }))
    : [];
  const mapa: PortaDoMapa[] = agencia
    ? mapaDaAgencia
    : visiveis
    .filter((d) => d.sidebar && !d.modulo && !d.capacidade && d.href !== "/app/inicio")
    .map((d) => ({
      href: d.href,
      rotulo: t(d.label),
      descricao:
        d.href === "/app/connections" && somenteApiOficial()
          ? t("Seu número de WhatsApp pela API oficial da Meta, com saúde da conexão e templates.")
          : t(d.description),
      icone: d.icon,
      grupo: t(rotuloDoGrupo.get(d.group) ?? d.group),
      grupoId: d.group,
    }));

  const nome = (user.full_name ?? "").trim().split(/\s+/)[0] || null;

  // Só "existe conexão?" — o gasto em si é lido ao vivo na tela de Campanhas.
  const podeVerAnuncios = plataforma || ROLE_RANK[activeOrg.role] >= ROLE_RANK.manager;
  const metaConectada = podeVerAnuncios
    ? (await existeConexaoDeLeitura(createAdminClient(), activeOrg.orgId, "meta_ads")).conectada
    : false;

  return (
    <PainelDeInicio
      painel={painel}
      mapa={mapa}
      nome={nome}
      anuncios={podeVerAnuncios ? { metaConectada } : null}
      // O piso de cada gadget é o da tela que ele resume (`lib/inicio/gadgets.ts`).
      gadgets={painel ? gadgetsDoPapel(activeOrg.role, plataforma) : []}
      moeda={activeOrg.currency ?? "USD"}
      podeConectar={plataforma || ROLE_RANK[activeOrg.role] >= ROLE_RANK.admin}
    />
  );
}
