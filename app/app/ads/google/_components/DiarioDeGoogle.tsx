"use client";

/**
 * HYPECORE 5.0 — Google Ads por día con los datos que envía el script. Mismas
 * tarjetas y misma gráfica de Meta y TikTok. Sin datos todavía, enseña cómo
 * conectarlo en tres pasos en vez de mostrar ceros.
 */
import { CheckCircle, Copy, CurrencyDollar, CursorClick, Eye, Target } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { GraficoPorDia } from "@/components/metricas/GraficoPorDia";
import { PestanasDePeriodo, TarjetaDeMetrica } from "@/components/metricas/TarjetaDeMetrica";
import { Button } from "@/components/ui/button";
import Link from "@/components/ui/LinkEs";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { dividir } from "@/lib/metricas/comparacao";
import { dinero, tagDeCifras } from "@/lib/metricas/formato";
import type { ResumenDiarioDeGoogle } from "@/lib/plataformas-de-anuncio/google/diario";

const PERIODOS = [7, 14, 30] as const;

export function DiarioDeGoogle({
  resumenes,
  script,
  puedeConectar,
}: {
  /** Un resumen por período, ya leído en el servidor; todos `null` = nunca llegó nada. */
  resumenes: Record<string, ResumenDiarioDeGoogle | null>;
  script: string;
  puedeConectar: boolean;
}) {
  const t = useT();
  const tag = tagDeCifras(useTagDeIdioma());
  const router = useRouter();
  const [dias, setDias] = useState("30");
  const r = resumenes[dias] ?? null;
  const conectado = Object.values(resumenes).some(Boolean);
  const numero = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString(tag, { maximumFractionDigits: 1 }));

  async function copiar() {
    try {
      await navigator.clipboard.writeText(script);
      toast.success(t("Script copiado."));
    } catch {
      toast.error(t("Não consegui copiar. Selecione o texto e copie."));
    }
  }

  const pasos = (
    <div className="grid gap-4 rounded-xl border border-border bg-surface p-4 md:p-5" data-testid="conectar-google-diario">
      <ol className="grid list-decimal gap-3 pl-5 text-sm">
        <li>
          {t("Crie um token com permissão de escrita em")}{" "}
          <Link href="/app/settings/api-tokens" className="font-medium text-accent underline">
            {t("Tokens de API")}
          </Link>
          .
        </li>
        <li>{t("No Google Ads, abra Ferramentas › Ações em massa › Scripts, crie um novo, cole este texto e troque PEGA_AQUI_TU_TOKEN pelo seu token.")}</li>
        <li>{t("Autorize, execute uma vez e programe para rodar todos os dias.")}</li>
      </ol>
      <pre className="max-h-56 overflow-auto rounded-lg bg-surface-elevated p-3 text-xs leading-relaxed">{script}</pre>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void copiar()}>
          <Copy className="size-4" aria-hidden /> {t("Copiar script")}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.refresh()}>
          {t("Já executei, verificar")}
        </Button>
      </div>
    </div>
  );

  if (!conectado) {
    return (
      <section className="grid gap-4" aria-label={t("Google Ads por dia")}>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{t("Google Ads por dia")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {puedeConectar
              ? t("Ligue a conta em três passos, sem esperar aprovação da API do Google.")
              : t("Peça a um administrador que ligue o Google Ads para ver aqui o gasto por dia.")}
          </p>
        </div>
        {puedeConectar && pasos}
      </section>
    );
  }

  return (
    <section className="grid min-w-0 gap-4" aria-label={t("Google Ads por dia")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PestanasDePeriodo
          opciones={PERIODOS.map((d) => ({ valor: String(d), rotulo: t("{n} dias").replace("{n}", String(d)) }))}
          actual={dias}
          alElegir={setDias}
        />
        {r && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircle className="size-4 text-success-fg" weight="fill" aria-hidden />
            {t("Recebido em")}{" "}
            {new Date(r.recibidoEn).toLocaleString(tag, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>
      {!r ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm">{t("Sem atividade neste período.")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
            <TarjetaDeMetrica principal rotulo={t("Investimento")} valor={dinero(r.actual?.costo ?? null, r.moneda, tag)} icono={CurrencyDollar} tono="acento" actual={r.actual?.costo} anterior={r.anterior?.costo} mejorCuando="neutro" />
            <TarjetaDeMetrica rotulo={t("Conversões")} valor={numero(r.actual?.conversiones)} icono={Target} tono="exito" actual={r.actual?.conversiones} anterior={r.anterior?.conversiones} />
            <TarjetaDeMetrica
              rotulo={t("Custo por conversão")}
              valor={dinero(dividir(r.actual?.costo ?? null, r.actual?.conversiones ?? null), r.moneda, tag)}
              icono={CursorClick}
              tono="aviso"
              actual={dividir(r.actual?.costo ?? null, r.actual?.conversiones ?? null)}
              anterior={dividir(r.anterior?.costo ?? null, r.anterior?.conversiones ?? null)}
              mejorCuando="baja"
            />
            <TarjetaDeMetrica rotulo={t("Cliques")} valor={numero(r.actual?.clics)} icono={Eye} tono="info" actual={r.actual?.clics} anterior={r.anterior?.clics} />
          </div>
          <GraficoPorDia
            titulo={t("Investimento por dia")}
            dias={r.dias.map((d) => ({ dia: d.dia, valor: d.costo }))}
            formatear={(v) => dinero(v, r.moneda, tag)}
            textoSinDato={t("sem anúncios")}
            diaEnCurso={r.hoy}
          />
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[520px] text-sm">
              <caption className="px-4 pt-4 text-left text-[15px] font-semibold">{t("Por campanha")}</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{t("Campanha")}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">{t("Investimento")}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">{t("Cliques")}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">{t("Conversões")}</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {r.campanas.map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="px-4 py-3">{c.nombre}</td>
                    <td className="px-4 py-3 text-right">{dinero(c.costo, r.moneda, tag)}</td>
                    <td className="px-4 py-3 text-right">{numero(c.clics)}</td>
                    <td className="px-4 py-3 text-right">{numero(c.conversiones)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {puedeConectar && (
        <details>
          <summary className="cursor-pointer text-sm font-medium text-accent">{t("Ver o script de conexão")}</summary>
          <div className="mt-3">{pasos}</div>
        </details>
      )}
    </section>
  );
}
