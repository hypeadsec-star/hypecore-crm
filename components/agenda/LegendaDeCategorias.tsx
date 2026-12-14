"use client";

import { useT } from "@/hooks/i18n/useT";

import { ESTILO_DA_CATEGORIA, ORDEM_DA_LEGENDA, useRotulosDasCategorias } from "./categoria-estilo";

/**
 * A legenda das cores da grade — compacta, uma linha, acima dela.
 *
 * Existe porque a cor sozinha não se explica: quem abre a Agenda e vê uma faixa
 * vermelha precisa ler o que ela quer dizer sem procurar. Os rótulos vêm da
 * mesma tabela que desenha os blocos (`ESTILO_DA_CATEGORIA`), então legenda e
 * grade não divergem.
 */
export function LegendaDeCategorias() {
  const t = useT();
  const rotulos = useRotulosDasCategorias();
  return (
    <ul
      data-testid="legenda-de-categorias"
      aria-label={t("Cores da agenda")}
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-4 text-text-muted"
    >
      {ORDEM_DA_LEGENDA.map((categoria) => {
        const { cor, Icone } = ESTILO_DA_CATEGORIA[categoria];
        return (
          <li key={categoria} data-categoria={categoria} className="flex items-center gap-1">
            <span aria-hidden className="h-3 w-[3px] rounded-sm" style={{ backgroundColor: cor }} />
            <Icone size={11} weight="bold" aria-hidden style={{ color: cor }} />
            <span>{rotulos[categoria]}</span>
          </li>
        );
      })}
    </ul>
  );
}
