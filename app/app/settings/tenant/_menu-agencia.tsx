"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { atualizarMenuDeAgencia } from "@/app/actions/settings/atualizarInterfaceDaEmpresa";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/hooks/i18n/useT";
import { irAoDesafioDeMfa } from "@/lib/auth/ir-ao-desafio-de-mfa";
import { lerInterface } from "@/lib/navigation/interface";

/**
 * HYPECORE — liga o menu de agência (sete lugares, o resto em "Mais").
 * Mesmo desenho do cartão do Inbox: manda SÓ a chave, o servidor troca dentro
 * do que está gravado. É apresentação: não muda permissão nenhuma.
 */
export function MenuDeAgenciaForm({ initial }: { initial: unknown }) {
  const t = useT();
  const [ligado, setLigado] = useState(() => lerInterface(initial).settings.menu === "agencia");
  const [isPending, startTransition] = useTransition();

  function salvar() {
    startTransition(async () => {
      const resultado = await atualizarMenuDeAgencia(ligado);
      if (resultado.ok) {
        toast.success(t("Menu salvo. Recarregue a página para ver."));
        return;
      }
      if (resultado.error === "mfa_required") return irAoDesafioDeMfa();
      toast.error(t("Não foi possível salvar o menu."));
    });
  }

  return (
    <Card className="space-y-3 p-4">
      <h2 className="text-sm font-medium">{t("Menu de agência")}</h2>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={ligado}
          onChange={(e) => setLigado(e.target.checked)}
          className="mt-1"
        />
        <span>
          {t("Mostrar o menu em sete lugares")}
          <span className="block text-xs text-muted-foreground">
            {t(
              "Início, Chats, Funil, Agenda, Clientes, Campanhas e Assistente IA, na ordem em que uma agência trabalha um lead. As demais telas ficam em Mais. Não muda permissões.",
            )}
          </span>
        </span>
      </label>
      <Button type="button" size="sm" disabled={isPending} onClick={salvar}>
        {t("Salvar menu")}
      </Button>
    </Card>
  );
}
