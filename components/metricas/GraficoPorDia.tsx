"use client";

/**
 * HYPECORE 5.0 — barras por día. Un día SIN actividad se ve como lo que es: un
 * hueco con su línea de base, no una curva que une el día anterior con el
 * siguiente (eso esconde que la pauta estuvo parada).
 */
import { useT } from "@/hooks/i18n/useT";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { cn } from "@/lib/utils";

export interface DiaDelGrafico {
  dia: string;
  /** `null` = ese día no hubo actividad (pauta en pausa) o no hay dato. */
  valor: number | null;
}

export function GraficoPorDia({
  titulo,
  dias,
  formatear,
  textoSinDato,
  diaEnCurso,
}: {
  titulo: string;
  dias: readonly DiaDelGrafico[];
  formatear: (v: number) => string;
  textoSinDato: string;
  /** El día de hoy sigue sumando: se dibuja más claro para no leerlo como caída. */
  diaEnCurso?: string;
}) {
  const t = useT();
  const tag = useTagDeIdioma();
  const mayor = Math.max(0, ...dias.map((d) => d.valor ?? 0));
  const rotuloDia = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(tag, { day: "numeric", month: "short", timeZone: "UTC" });
  const pocos = dias.length <= 14;
  const resumen = dias.map((d) => `${rotuloDia(d.dia)}: ${d.valor === null ? textoSinDato : formatear(d.valor)}`).join("; ");
  const vacios = dias.filter((d) => d.valor === null).length;
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-xs md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-tight">{titulo}</h2>
        {vacios > 0 && (
          <p className="text-xs text-muted-foreground">
            {vacios} {vacios === 1 ? t("dia") : t("dias")} · {textoSinDato}
          </p>
        )}
      </div>
      <div role="img" aria-label={`${titulo}. ${resumen}`} className="flex h-44 items-end gap-1 border-b border-border">
        {dias.map((d) => {
          const alto = d.valor === null || mayor === 0 ? 0 : Math.max(d.valor > 0 ? 4 : 0, (d.valor / mayor) * 100);
          return (
            <div
              key={d.dia}
              title={`${rotuloDia(d.dia)}: ${d.valor === null ? textoSinDato : formatear(d.valor)}`}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            >
              {pocos && (
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {d.valor === null ? "—" : formatear(d.valor)}
                </span>
              )}
              <span
                className={cn(
                  "hc-barra block w-full max-w-7 rounded-t-md",
                  d.valor === null ? "bg-surface-elevated" : "bg-accent",
                  d.dia === diaEnCurso && "opacity-60",
                )}
                style={{ height: d.valor === null ? "2px" : `calc(${alto}% - ${pocos ? (alto * 22) / 100 : 0}px)` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground" aria-hidden>
        <span>{dias[0] ? rotuloDia(dias[0].dia) : ""}</span>
        <span>
          {dias.length > 0
            ? dias[dias.length - 1]!.dia === diaEnCurso
              ? t("hoje, em andamento")
              : rotuloDia(dias[dias.length - 1]!.dia)
            : ""}
        </span>
      </div>
    </section>
  );
}
