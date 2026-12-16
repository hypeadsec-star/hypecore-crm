"use client";

/**
 * HYPECORE 0.4.6 — os e-mails de cadência na ficha do negócio: enviados,
 * abertos (com quantas vezes) e cliques. Some sozinho quando o negócio nunca
 * entrou numa cadência — a ficha não ganha uma seção vazia.
 */
import { useEffect, useState } from "react";

import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";

type Inscricao = {
  id: string;
  cadencia: string | null;
  status: string;
  enviados: number;
  aberturas: number;
  cliques: number;
  primeira_abertura_em: string | null;
  ultimo_email_em: string | null;
  rastreio: boolean;
};

export function EmailsDoNegocio({ leadId }: { leadId: string }) {
  const t = useT();
  const tag = useTagDeIdioma();
  const [linhas, setLinhas] = useState<Inscricao[]>([]);
  useEffect(() => {
    let vivo = true;
    // Falha de leitura = seção ausente; a ficha não ganha um erro por isso.
    void (async () => {
      try {
        const r = await apiClient.get<{ data: { inscricoes: Inscricao[] } }>(`/api/v1/leads/${leadId}/emails`);
        if (vivo && Array.isArray(r?.data?.inscricoes)) setLinhas(r.data.inscricoes);
      } catch {
        /* sem seção */
      }
    })();
    return () => {
      vivo = false;
    };
  }, [leadId]);
  if (linhas.length === 0) return null;

  return (
    <section data-secao="emails" className="border-b border-border py-3">
      <h3 className="mb-2 text-xs font-medium tracking-wide text-text-muted uppercase">{t("E-mails")}</h3>
      <ul className="flex flex-col gap-2">
        {linhas.map((l) => {
          const abriu = l.aberturas > 0;
          return (
            <li key={l.id} className="rounded-md border border-border p-2 text-sm">
              <p className="font-medium">{l.cadencia ?? t("Cadência")}</p>
              <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                <span>
                  {t("Enviados")}: {l.enviados}
                </span>
                {l.rastreio ? (
                  <span className={abriu ? "font-medium text-accent" : undefined}>
                    {abriu ? `${t("Abriu")} ${l.aberturas}×` : t("Ainda não abriu")}
                  </span>
                ) : (
                  <span>{t("Sem rastreio de abertura")}</span>
                )}
                <span>
                  {t("Cliques")}: {l.cliques}
                </span>
                {l.ultimo_email_em && (
                  <span>
                    {t("Último envio")}: {new Date(l.ultimo_email_em).toLocaleDateString(tag)}
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
