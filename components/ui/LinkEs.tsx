"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { useHrefEs } from "@/hooks/navigation/useHrefEs";

/**
 * `next/link` que mostra o caminho em espanhol quando a interface está em
 * espanhol (`lib/navigation/slugs-es.ts`). O `href` que o código passa continua
 * o INTERNO (pt) — o mesmo do catálogo e dos guardas; só o que vai para o DOM e
 * para a barra de endereço muda. Troca direta de `import Link from "next/link"`.
 */
export default function LinkEs({ href, ...resto }: ComponentProps<typeof Link>) {
  const hrefDe = useHrefEs();
  return <Link href={typeof href === "string" ? hrefDe(href) : href} {...resto} />;
}
