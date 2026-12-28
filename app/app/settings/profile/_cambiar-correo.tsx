"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { solicitarCambioDeCorreo } from "@/app/actions/auth/solicitarCambioDeCorreo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/hooks/i18n/useT";
import { irAoDesafioDeMfa } from "@/lib/auth/ir-ao-desafio-de-mfa";

const MENSAJE: Record<string, string> = {
  validation_error: "Confira o e-mail e a senha.",
  mismo_correo: "Esse já é o seu e-mail de acesso.",
  rate_limited: "Muitas tentativas. Espere um pouco e tente de novo.",
  smtp_not_configured: "O sistema ainda não tem envio de e-mail configurado. Peça a quem administra a instalação.",
  contrasena_incorrecta: "A senha atual não confere.",
  correo_en_uso: "Esse e-mail já é usado por outra conta.",
};

/**
 * HYPECORE 5.0 — el correo de acceso y su cambio. No es un `<form>` propio: vive
 * dentro del formulario del perfil, y un form dentro de otro no es HTML válido.
 */
export function CambiarCorreo({ email }: { email: string }) {
  const t = useT();
  const [abierto, setAbierto] = useState(false);
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [enviadoA, setEnviadoA] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  function enviar() {
    startTransition(async () => {
      const r = await solicitarCambioDeCorreo({ correo, contrasena });
      setContrasena("");
      if (r.ok) {
        setEnviadoA(correo.trim());
        setAbierto(false);
        return;
      }
      if (r.error === "mfa_required") return irAoDesafioDeMfa();
      toast.error(t(MENSAJE[r.error] ?? "Não consegui pedir a troca agora. Tente de novo."));
    });
  }

  const alPresionarEnter = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!pendiente && correo && contrasena) enviar();
  };

  return (
    <div className="space-y-2" data-testid="cambiar-correo">
      <Label htmlFor="email">{t("Email")}</Label>
      <div className="flex gap-2">
        <Input id="email" value={email} disabled className="min-w-0" />
        <Button type="button" variant="outline" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
          {abierto ? t("Cancelar") : t("Trocar e-mail")}
        </Button>
      </div>
      {enviadoA && (
        <p role="status" className="rounded-md bg-info-bg p-3 text-sm text-info-fg">
          {t("Enviamos um link para {email}. O e-mail só muda quando você abrir o link; pode chegar outro ao e-mail atual, e é preciso abrir os dois.").replace("{email}", enviadoA)}
        </p>
      )}
      {abierto && (
        <div className="space-y-3 rounded-md border border-border p-3">
          <div className="space-y-1">
            <Label htmlFor="correo_nuevo">{t("E-mail novo")}</Label>
            <Input id="correo_nuevo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} onKeyDown={alPresionarEnter} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="contrasena_actual">{t("Senha atual")}</Label>
            <Input id="contrasena_actual" type="password" autoComplete="current-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} onKeyDown={alPresionarEnter} />
          </div>
          <Button type="button" disabled={pendiente || !correo || !contrasena} onClick={enviar}>
            {pendiente ? t("Enviando…") : t("Enviar link de confirmação")}
          </Button>
        </div>
      )}
    </div>
  );
}
