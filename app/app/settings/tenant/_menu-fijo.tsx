"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { atualizarMenuFijo } from "@/app/actions/settings/atualizarInterfaceDaEmpresa";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/hooks/i18n/useT";
import { irAoDesafioDeMfa } from "@/lib/auth/ir-ao-desafio-de-mfa";
import { lerInterface } from "@/lib/navigation/interface";

/**
 * HYPECORE 5.0 — menú fijo por empresa: quien administra elige las áreas en «Interfaz»
 * y aquí decide que nadie las reordene ni las oculte. Pensado para clientes de la
 * agencia: ven siempre lo mismo. Es presentación: no cambia permisos.
 */
export function MenuFijoForm({ initial }: { initial: unknown }) {
  const t = useT();
  const [ligado, setLigado] = useState(() => lerInterface(initial).settings.menuFijo === true);
  const [isPending, startTransition] = useTransition();

  function salvar() {
    startTransition(async () => {
      const resultado = await atualizarMenuFijo(ligado);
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
      <h2 className="text-sm font-medium">{t("Menu fixo")}</h2>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={ligado}
          onChange={(e) => setLigado(e.target.checked)}
          className="mt-1"
        />
        <span>
          {t("Todos veem o mesmo menu")}
          <span className="block text-xs text-muted-foreground">
            {t(
              "As áreas são as que você escolheu para esta empresa. Ninguém da equipe pode ocultar, fixar ou reordenar o menu. Não muda permissões.",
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
