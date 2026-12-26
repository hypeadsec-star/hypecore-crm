"use client";

/**
 * Gadget "Redes": seguidores, alcance e interações dos últimos 7 dias de uma
 * Página do Facebook (e do Instagram ligado a ela). Abre na primeira Página; se
 * houver mais de uma, um seletor troca. Sem a conexão da Meta, convida a
 * conectar; sem Página, diz que não há Página.
 */
import { ChartLineUp } from "@phosphor-icons/react";
import { useState } from "react";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { numeroCompacto } from "@/lib/inicio/gadgets";

import { GadgetCard, GadgetCarregando, GadgetVazio, MiniNumero, ehSemConexao } from "./GadgetBase";
import { SeloDaRede } from "./SeloDaRede";
import { useRedes } from "./useDadosDosGadgets";

export function GadgetRedes({ podeConectar }: { podeConectar: boolean }) {
  const t = useT();
  const tag = useTagDeIdioma();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const redes = useRedes(true, escolhida);
  const d = redes.desempenho;

  const seguidores = (d?.instagram?.seguidores ?? null) !== null || (d?.facebook.seguidores ?? null) !== null
    ? (d?.facebook.seguidores ?? 0) + (d?.instagram?.seguidores ?? 0)
    : null;
  const alcance =
    d && (d.facebook.alcance !== null || d.instagram?.alcance != null)
      ? (d.facebook.alcance ?? 0) + (d.instagram?.alcance ?? 0)
      : null;
  const interacoes =
    d && (d.facebook.interacoes !== null || d.instagram?.interacoes != null)
      ? (d.facebook.interacoes ?? 0) + (d.instagram?.interacoes ?? 0)
      : null;

  return (
    <GadgetCard
      titulo={t("Redes sociais")}
      icone={ChartLineUp}
      subtitulo={t("Orgânico dos últimos 7 dias")}
      href="/app/ads/organico"
      rotuloDoLink={t("Ver redes")}
    >
      {redes.carregando ? (
        <GadgetCarregando linhas={3} />
      ) : ehSemConexao(redes.erro) ? (
        <GadgetVazio
          texto={
            podeConectar
              ? t("Conecte a Meta para ver o que suas Páginas e o Instagram entregam sem anúncio.")
              : t("Peça a quem administra a organização para conectar a conta de anúncios em Configurações.")
          }
          href={podeConectar ? "/app/settings/meta-ads" : undefined}
          rotulo={t("Conectar a Meta")}
        />
      ) : redes.erro ? (
        <GadgetVazio
          texto={t("Não consegui ler as redes agora. Abra a tela para ver o motivo.")}
          href="/app/ads/organico"
          rotulo={t("Abrir redes")}
        />
      ) : !redes.pagina ? (
        <GadgetVazio texto={t("Nenhuma Página do Facebook encontrada neste acesso.")} href="/app/ads/organico" rotulo={t("Abrir redes")} />
      ) : (
        <>
          {redes.paginas.length > 1 && (
            <select
              aria-label={t("Página")}
              value={redes.pagina?.id ?? ""}
              onChange={(e) => setEscolhida(e.target.value)}
              className="w-full rounded-md border border-border bg-surface-elevated px-2 py-1.5 text-xs text-text"
            >
              {redes.paginas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          )}
          <p className="truncate text-sm font-medium">
            {redes.pagina.nome}
            {d?.instagram?.conta.usuario ? (
              <span className="font-normal text-muted-foreground"> · @{d.instagram.conta.usuario}</span>
            ) : null}
          </p>
          <div className="grid grid-cols-3 gap-3">
            <MiniNumero valor={numeroCompacto(seguidores, tag)} rotulo={t("Seguidores")} destaque />
            <MiniNumero valor={numeroCompacto(alcance, tag)} rotulo={t("Alcance")} />
            <MiniNumero valor={numeroCompacto(interacoes, tag)} rotulo={t("Interações")} />
          </div>
          {d && (
            <ul className="flex flex-col gap-2.5 text-xs text-muted-foreground">
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 text-sm font-medium text-text">
                  <SeloDaRede rede="facebook" />
                  Facebook
                </span>
                <span className="tabular-nums">
                  {numeroCompacto(d.facebook.seguidores, tag)} {t("seguidores")} · {numeroCompacto(d.facebook.alcance, tag)}{" "}
                  {t("alcance")}
                </span>
              </li>
              {d.instagram && (
                <li className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-text">
                    <SeloDaRede rede="instagram" />
                    Instagram
                  </span>
                  <span className="tabular-nums">
                    {numeroCompacto(d.instagram.seguidores, tag)} {t("seguidores")} · {numeroCompacto(d.instagram.alcance, tag)}{" "}
                    {t("alcance")}
                  </span>
                </li>
              )}
            </ul>
          )}
        </>
      )}
    </GadgetCard>
  );
}
