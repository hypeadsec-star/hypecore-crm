/**
 * Configurações → TikTok Ads. Onde o token de LEITURA da conta de anúncios do
 * TikTok é conectado.
 *
 * Irmã de `settings/meta-ads/page.tsx` e com as mesmas decisões: gate `admin`
 * (o token expõe orçamento e performance da conta inteira), leitura pelo ADMIN
 * client porque `ad_insights_connections` tem RLS ligada sem policies, e o token
 * NUNCA é lido aqui — `existeConexaoDeLeitura` responde só se a linha existe.
 */
import { redirect } from "next/navigation";

import { CabecalhoDaSubTela } from "@/components/settings/CabecalhoDaSubTela";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ROLE_RANK } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";
import { existeConexaoDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { createAdminClient } from "@/lib/supabase/admin";

import { FormularioDeLeituraDeAnuncios } from "../_ads-leitura/FormularioDeLeitura";

export const generateMetadata = () => tituloDaTela((t) => t("TikTok Ads"));
export const dynamic = "force-dynamic";

export default async function TikTokAdsSettingsPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  if (!(user.is_platform_admin && !user.support) && ROLE_RANK[activeOrg.role] < ROLE_RANK.admin) {
    redirect("/403");
  }

  const admin = createAdminClient();
  const conexao = await existeConexaoDeLeitura(admin, activeOrg.orgId, "tiktok_ads");

  const idioma = user.idioma;
  const t = (texto: string) => traduzir(texto, idioma);

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-6">
      <CabecalhoDaSubTela titulo={t("TikTok Ads")} idioma={idioma}>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t(
            "Conecte um token de acesso para o sistema ler o desempenho das suas campanhas do TikTok e mostrá-lo em Análise › TikTok Ads. É uma conexão só de leitura: nada é criado, pausado ou alterado na sua conta de anúncios.",
          )}
        </p>
      </CabecalhoDaSubTela>

      <div className="rounded-md border border-sky-500/40 bg-sky-500/10 p-4 text-sm">
        <p>
          {t(
            "Crie um app no TikTok for Business (Marketing API), autorize a sua conta de anúncios com a permissão de relatórios e cole abaixo o token de acesso de longa duração. Ele fica guardado criptografado e nunca é mostrado de volta.",
          )}
        </p>
        <p className="mt-2 font-medium">{t("O que você precisa")}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>{t("O token de acesso do anunciante (Access Token).")}</li>
          <li>
            {t(
              "O id de cada conta de anúncios (advertiser_id), que aparece no TikTok Ads Manager. O sistema não consegue listar as contas sozinho: você informa quais ler.",
            )}
          </li>
        </ul>
      </div>

      <FormularioDeLeituraDeAnuncios
        plataforma="tiktok_ads"
        conectada={conexao.conectada}
        contaPadrao={conexao.contaPadrao}
        idioma={idioma}
        textos={{
          rotuloDoToken: t("Token de acesso"),
          placeholderDoToken: "act.…",
          ajudaDoTokenNaPrimeiraVez: t("O Access Token do TikTok Marketing API, com permissão de relatórios."),
          rotuloDaConta: t("ID(s) do anunciante"),
          placeholderDaConta: "7123456789012345678, 7123456789012345679",
          ajudaDaConta: t(
            "Só números. Para mais de uma conta, separe com vírgula; a primeira abre por padrão na tela de TikTok Ads.",
          ),
          contaObrigatoria: true,
          avisoDeDesconexao: t(
            "Desconectar apaga o token guardado. A tela de TikTok Ads volta a pedir uma conexão, e nenhum dado histórico é perdido — nada é armazenado aqui.",
          ),
        }}
      />

      {conexao.conectada && (
        <p className="text-sm text-muted-foreground">
          {t(
            "Para trocar apenas os ids das contas, deixe o campo do token em branco — o token guardado é mantido.",
          )}
        </p>
      )}
    </div>
  );
}
