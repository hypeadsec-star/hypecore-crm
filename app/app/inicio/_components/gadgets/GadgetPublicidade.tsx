"use client";

/**
 * Gadget "Publicidade": gasto, impressões, cliques e resultados dos últimos 7
 * dias em cada plataforma que a organização conectou, com uma barra de gasto.
 * Cada linha leva à tela da plataforma. Plataforma sem conexão vira um convite
 * discreto na própria linha — nunca erro, nunca linha em branco.
 */
import { Megaphone } from "@phosphor-icons/react";
import Link from "next/link";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import {
  type PlataformaDoGadget,
  dinheiroCompacto,
  largurasDeGasto,
  numeroCompacto,
  somarCampanhas,
} from "@/lib/inicio/gadgets";

import { BarraHorizontal, GadgetCard, GadgetCarregando, GadgetVazio, NumeroQueCuenta, ehSemConexao } from "./GadgetBase";
import { SeloDaRede } from "./SeloDaRede";
import { SemConexaoGoogle, useLeituraGoogle, useLeituraRest, type LeituraDePlataforma } from "./useDadosDosGadgets";

const TELA: Record<PlataformaDoGadget, string> = {
  meta: "/app/ads/meta",
  google: "/app/ads/google",
  tiktok: "/app/ads/tiktok",
  linkedin: "/app/ads/linkedin",
};
const CONEXAO: Record<PlataformaDoGadget, string> = {
  meta: "/app/settings/meta-ads",
  google: "/app/ads/google?aba=midia",
  tiktok: "/app/settings/tiktok-ads",
  linkedin: "/app/settings/linkedin-ads",
};
const NOME: Record<PlataformaDoGadget, string> = {
  meta: "Meta",
  google: "Google",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
};

function naoConectada(l: LeituraDePlataforma): boolean {
  return ehSemConexao(l.erro) || l.erro instanceof SemConexaoGoogle;
}

export function GadgetPublicidade({ podeConectar }: { podeConectar: boolean }) {
  const t = useT();
  const tag = useTagDeIdioma();
  const leituras = [
    useLeituraRest("meta", true),
    useLeituraGoogle(true),
    useLeituraRest("tiktok", true),
    useLeituraRest("linkedin", true),
  ];

  const carregando = leituras.every((l) => l.carregando);
  const conectadas = leituras.filter((l) => !naoConectada(l));
  const totais = leituras.map((l) => ({ l, soma: l.linhas ? somarCampanhas(l.linhas) : null }));
  const larguras = largurasDeGasto(
    totais.map(({ l, soma }) => ({ plataforma: l.plataforma, moeda: l.moeda, gasto: soma?.gasto ?? null })),
  );

  // O total só existe quando todas as plataformas medidas falam a mesma moeda.
  const medidas = totais.filter((x) => x.soma?.gasto != null && x.l.moeda);
  const moedas = new Set(medidas.map((x) => x.l.moeda));
  const total =
    medidas.length > 0 && moedas.size === 1
      ? medidas.reduce((s, x) => s + (x.soma?.gasto ?? 0), 0)
      : null;
  const moedaDoTotal = medidas[0]?.l.moeda ?? null;

  return (
    <GadgetCard
      titulo={t("Publicidade")}
      icone={Megaphone}
      subtitulo={t("Últimos 7 dias, por plataforma")}
      href="/app/ads/meta"
      rotuloDoLink={t("Ver anúncios")}
    >
      {carregando ? (
        <GadgetCarregando linhas={4} />
      ) : conectadas.length === 0 ? (
        <GadgetVazio
          texto={
            podeConectar
              ? t("Conecte Meta, Google, TikTok ou LinkedIn para ver o gasto e os resultados aqui.")
              : t("Peça a quem administra a organização para conectar a conta de anúncios em Configurações.")
          }
          href={podeConectar ? CONEXAO.meta : undefined}
          rotulo={t("Conectar conta de anúncios")}
        />
      ) : (
        <>
          {total !== null && (
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs text-muted-foreground">{t("Gasto total")}</span>
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                <NumeroQueCuenta valor={dinheiroCompacto(total, moedaDoTotal, tag)} />
              </span>
            </div>
          )}
          <ul className="flex flex-col gap-3">
            {totais.map(({ l, soma }) => {
              const p = l.plataforma;
              if (naoConectada(l)) {
                return (
                  <li key={p} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2.5 font-medium text-muted-foreground">
                      <SeloDaRede rede={p} apagado />
                      {NOME[p]}
                    </span>
                    {podeConectar ? (
                      <Link href={CONEXAO[p]} className="text-xs font-medium text-accent hover:underline">
                        {t("Conectar")}
                      </Link>
                    ) : (
                      <span className="text-xs text-muted-foreground">{t("Não conectado")}</span>
                    )}
                  </li>
                );
              }
              return (
                <li key={p}>
                  <Link
                    href={TELA[p]}
                    className="group flex flex-col gap-1.5 rounded-lg transition-colors hover:bg-surface-elevated/60"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2.5 text-sm font-medium">
                        <SeloDaRede rede={p} />
                        {NOME[p]}
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {l.carregando
                          ? "…"
                          : soma
                            ? dinheiroCompacto(soma.gasto, l.moeda, tag)
                            : t("Indisponível agora")}
                      </span>
                    </span>
                    <BarraHorizontal largura={larguras[p]} />
                    {soma && (
                      <span className="flex flex-wrap gap-x-3 text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          {numeroCompacto(soma.impressoes, tag)} {t("impressões")}
                        </span>
                        <span>
                          {numeroCompacto(soma.cliques, tag)} {t("cliques")}
                        </span>
                        <span>
                          {numeroCompacto(soma.resultados, tag)} {t("resultados")}
                        </span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </GadgetCard>
  );
}
