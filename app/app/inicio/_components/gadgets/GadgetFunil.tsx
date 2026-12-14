"use client";

/**
 * Gadget "Funil de vendas": os negócios abertos em cada etapa do funil padrão,
 * em barras horizontais, com a taxa de passagem entre etapas e o valor ganho no
 * período. Usa os números que o servidor já leu para o Início — nenhuma
 * chamada nova.
 */
import { Funnel } from "@phosphor-icons/react";
import Link from "next/link";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { dinheiroCompacto, moldarFunil } from "@/lib/inicio/gadgets";
import type { PainelDoInicio } from "@/lib/inicio/painel";

import { BarraHorizontal, GadgetCard, GadgetVazio, MiniNumero } from "./GadgetBase";

export function GadgetFunil({
  funil,
  ganhos,
  valorGanhoCents,
  periodo,
  moeda,
}: {
  funil: PainelDoInicio["funil"];
  ganhos: number;
  valorGanhoCents: number;
  periodo: number;
  moeda: string;
}) {
  const t = useT();
  const tag = useTagDeIdioma();
  const barras = funil ? moldarFunil(funil.etapas) : [];
  const abertos = barras.filter((b) => !b.ganho && !b.perdido).reduce((s, b) => s + b.quantidade, 0);

  return (
    <GadgetCard
      titulo={t("Funil de vendas")}
      icone={Funnel}
      subtitulo={funil?.nome}
      href={funil ? `/app/pipelines/${funil.id}` : "/app/kanban"}
      rotuloDoLink={t("Abrir funil")}
    >
      {!funil || barras.length === 0 ? (
        <GadgetVazio texto={t("Ainda não há funil.")} href="/app/kanban" rotulo={t("Abrir funil")} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <MiniNumero valor={abertos.toLocaleString(tag)} rotulo={t("Negócios abertos")} destaque />
            <MiniNumero
              valor={dinheiroCompacto(valorGanhoCents / 100, moeda, tag)}
              rotulo={`${t("Ganho em")} ${periodo} ${t("dias")} · ${ganhos.toLocaleString(tag)}`}
            />
          </div>
          <ul className="flex flex-col gap-2">
            {barras.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/app/pipelines/${funil.id}`}
                  className="flex flex-col gap-1 rounded-md transition-colors hover:bg-surface-elevated/60"
                >
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate">{b.nome}</span>
                    <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                      {b.passagem !== null && (
                        <span className="text-[11px] text-muted-foreground" title={t("Passam da etapa anterior")}>
                          {b.passagem}%
                        </span>
                      )}
                      <span className="font-semibold">{b.quantidade.toLocaleString(tag)}</span>
                    </span>
                  </span>
                  <BarraHorizontal
                    largura={b.largura}
                    cor={
                      b.ganho
                        ? "var(--color-success)"
                        : b.perdido
                          ? "var(--color-text-subtle)"
                          : "var(--color-accent)"
                    }
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </GadgetCard>
  );
}
