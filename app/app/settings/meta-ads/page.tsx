/**
 * Configurações → Meta Ads. Onde o token de LEITURA da conta de anúncios é
 * conectado.
 *
 * ─── Por que uma tela separada de Configurações › Conversões ────────────────
 *
 * As duas conectam "a Meta", e juntá-las é tentador. São credenciais
 * diferentes, com escopos diferentes na plataforma (uma escreve conversões, a
 * outra lê `ads_read`), guardadas em tabelas diferentes pelas razões no
 * cabeçalho da migration 0214 — e com consequências diferentes quando falham:
 * um token de leitura vencido deixa uma tela vazia; o de conversões vencido faz
 * a empresa parar de reportar vendas sem ninguém perceber.
 *
 * Uma tela só, com dois campos de token que se parecem, é como alguém cola o
 * token errado no campo errado e passa uma semana achando que a integração
 * quebrou.
 *
 * ─── Por que ADMIN CLIENT para ler ──────────────────────────────────────────
 *
 * `ad_insights_connections` tem RLS ligada com ZERO policies e grants revogados
 * de anon/authenticated (0214). Pelo client de sessão esta página mostraria
 * "não conectado" para todo mundo — o gate de papel abaixo é o que autoriza, e a
 * leitura privilegiada acontece no servidor.
 *
 * O token NÃO é lido aqui, nem decifrado: `existeConexaoDeLeitura` responde
 * apenas se a linha existe. A tela nunca mostra o token de volta.
 */
import { redirect } from "next/navigation";

import { CabecalhoDaSubTela } from "@/components/settings/CabecalhoDaSubTela";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ROLE_RANK } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { existeConexaoDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { createAdminClient } from "@/lib/supabase/admin";

import { FormularioDeMetaAds } from "./_form";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Meta Ads"));
export const dynamic = "force-dynamic";

export default async function MetaAdsSettingsPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  // Mesmo gate de `settings/conversoes`: o objeto é uma credencial da conta de
  // anúncios da empresa, ao lado de billing e API tokens na mesma prancheta.
  if (!(user.is_platform_admin && !user.support) && ROLE_RANK[activeOrg.role] < ROLE_RANK.admin) {
    redirect("/403");
  }

  const admin = createAdminClient();
  const conexao = await existeConexaoDeLeitura(admin, activeOrg.orgId, "meta_ads");

  const idioma = user.idioma;
  const t = (texto: string) => traduzir(texto, idioma);

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-6">
      <CabecalhoDaSubTela titulo={t("Meta Ads")} idioma={idioma}>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t(
            "Conecte um token de acesso para o sistema ler o desempenho das suas campanhas e mostrá-lo em Análise › Meta Ads. É uma conexão só de leitura: nada é criado, pausado ou alterado na sua conta de anúncios.",
          )}
        </p>
      </CabecalhoDaSubTela>

      <div className="rounded-md border border-sky-500/40 bg-sky-500/10 p-4 text-sm">
        {/*
          A permissão exata está escrita aqui porque é o erro nº 1 desta
          integração: um token gerado sem `ads_read` conecta, salva, e só falha
          na hora de abrir a tabela — longe daqui, com uma mensagem que parece
          problema de outra coisa.
        */}
        <p>
          {t(
            "Gere o token no Meta for Developers e cole abaixo — ele fica guardado criptografado e nunca é mostrado de volta. O mesmo token lê a pauta paga e o desempenho orgânico (Análise › Redes (orgânico)).",
          )}
        </p>
        <p className="mt-2 font-medium">{t("Permissões necessárias")}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>
            <code>ads_read</code> — {t("pauta paga: campanhas, custo e resultado.")}
          </li>
          <li>
            <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>read_insights</code> —{" "}
            {t("Páginas do Facebook: seguidores, alcance e publicações.")}
          </li>
          <li>
            <code>pages_read_user_content</code> — {t("curtidas e comentários de cada publicação do Facebook.")}
          </li>
          <li>
            <code>instagram_basic</code>, <code>instagram_manage_insights</code> —{" "}
            {t("Instagram Business: seguidores, alcance e publicações.")}
          </li>
        </ul>
        <p className="mt-2">
          {t(
            "Recomendado: um token de “usuário do sistema” do Gerenciador de Negócios, com as contas de anúncios e as Páginas atribuídas a ele, e a validade em “Nunca”. Token de usuário comum expira em cerca de 60 dias e a leitura para sem aviso.",
          )}
        </p>
      </div>

      <FormularioDeMetaAds
        conectada={conexao.conectada}
        contaPadrao={conexao.contaPadrao}
        idioma={idioma}
      />

      {conexao.conectada && (
        <p className="text-sm text-muted-foreground">
          {t(
            "Para trocar apenas a conta padrão, deixe o campo do token em branco — o token guardado é mantido.",
          )}
        </p>
      )}
    </div>
  );
}
