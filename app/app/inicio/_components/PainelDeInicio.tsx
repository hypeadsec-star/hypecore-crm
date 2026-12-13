"use client";

/**
 * HYPECORE — a tela Inicio. Recebe os números prontos do servidor
 * (`lib/inicio/painel.ts`) e só desenha: cartões que levam à lista por trás de
 * cada número, a série por dia com o dedo/mouse mostrando o dia, o funil por
 * etapa, a origem por anúncio, as próximas citas e o mapa do menu.
 *
 * A linguagem visual segue a dos apps da Apple (pedido do dono): título grande,
 * controle segmentado, cartões sem borda sobre o fundo, listas agrupadas com
 * separador fino e ícone em quadradinho colorido, como nos Ajustes do iPhone.
 * As cores são as da marca: roxo nas ações, azul, ciano e lima como sinais.
 */
import {
  CalendarCheck,
  CaretRight,
  CheckCircle,
  Compass,
  ChatCircleDots,
  CurrencyDollar,
  type Icon as PhosphorIcon,
  Trophy,
  UserPlus,
} from "@phosphor-icons/react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import type { PainelDoInicio } from "@/lib/inicio/painel";
import { PERIODOS_DO_INICIO } from "@/lib/inicio/painel";
import { NAV_DESTINATIONS } from "@/lib/navigation/registry";
import { cn } from "@/lib/utils";

export interface PortaDoMapa {
  href: string;
  rotulo: string;
  descricao: string;
  icone: string;
  grupo: string;
  grupoId: string;
}

/** A paleta HYPECORE como sinais: cada cor diz uma coisa só. */
const MARCA = {
  roxo: "var(--color-accent)",
  azul: "#0a74ff",
  ciano: "#22d3ee",
  lima: "var(--aparencia-secundaria, #ccff00)",
  cinza: "#8e8e93",
} as const;

/** O quadradinho de cada seção do menu, como nos Ajustes do iPhone. */
const COR_DO_GRUPO: Record<string, { fundo: string; icone: string }> = {
  atendimento: { fundo: MARCA.azul, icone: "#ffffff" },
  crm: { fundo: MARCA.roxo, icone: "#ffffff" },
  ia: { fundo: "linear-gradient(135deg, #0a74ff, #16d9f5)", icone: "#ffffff" },
  canais: { fundo: MARCA.ciano, icone: "#0a0a0a" },
  analise: { fundo: MARCA.lima, icone: "#0a0a0a" },
  organizacao: { fundo: MARCA.cinza, icone: "#ffffff" },
};

/** No menu de agência, cada lugar tem a sua cor (a mesma do mapa aprovado). */
const COR_DO_LUGAR: Record<string, { fundo: string; icone: string }> = {
  "/app/inbox": { fundo: "#22c55e", icone: "#ffffff" },
  "/app/kanban": { fundo: MARCA.roxo, icone: "#ffffff" },
  "/app/agenda": { fundo: MARCA.azul, icone: "#ffffff" },
  "/app/contacts": { fundo: MARCA.ciano, icone: "#0a0a0a" },
  "/app/ads/meta": { fundo: MARCA.lima, icone: "#0a0a0a" },
  "/app/ai": { fundo: "linear-gradient(135deg, #0a74ff, #16d9f5)", icone: "#ffffff" },
};

const CARTAO = "rounded-xl bg-surface shadow-xs";

/** "hace 18 min", "hace 2 h", "hace 3 días" — no idioma da pessoa. */
function haQuanto(iso: string, tag: string, agora = Date.now()): string {
  const seg = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 1000));
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: "auto", style: "short" });
  if (seg < 3600) return rtf.format(-Math.max(1, Math.round(seg / 60)), "minute");
  if (seg < 86_400) return rtf.format(-Math.round(seg / 3600), "hour");
  return rtf.format(-Math.round(seg / 86_400), "day");
}

/**
 * Uma linha de "Para hoy": número no quadradinho, o que é, o detalhe e a seta.
 * Lista agrupada como nos Ajustes do iPhone.
 */
function LinhaDeHoje({
  href,
  numero,
  titulo,
  detalhe,
  fundo,
  cor,
}: {
  href: string;
  numero: number;
  titulo: string;
  detalhe: string;
  fundo: string;
  cor: string;
}) {
  return (
    <li className="group/linha">
      <Link
        href={href}
        className="flex items-center gap-3 pl-4 transition-colors hover:bg-surface-elevated"
      >
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-md text-[15px] font-bold tabular-nums"
          style={{ background: fundo, color: cor }}
        >
          {numero}
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-3 border-b border-border/60 py-3 pr-4 group-last/linha:border-b-0">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[15px] font-medium">{titulo}</span>
            <span className="truncate text-[13px] text-muted-foreground">{detalhe}</span>
          </span>
          <CaretRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </span>
      </Link>
    </li>
  );
}

/** Quem pediu menos movimento no aparelho não recebe animação nenhuma. */
function menosMovimento(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/**
 * Entrada suave, como nos apps da Apple: o bloco sobe 8px e aparece, um depois
 * do outro. Só estética — o conteúdo já está no HTML desde o servidor.
 */
function Aparece({
  ordem,
  children,
  className,
}: {
  ordem: number;
  children: ReactNode;
  className?: string;
}) {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    if (menosMovimento()) return setVisivel(true);
    const id = requestAnimationFrame(() => setVisivel(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div
      className={cn(
        "transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
        visivel ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        className,
      )}
      style={{ transitionDelay: `${ordem * 60}ms` }}
    >
      {children}
    </div>
  );
}

/** O número conta de 0 até o valor em ~0,7s, com freio no fim. */
function useContagem(alvo: number): number {
  const [valor, setValor] = useState(alvo);
  useEffect(() => {
    if (menosMovimento() || alvo === 0) return setValor(alvo);
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const p = Math.min(1, (agora - inicio) / 700);
      setValor(Math.round(alvo * (1 - Math.pow(1 - p, 3))));
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [alvo]);
  return valor;
}

function variacao(atual: number, anterior: number): number | null {
  if (anterior === 0) return atual === 0 ? 0 : null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

function Tendencia({ atual, anterior }: { atual: number; anterior: number }) {
  const t = useT();
  const v = variacao(atual, anterior);
  if (v === null) {
    return (
      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-text">
        {t("Novo no período")}
      </span>
    );
  }
  const sobe = v > 0;
  const igual = v === 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
        igual
          ? "bg-surface-elevated text-muted-foreground"
          : sobe
            ? "bg-success-bg text-success-fg"
            : "bg-error-bg text-error-fg",
      )}
      title={t("Comparado com o período anterior")}
    >
      {igual ? "=" : sobe ? "↑" : "↓"} {Math.abs(v)}%
    </span>
  );
}

function Quadradinho({
  icone: Icone,
  fundo,
  cor,
  pequeno,
}: {
  icone: PhosphorIcon;
  fundo: string;
  cor: string;
  pequeno?: boolean;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        pequeno ? "size-6 [&>svg]:size-3.5" : "size-8 [&>svg]:size-[18px]",
      )}
      style={{ background: fundo, color: cor }}
      aria-hidden
    >
      <Icone weight="fill" />
    </span>
  );
}

function CartaoDeNumero({
  titulo,
  valor,
  ajuda,
  href,
  atual,
  anterior,
  icone,
  fundo,
  cor,
}: {
  titulo: string;
  valor: number;
  ajuda?: string;
  href: string;
  atual: number;
  anterior: number;
  icone: PhosphorIcon;
  fundo: string;
  cor: string;
}) {
  const t = useT();
  const tag = useTagDeIdioma();
  const contado = useContagem(valor);
  return (
    <Link
      href={href}
      className={cn(
        CARTAO,
        "group flex min-w-0 flex-col gap-4 p-4 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] md:p-5",
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-[13px] leading-tight font-medium text-muted-foreground">
          {titulo}
        </span>
        <span className="max-[400px]:hidden">
          <Quadradinho icone={icone} fundo={fundo} cor={cor} pequeno />
        </span>
      </span>
      <span className="text-[32px] leading-none font-bold tracking-tight text-text tabular-nums md:text-4xl">
        {contado.toLocaleString(tag)}
      </span>
      <span
        className="flex flex-wrap items-center gap-x-2 gap-y-1"
        title={t("Comparado com o período anterior")}
      >
        <Tendencia atual={atual} anterior={anterior} />
        {ajuda && <span className="truncate text-xs text-muted-foreground">{ajuda}</span>}
      </span>
    </Link>
  );
}

/**
 * Costo por lead. O gasto mora na plataforma de anúncios e é lido AO VIVO na
 * tela de Campanhas; aqui o cartão leva até lá — ou convida a conectar.
 */
function CartaoDeCusto({ conectada }: { conectada: boolean }) {
  const t = useT();
  return (
    <Link
      href={conectada ? "/app/ads/meta" : "/app/settings/meta-ads"}
      className={cn(
        CARTAO,
        "group flex h-full min-w-0 flex-col gap-4 p-4 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] md:p-5",
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-[13px] leading-tight font-medium text-muted-foreground">
          {t("Custo por lead")}
        </span>
        <span className="max-[400px]:hidden">
          <Quadradinho icone={CurrencyDollar} fundo={MARCA.lima} cor="#0a0a0a" pequeno />
        </span>
      </span>
      <span className="text-[32px] leading-none font-bold tracking-tight text-muted-foreground md:text-4xl">
        —
      </span>
      <span className="text-xs font-medium text-accent group-hover:underline">
        {conectada ? t("Gasto lido ao vivo em Campanhas") : t("Conecte o Meta Ads para ver")}
      </span>
    </Link>
  );
}

function Segmentado<T extends string | number>({
  rotulo,
  opcoes,
  atual,
  rotuloDe,
  hrefDe,
  aoEscolher,
}: {
  rotulo: string;
  opcoes: readonly T[];
  atual: T;
  rotuloDe: (v: T) => string;
  hrefDe?: (v: T) => string;
  aoEscolher?: (v: T) => void;
}) {
  const base = "flex-1 whitespace-nowrap rounded-md px-3 py-1 text-center text-sm transition-all";
  const ativo = "bg-surface font-semibold text-text shadow-sm dark:bg-surface-elevated";
  const inativo = "text-muted-foreground hover:text-text";
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className="flex gap-0.5 rounded-lg bg-surface-elevated p-0.5 dark:bg-surface"
    >
      {opcoes.map((v) =>
        hrefDe ? (
          <Link
            key={String(v)}
            href={hrefDe(v)}
            scroll={false}
            role="tab"
            aria-selected={atual === v}
            className={cn(base, atual === v ? ativo : inativo)}
          >
            {rotuloDe(v)}
          </Link>
        ) : (
          <button
            key={String(v)}
            type="button"
            role="tab"
            aria-selected={atual === v}
            onClick={() => aoEscolher?.(v)}
            className={cn(base, atual === v ? ativo : inativo)}
          >
            {rotuloDe(v)}
          </button>
        ),
      )}
    </div>
  );
}

function TituloDeSecao({
  titulo,
  subtitulo,
  acao,
}: {
  titulo: string;
  subtitulo?: string;
  acao?: { href: string; rotulo: string };
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-lg font-semibold tracking-tight">{titulo}</h2>
        {subtitulo && <p className="truncate text-sm text-muted-foreground">{subtitulo}</p>}
      </div>
      {acao && (
        <Link href={acao.href} className="shrink-0 text-sm font-medium text-accent hover:underline">
          {acao.rotulo}
        </Link>
      )}
    </div>
  );
}

export function PainelDeInicio({
  painel,
  mapa,
  nome,
  anuncios,
}: {
  painel: PainelDoInicio | null;
  mapa: PortaDoMapa[];
  nome: string | null;
  /** `null` = o papel não vê Campanhas; não há cartão de custo. */
  anuncios: { metaConectada: boolean } | null;
}) {
  const t = useT();
  const tag = useTagDeIdioma();
  const [serieVisivel, setSerieVisivel] = useState<"conversas" | "contatos">("conversas");
  const fmt = (n: number) => n.toLocaleString(tag);
  const [animar, setAnimar] = useState(false);
  useEffect(() => setAnimar(!menosMovimento()), []);
  const corDaSerie = serieVisivel === "conversas" ? MARCA.roxo : MARCA.lima;

  const rotuloDoDia = (dia: string) =>
    new Date(`${dia}T12:00:00`).toLocaleDateString(tag, { day: "2-digit", month: "short" });

  const iconeDe = (href: string) => NAV_DESTINATIONS.find((d) => d.href === href)?.icon;

  const grupos = mapa.reduce<Map<string, { id: string; portas: PortaDoMapa[] }>>((acc, p) => {
    const atual = acc.get(p.grupo) ?? { id: p.grupoId, portas: [] };
    acc.set(p.grupo, { ...atual, portas: [...atual.portas, p] });
    return acc;
  }, new Map());

  const maiorEtapa = Math.max(1, ...(painel?.funil?.etapas.map((e) => e.quantidade) ?? [1]));
  const totalDeLeads = Math.max(1, painel?.totais.contatos ?? 1);
  const hojeLonga = new Date().toLocaleDateString(tag, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: painel?.fuso,
  });
  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit", timeZone: painel?.fuso });
  const hoje = painel?.paraHoje;
  const nadaHoje = !!hoje && hoje.chatsEsperando + hoje.citasHoje + hoje.negociosParados === 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pt-6 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[calc(6rem+env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] md:gap-12 md:px-10 md:pt-12 md:pb-16">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
            {hojeLonga}
          </span>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight md:text-[34px]">
            {nome ? `${t("Olá")}, ${nome}` : t("Início")}
          </h1>
          <p className="text-[15px] text-muted-foreground">
            {t("Como vão seus anúncios, suas conversas e suas vendas.")}
          </p>
        </div>
        {painel && (
          <div className="md:w-72">
            <Segmentado
              rotulo={t("Período")}
              opcoes={PERIODOS_DO_INICIO}
              atual={painel.periodo}
              rotuloDe={(p) => `${p} ${t("dias")}`}
              hrefDe={(p) => `/app/inicio?dias=${p}`}
            />
          </div>
        )}
      </header>

      {painel ? (
        <>
          {hoje && (
            <Aparece ordem={0}>
              <section aria-labelledby="para-hoje" className="flex flex-col gap-3">
                <h2 id="para-hoje" className="text-lg font-semibold tracking-tight">
                  {t("Para hoje")}
                </h2>
                {nadaHoje ? (
                  <p className={cn(CARTAO, "flex items-center gap-3 p-4 text-[15px]")}>
                    <Quadradinho icone={CheckCircle} fundo="#22c55e" cor="#ffffff" />
                    {t("Ninguém esperando. Tudo em dia.")}
                  </p>
                ) : (
                  <ul className={cn(CARTAO, "grid overflow-hidden md:grid-cols-3 md:[&>li>a>span:last-child]:border-b-0")}>
                    <LinhaDeHoje
                      href="/app/inbox"
                      numero={hoje.chatsEsperando}
                      titulo={t("Chats esperando resposta")}
                      detalhe={
                        hoje.esperaMaisAntiga
                          ? `${t("O mais antigo espera")} ${haQuanto(hoje.esperaMaisAntiga, tag)}`
                          : t("Ninguém esperando. Tudo em dia.")
                      }
                      fundo="rgb(34 197 94 / 0.16)"
                      cor="#22c55e"
                    />
                    <LinhaDeHoje
                      href="/app/agenda"
                      numero={hoje.citasHoje}
                      titulo={t("Citas de hoje")}
                      detalhe={
                        hoje.proximaCitaHoje
                          ? `${t("Próxima às")} ${hora(hoje.proximaCitaHoje)}`
                          : t("Nenhuma por vir hoje")
                      }
                      fundo="rgb(10 116 255 / 0.18)"
                      cor="#4d9bff"
                    />
                    <LinhaDeHoje
                      href={painel.funil ? `/app/pipelines/${painel.funil.id}` : "/app/kanban"}
                      numero={hoje.negociosParados}
                      titulo={t("Negócios sem movimento")}
                      detalhe={t("Sem mudanças há 3 dias ou mais")}
                      fundo="rgb(123 47 247 / 0.20)"
                      cor="#b69bff"
                    />
                  </ul>
                )}
              </section>
            </Aparece>
          )}

          <section
            aria-label={t("Resumo do período")}
            className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4 [&>*]:min-w-0"
          >
            <Aparece ordem={1}>
              <CartaoDeNumero
                titulo={t("Leads")}
                valor={painel.totais.contatos}
                href="/app/contacts"
                atual={painel.totais.contatos}
                anterior={painel.anteriores.contatos}
                icone={UserPlus}
                fundo={MARCA.roxo}
                cor="#ffffff"
              />
            </Aparece>
            <Aparece ordem={2}>
              {anuncios ? (
                <CartaoDeCusto conectada={anuncios.metaConectada} />
              ) : (
                <CartaoDeNumero
                  titulo={t("Conversas")}
                  valor={painel.totais.conversas}
                  href="/app/inbox"
                  atual={painel.totais.conversas}
                  anterior={painel.anteriores.conversas}
                  icone={ChatCircleDots}
                  fundo={MARCA.azul}
                  cor="#ffffff"
                />
              )}
            </Aparece>
            <Aparece ordem={3}>
              <CartaoDeNumero
                titulo={t("Citas")}
                valor={painel.totais.citas}
                href="/app/agenda"
                atual={painel.totais.citas}
                anterior={painel.anteriores.citas}
                icone={CalendarCheck}
                fundo={MARCA.ciano}
                cor="#0a0a0a"
              />
            </Aparece>
            <Aparece ordem={4}>
              <CartaoDeNumero
                titulo={t("Clientes")}
                valor={painel.totais.ganhos}
                href="/app/kanban"
                atual={painel.totais.ganhos}
                anterior={painel.anteriores.ganhos}
                icone={Trophy}
                fundo={MARCA.lima}
                cor="#0a0a0a"
              />
            </Aparece>
          </section>

          <Aparece ordem={5} className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <section className={cn(CARTAO, "flex min-w-0 flex-col gap-5 p-5 md:p-6 lg:col-span-2")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <TituloDeSecao titulo={t("Movimento por dia")} />
                <div className="w-full sm:w-56">
                  <Segmentado
                    rotulo={t("Movimento por dia")}
                    opcoes={["conversas", "contatos"] as const}
                    atual={serieVisivel}
                    rotuloDe={(s) => (s === "conversas" ? t("Conversas") : t("Leads"))}
                    aoEscolher={setSerieVisivel}
                  />
                </div>
              </div>
              <div className="h-44 w-full md:h-56 lg:h-auto lg:min-h-56 lg:flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={painel.serie} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                    <CartesianGrid
                      stroke="var(--color-border)"
                      strokeOpacity={0.6}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="dia"
                      tickFormatter={rotuloDoDia}
                      tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={28}
                    />
                    <YAxis
                      orientation="right"
                      width={28}
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--color-text)", fillOpacity: 0.06 }}
                      labelFormatter={(d) => rotuloDoDia(String(d))}
                      formatter={(v) => [
                        fmt(Number(v)),
                        serieVisivel === "conversas" ? t("Conversas") : t("Leads"),
                      ]}
                      contentStyle={{
                        background: "var(--color-surface-elevated)",
                        border: "none",
                        borderRadius: 12,
                        boxShadow: "0 8px 24px rgb(0 0 0 / 0.25)",
                        color: "var(--color-text)",
                        fontSize: 13,
                      }}
                    />
                    <Bar
                      dataKey={serieVisivel}
                      isAnimationActive={animar}
                      fill={corDaSerie}
                      radius={[6, 6, 6, 6]}
                      maxBarSize={14}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className={cn(CARTAO, "flex min-w-0 flex-col gap-4 p-5 md:p-6")}>
              <TituloDeSecao
                titulo={t("Próximas citas")}
                acao={{ href: "/app/agenda", rotulo: t("Ver todas") }}
              />
              {painel.proximasCitas.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("Nenhuma cita marcada.")}</p>
              ) : (
                <ul className="-mx-2 flex flex-col">
                  {painel.proximasCitas.slice(0, 3).map((c) => (
                    <li key={c.id} className="border-b border-border/60 last:border-b-0">
                      <Link
                        href="/app/agenda"
                        className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface-elevated"
                      >
                        <span className="flex w-11 shrink-0 flex-col items-center overflow-hidden rounded-md bg-surface-elevated text-center">
                          <span
                            className="w-full py-0.5 text-[10px] font-semibold text-white uppercase"
                            style={{ background: MARCA.roxo }}
                          >
                            {new Date(c.inicio).toLocaleDateString(tag, {
                              month: "short",
                              timeZone: painel.fuso,
                            })}
                          </span>
                          <span className="py-1 text-lg leading-none font-semibold tabular-nums">
                            {new Date(c.inicio).toLocaleDateString(tag, {
                              day: "2-digit",
                              timeZone: painel.fuso,
                            })}
                          </span>
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[15px] font-medium">
                            {c.contato ?? c.titulo}
                          </span>
                          <span className="truncate text-[13px] text-muted-foreground">
                            {new Date(c.inicio).toLocaleTimeString(tag, {
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: painel.fuso,
                            })}
                            {c.contato && c.titulo ? ` · ${c.titulo}` : ""}
                          </span>
                        </span>
                        <CaretRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Aparece>

          <Aparece ordem={6} className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className={cn(CARTAO, "flex min-w-0 flex-col gap-5 p-5 md:p-6")}>
              <TituloDeSecao
                titulo={t("Seu funil hoje")}
                subtitulo={painel.funil ? painel.funil.nome : t("Ainda não há funil.")}
              />
              {painel.funil && (
                <ul className="-mx-2 flex flex-col">
                  {painel.funil.etapas.map((e) => (
                    <li key={e.id}>
                      <Link
                        href={`/app/pipelines/${painel.funil!.id}`}
                        className="flex flex-col gap-1.5 rounded-lg px-2 py-2 transition-colors hover:bg-surface-elevated"
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate text-[15px]">{e.nome}</span>
                          <span className="text-[15px] font-semibold tabular-nums">
                            {fmt(e.quantidade)}
                          </span>
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-surface-elevated">
                          <span
                            className="block h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(2, (e.quantidade / maiorEtapa) * 100)}%`,
                              background: e.ganho
                                ? MARCA.lima
                                : e.perdido
                                  ? MARCA.cinza
                                  : MARCA.roxo,
                            }}
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={cn(CARTAO, "flex min-w-0 flex-col gap-5 p-5 md:p-6")}>
              <TituloDeSecao
                titulo={t("Anúncios que mais trazem leads")}
                subtitulo={t("Leads do período por anúncio de primeiro contato.")}
                acao={{ href: "/app/ads/meta", rotulo: t("Ver anúncios") }}
              />
              {painel.origens.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("Nenhum lead novo no período.")}</p>
              ) : (
                <ul className="-mx-2 flex flex-col">
                  {painel.origens.slice(0, 5).map((o) => {
                    const pct = Math.round((o.contatos / totalDeLeads) * 100);
                    const chip =
                      o.plataforma === null
                        ? { texto: t("Orgânico"), fundo: "rgb(142 142 147 / 0.16)", cor: MARCA.cinza }
                        : o.plataforma.startsWith("google")
                          ? { texto: "GOOGLE", fundo: "rgb(34 211 238 / 0.14)", cor: MARCA.ciano }
                          : { texto: "META", fundo: "rgb(123 47 247 / 0.18)", cor: "#b69bff" };
                    return (
                      <li
                        key={`${o.plataforma ?? "organico"}-${o.adId ?? o.anuncio ?? ""}`}
                        className="flex items-center gap-3 border-b border-border/60 px-2 py-2.5 last:border-b-0"
                      >
                        <span
                          className="w-16 shrink-0 rounded-sm px-1.5 py-0.5 text-center text-[10px] font-bold tracking-wide uppercase"
                          style={{ background: chip.fundo, color: chip.cor }}
                        >
                          {chip.texto}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[15px]">
                          {o.plataforma === null
                            ? t("Sem anúncio (orgânico ou indicação)")
                            : (o.anuncio ?? t("Anúncio sem título"))}
                        </span>
                        <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                          {fmt(o.contatos)}
                        </span>
                        <span
                          className="w-12 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums max-sm:hidden"
                          title={t("do total")}
                        >
                          {pct}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </Aparece>

          {painel.truncado && (
            <p className="text-xs text-muted-foreground">
              {t("Há mais dados que o painel soma de uma vez: os números acima são um mínimo.")}
            </p>
          )}
        </>
      ) : (
        <p className={cn(CARTAO, "p-5 text-sm text-muted-foreground")}>
          {t("Você não tem permissão para ver os números da empresa.")}
        </p>
      )}

      {mapa.length > 0 && (
        <details className="group/mapa">
          <summary
            className={cn(
              CARTAO,
              "flex cursor-pointer list-none items-center gap-3 p-4 transition-colors hover:bg-surface-elevated md:p-5 [&::-webkit-details-marker]:hidden",
            )}
          >
            <Quadradinho icone={Compass} fundo={MARCA.azul} cor="#ffffff" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-semibold">{t("Para que serve cada seção")}</span>
              <span className="text-[13px] text-muted-foreground">
                {t("O mapa do menu, em uma frase por botão.")}
              </span>
            </span>
            <CaretRight
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open/mapa:rotate-90"
              aria-hidden
            />
          </summary>
          <div className="mt-6 grid gap-x-5 gap-y-6 md:grid-cols-2">
            {[...grupos.entries()].map(([grupo, { id, portas }]) => {
              const cor = COR_DO_GRUPO[id] ?? { fundo: MARCA.cinza, icone: "#ffffff" };
              return (
                <div key={grupo} className="flex flex-col gap-1.5">
                  <h3 className="px-4 text-[13px] font-medium tracking-wide text-muted-foreground uppercase">
                    {grupo}
                  </h3>
                  <ul className={cn(CARTAO, "flex flex-col overflow-hidden")}>
                    {portas.map((p) => {
                      const Icone = iconeDe(p.icone.startsWith("/") ? p.icone : p.href);
                      const corDaLinha = id === "agencia" ? (COR_DO_LUGAR[p.href] ?? cor) : cor;
                      return (
                        <li key={p.href} className="group/linha">
                          <Link
                            href={p.href}
                            className="flex items-center gap-3 pl-4 transition-colors hover:bg-surface-elevated"
                          >
                            {Icone && (
                              <Quadradinho icone={Icone} fundo={corDaLinha.fundo} cor={corDaLinha.icone} />
                            )}
                            <span className="flex min-w-0 flex-1 items-center gap-3 border-b border-border/60 py-3 pr-4 group-last/linha:border-b-0">
                              <span className="flex min-w-0 flex-1 flex-col">
                                <span className="text-[15px] font-medium">{p.rotulo}</span>
                                <span className="text-[13px] leading-snug text-muted-foreground">
                                  {p.descricao}
                                </span>
                              </span>
                              <CaretRight
                                className="size-4 shrink-0 text-muted-foreground"
                                aria-hidden
                              />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
