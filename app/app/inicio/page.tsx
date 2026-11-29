import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { somenteApiOficial } from "@/lib/channels/solo-oficial";
import { ROLE_RANK } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { lerPainelDoInicio, periodoDoInicio } from "@/lib/inicio/painel";
import { NAV_GROUPS } from "@/lib/navigation/catalogo";
import { destinosDaInterface } from "@/lib/navigation/interface";
import { createClient } from "@/lib/supabase/server";
import { fusoUtilizavel } from "@/lib/tempo/fusos";

import { PainelDeInicio, type PortaDoMapa } from "./_components/PainelDeInicio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Início" };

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
  const mapa: PortaDoMapa[] = destinosDaInterface(activeOrg.interface_settings, plataforma, activeOrg.role)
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

  return <PainelDeInicio painel={painel} mapa={mapa} nome={nome} />;
}
