"use client";

import { ListaDeLinks } from "@/components/contacts/ListaDeLinks";
import { useT } from "@/hooks/i18n/useT";
import type { TimelineItemView } from "@/lib/types/contacts";
import type { Lead } from "@/lib/types/leads";

/**
 * HYPECORE 0.5.1 — o que se precisa saber para responder, no topo da gaveta:
 * o que o cliente quer, o que falta fazer e os endereços dele.
 *
 * Nada aqui é dado novo: o texto é a última nota do assistente, que já estava no
 * fim da linha do tempo, e os links são os da ficha do contato.
 */
export function ResumoDoNegocio({ lead, itens }: { lead: Lead; itens: TimelineItemView[] }) {
  const t = useT();
  // A lista vem da mais recente para a mais antiga.
  const nota =
    itens.find((i) => i.type === "ai_turn" && i.reason)?.reason ?? lead.next_action?.label;
  // Etiqueta com sublinhado é marca interna de automação ("diagnostico_pendiente").
  const etiquetas = (lead.contact_tags ?? []).filter((e) => !e.includes("_"));
  const links = lead.contact_links ?? [];
  if (!nota && etiquetas.length === 0 && links.length === 0) return null;

  return (
    <section className="mt-3 space-y-2" data-testid="resumo-do-negocio">
      {nota && (
        <div>
          <h3 className="text-xs font-medium text-text-muted">
            {t("O que o cliente quer e o que falta")}
          </h3>
          <p className="mt-1 text-sm leading-5 text-text">{t(nota)}</p>
        </div>
      )}
      {etiquetas.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {etiquetas.map((etiqueta) => (
            <li
              key={etiqueta}
              className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-text-muted"
            >
              {etiqueta}
            </li>
          ))}
        </ul>
      )}
      <ListaDeLinks links={links} />
    </section>
  );
}
