"use client";

/**
 * HYPECORE 0.4.6 — as abas de Anuncios. O menu lateral tem teto de itens, então
 * Google, TikTok e LinkedIn não cabem lá; em vez de escondê-los no grupo Análise,
 * cada tela de anúncios abre com as cinco abas no topo. Um clique leva à vizinha.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useT } from "@/hooks/i18n/useT";
import { cn } from "@/lib/utils";

const ABAS = [
  { href: "/app/ads/meta", rotulo: "Meta Ads" },
  { href: "/app/ads/google", rotulo: "Google Ads" },
  { href: "/app/ads/tiktok", rotulo: "TikTok Ads" },
  { href: "/app/ads/linkedin", rotulo: "LinkedIn Ads" },
  { href: "/app/ads/organico", rotulo: "Redes (orgânico)" },
] as const;

export function AbasDeAnuncios() {
  const t = useT();
  const caminho = usePathname() ?? "";
  return (
    <nav aria-label={t("Anúncios")} className="-mx-1 overflow-x-auto">
      <ul className="flex w-max gap-1 rounded-xl bg-surface-elevated p-1">
        {ABAS.map((aba) => {
          const ativa = caminho.startsWith(aba.href);
          return (
            <li key={aba.href}>
              <Link
                href={aba.href}
                aria-current={ativa ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
                  ativa ? "bg-accent text-accent-foreground shadow-xs" : "text-muted-foreground hover:bg-surface hover:text-text",
                )}
              >
                {t(aba.rotulo)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
