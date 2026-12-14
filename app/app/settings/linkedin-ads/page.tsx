/**
 * Configurações → LinkedIn Ads. Onde o token de LEITURA da conta de anúncios do
 * LinkedIn é conectado.
 *
 * Irmã de `settings/meta-ads/page.tsx` e com as mesmas decisões: gate `admin`,
 * leitura pelo ADMIN client (RLS sem policies) e o token NUNCA lido aqui.
 *
 * O que é próprio do LinkedIn, e está escrito na tela: o token OAuth vence em 60
 * dias e, para a maioria dos apps, não há como renová-lo sem refazer a
 * autorização — é a causa mais comum de a tabela "parar sem aviso".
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

export const generateMetadata = () => tituloDaTela((t) => t("LinkedIn Ads"));
export const dynamic = "force-dynamic";

export default async function LinkedInAdsSettingsPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  if (!(user.is_platform_admin && !user.support) && ROLE_RANK[activeOrg.role] < ROLE_RANK.admin) {
    redirect("/403");
  }

  const admin = createAdminClient();
  const conexao = await existeConexaoDeLeitura(admin, activeOrg.orgId, "linkedin_ads");

  const idioma = user.idioma;
  const t = (texto: string) => traduzir(texto, idioma);

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-6">
      <CabecalhoDaSubTela titulo={t("LinkedIn Ads")} idioma={idioma}>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t(
            "Conecte um token de acesso para o sistema ler o desempenho das suas campanhas do LinkedIn e mostrá-lo em Análise › LinkedIn Ads. É uma conexão só de leitura: nada é criado, pausado ou alterado na sua conta de anúncios.",
          )}
        </p>
      </CabecalhoDaSubTela>

      <div className="rounded-md border border-sky-500/40 bg-sky-500/10 p-4 text-sm">
        <p>
          {t(
            "Gere o token OAuth no LinkedIn Developers (produto Advertising API) e cole abaixo — ele fica guardado criptografado e nunca é mostrado de volta.",
          )}
        </p>
        <p className="mt-2 font-medium">{t("Permissões necessárias")}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>
            <code>r_ads</code> — {t("listar as contas de anúncios e as campanhas.")}
          </li>
          <li>
            <code>r_ads_reporting</code> — {t("ler custo, impressões, cliques e resultados.")}
          </li>
        </ul>
        <p className="mt-2">
          {t(
            "Atenção: o token do LinkedIn expira em 60 dias. Quando a tela de LinkedIn Ads avisar que o token foi recusado, gere outro e cole aqui.",
          )}
        </p>
      </div>

      <FormularioDeLeituraDeAnuncios
        plataforma="linkedin_ads"
        conectada={conexao.conectada}
        contaPadrao={conexao.contaPadrao}
        idioma={idioma}
        textos={{
          rotuloDoToken: t("Token de acesso"),
          placeholderDoToken: "AQ…",
          ajudaDoTokenNaPrimeiraVez: t("Precisa das permissões listadas acima."),
          rotuloDaConta: t("Conta padrão (opcional)"),
          placeholderDaConta: "512345678",
          ajudaDaConta: t(
            "O número da conta no Campaign Manager (com ou sem urn:li:sponsoredAccount:). Em branco, a tela abre a primeira conta ativa que o token alcançar.",
          ),
          contaObrigatoria: false,
          avisoDeDesconexao: t(
            "Desconectar apaga o token guardado. A tela de LinkedIn Ads volta a pedir uma conexão, e nenhum dado histórico é perdido — nada é armazenado aqui.",
          ),
        }}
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
