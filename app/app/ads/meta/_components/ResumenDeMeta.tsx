"use client";

/**
 * HYPECORE 5.0 — lo primero que se lee en Meta Ads: cuántas personas escribieron,
 * cuánto costó cada una y cómo va contra el período anterior. Clics e impresiones
 * van después: ayudan a entender, no deciden.
 */
import { ChatCircleDots, Coins, CursorClick, Eye, Target } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";

import { GraficoPorDia } from "@/components/metricas/GraficoPorDia";
import { TarjetaDeMetrica } from "@/components/metricas/TarjetaDeMetrica";
import { Skeleton } from "@/components/ui/skeleton";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { dividir } from "@/lib/metricas/comparacao";
import { dinero, tagDeCifras } from "@/lib/metricas/formato";
import type { SerieDePauta } from "@/lib/plataformas-de-anuncio/meta/serie-diaria";

type Respuesta = { data: SerieDePauta & { hoje: string } };

export function useSerieDeMeta(contaId: string | null, dias: string, activa: boolean) {
  return useQuery({
    queryKey: ["ads", "meta", "serie", contaId, dias],
    queryFn: () => {
      const qs = new URLSearchParams({ account_id: contaId as string, days: dias });
      return apiClient.get<Respuesta>(`/api/v1/ads/meta/serie?${qs}`, { timeoutMs: 45_000 });
    },
    enabled: activa && Boolean(contaId),
    staleTime: 0,
    // Cada intento gasta cuota de la plataforma, igual que en la tabla.
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function ResumenDeMeta({
  serie,
  moeda,
}: {
  serie: ReturnType<typeof useSerieDeMeta>;
  moeda: string;
}) {
  const t = useT();
  const tag = tagDeCifras(useTagDeIdioma());
  if (serie.isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1" role="status" aria-busy="true" aria-label={t("Carregando…")}>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }
  // La tabla de abajo ya explica la falla con su código; aquí solo se dice que falta el resumen.
  if (serie.isError) {
    return <p className="text-sm text-muted-foreground">{t("Não consegui montar o resumo por dia agora.")}</p>;
  }
  if (!serie.data) return null;

  const { actual, anterior, dias, hoje } = serie.data.data;
  const numero = (v: number | null) => (v === null ? "—" : v.toLocaleString(tag));
  const costo = dividir(actual.gasto, actual.conversaciones);
  const deHoy = dias.at(-1)?.conversaciones ?? null;
  const conPauta = dias.filter((d) => d.gasto !== null).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">
        <TarjetaDeMetrica
          principal
          rotulo={t("Conversas iniciadas")}
          valor={numero(actual.conversaciones)}
          icono={ChatCircleDots}
          tono="exito"
          actual={actual.conversaciones}
          anterior={anterior.conversaciones}
          nota={deHoy ? `${numero(deHoy)} ${t("hoje")}` : undefined}
        />
        <TarjetaDeMetrica
          rotulo={t("Custo por conversa")}
          valor={dinero(costo, moeda, tag)}
          icono={Target}
          tono="acento"
          actual={costo}
          anterior={dividir(anterior.gasto, anterior.conversaciones)}
          mejorCuando="baja"
          nota={costo === null && actual.gasto !== null ? t("ainda sem conversas") : undefined}
        />
        <TarjetaDeMetrica
          rotulo={t("Investimento")}
          valor={dinero(actual.gasto, moeda, tag)}
          icono={Coins}
          tono="aviso"
          actual={actual.gasto}
          anterior={anterior.gasto}
          mejorCuando="neutro"
          nota={`${conPauta} ${conPauta === 1 ? t("dia com anúncios") : t("dias com anúncios")}`}
        />
        <TarjetaDeMetrica
          rotulo={t("Vezes que o anúncio apareceu")}
          valor={numero(actual.impresiones)}
          icono={Eye}
          tono="info"
          actual={actual.impresiones}
          anterior={anterior.impresiones}
        />
        <TarjetaDeMetrica
          rotulo={t("Cliques")}
          valor={numero(actual.clics)}
          icono={CursorClick}
          tono="info"
          actual={actual.clics}
          anterior={anterior.clics}
        />
      </div>
      <GraficoPorDia
        titulo={t("Conversas por dia")}
        dias={dias.map((d) => ({ dia: d.dia, valor: d.conversaciones }))}
        formatear={(v) => numero(v)}
        textoSinDato={t("sem anúncios")}
        diaEnCurso={hoje}
      />
    </div>
  );
}
