"use client";

/**
 * Gadget "Agente de IA": o agente que atende (nome e estado), quantas conversas
 * estão no automático agora e quantos avisos dele pedem gente. Os dados são os
 * que o Inbox e a Central já medem; "passadas para humano" não tem contagem
 * própria no produto, então o gadget mostra os avisos abertos — que é onde o
 * agente pede ajuda — em vez de inventar um número.
 */
import { Robot } from "@phosphor-icons/react";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { cn } from "@/lib/utils";

import { GadgetCard, GadgetCarregando, GadgetVazio, MiniNumero } from "./GadgetBase";
import { SeloDoCanal } from "./SeloDaRede";
import { useAgentesDeIA, useAvisosDoAgente, useContagensDoInbox } from "./useDadosDosGadgets";

/** A lista de agentes não traz o canal; o nome ("Sofía · Instagram") costuma dizer. Sem pista, WhatsApp. */
function canalPeloNome(nome: string): string {
  const n = nome.toLowerCase();
  if (n.includes("instagram")) return "instagram";
  if (n.includes("facebook") || n.includes("messenger")) return "messenger";
  if (n.includes("tiktok")) return "tiktok";
  if (n.includes("telegram")) return "telegram";
  if (/\bweb\b|site|sitio/.test(n)) return "webchat";
  return "whatsapp";
}

export function GadgetAgente() {
  const t = useT();
  const tag = useTagDeIdioma();
  const agentes = useAgentesDeIA(true);
  const contagens = useContagensDoInbox();
  const avisos = useAvisosDoAgente(true);

  const ativos = (agentes.data?.data ?? []).filter((a) => !a.archived_at);
  // O que atende: o publicado e sem pausa primeiro; senão o primeiro que existir.
  const agente = ativos.find((a) => a.published_version_id && !a.paused_at) ?? ativos[0] ?? null;
  const estado = !agente
    ? null
    : agente.paused_at
      ? "pausado"
      : agente.published_version_id
        ? "ativo"
        : "rascunho";

  // Com mais de um agente, o cartão mostra todos: antes aparecia só o primeiro.
  const varios = ativos.length > 1;

  return (
    <GadgetCard
      titulo={varios ? t("Agentes de IA") : (agente?.name ?? t("Agente de IA"))}
      icone={Robot}
      subtitulo={varios ? t("Quem atende em cada canal") : agente ? t("Agente de IA") : undefined}
      href="/app/ai"
      rotuloDoLink={t("Abrir IA")}
      acao={
        estado && !varios ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-semibold",
              estado === "ativo" ? "bg-success-bg text-success-fg" : "bg-surface-elevated text-muted-foreground",
            )}
          >
            {estado === "ativo" ? t("Ativo") : estado === "pausado" ? t("Pausado") : t("Rascunho")}
          </span>
        ) : undefined
      }
    >
      {agentes.isLoading ? (
        <GadgetCarregando linhas={2} />
      ) : agentes.error ? (
        <GadgetVazio texto={t("Não consegui ler o agente agora.")} href="/app/ai" rotulo={t("Abrir IA")} />
      ) : !agente ? (
        <GadgetVazio
          texto={t("Ainda não há agente de IA. Crie um para atender e qualificar seus leads.")}
          href="/app/ai/agents"
          rotulo={t("Criar agente")}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <MiniNumero
              valor={contagens.data?.data.automatico === undefined ? "—" : contagens.data.data.automatico.toLocaleString(tag)}
              rotulo={t("Conversas no automático agora")}
              destaque
            />
            <MiniNumero
              valor={avisos.data ? avisos.data.data.open_count.toLocaleString(tag) : "—"}
              rotulo={t("Avisos que pedem gente")}
            />
          </div>
          {varios && (
            <ul className="flex flex-col gap-2">
              {ativos.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 text-sm">
                  <SeloDoCanal canal={canalPeloNome(a.name)} />
                  <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      a.published_version_id && !a.paused_at
                        ? "bg-success-bg text-success-fg"
                        : "bg-surface-elevated text-muted-foreground",
                    )}
                  >
                    {a.paused_at ? t("Pausado") : a.published_version_id ? t("Ativo") : t("Rascunho")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            {t("Os avisos são onde o agente pede ajuda: abra a Central para resolvê-los.")}
          </p>
        </>
      )}
    </GadgetCard>
  );
}
