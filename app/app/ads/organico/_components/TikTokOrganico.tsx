"use client";

/**
 * HYPECORE 5.0 — TikTok orgánico dentro de Redes. Independiente de la conexión
 * con Meta: usa la cuenta conectada en Conexiones › Redes sociales.
 */
import { ChartLineUp, Eye, Heart, TiktokLogo, UserPlus, Users } from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { GraficoPorDia } from "@/components/metricas/GraficoPorDia";
import { PestanasDePeriodo, TarjetaDeMetrica } from "@/components/metricas/TarjetaDeMetrica";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import type { DesempenoDeTikTok } from "@/lib/channels/social/desempenho-tiktok";
import { tagDeCifras } from "@/lib/metricas/formato";

type Respuesta = { data: { conectada: boolean; desempeno: DesempenoDeTikTok | null } };

const leer = (dias: string, refrescar = false) =>
  apiClient.get<Respuesta>(`/api/v1/organico/tiktok/desempenho?days=${dias}${refrescar ? "&refresh=1" : ""}`, {
    timeoutMs: 45_000,
  });

export function TikTokOrganico({ podeConectar }: { podeConectar: boolean }) {
  const t = useT();
  const tag = tagDeCifras(useTagDeIdioma());
  const cliente = useQueryClient();
  const [dias, setDias] = useState("28");
  const [refrescando, setRefrescando] = useState(false);
  const clave = ["organico", "tiktok", dias];
  const consulta = useQuery({
    queryKey: clave,
    queryFn: () => leer(dias),
    retry: false,
    refetchOnWindowFocus: false,
  });

  async function refrescar() {
    setRefrescando(true);
    try {
      cliente.setQueryData(clave, await leer(dias, true));
    } catch {
      await consulta.refetch();
    } finally {
      setRefrescando(false);
    }
  }

  const d = consulta.data?.data.desempeno ?? null;
  const numero = (v: number | null) => (v === null ? "—" : v.toLocaleString(tag));

  return (
    <section className="flex flex-col gap-3" aria-label="TikTok">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <TiktokLogo weight="fill" className="size-5" aria-hidden />
          TikTok
          {d?.cuenta.usuario && (
            <span className="text-sm font-normal text-muted-foreground">@{d.cuenta.usuario.replace(/^@/, "")}</span>
          )}
        </h2>
        {(d || consulta.isLoading) && (
          <div className="flex flex-wrap items-center gap-2">
            <PestanasDePeriodo
              actual={dias}
              alElegir={setDias}
              opciones={[
                { valor: "7", rotulo: t("7 dias") },
                { valor: "28", rotulo: t("28 dias") },
                { valor: "90", rotulo: t("90 dias") },
              ]}
            />
            <Button variant="outline" size="sm" onClick={refrescar} disabled={refrescando || consulta.isFetching}>
              {refrescando ? t("Atualizando…") : t("Atualizar")}
            </Button>
          </div>
        )}
      </div>

      {consulta.isLoading && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-busy="true" aria-label={t("Carregando…")}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      )}

      {consulta.isError && (
        <div role="alert" className="rounded-md border border-error bg-error-bg p-4 text-sm">
          <p className="font-medium">{t("Não consegui ler o TikTok agora.")}</p>
          <p className="mt-1 text-muted-foreground">
            {t("Tente atualizar em instantes. Se continuar, confira a conta em Conexões › Redes sociais.")}
          </p>
        </div>
      )}

      {consulta.data && !d && (
        <div className="rounded-xl border border-dashed border-border p-5 text-sm">
          <p className="font-medium">{t("O TikTok ainda não está conectado.")}</p>
          <p className="mt-1 text-muted-foreground">
            {podeConectar
              ? t("Conecte a conta em Conexões › Redes sociais para ver aqui seguidores, reproduções e os seus melhores vídeos.")
              : t("Peça a quem administra a organização para conectar o TikTok em Conexões › Redes sociais.")}
          </p>
          {podeConectar && (
            <Button asChild className="mt-4">
              <Link href="/app/connections?aba=sociais">{t("Conectar o TikTok")}</Link>
            </Button>
          )}
        </div>
      )}

      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <TarjetaDeMetrica
              principal
              rotulo={t("Seguidores")}
              valor={numero(d.seguidores)}
              icono={Users}
              tono="acento"
              nota={
                d.seguidoresNuevos === null
                  ? undefined
                  : `${d.seguidoresNuevos > 0 ? "+" : ""}${numero(d.seguidoresNuevos)} ${t("no período")}`
              }
            />
            <TarjetaDeMetrica
              rotulo={t("Reproduções")}
              valor={numero(d.actual.reproducciones)}
              icono={Eye}
              tono="info"
              actual={d.actual.reproducciones}
              anterior={d.anterior.reproducciones}
            />
            <TarjetaDeMetrica
              rotulo={t("Interações")}
              valor={numero(d.actual.interacciones)}
              icono={Heart}
              tono="exito"
              actual={d.actual.interacciones}
              anterior={d.anterior.interacciones}
            />
            <TarjetaDeMetrica
              rotulo={t("Visitas ao perfil")}
              valor={numero(d.actual.visitasAlPerfil)}
              icono={UserPlus}
              tono="aviso"
              actual={d.actual.visitasAlPerfil}
              anterior={d.anterior.visitasAlPerfil}
            />
          </div>
          <GraficoPorDia
            titulo={t("Reproduções por dia")}
            dias={d.dias}
            formatear={(v) => v.toLocaleString(tag)}
            textoSinDato={t("sem dado")}
          />
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ChartLineUp className="size-4 shrink-0" aria-hidden />
            {t("O TikTok entrega os números até ontem e pode levar de 24 a 48 horas para completá-los.")}
            {d.incompleto ? ` ${t("Uma parte da leitura não respondeu: o que falta aparece com um traço.")}` : ""}
          </p>
          <h3 className="text-sm font-medium">{t("Melhores vídeos do período")}</h3>
          {d.mejores.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("Nenhum vídeo com números neste período.")}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {d.mejores.map((v) => {
                const cuerpo = (
                  <>
                    {v.miniatura ? (
                      // eslint-disable-next-line @next/next/no-img-element -- portada servida por el proveedor, dirección de vida corta
                      <img src={v.miniatura} alt="" className="aspect-[9/14] w-full object-cover" loading="lazy" />
                    ) : (
                      <span className="flex aspect-[9/14] w-full items-center justify-center bg-surface-elevated">
                        <TiktokLogo className="size-8 text-muted-foreground" aria-hidden />
                      </span>
                    )}
                    <span className="flex flex-col gap-1 p-3">
                      <span className="text-base font-bold tabular-nums">
                        {numero(v.reproducciones)}{" "}
                        <span className="text-xs font-normal text-muted-foreground">{t("reproduções")}</span>
                      </span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">{v.titulo ?? t("Sem texto")}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {t("Curtidas")}: {numero(v.meGusta)} · {t("Comentários")}: {numero(v.comentarios)}
                      </span>
                    </span>
                  </>
                );
                const clase = "flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface";
                return (
                  <li key={v.id}>
                    {v.enlace ? (
                      <a href={v.enlace} target="_blank" rel="noopener noreferrer" className={`${clase} hover:border-accent`}>
                        {cuerpo}
                      </a>
                    ) : (
                      <span className={clase}>{cuerpo}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
