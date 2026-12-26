"use client";

/**
 * El distintivo de cada red en los gadgets del Inicio: el icono de la marca, en
 * su color, dentro de un cuadro suave. Los iconos son los de la biblioteca de la
 * casa (Phosphor) — nada se dibuja a mano — y el color es un token del tema.
 */
import { ChatCircle, type Icon as PhosphorIcon } from "@phosphor-icons/react";

import { marcaDoCanal } from "@/lib/channels/marca-do-canal";
import { FacebookLogo, GoogleLogo, InstagramLogo, LinkedinLogo, MetaLogo, TiktokLogo } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

export type Rede = "meta" | "google" | "tiktok" | "linkedin" | "facebook" | "instagram";

const REDES: Record<Rede, { Icone: PhosphorIcon; cor: string }> = {
  meta: { Icone: MetaLogo, cor: "var(--color-canal-messenger)" },
  facebook: { Icone: FacebookLogo, cor: "var(--color-canal-messenger)" },
  instagram: { Icone: InstagramLogo, cor: "var(--color-canal-instagram)" },
  tiktok: { Icone: TiktokLogo, cor: "var(--color-canal-tiktok)" },
  google: { Icone: GoogleLogo, cor: "var(--color-canal-google)" },
  linkedin: { Icone: LinkedinLogo, cor: "var(--color-canal-linkedin)" },
};

const EN_LINEA = new Set<PhosphorIcon>([MetaLogo, GoogleLogo, InstagramLogo]);

function Selo({ Icone, cor, apagado }: { Icone: PhosphorIcon; cor: string; apagado?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg border", apagado && "opacity-60")}
      style={{
        color: cor,
        borderColor: `color-mix(in oklab, ${cor} 35%, transparent)`,
        background: `color-mix(in oklab, ${cor} 15%, transparent)`,
      }}
    >
      {/* Con relleno, estos tres quedan como un cuadrado con el logo calado. */}
      <Icone weight={EN_LINEA.has(Icone) ? "bold" : "fill"} className="size-4" />
    </span>
  );
}

/** `apagado`: la plataforma todavía no está conectada. */
export function SeloDaRede({ rede, apagado }: { rede: Rede; apagado?: boolean }) {
  return <Selo {...REDES[rede]} apagado={apagado} />;
}

/** El mismo distintivo para el canal de una conversación (WhatsApp, Instagram, web…). */
export function SeloDoCanal({ canal }: { canal: string | null }) {
  const marca = marcaDoCanal(canal);
  return <Selo Icone={marca.Icone ?? ChatCircle} cor={marca.cor} />;
}
