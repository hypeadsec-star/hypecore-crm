/**
 * Análise → Redes (orgânico). O que as Páginas do Facebook e as contas de Instagram
 * Business da empresa entregaram sem anúncio: seguidores, alcance, visualizações,
 * interações e as publicações que mais renderam.
 *
 * Irmã de Meta Ads (a pauta paga) e dona da MESMA credencial: o token guardado em
 * Configurações › Meta Ads lê as duas coisas, se tiver as permissões das duas.
 * Mesmo piso (`manager`) e mesma regra de segredo: a página só pergunta SE há
 * conexão (`existeConexaoDeLeitura`, que não decifra nada) — o token nunca entra
 * num componente que renderiza HTML.
 */
import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ROLE_RANK } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";
import { existeConexaoDeLeitura } from "@/lib/plataformas-de-anuncio/credenciais-de-leitura";
import { createAdminClient } from "@/lib/supabase/admin";

import { OrganicoClient } from "./_components/OrganicoClient";
import { TikTokOrganico } from "./_components/TikTokOrganico";
import { AbasDeAnuncios } from "@/app/app/ads/_components/AbasDeAnuncios";

export const generateMetadata = () => tituloDaTela((t) => t("Redes (orgânico)"));
export const dynamic = "force-dynamic";

export default async function OrganicoPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  if (!(user.is_platform_admin && !user.support) && ROLE_RANK[activeOrg.role] < ROLE_RANK.manager) {
    redirect("/403");
  }

  const admin = createAdminClient();
  const conexao = await existeConexaoDeLeitura(admin, activeOrg.orgId, "meta_ads");

  const t = (texto: string) => traduzir(texto, user.idioma);
  // A tela de conexão é `admin`: mandar um manager até uma porta que devolve 403
  // é pior que dizer a verdade — ele precisa pedir a quem administra.
  const podeConectar =
    (user.is_platform_admin && !user.support) || ROLE_RANK[activeOrg.role] >= ROLE_RANK.admin;

  return (
    <div
      data-superficie="clara"
      className="-m-4 flex min-h-[calc(100%+2rem)] flex-col gap-6 bg-bg p-4 text-text sm:-m-6 sm:min-h-[calc(100%+3rem)] sm:p-6"
    >
      <AbasDeAnuncios />
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("Redes (orgânico)")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {t(
            "O que Facebook, Instagram e TikTok entregaram sem anúncio. Os números vêm da plataforma na hora — nada fica guardado aqui.",
          )}
        </p>
      </header>

      {conexao.conectada ? (
        <OrganicoClient />
      ) : (
        <div className="rounded-md border p-6 text-sm">
          <p className="font-medium">{t("Nenhuma conta da Meta conectada.")}</p>
          <p className="mt-1 text-muted-foreground">
            {podeConectar
              ? t(
                  "Conecte o token de acesso da Meta para ver o desempenho das suas Páginas e do Instagram aqui.",
                )
              : t(
                  "Peça a quem administra a organização para conectar a conta da Meta em Configurações.",
                )}
          </p>
          {podeConectar && (
            <a
              className="mt-4 inline-block rounded-md border px-4 py-2 font-medium underline-offset-2 hover:bg-muted"
              href="/app/settings/meta-ads"
            >
              {t("Conectar conta da Meta")}
            </a>
          )}
        </div>
      )}

      <TikTokOrganico podeConectar={podeConectar} />
    </div>
  );
}
