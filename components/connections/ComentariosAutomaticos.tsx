"use client";

/**
 * HYPECORE 0.4.6 — Comentarios automáticos (estilo ManyChat), dentro de
 * Conexiones › Redes sociales.
 *
 * Quem comenta uma palavra-chave numa publicação recebe um DM privado (Instagram
 * e Facebook) e, se a regra quiser, uma resposta pública que alterna entre até 5
 * frases. O DM abre a conversa no Inbox, onde a Sofía (ou uma pessoa) continua.
 * A regra nasce DESLIGADA: quem administra revisa e liga.
 */
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import type { AutomacaoDeComentario } from "@/lib/channels/social/comentarios";

type Conta = { id: string; platform: string; username: string };
type Estado = { configured: boolean; accounts: Conta[]; automations: AutomacaoDeComentario[] };

const REDE: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };

type Rascunho = {
  id: string | null;
  nome: string;
  contaId: string;
  publicacaoId: string;
  palavras: string;
  modo: "contains" | "word" | "exact";
  excluir: string;
  mensagemDm: string;
  respostas: string;
  botaoTitulo: string;
  botaoUrl: string;
  ativa: boolean;
};

const VAZIO: Rascunho = {
  id: null,
  nome: "",
  contaId: "",
  publicacaoId: "",
  palavras: "",
  modo: "word",
  excluir: "",
  mensagemDm: "",
  respostas: "",
  botaoTitulo: "",
  botaoUrl: "",
  ativa: false,
};

function lista(texto: string, separador: RegExp): string[] {
  return texto
    .split(separador)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ComentariosAutomaticos() {
  const t = useT();
  const query = useQuery({
    queryKey: ["social-comentarios"],
    queryFn: async () => (await apiClient.get<{ data: Estado }>("/api/v1/channels/social/comentarios")).data,
  });
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [ocupado, setOcupado] = useState(false);
  // Defensivo: uma resposta fora do formato (proxy, versão antiga) não derruba a tela de Redes.
  const estado = query.data
    ? {
        configured: query.data.configured === true,
        accounts: Array.isArray(query.data.accounts) ? query.data.accounts : [],
        automations: Array.isArray(query.data.automations) ? query.data.automations : [],
      }
    : undefined;

  if (query.isLoading) return null;
  if (query.isError)
    return (
      <Card className="p-4 text-sm text-muted-foreground">
        {t("Não consegui ler as regras de comentários agora. Tente atualizar em instantes.")}
      </Card>
    );
  if (!estado?.configured || estado.accounts.length === 0) return null;

  const contaDoRascunho = estado.accounts.find((c) => c.id === rascunho?.contaId);
  const comDm = contaDoRascunho ? contaDoRascunho.platform !== "tiktok" : true;

  async function enviar(corpo: unknown, sucesso: string) {
    setOcupado(true);
    try {
      await apiClient.post("/api/v1/channels/social/comentarios", corpo);
      toast.success(sucesso);
      await query.refetch();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Não foi possível salvar a regra."));
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function salvar() {
    if (!rascunho || !contaDoRascunho) return;
    const botao =
      rascunho.botaoTitulo.trim() && rascunho.botaoUrl.trim()
        ? { titulo: rascunho.botaoTitulo.trim(), url: rascunho.botaoUrl.trim() }
        : null;
    const regra = {
      nome: rascunho.nome.trim() || lista(rascunho.palavras, /[,\n]/)[0] || "Regla",
      conta_id: rascunho.contaId,
      rede: contaDoRascunho.platform,
      publicacao_id: rascunho.publicacaoId.trim() || null,
      palavras: lista(rascunho.palavras, /[,\n]/),
      modo: rascunho.modo,
      excluir: lista(rascunho.excluir, /[,\n]/),
      mensagem_dm: comDm ? rascunho.mensagemDm.trim() || null : null,
      respostas_publicas: lista(rascunho.respostas, /\n/).slice(0, 5),
      botao: comDm ? botao : null,
      ativa: rascunho.ativa,
    };
    const ok = await enviar(
      rascunho.id ? { action: "update", id: rascunho.id, regra } : { action: "create", regra },
      rascunho.id ? t("Regra atualizada.") : t("Regra criada."),
    );
    if (ok) setRascunho(null);
  }

  function editar(a: AutomacaoDeComentario) {
    setRascunho({
      id: a.id,
      nome: a.nome,
      contaId: a.contaId ?? "",
      publicacaoId: a.publicacaoId ?? "",
      palavras: a.palavras.join(", "),
      modo: a.modo,
      excluir: "",
      mensagemDm: a.mensagemDm ?? "",
      respostas: a.respostasPublicas.join("\n"),
      botaoTitulo: "",
      botaoUrl: "",
      ativa: a.ativa,
    });
  }

  const campo = (k: keyof Rascunho) => ({
    value: String(rascunho?.[k] ?? ""),
    onChange: (e: { target: { value: string } }) =>
      setRascunho((r) => (r ? { ...r, [k]: e.target.value } : r)),
  });

  return (
    <Card className="space-y-4 p-4" data-testid="comentarios-automaticos">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-semibold">{t("Comentários automáticos")}</h3>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {t(
              "Quem comentar uma palavra-chave numa publicação recebe uma mensagem privada e, se você quiser, uma resposta pública. A conversa abre no Inbox, onde o agente ou a equipe continua.",
            )}
          </p>
        </div>
        {!rascunho && (
          <Button onClick={() => setRascunho({ ...VAZIO, contaId: estado.accounts[0]?.id ?? "" })}>
            {t("Nova regra")}
          </Button>
        )}
      </div>

      {rascunho && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cm-conta">{t("Conta")}</Label>
              <select
                id="cm-conta"
                className="flex min-h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm lg:min-h-9"
                value={rascunho.contaId}
                disabled={!!rascunho.id}
                onChange={(e) => setRascunho({ ...rascunho, contaId: e.target.value })}
              >
                {estado.accounts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {REDE[c.platform] ?? c.platform} · {c.username}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cm-nome">{t("Nome da regra")}</Label>
              <Input id="cm-nome" placeholder={t("Ex.: Preços")} {...campo("nome")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cm-palavras">{t("Palavras-chave (separadas por vírgula)")}</Label>
              <Input id="cm-palavras" placeholder={t("Ex.: info, preço, quero")} {...campo("palavras")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cm-modo">{t("Como comparar")}</Label>
              <select
                id="cm-modo"
                className="flex min-h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm lg:min-h-9"
                value={rascunho.modo}
                onChange={(e) => setRascunho({ ...rascunho, modo: e.target.value as Rascunho["modo"] })}
              >
                <option value="word">{t("Palavra inteira, tolerando erros de digitação")}</option>
                <option value="contains">{t("Contém o texto")}</option>
                <option value="exact">{t("Comentário exatamente igual")}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cm-post">{t("Publicação (opcional)")}</Label>
              <Input
                id="cm-post"
                placeholder={t("Vazio = todas as publicações, inclusive as novas")}
                {...campo("publicacaoId")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cm-excluir">{t("Não disparar se tiver (opcional)")}</Label>
              <Input id="cm-excluir" placeholder={t("Ex.: grátis, sorteio")} {...campo("excluir")} />
            </div>
          </div>

          {comDm && (
            <div className="space-y-1.5">
              <Label htmlFor="cm-dm">{t("Mensagem privada (DM)")}</Label>
              <Textarea
                id="cm-dm"
                rows={3}
                placeholder={t("Ex.: Oi {{first_name}}! Te mando aqui os detalhes 👇")}
                {...campo("mensagemDm")}
              />
              <p className="text-xs text-muted-foreground">
                {t("Use {{first_name}} para o primeiro nome de quem comentou.")}
              </p>
            </div>
          )}
          {comDm && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cm-bt">{t("Botão no DM (opcional)")}</Label>
                <Input id="cm-bt" placeholder={t("Ex.: Ver planos")} maxLength={20} {...campo("botaoTitulo")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cm-url">{t("Link do botão")}</Label>
                <Input id="cm-url" placeholder="https://" {...campo("botaoUrl")} />
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="cm-resp">{t("Respostas públicas (uma por linha, até 5; alternam)")}</Label>
            <Textarea
              id="cm-resp"
              rows={3}
              placeholder={t("Ex.: Te escrevi por mensagem 😉")}
              {...campo("respostas")}
            />
            <p className="text-xs text-muted-foreground">
              {t("Várias frases evitam que a conta pareça um robô repetindo a mesma resposta.")}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={rascunho.ativa}
                onCheckedChange={(v) => setRascunho({ ...rascunho, ativa: v })}
              />
              {rascunho.ativa ? t("Ligada ao salvar") : t("Salvar desligada (para revisar antes)")}
            </label>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setRascunho(null)} disabled={ocupado}>
                {t("Cancelar")}
              </Button>
              <Button onClick={() => void salvar()} disabled={ocupado || !rascunho.palavras.trim()}>
                {t("Salvar regra")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {estado.automations.length === 0 && !rascunho && (
        <p className="text-sm text-muted-foreground">
          {t("Nenhuma regra ainda. Crie a primeira com a palavra que você pede nos seus posts.")}
        </p>
      )}
      <div className="space-y-2">
        {estado.automations.map((a) => {
          const conta = estado.accounts.find((c) => c.id === a.contaId);
          return (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
              <div className="min-w-0 space-y-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {a.nome || a.palavras.join(", ")}
                  <Badge variant={a.ativa ? "default" : "secondary"}>{a.ativa ? t("Ligada") : t("Desligada")}</Badge>
                </p>
                <p className="text-xs text-muted-foreground">
                  {conta ? `${REDE[conta.platform] ?? conta.platform} · ${conta.username}` : (a.rede ?? "")}
                  {" · "}
                  {a.palavras.join(", ")}
                  {" · "}
                  {a.publicacaoId ? t("uma publicação") : t("todas as publicações")}
                </p>
                {a.disparos !== null && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {t("Disparos")}: {a.disparos} · {t("DMs enviados")}: {a.dmsEnviados ?? 0}
                    {a.dmsFalharam ? ` · ${t("falharam")}: ${a.dmsFalharam}` : ""}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  aria-label={t("Ligar ou desligar a regra")}
                  checked={a.ativa}
                  disabled={ocupado}
                  onCheckedChange={(v) =>
                    void enviar({ action: "toggle", id: a.id, ativa: v }, v ? t("Regra ligada.") : t("Regra desligada."))
                  }
                />
                <Button variant="outline" size="sm" disabled={ocupado} onClick={() => editar(a)}>
                  {t("Editar")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={ocupado}
                  onClick={() => {
                    if (window.confirm(t("Apagar esta regra? Os comentários deixam de ser respondidos por ela.")))
                      void enviar({ action: "delete", id: a.id }, t("Regra apagada."));
                  }}
                >
                  {t("Apagar")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
