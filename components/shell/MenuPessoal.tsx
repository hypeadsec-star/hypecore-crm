"use client";

/**
 * HYPECORE 0.4.7 — o menu pessoal da barra lateral.
 *
 * `AtalhosDoMenu`: a seção "Meus atalhos" no topo, com o que a pessoa fixou.
 * `EditorDoMenu`: o modo "Personalizar menu" — cada item ganha fixar, subir,
 * descer e ocultar; embaixo, "Adicionar atalho" oferece qualquer tela que a
 * pessoa já alcança. Nada aqui decide acesso: a lista de entrada já vem filtrada
 * (ver `lib/navigation/menu-pessoal.ts`).
 */
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { salvarMenuPessoal } from "@/app/actions/shell/salvarMenuPessoal";
import { useT } from "@/hooks/i18n/useT";
import {
  aplicarMenuPessoal,
  fundirOrdem,
  MAX_ATALHOS,
  MENU_PESSOAL_VAZIO,
  moverNaOrdem,
  type MenuPessoal,
} from "@/lib/navigation/menu-pessoal";
import type { NavDestination } from "@/lib/navigation/registry";
import { ArrowDown, ArrowUp, Eye, EyeSlash, PushPin, PushPinSlash } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

type Grupo = { group: { id: string; label: string }; items: NavDestination[] };

export function AtalhosDoMenu({
  atalhos,
  pathname,
  collapsed,
  hrefDe,
  onNavigate,
}: {
  atalhos: NavDestination[];
  pathname: string;
  collapsed: boolean;
  hrefDe: (href: string) => string;
  onNavigate?: () => void;
}) {
  const t = useT();
  if (atalhos.length === 0) return null;
  return (
    <div className="space-y-1 nav-grupo nav-grupo-atalhos" data-testid="menu-atalhos">
      {collapsed ? (
        <div aria-hidden className="mx-2 border-t first:hidden" />
      ) : (
        <h2 className="px-3 py-1 text-xs font-medium text-muted-foreground">{t("Meus atalhos")}</h2>
      )}
      <ul className="space-y-1" aria-label={t("Meus atalhos")}>
        {atalhos.map((item) => {
          const ativo = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={hrefDe(item.href)}
                prefetch={false}
                title={collapsed ? t(item.label) : undefined}
                aria-current={ativo ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "relative flex items-center gap-3 rounded-md px-3 py-1 text-sm transition-colors",
                  ativo
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  collapsed && "justify-center px-2",
                )}
              >
                <Icon size={18} weight={ativo ? "fill" : "regular"} aria-hidden />
                {!collapsed && <span className="truncate">{t(item.label)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BotaoMini({
  rotulo,
  onClick,
  disabled,
  children,
}: {
  rotulo: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      disabled={disabled}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent/50 hover:text-foreground disabled:opacity-30"
    >
      {children}
    </button>
  );
}

export function EditorDoMenu({
  grupos,
  alcancaveis,
  inicial,
  aoTerminar,
}: {
  grupos: Grupo[];
  alcancaveis: NavDestination[];
  inicial: MenuPessoal;
  aoTerminar: (menu: MenuPessoal | null) => void;
}) {
  const t = useT();
  const [menu, setMenu] = useState<MenuPessoal>(inicial);
  const [gravando, setGravando] = useState(false);
  // No editor os ocultos aparecem (apagados), para poder mostrá-los de volta.
  const vista = aplicarMenuPessoal(grupos, alcancaveis, { ...menu, ocultos: [] });
  const ocultos = new Set(menu.ocultos);
  const fixados = new Set(menu.atalhos);
  const disponiveis = alcancaveis.filter((d) => !fixados.has(d.href));

  const fixar = (href: string) =>
    setMenu((m) =>
      m.atalhos.includes(href)
        ? { ...m, atalhos: m.atalhos.filter((h) => h !== href) }
        : m.atalhos.length >= MAX_ATALHOS
          ? m
          : { ...m, atalhos: [...m.atalhos, href], ocultos: m.ocultos.filter((h) => h !== href) },
    );
  const alternarOculto = (href: string) =>
    setMenu((m) => ({
      ...m,
      ocultos: m.ocultos.includes(href) ? m.ocultos.filter((h) => h !== href) : [...m.ocultos, href],
    }));
  const moverNoGrupo = (doGrupo: string[], href: string, passo: -1 | 1) =>
    setMenu((m) => ({ ...m, ordem: fundirOrdem(m.ordem, moverNaOrdem(doGrupo, href, passo)) }));
  const moverAtalho = (href: string, passo: -1 | 1) =>
    setMenu((m) => ({ ...m, atalhos: moverNaOrdem(m.atalhos, href, passo) }));

  async function gravar(proximo: MenuPessoal) {
    setGravando(true);
    const r = await salvarMenuPessoal(proximo);
    setGravando(false);
    if (!r.ok) {
      toast.error(t("Não consegui salvar o seu menu agora."));
      return;
    }
    toast.success(t("Menu salvo."));
    aoTerminar(r.menu);
  }

  return (
    <div className="flex-1 space-y-3 overflow-y-auto px-2 py-1" data-testid="editor-do-menu">
      <p className="px-1 text-xs text-muted-foreground">
        {t("Fixe atalhos, mude a ordem e oculte o que você não usa. Só muda o seu menu.")}
      </p>

      <div className="space-y-1">
        <h2 className="px-1 text-xs font-medium text-muted-foreground">
          {t("Meus atalhos")} ({vista.atalhos.length}/{MAX_ATALHOS})
        </h2>
        {vista.atalhos.length === 0 && (
          <p className="px-1 text-xs text-text-subtle">{t("Toque no alfinete de um item para fixá-lo aqui.")}</p>
        )}
        <ul className="space-y-0.5">
          {vista.atalhos.map((item, i) => (
            <li key={item.href} className="flex items-center gap-1 rounded-md bg-accent/20 px-2 py-0.5 text-sm">
              <item.icon size={16} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>
              <BotaoMini rotulo={t("Subir")} disabled={i === 0} onClick={() => moverAtalho(item.href, -1)}>
                <ArrowUp size={14} />
              </BotaoMini>
              <BotaoMini
                rotulo={t("Descer")}
                disabled={i === vista.atalhos.length - 1}
                onClick={() => moverAtalho(item.href, 1)}
              >
                <ArrowDown size={14} />
              </BotaoMini>
              <BotaoMini rotulo={t("Desafixar")} onClick={() => fixar(item.href)}>
                <PushPinSlash size={14} />
              </BotaoMini>
            </li>
          ))}
        </ul>
        {disponiveis.length > 0 && vista.atalhos.length < MAX_ATALHOS && (
          <select
            aria-label={t("Adicionar atalho")}
            className="mt-1 w-full rounded-md border border-input bg-transparent px-2 py-1 text-xs"
            value=""
            onChange={(e) => e.target.value && fixar(e.target.value)}
          >
            <option value="">{t("+ Adicionar atalho…")}</option>
            {disponiveis.map((d) => (
              <option key={d.href} value={d.href}>
                {t(d.label)}
              </option>
            ))}
          </select>
        )}
      </div>

      {vista.grupos.map(({ group, items }) => {
        const doGrupo = items.map((d) => d.href);
        if (items.length === 0) return null;
        return (
          <div key={group.id} className="space-y-0.5">
            <h2 className="px-1 text-xs font-medium text-muted-foreground">{t(group.label)}</h2>
            <ul className="space-y-0.5">
              {items.map((item, i) => {
                const oculto = ocultos.has(item.href);
                return (
                  <li
                    key={item.href}
                    className={cn("flex items-center gap-1 rounded-md px-2 py-0.5 text-sm", oculto && "opacity-40")}
                  >
                    <item.icon size={16} aria-hidden />
                    <span className={cn("min-w-0 flex-1 truncate", oculto && "line-through")}>{t(item.label)}</span>
                    <BotaoMini rotulo={t("Subir")} disabled={i === 0} onClick={() => moverNoGrupo(doGrupo, item.href, -1)}>
                      <ArrowUp size={14} />
                    </BotaoMini>
                    <BotaoMini
                      rotulo={t("Descer")}
                      disabled={i === items.length - 1}
                      onClick={() => moverNoGrupo(doGrupo, item.href, 1)}
                    >
                      <ArrowDown size={14} />
                    </BotaoMini>
                    <BotaoMini
                      rotulo={t("Fixar nos atalhos")}
                      disabled={menu.atalhos.length >= MAX_ATALHOS}
                      onClick={() => fixar(item.href)}
                    >
                      <PushPin size={14} />
                    </BotaoMini>
                    <BotaoMini rotulo={oculto ? t("Mostrar") : t("Ocultar")} onClick={() => alternarOculto(item.href)}>
                      {oculto ? <Eye size={14} /> : <EyeSlash size={14} />}
                    </BotaoMini>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <div className="sticky bottom-0 flex flex-wrap gap-2 bg-surface py-2">
        <button
          type="button"
          disabled={gravando}
          onClick={() => void gravar(menu)}
          className="flex-1 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {t("Pronto")}
        </button>
        <button
          type="button"
          disabled={gravando}
          onClick={() => aoTerminar(null)}
          className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent/40"
        >
          {t("Cancelar")}
        </button>
        <button
          type="button"
          disabled={gravando}
          onClick={() => void gravar(MENU_PESSOAL_VAZIO)}
          className="w-full rounded-md px-3 py-1 text-xs text-muted-foreground underline-offset-2 hover:underline"
        >
          {t("Voltar ao menu padrão")}
        </button>
      </div>
    </div>
  );
}
