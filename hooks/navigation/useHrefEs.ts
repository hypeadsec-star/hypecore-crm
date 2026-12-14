"use client";

import { usePathname } from "next/navigation";
import { useCallback } from "react";

import { useIdioma } from "@/lib/i18n/IdiomaProvider";
import { caminhoParaPt, hrefEs } from "@/lib/navigation/slugs-es";

/** `href` interno (pt) → o que a pessoa vê (es, se a interface está em espanhol). */
export function useHrefEs(): (href: string) => string {
  const idioma = useIdioma();
  return useCallback((href: string) => hrefEs(href, idioma), [idioma]);
}

/**
 * `usePathname()` na forma INTERNA (pt). A barra de endereço mostra espanhol,
 * mas o catálogo, o menu e os guardas comparam com o caminho em disco.
 */
export function usePathnameInterno(): string {
  const pathname = usePathname();
  return caminhoParaPt(pathname ?? "");
}
