/**
 * Análise → LinkedIn Ads. O que a mídia paga do LinkedIn está entregando, ao lado do
 * resto da análise.
 *
 * Irmã de `ads/meta/page.tsx` e com as mesmas decisões: piso `manager` (orçamento
 * e custo por resultado são da empresa inteira, sem recorte por pessoa) e o
 * token NUNCA passa por aqui — a página só pergunta SE existe conexão
 * (`existeConexaoDeLeitura`, que não decifra nada), porque a única forma de
 * garantir que um segredo não chega ao browser é ele não entrar no componente
 * que renderiza HTML.
 */
import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ROLE_RANK } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";
import { existeConexaoDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { createAdminClient } from "@/lib/supabase/admin";

import { PainelDeLeituraClient } from "../_components/PainelDeLeituraClient";
import { AbasDeAnuncios } from "@/app/app/ads/_components/AbasDeAnuncios";

export const generateMetadata = () => tituloDaTela((t) => t("LinkedIn Ads"));
export const dynamic = "force-dynamic";

export default async function LinkedInAdsPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  if (!(user.is_platform_admin && !user.support) && ROLE_RANK[activeOrg.role] < ROLE_RANK.manager) {
    redirect("/403");
  }

  const admin = createAdminClient();
  const conexao = await existeConexaoDeLeitura(admin, activeOrg.orgId, "linkedin_ads");

  const idioma = user.idioma;
  const t = (texto: string) => traduzir(texto, idioma);
  // Quem NÃO pode conectar não deve ler "vá em Configurações": a tela lá é
  // `admin`, e mandar um manager para uma porta que devolve 403 é pior que
  // dizer a verdade.
  const podeConectar = (user.is_platform_admin && !user.support) || ROLE_RANK[activeOrg.role] >= ROLE_RANK.admin;

  return (
    <div
      data-superficie="clara"
      className="-m-4 flex min-h-[calc(100%+2rem)] flex-col gap-6 bg-bg p-4 text-text sm:-m-6 sm:min-h-[calc(100%+3rem)] sm:p-6"
    >
      <AbasDeAnuncios />
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("LinkedIn Ads")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {t(
            "O desempenho das campanhas que estão trazendo gente para cá. Os números vêm da plataforma no momento em que você clica em Atualizar — nada fica guardado aqui.",
          )}
        </p>
      </header>

      {conexao.conectada ? (
        <PainelDeLeituraClient plataforma="linkedin" contaPadrao={conexao.contaPadrao} />
      ) : (
        <div className="rounded-md border p-6 text-sm">
          <p className="font-medium">{t("Nenhuma conta de anúncios conectada.")}</p>
          <p className="mt-1 text-muted-foreground">
            {podeConectar
              ? t("Conecte um token de acesso do LinkedIn com permissão de leitura de anúncios para ver as campanhas aqui.")
              : t(
                  "Peça a quem administra a organização para conectar a conta de anúncios em Configurações.",
                )}
          </p>
          {podeConectar && (
            <a
              className="mt-4 inline-block rounded-md border px-4 py-2 font-medium underline-offset-2 hover:bg-muted"
              href="/app/settings/linkedin-ads"
            >
              {t("Conectar conta de anúncios")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
