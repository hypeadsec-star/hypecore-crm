"use client";

/**
 * HYPECORE — a grade de gadgets do Início: 1 coluna no celular, 2 no tablet, 3
 * no desktop. Cada gadget é um cartão independente que carrega os próprios
 * dados e, sem a plataforma conectada, mostra um estado vazio com a porta para
 * a configuração.
 *
 * "Personalizar" deixa a pessoa ocultar e reordenar; a escolha fica no
 * `localStorage` DESTE navegador (conveniência por pessoa, não dado da
 * organização) e tudo está em try/catch: modo privado, site data bloqueado ou
 * cota cheia só significam "sem preferência" — a grade renderiza igual. O
 * primeiro desenho é sempre o padrão (o mesmo do servidor), e a preferência
 * entra depois do mount, para não haver divergência de hidratação.
 */
import { ArrowLeft, ArrowRight, Eye, EyeSlash, SlidersHorizontal } from "@phosphor-icons/react";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useT } from "@/hooks/i18n/useT";
import {
  type IdDeGadget,
  type PreferenciaDeGadgets,
  alternarOculto,
  lerPreferencia,
  moverGadget,
  ordenarGadgets,
} from "@/lib/inicio/gadgets";
import type { PainelDoInicio } from "@/lib/inicio/painel";
import { cn } from "@/lib/utils";

import { GadgetAgenda } from "./GadgetAgenda";
import { GadgetAgente } from "./GadgetAgente";
import { GadgetConversas } from "./GadgetConversas";
import { GadgetFunil } from "./GadgetFunil";
import { GadgetPublicidade } from "./GadgetPublicidade";
import { GadgetRedes } from "./GadgetRedes";

const CHAVE = "hypecore:inicio:gadgets:v1";

/** O foco de luz do cartão segue o cursor: só duas variáveis CSS, sem re-render. */
function seguirCursor(e: MouseEvent<HTMLDivElement>) {
  const caixa = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--hc-x", `${e.clientX - caixa.left}px`);
  e.currentTarget.style.setProperty("--hc-y", `${e.clientY - caixa.top}px`);
}

function lerDoNavegador(validos: readonly IdDeGadget[]): PreferenciaDeGadgets {
  try {
    return lerPreferencia(window.localStorage.getItem(CHAVE), validos);
  } catch {
    return { ordem: [], ocultos: [] };
  }
}

function gravarNoNavegador(pref: PreferenciaDeGadgets): void {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(pref));
  } catch {
    /* sem armazenamento: a preferência vale só nesta sessão */
  }
}

export function GradeDeGadgets({
  disponiveis,
  painel,
  moeda,
  podeConectar,
}: {
  /** Os gadgets que o papel desta pessoa pode ver (o servidor decide; o cliente só ordena). */
  disponiveis: IdDeGadget[];
  painel: PainelDoInicio | null;
  moeda: string;
  /** `admin`: quem pode ir a Configurações conectar a plataforma. */
  podeConectar: boolean;
}) {
  const t = useT();
  const [pref, setPref] = useState<PreferenciaDeGadgets>({ ordem: [], ocultos: [] });
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    setPref(lerDoNavegador(disponiveis));
  }, [disponiveis]);

  const atualizar = useCallback((proxima: PreferenciaDeGadgets) => {
    setPref(proxima);
    gravarNoNavegador(proxima);
  }, []);

  const ordem = useMemo(() => ordenarGadgets(disponiveis, pref), [disponiveis, pref]);
  const visiveis = ordem.filter((id) => !pref.ocultos.includes(id));
  const ocultos = ordem.filter((id) => pref.ocultos.includes(id));

  const titulos: Record<IdDeGadget, string> = {
    publicidade: t("Publicidade"),
    redes: t("Redes sociais"),
    funil: t("Funil de vendas"),
    conversas: t("Conversas"),
    agenda: t("Agenda de hoje"),
    agente: t("Agente de IA"),
  };

  const desenhar = (id: IdDeGadget): ReactNode => {
    switch (id) {
      case "publicidade":
        return <GadgetPublicidade podeConectar={podeConectar} />;
      case "redes":
        return <GadgetRedes podeConectar={podeConectar} />;
      case "funil":
        return painel ? (
          <GadgetFunil
            funil={painel.funil}
            ganhos={painel.totais.ganhos}
            valorGanhoCents={painel.totais.valorGanhoCents}
            periodo={painel.periodo}
            moeda={moeda}
          />
        ) : null;
      case "conversas":
        return <GadgetConversas esperando={painel?.paraHoje.chatsEsperando ?? 0} canais={painel?.canais ?? []} />;
      case "agenda":
        return painel ? <GadgetAgenda citas={painel.proximasCitas} fuso={painel.fuso} /> : null;
      case "agente":
        return <GadgetAgente />;
    }
  };

  if (disponiveis.length === 0) return null;

  return (
    <section aria-labelledby="titulo-dos-gadgets" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-dos-gadgets" className="text-lg font-semibold tracking-tight">
          {t("Seus gadgets")}
        </h2>
        <button
          type="button"
          onClick={() => setEditando((v) => !v)}
          aria-pressed={editando}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
            editando
              ? "bg-accent text-accent-foreground"
              : "bg-surface text-muted-foreground shadow-xs hover:text-text",
          )}
        >
          <SlidersHorizontal className="size-3.5" aria-hidden />
          {editando ? t("Concluir") : t("Personalizar")}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        {visiveis.map((id, i) => {
          const conteudo = desenhar(id);
          if (!conteudo) return null;
          return (
            <div key={id} className="flex min-w-0 flex-col gap-2">
              {editando && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-surface px-2 py-1 shadow-xs">
                  <span className="truncate text-xs font-medium text-muted-foreground">{titulos[id]}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    <BotaoDeEdicao
                      rotulo={t("Mover para antes")}
                      desabilitado={i === 0}
                      aoClicar={() => atualizar({ ...pref, ordem: moverGadget(visiveis, id, -1).concat(ocultos) })}
                    >
                      <ArrowLeft className="size-3.5" aria-hidden />
                    </BotaoDeEdicao>
                    <BotaoDeEdicao
                      rotulo={t("Mover para depois")}
                      desabilitado={i === visiveis.length - 1}
                      aoClicar={() => atualizar({ ...pref, ordem: moverGadget(visiveis, id, 1).concat(ocultos) })}
                    >
                      <ArrowRight className="size-3.5" aria-hidden />
                    </BotaoDeEdicao>
                    <BotaoDeEdicao rotulo={t("Ocultar")} aoClicar={() => atualizar(alternarOculto(pref, id))}>
                      <EyeSlash className="size-3.5" aria-hidden />
                    </BotaoDeEdicao>
                  </span>
                </div>
              )}
              <div
                className="hc-gadget min-h-0 flex-1 rounded-xl"
                style={{ "--hc-orden": i } as CSSProperties}
                onMouseMove={seguirCursor}
              >
                <span className="hc-gadget-brillo" aria-hidden />
                {conteudo}
              </div>
            </div>
          );
        })}
      </div>

      {editando && ocultos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">{t("Ocultos")}:</span>
          {ocultos.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => atualizar(alternarOculto(pref, id))}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 font-medium shadow-xs transition-colors hover:bg-surface-elevated"
            >
              <Eye className="size-3.5" aria-hidden />
              {titulos[id]}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function BotaoDeEdicao({
  rotulo,
  desabilitado,
  aoClicar,
  children,
}: {
  rotulo: string;
  desabilitado?: boolean;
  aoClicar: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      disabled={desabilitado}
      onClick={aoClicar}
      className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-text disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}
