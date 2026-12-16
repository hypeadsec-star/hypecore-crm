"use client";

/**
 * HYPECORE 0.4.6 — a foto do agente (galeria fixa do produto) e o seletor.
 *
 * `FotoDoAgente` só desenha: a foto, ou a inicial do nome num círculo da cor de
 * acento. `SeletorDeFoto` abre a galeria e grava por `/api/v1/ai/agents/:id/avatar`.
 * A troca vale na hora — a foto não passa por rascunho nem publicação.
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { AVATARES_DE_AGENTE, urlDoAvatar } from "@/lib/ai/agents/avatares";
import { cn } from "@/lib/utils";

export function FotoDoAgente({
  nome,
  avatar,
  tamanho = 40,
  className,
}: {
  nome: string;
  avatar: string | null | undefined;
  tamanho?: number;
  className?: string;
}) {
  const url = urlDoAvatar(avatar);
  const estilo = { width: tamanho, height: tamanho };
  if (url)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- arquivo local, 256 px; next/image não acrescenta nada
      <img
        src={url}
        alt=""
        width={tamanho}
        height={tamanho}
        style={estilo}
        className={cn("shrink-0 rounded-full object-cover ring-2 ring-accent/40", className)}
      />
    );
  return (
    <span
      aria-hidden
      style={estilo}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent",
        className,
      )}
    >
      {(nome.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

export function SeletorDeFoto({
  agentId,
  nome,
  avatar,
  podeEditar,
}: {
  agentId: string;
  nome: string;
  avatar: string | null | undefined;
  podeEditar: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [atual, setAtual] = useState(avatar ?? null);
  const [aberto, setAberto] = useState(false);
  const [gravando, setGravando] = useState(false);

  if (!podeEditar) return <FotoDoAgente nome={nome} avatar={atual} tamanho={48} />;

  async function escolher(id: string | null) {
    setGravando(true);
    try {
      await apiClient.post(`/api/v1/ai/agents/${agentId}/avatar`, { avatar: id });
      setAtual(id);
      setAberto(false);
      toast.success(t("Foto do agente atualizada."));
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Não consegui trocar a foto agora."));
    } finally {
      setGravando(false);
    }
  }

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="group relative rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          aria-label={t("Trocar a foto do agente")}
          title={t("Trocar a foto do agente")}
        >
          <FotoDoAgente
            nome={nome}
            avatar={atual}
            tamanho={48}
            className="transition-transform group-hover:scale-105"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-3">
        <p className="mb-2 text-sm font-medium">{t("Escolha a cara do agente")}</p>
        <div className="flex flex-wrap gap-2">
          {AVATARES_DE_AGENTE.map((a) => (
            <button
              key={a.id}
              type="button"
              disabled={gravando}
              onClick={() => void escolher(a.id)}
              className={cn(
                "flex w-16 flex-col items-center gap-1 rounded-lg p-1 text-xs hover:bg-surface-elevated",
                atual === a.id && "bg-accent-soft",
              )}
            >
              <FotoDoAgente nome={a.nome} avatar={a.id} tamanho={48} />
              {a.nome}
            </button>
          ))}
          <button
            type="button"
            disabled={gravando}
            onClick={() => void escolher(null)}
            className={cn(
              "flex w-16 flex-col items-center gap-1 rounded-lg p-1 text-xs hover:bg-surface-elevated",
              atual === null && "bg-accent-soft",
            )}
          >
            <FotoDoAgente nome={nome} avatar={null} tamanho={48} />
            {t("Sem foto")}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
