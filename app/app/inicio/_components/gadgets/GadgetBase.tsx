"use client";

/**
 * HYPECORE — as peças que todo gadget do Início compartilha: o cartão com
 * cabeçalho, o estado vazio compacto (sempre com a porta para a tela que
 * resolve), o carregando e a barra horizontal. Só cor de TOKEN — nada de hex —,
 * para valer no tema escuro e no claro e seguir a cor da marca do revendedor.
 */
import { ArrowRight, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/hooks/i18n/useT";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export const CARTAO_DO_GADGET = "rounded-xl bg-surface shadow-xs";

export function GadgetCard({
  titulo,
  icone: Icone,
  href,
  rotuloDoLink,
  subtitulo,
  children,
  className,
  acao,
}: {
  titulo: string;
  icone: PhosphorIcon;
  /** A tela completa por trás do gadget. */
  href?: string;
  rotuloDoLink?: string;
  subtitulo?: string;
  children: ReactNode;
  className?: string;
  /** Controle extra no cabeçalho (ex.: o seletor de Página). */
  acao?: ReactNode;
}) {
  const t = useT();
  return (
    <section
      aria-label={titulo}
      className={cn(CARTAO_DO_GADGET, "flex h-full min-w-0 flex-col gap-4 p-5", className)}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"
            aria-hidden
          >
            <Icone weight="fill" className="size-[18px]" />
          </span>
          <div className="flex min-w-0 flex-col">
            <h3 className="text-[15px] leading-tight font-semibold tracking-tight">{titulo}</h3>
            {subtitulo && <p className="text-xs leading-snug text-muted-foreground">{subtitulo}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {acao}
          {href && (
            <Link
              href={href}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              {rotuloDoLink ?? t("Abrir")}
              <ArrowRight className="size-3" aria-hidden />
            </Link>
          )}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3">{children}</div>
    </section>
  );
}

/** O estado vazio compacto: uma frase e UM botão para a tela que resolve. Nunca erro, nunca em branco. */
export function GadgetVazio({
  texto,
  href,
  rotulo,
}: {
  texto: string;
  href?: string;
  rotulo?: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-start justify-center gap-3 rounded-lg border border-dashed border-border bg-surface-elevated/40 p-4">
      <p className="text-sm text-muted-foreground">{texto}</p>
      {href && rotulo && (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          {rotulo}
          <ArrowRight className="size-3" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function GadgetCarregando({ linhas = 3 }: { linhas?: number }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-busy="true">
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className="h-5 w-full" style={{ width: `${100 - i * 12}%` }} />
      ))}
    </div>
  );
}

/** Uma barra horizontal (0–100). `null` = sem barra comparável. */
export function BarraHorizontal({
  largura,
  cor = "var(--color-accent)",
  alturaClasse = "h-2",
}: {
  largura: number | null;
  cor?: string;
  alturaClasse?: string;
}) {
  return (
    <span className={cn("block overflow-hidden rounded-full bg-surface-elevated", alturaClasse)} aria-hidden>
      {largura !== null && (
        <span
          className="block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${Math.min(100, Math.max(0, largura))}%`, background: cor }}
        />
      )}
    </span>
  );
}

/** Um número grande com o rótulo embaixo — o "mini KPI" de dentro do gadget. */
export function MiniNumero({ valor, rotulo, destaque }: { valor: string; rotulo: string; destaque?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span
        className={cn(
          "truncate text-xl leading-none font-bold tracking-tight tabular-nums",
          destaque ? "text-accent" : "text-text",
        )}
      >
        {valor}
      </span>
      <span className="text-[11px] leading-snug text-muted-foreground">{rotulo}</span>
    </div>
  );
}

/** A falha de leitura que significa "ainda não conectado" (e não "quebrou"). */
export function ehSemConexao(erro: unknown): boolean {
  return erro instanceof ApiError && (erro.code === "ads_sem_conexao" || erro.code === "ads_conta_nao_informada");
}

/** Sem permissão não é erro para quem olha o painel: o gadget some do caminho dele. */
export function ehSemPermissao(erro: unknown): boolean {
  return erro instanceof ApiError && (erro.status === 403 || erro.code === "forbidden_role");
}
