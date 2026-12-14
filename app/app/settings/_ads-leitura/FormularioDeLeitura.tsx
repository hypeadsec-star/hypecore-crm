"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  disconnectAdInsights,
  updateAdInsightsConnection,
} from "@/app/actions/settings/updateAdInsightsConnection";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";
import type { PlataformaConectavel } from "@/lib/plataformas-de-anuncio/conexao-de-leitura";

/**
 * O formulário de conexão de LEITURA para TikTok Ads e LinkedIn Ads.
 *
 * Irmão de `settings/meta-ads/_form.tsx`, com o mesmo comportamento: o token é
 * `type="password"`, nunca volta do servidor (a página só sabe SE existe linha),
 * é limpo no sucesso, e deixá-lo em branco mantém o que está gravado. O que muda
 * entre plataformas — rótulos, exemplos e a ajuda da conta — chega JÁ TRADUZIDO
 * nas props, escrito pela página (servidor) em `t("…")` literais: assim cada
 * frase é uma chave de dicionário que a varredura de cobertura enxerga, em vez
 * de um dicionário paralelo aqui.
 */
const ERRO_EM_PORTUGUES: Record<string, string> = {
  validation_failed: "Confira os campos: algum valor não está no formato esperado.",
  unauthenticated: "Sua sessão expirou. Entre de novo.",
  forbidden_tenant: "Você não está em nenhuma organização ativa.",
  forbidden_role: "Só um administrador da organização pode mudar esta conexão.",
  mfa_required: "Confirme o segundo fator para salvar esta mudança.",
  cifra_indisponivel:
    "Esta instalação está sem a chave mestra de criptografia, e o token não foi gravado. Quem instalou o sistema precisa configurá-la — refazer o cadastro aqui não resolve.",
  erro_ao_gravar: "Não consegui gravar agora. Tente de novo em instantes.",
};

export interface TextosDoFormulario {
  rotuloDoToken: string;
  placeholderDoToken: string;
  ajudaDoTokenNaPrimeiraVez: string;
  rotuloDaConta: string;
  placeholderDaConta: string;
  ajudaDaConta: string;
  /** A conta é obrigatória na primeira conexão (TikTok) ou opcional (LinkedIn). */
  contaObrigatoria: boolean;
  avisoDeDesconexao: string;
}

export function FormularioDeLeituraDeAnuncios({
  plataforma,
  conectada,
  contaPadrao,
  idioma,
  textos,
}: {
  plataforma: Exclude<PlataformaConectavel, "meta_ads">;
  conectada: boolean;
  contaPadrao: string | null;
  idioma: Idioma;
  textos: TextosDoFormulario;
}) {
  const t = (texto: string) => traduzir(texto, idioma);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [token, setToken] = useState("");
  const [conta, setConta] = useState(contaPadrao ?? "");

  // Primeira conexão: o token é obrigatório (coluna NOT NULL) e, no TikTok, o id
  // do anunciante também. Barrar aqui explica antes do clique.
  const contaOk = !textos.contaObrigatoria || conta.trim().length > 0;
  const podeSalvar = (conectada || token.trim().length >= 20) && contaOk;

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    startTransition(async () => {
      const resultado = await updateAdInsightsConnection({
        platform: plataforma,
        access_token: token.trim() || undefined,
        default_account_id: conta.trim() || null,
      });

      if (resultado.ok) {
        setToken("");
        toast.success(t("Conexão salva."));
        router.refresh();
        return;
      }
      toast.error(t(ERRO_EM_PORTUGUES[resultado.error] ?? "Não consegui salvar agora."));
    });
  }

  function desconectar() {
    startTransition(async () => {
      const resultado = await disconnectAdInsights(plataforma);
      if (resultado.ok) {
        setToken("");
        setConta("");
        toast.success(t("Conta desconectada."));
        router.refresh();
        return;
      }
      toast.error(t(ERRO_EM_PORTUGUES[resultado.error] ?? "Não consegui desconectar agora."));
    });
  }

  return (
    <Card className="p-6">
      <form onSubmit={salvar} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="access_token">{textos.rotuloDoToken}</Label>
          <Input
            id="access_token"
            type="password"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={conectada ? t("Guardado — preencha só para trocar") : textos.placeholderDoToken}
          />
          <p className="text-xs text-muted-foreground">
            {conectada
              ? t(
                  "Já existe um token guardado. Deixe em branco para mantê-lo, ou cole um novo para substituir.",
                )
              : textos.ajudaDoTokenNaPrimeiraVez}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="default_account_id">{textos.rotuloDaConta}</Label>
          <Input
            id="default_account_id"
            value={conta}
            onChange={(e) => setConta(e.target.value)}
            placeholder={textos.placeholderDaConta}
          />
          <p className="text-xs text-muted-foreground">{textos.ajudaDaConta}</p>
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isPending || !podeSalvar}>
            {isPending ? t("Salvando…") : t("Salvar")}
          </Button>

          {conectada && (
            <Button type="button" variant="outline" disabled={isPending} onClick={desconectar}>
              {t("Desconectar")}
            </Button>
          )}

          {!podeSalvar && (
            <span className="text-sm text-muted-foreground">
              {!conectada && token.trim().length < 20
                ? t("Cole o token para poder salvar.")
                : t("Informe o id da conta para poder salvar.")}
            </span>
          )}
        </div>

        {conectada && <p className="text-xs text-muted-foreground">{textos.avisoDeDesconexao}</p>}
      </form>
    </Card>
  );
}
