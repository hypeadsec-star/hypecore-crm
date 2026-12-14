"use client";

import type { ComponentType, CSSProperties } from "react";

import { useT } from "@/hooks/i18n/useT";

import type { CategoriaVisual } from "@/lib/agenda/categoria-visual";
import { Flag, Megaphone, Users, Warning } from "@/lib/ui/icons";

/**
 * O que cada categoria VISUAL desenha: o token de cor da faixa lateral, o ícone
 * e o rótulo (chave de tradução) da legenda.
 *
 * As cores são os tokens semânticos de `app/globals.css` — erro, sucesso, info,
 * aviso —, nunca hex: o tema escuro redefine os tokens e a faixa acompanha.
 * `padrao` não tem estilo próprio: o bloco mantém a faixa da trilha da pessoa,
 * que diz DE QUEM é; a categoria diz DO QUE é.
 */
export const ESTILO_DA_CATEGORIA: Readonly<
  Record<
    Exclude<CategoriaVisual, "padrao">,
    { cor: string; Icone: ComponentType<{ size?: number; weight?: "bold" | "fill" | "regular"; "aria-hidden"?: boolean; className?: string; style?: CSSProperties }> }
  >
> = {
  urgente: { cor: "var(--color-error)", Icone: Warning },
  publicacao: { cor: "var(--color-success)", Icone: Megaphone },
  reuniao: { cor: "var(--color-info)", Icone: Users },
  entrega: { cor: "var(--color-warning)", Icone: Flag },
};

/**
 * Os rótulos, com cada `t()` LITERAL — o guarda de espanhol varre o AST e não
 * resolve chave montada em runtime (`t(variavel)` sairia em português).
 */
export function useRotulosDasCategorias(): Record<Exclude<CategoriaVisual, "padrao">, string> {
  const t = useT();
  return {
    urgente: t("Urgente"),
    publicacao: t("Publicação"),
    reuniao: t("Reunião"),
    entrega: t("Entrega"),
  };
}

/** A ordem da legenda: do que mais pede atenção ao que menos. */
export const ORDEM_DA_LEGENDA = ["urgente", "entrega", "publicacao", "reuniao"] as const;
