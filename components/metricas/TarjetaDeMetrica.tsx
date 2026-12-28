"use client";

/**
 * HYPECORE 5.0 — la tarjeta de métrica que comparten Anuncios y Redes.
 *
 * Un número grande, qué es, y si va mejor o peor que el período anterior. La
 * lectura se dice con palabra y flecha además del color: el color solo no le
 * sirve a quien no lo distingue. Solo colores de TOKEN, para que siga el tema y
 * la marca de cada empresa.
 */
import { ArrowDown, ArrowUp, type Icon as PhosphorIcon, Minus } from "@phosphor-icons/react";

import { NumeroQueCuenta } from "@/app/app/inicio/_components/gadgets/GadgetBase";
import { useT } from "@/hooks/i18n/useT";
import { comparar, type MejorCuando } from "@/lib/metricas/comparacao";
import { cn } from "@/lib/utils";

export type TonoDeMetrica = "exito" | "acento" | "aviso" | "info";

const TONO: Record<TonoDeMetrica, string> = {
  exito: "bg-success-bg text-success-fg",
  acento: "bg-accent-soft text-accent",
  aviso: "bg-warning-bg text-warning-fg",
  info: "bg-info-bg text-info-fg",
};

export function TarjetaDeMetrica({
  rotulo,
  valor,
  icono: Icono,
  tono = "acento",
  actual,
  anterior,
  mejorCuando = "sube",
  nota,
  principal,
}: {
  rotulo: string;
  /** Ya formateado en el idioma de quien lee; «—» si la plataforma no lo devolvió. */
  valor: string;
  icono: PhosphorIcon;
  tono?: TonoDeMetrica;
  /** Con los dos números, la tarjeta compara; sin ellos, no promete comparación. */
  actual?: number | null;
  anterior?: number | null;
  mejorCuando?: MejorCuando;
  nota?: string;
  principal?: boolean;
}) {
  const t = useT();
  const c = comparar(actual ?? null, anterior ?? null, mejorCuando);
  const Flecha = c.porcentaje === null || c.porcentaje === 0 ? Minus : c.porcentaje > 0 ? ArrowUp : ArrowDown;
  const lectura =
    c.lectura === "mejor" ? t("melhor que antes") : c.lectura === "peor" ? t("pior que antes") : t("contra o período anterior");
  return (
    <div
      data-testid="tarjeta-de-metrica"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs md:p-5",
        principal && "border-accent",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", TONO[tono])} aria-hidden>
          <Icono weight="fill" className="size-5" />
        </span>
        <p className="min-w-0 text-xs leading-tight font-medium text-muted-foreground md:text-[13px]">{rotulo}</p>
      </div>
      <p className="text-[28px] leading-none font-bold tracking-tight text-text tabular-nums md:text-[32px]">
        <NumeroQueCuenta valor={valor} />
      </p>
      <div className="flex min-h-4 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {c.porcentaje !== null && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums",
              c.lectura === "mejor"
                ? "bg-success-bg text-success-fg"
                : c.lectura === "peor"
                  ? "bg-error-bg text-error-fg"
                  : "bg-surface-elevated text-muted-foreground",
            )}
          >
            <Flecha className="size-3" weight="bold" aria-hidden />
            {Math.abs(c.porcentaje)}%
          </span>
        )}
        <span>{nota ?? (c.porcentaje !== null ? lectura : null)}</span>
      </div>
    </div>
  );
}

/** Las pestañas de período: 7, 14, 30, 90 días. */
export function PestanasDePeriodo({
  opciones,
  actual,
  alElegir,
}: {
  opciones: ReadonlyArray<{ valor: string; rotulo: string }>;
  actual: string;
  alElegir: (valor: string) => void;
}) {
  const t = useT();
  return (
    <div role="group" aria-label={t("Período")} className="flex w-max max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-elevated p-1">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={actual === o.valor}
          onClick={() => alElegir(o.valor)}
          className={cn(
            "min-h-9 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
            actual === o.valor ? "bg-surface text-text shadow-xs" : "text-muted-foreground hover:text-text",
          )}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}
