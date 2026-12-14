"use client";

/**
 * Gadget "Agenda de hoje": as próximas 5 coisas do dia — citas e tarefas com
 * prazo hoje (e as atrasadas, primeiro). As citas vêm do que o servidor já leu
 * para o Início; as tarefas, de `/api/v1/tasks` (as abertas, de quem está
 * olhando). Falha nas tarefas não derruba o gadget: ele mostra só as citas.
 */
import { CalendarCheck, CheckSquare } from "@phosphor-icons/react";
import Link from "next/link";
import { useMemo } from "react";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { montarAgendaDeHoje } from "@/lib/inicio/gadgets";
import type { PainelDoInicio } from "@/lib/inicio/painel";
import { cn } from "@/lib/utils";

import { GadgetCard, GadgetVazio } from "./GadgetBase";
import { useTarefasDeHoje } from "./useDadosDosGadgets";

export function GadgetAgenda({
  citas,
  fuso,
}: {
  citas: PainelDoInicio["proximasCitas"];
  fuso: string;
}) {
  const t = useT();
  const tag = useTagDeIdioma();
  const tarefas = useTarefasDeHoje();

  const itens = useMemo(
    () => montarAgendaDeHoje(citas, tarefas.data?.data.tasks ?? [], new Date(), fuso, 5),
    [citas, tarefas.data, fuso],
  );
  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit", timeZone: fuso });

  return (
    <GadgetCard
      titulo={t("Agenda de hoje")}
      icone={CalendarCheck}
      subtitulo={t("Citas e tarefas do dia")}
      href="/app/agenda"
      rotuloDoLink={t("Ver agenda")}
    >
      {itens.length === 0 ? (
        <GadgetVazio texto={t("Nada marcado para hoje.")} href="/app/agenda" rotulo={t("Abrir agenda")} />
      ) : (
        <ul className="-mx-2 flex flex-col">
          {itens.map((i) => (
            <li key={i.chave} className="border-b border-border/60 last:border-b-0">
              <Link
                href={i.href}
                className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-elevated"
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-md",
                    i.atrasada ? "bg-error-bg text-error-fg" : "bg-accent-soft text-accent",
                  )}
                  aria-hidden
                >
                  {i.tipo === "cita" ? <CalendarCheck weight="fill" className="size-4" /> : <CheckSquare weight="fill" className="size-4" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{i.titulo}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {i.atrasada ? t("Atrasada") : hora(i.quando)}
                    {i.detalhe ? ` · ${i.detalhe}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </GadgetCard>
  );
}
