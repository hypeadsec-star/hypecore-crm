"use client";

/** HYPECORE 5.0 — las tarjetas de TikTok Ads y LinkedIn Ads: la suma de lo que lista la tabla. */
import { Coins, CursorClick, Eye, Flag, Target } from "@phosphor-icons/react";

import { TarjetaDeMetrica } from "@/components/metricas/TarjetaDeMetrica";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { dividir, sumar } from "@/lib/metricas/comparacao";
import { dinero, tagDeCifras } from "@/lib/metricas/formato";
import type { LinhaDeDesempenho } from "@/lib/plataformas-de-anuncio/types";

export function ResumenDeCampanhas({ linhas, moeda }: { linhas: readonly LinhaDeDesempenho[]; moeda: string }) {
  const t = useT();
  const tag = tagDeCifras(useTagDeIdioma());
  if (linhas.length === 0) return null;
  const numero = (v: number | null) => (v === null ? "—" : v.toLocaleString(tag));
  const gasto = sumar(linhas.map((l) => l.gasto));
  const resultados = sumar(linhas.map((l) => l.resultados));
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">
      <TarjetaDeMetrica principal rotulo={t("Resultados")} valor={numero(resultados)} icono={Flag} tono="exito" />
      <TarjetaDeMetrica
        rotulo={t("Custo por Resultado")}
        valor={dinero(dividir(gasto, resultados), moeda, tag)}
        icono={Target}
        tono="acento"
      />
      <TarjetaDeMetrica rotulo={t("Investimento")} valor={dinero(gasto, moeda, tag)} icono={Coins} tono="aviso" />
      <TarjetaDeMetrica
        rotulo={t("Vezes que o anúncio apareceu")}
        valor={numero(sumar(linhas.map((l) => l.impressoes)))}
        icono={Eye}
        tono="info"
      />
      <TarjetaDeMetrica
        rotulo={t("Cliques")}
        valor={numero(sumar(linhas.map((l) => l.cliques)))}
        icono={CursorClick}
        tono="info"
      />
    </div>
  );
}
