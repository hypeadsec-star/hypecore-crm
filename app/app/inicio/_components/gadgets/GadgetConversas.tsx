"use client";

/**
 * Gadget "Conversas": abertas, não lidas, na fila e esperando resposta agora,
 * mais as conversas por canal dos últimos 7 dias. As contagens vêm das mesmas
 * rotas do Inbox (`/conversations/counts`, `/metrics/channels`) — o número que
 * o gadget mostra é o que a aba do Inbox mostra.
 */
import { ChatCircleDots } from "@phosphor-icons/react";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { moldarCanais } from "@/lib/inicio/gadgets";

import { BarraHorizontal, GadgetCard, GadgetCarregando, GadgetVazio, MiniNumero } from "./GadgetBase";
import { useContagensDoInbox, useConversasPorCanal } from "./useDadosDosGadgets";

export function GadgetConversas({ esperando }: { esperando: number }) {
  const t = useT();
  const tag = useTagDeIdioma();
  const contagens = useContagensDoInbox();
  const naoLidas = useContagensDoInbox(true);
  const canais = useConversasPorCanal();

  const rotuloDoTipo = (tipo: string | null) =>
    tipo === "instagram" ? "Instagram" : tipo === "facebook" ? "Facebook" : tipo === "whatsapp" ? "WhatsApp" : t("Canal");
  const barras = moldarCanais(canais.data?.data.channels ?? [], rotuloDoTipo);
  const n = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString(tag));

  return (
    <GadgetCard
      titulo={t("Conversas")}
      icone={ChatCircleDots}
      subtitulo={t("Agora e por canal nos últimos 7 dias")}
      href="/app/inbox"
      rotuloDoLink={t("Abrir")}
    >
      {contagens.isLoading ? (
        <GadgetCarregando linhas={3} />
      ) : contagens.error || !contagens.data ? (
        <GadgetVazio
          texto={t("Não consegui contar as conversas agora. Abra o Inbox para ver.")}
          href="/app/inbox"
          rotulo={t("Abrir conversas")}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4">
            <MiniNumero valor={n(contagens.data.data.all)} rotulo={t("Abertas")} destaque />
            <MiniNumero valor={n(naoLidas.data?.data.all)} rotulo={t("Não lidas")} />
            <MiniNumero valor={esperando.toLocaleString(tag)} rotulo={t("Esperando resposta")} />
            <MiniNumero valor={n(contagens.data.data.fila)} rotulo={t("Na fila")} />
          </div>
          {barras.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("Nenhuma conversa por canal nos últimos 7 dias.")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {barras.map((b) => (
                <li key={b.id} className="flex flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="truncate">{b.rotulo}</span>
                    <span className="font-semibold tabular-nums">{b.quantidade.toLocaleString(tag)}</span>
                  </span>
                  <BarraHorizontal largura={b.largura} alturaClasse="h-1.5" />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </GadgetCard>
  );
}
