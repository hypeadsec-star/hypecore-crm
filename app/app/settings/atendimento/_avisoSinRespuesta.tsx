"use client";

/**
 * HYPECORE 5.0 — la puerta del aviso «un cliente espera respuesta»: encenderlo y
 * elegir el plazo. Guarda al instante, como las demás opciones de esta pantalla.
 * La regla vive en `lib/atendimento/sin-respuesta.ts`.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api/client";
import { MINUTOS_SIN_RESPUESTA, type MinutosSinRespuesta, type OpcionSinRespuesta } from "@/lib/atendimento/sin-respuesta";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";

export function AvisoSinRespuesta({
  inicial,
  idioma,
  podeMudar,
}: {
  inicial: OpcionSinRespuesta;
  idioma: Idioma;
  podeMudar: boolean;
}) {
  const t = (texto: string) => traduzir(texto, idioma);
  const router = useRouter();
  const [valor, setValor] = useState(inicial);
  const [guardando, startTransition] = useTransition();

  function guardar(nuevo: OpcionSinRespuesta) {
    const anterior = valor;
    setValor(nuevo);
    startTransition(async () => {
      try {
        await apiClient.patch("/api/v1/settings/atendimento", { aviso_sin_respuesta: nuevo });
        toast.success(t("Opção salva."));
        router.refresh();
      } catch (err) {
        setValor(anterior);
        toast.error(err instanceof Error ? t(err.message) : t("Não consegui salvar agora."));
      }
    });
  }

  return (
    <Card className="p-6" data-testid="aviso-sin-respuesta">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="aviso_sin_respuesta">{t("Avisar quando um cliente fica sem resposta")}</Label>
          <p className="max-w-2xl text-xs text-muted-foreground">
            {t("Se ninguém, nem a IA, responder no prazo, a equipe recebe um aviso na Central e no celular. O aviso se fecha sozinho quando a resposta sai.")}
          </p>
          {!podeMudar && (
            <p className="text-xs text-muted-foreground">
              {t("Só um administrador da organização pode mudar esta opção.")}
            </p>
          )}
        </div>
        <Switch
          id="aviso_sin_respuesta"
          checked={valor.ligado}
          disabled={guardando || !podeMudar}
          onCheckedChange={(ligado) => guardar({ ...valor, ligado })}
        />
      </div>
      {valor.ligado && (
        <label className="mt-4 flex w-fit flex-col gap-1 text-xs text-muted-foreground">
          {t("Avisar depois de")}
          <select
            className="min-h-9 rounded-md border border-border-strong bg-surface px-3 text-sm text-text"
            value={valor.minutos}
            disabled={guardando || !podeMudar}
            onChange={(e) => guardar({ ...valor, minutos: Number(e.target.value) as MinutosSinRespuesta })}
          >
            {MINUTOS_SIN_RESPUESTA.map((m) => (
              <option key={m} value={m}>
                {t("{n} minutos").replace("{n}", String(m))}
              </option>
            ))}
          </select>
        </label>
      )}
    </Card>
  );
}
