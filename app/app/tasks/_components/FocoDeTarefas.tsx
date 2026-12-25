"use client";

import type { ComponentType, CSSProperties } from "react";

import { useT } from "@/hooks/i18n/useT";
import type { FocoDasTarefas } from "@/lib/tarefas/foco";
import { CalendarBlank, Flag, ListChecks, Warning } from "@/lib/ui/icons";

/** Os cartões do topo: dizem quanto há de cada coisa e, ao clicar, filtram a lista. */
export function FocoDeTarefas({
  foco,
  conta,
  aoMudar,
}: {
  foco: FocoDasTarefas;
  conta: Record<FocoDasTarefas, number>;
  aoMudar: (foco: FocoDasTarefas) => void;
}) {
  const t = useT();
  const cartoes: Array<{
    id: FocoDasTarefas;
    rotulo: string;
    cor: string;
    Icone: ComponentType<{ size?: number; weight?: "bold"; "aria-hidden"?: boolean }>;
  }> = [
    { id: "hoje", rotulo: t("Para hoje"), cor: "var(--color-accent)", Icone: CalendarBlank },
    { id: "importantes", rotulo: t("Importantes"), cor: "var(--agenda-cat-entrega)", Icone: Flag },
    { id: "atrasadas", rotulo: t("Atrasadas"), cor: "var(--agenda-cat-urgente)", Icone: Warning },
    { id: "todas", rotulo: t("Todas"), cor: "var(--agenda-cat-reuniao)", Icone: ListChecks },
  ];

  return (
    <div role="group" aria-label={t("Filtrar as tarefas")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cartoes.map(({ id, rotulo, cor, Icone }) => (
        <button
          key={id}
          type="button"
          data-testid={`tarefas-foco-${id}`}
          aria-pressed={foco === id}
          onClick={() => aoMudar(id)}
          className="hc-filtro flex min-h-11 items-center gap-3 rounded-xl border bg-card p-3 text-left sm:p-4"
          style={{ "--hc-cor": cor } as CSSProperties}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
            style={{
              color: cor,
              borderColor: `color-mix(in oklab, ${cor} 40%, transparent)`,
              background: `color-mix(in oklab, ${cor} 14%, transparent)`,
            }}
          >
            <Icone size={20} weight="bold" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-2xl font-semibold leading-7 tabular-nums">{conta[id]}</span>
            <span className="block text-xs text-muted-foreground">{rotulo}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
