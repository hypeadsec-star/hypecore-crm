/**
 * HYPECORE 5.0 — lo que TikTok entregó SIN anuncio: seguidores, reproducciones,
 * interacciones y los mejores videos. Se lee en vivo por el proveedor que ya
 * conecta la cuenta; aquí no se guarda nada.
 *
 * Lo que TikTok NO da (y la pantalla no debe insinuar): alcance de la cuenta. Las
 * cifras llegan hasta AYER y pueden tardar 24 a 48 h en asentarse. Una métrica
 * que no vino queda `null`, nunca 0.
 *
 * La forma del cable solo se conoce aquí. Todo se lee tolerando campos ausentes:
 * la cuenta nueva devuelve filas vacías y eso no es una falla.
 */
import { z } from "zod";

import { listaDeDias, sumar } from "@/lib/metricas/comparacao";

import { listSocialAccounts, socialRequest, SocialError } from "./client";

export interface VideoDeTikTok {
  id: string;
  titulo: string | null;
  miniatura: string | null;
  enlace: string | null;
  publicadoEn: string | null;
  reproducciones: number | null;
  meGusta: number | null;
  comentarios: number | null;
  compartidos: number | null;
}

export interface TotalesDeTikTok {
  reproducciones: number | null;
  interacciones: number | null;
  visitasAlPerfil: number | null;
}

export interface DesempenoDeTikTok {
  cuenta: { usuario: string | null };
  seguidores: number | null;
  seguidoresNuevos: number | null;
  actual: TotalesDeTikTok;
  anterior: TotalesDeTikTok;
  dias: { dia: string; valor: number | null }[];
  mejores: VideoDeTikTok[];
  /** Lecturas que no respondieron: la pantalla lo dice en vez de mostrar «—» sin motivo. */
  incompleto: boolean;
  leidoEn: string;
}

const numeros = z.record(z.string(), z.unknown()).catch({});
const filasSchema = z.object({
  data: z.array(z.object({ date: z.string().nullish(), metrics: numeros }).passthrough()).default([]),
});
const videosSchema = z.object({
  data: z
    .array(
      z
        .object({
          platformPostId: z.string().nullish(),
          externalPostId: z.string().nullish(),
          postId: z.string().nullish(),
          platformPostUrl: z.string().nullish(),
          publishedAt: z.string().nullish(),
          metrics: numeros,
          post: z
            .object({ content: z.string().nullish(), thumbnailUrl: z.string().nullish() })
            .passthrough()
            .nullish(),
        })
        .passthrough(),
    )
    .default([]),
});

function n(m: Record<string, unknown>, clave: string): number | null {
  const v = m[clave];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Solo https: el enlace y la miniatura van a un `href`/`src`. */
function https(v: string | null | undefined): string | null {
  return v && /^https:\/\//i.test(v) ? v : null;
}

const interacciones = (m: Record<string, unknown>) =>
  sumar([n(m, "likes"), n(m, "comments"), n(m, "shares")]);

/** Puro: lo que devolvió el proveedor → lo que dibuja la pantalla. */
export function montarDesempenoDeTikTok(entrada: {
  cuentaCruda: unknown;
  diarioCrudo: unknown;
  videosCrudos: unknown;
  hasta: string;
  dias: number;
}): Omit<DesempenoDeTikTok, "cuenta" | "incompleto" | "leidoEn"> {
  const { hasta, dias } = entrada;
  const cuenta = filasSchema.safeParse(entrada.cuentaCruda);
  const diario = filasSchema.safeParse(entrada.diarioCrudo);
  const videos = videosSchema.safeParse(entrada.videosCrudos);

  const filasDeCuenta = cuenta.success ? cuenta.data.data : [];
  // «Seguidores» es una foto (la última que vino); «nuevos» es la suma del período.
  const seguidores = filasDeCuenta.map((f) => n(f.metrics, "follower_count")).filter((v) => v !== null).at(-1) ?? null;
  const ganados = sumar(filasDeCuenta.map((f) => n(f.metrics, "followers_gained")));
  const perdidos = sumar(filasDeCuenta.map((f) => n(f.metrics, "followers_lost")));

  const porDia = new Map<string, Record<string, unknown>>();
  for (const f of diario.success ? diario.data.data : []) {
    if (f.date) porDia.set(f.date.slice(0, 10), f.metrics);
  }
  const todos = listaDeDias(hasta, dias * 2);
  const totales = (lista: string[]): TotalesDeTikTok => ({
    reproducciones: sumar(lista.map((d) => n(porDia.get(d) ?? {}, "video_views"))),
    interacciones: sumar(lista.map((d) => interacciones(porDia.get(d) ?? {}))),
    visitasAlPerfil: sumar(lista.map((d) => n(porDia.get(d) ?? {}, "profile_views"))),
  });

  const mejores = (videos.success ? videos.data.data : [])
    .map((v, i): VideoDeTikTok => ({
      id: v.platformPostId ?? v.externalPostId ?? v.postId ?? String(i),
      titulo: v.post?.content?.trim() || null,
      miniatura: https(v.post?.thumbnailUrl),
      enlace: https(v.platformPostUrl),
      publicadoEn: v.publishedAt ?? null,
      reproducciones: n(v.metrics, "views"),
      meGusta: n(v.metrics, "likes"),
      comentarios: n(v.metrics, "comments"),
      compartidos: n(v.metrics, "shares"),
    }))
    .sort((a, b) => (b.reproducciones ?? -1) - (a.reproducciones ?? -1))
    .slice(0, 6);

  return {
    seguidores,
    seguidoresNuevos: ganados === null ? null : ganados - (perdidos ?? 0),
    actual: totales(todos.slice(dias)),
    anterior: totales(todos.slice(0, dias)),
    dias: todos.slice(dias).map((dia) => ({ dia, valor: n(porDia.get(dia) ?? {}, "video_views") })),
    mejores,
  };
}

/** `null` = no hay cuenta de TikTok en este perfil. */
export async function lerDesempenoDeTikTok(
  chave: string,
  perfilId: string,
  dias: number,
  agora: Date = new Date(),
): Promise<DesempenoDeTikTok | null> {
  const cuenta = (await listSocialAccounts(chave, perfilId)).find((c) => c.platform === "tiktok");
  if (!cuenta) return null;

  const hasta = new Date(agora.getTime() - 86_400_000).toISOString().slice(0, 10);
  const rango = listaDeDias(hasta, dias * 2);
  const consulta = (extra: Record<string, string>) =>
    new URLSearchParams({ accountId: cuenta._id, toDate: hasta, ...extra }).toString();
  const leer = (ruta: string) => socialRequest(chave, ruta, undefined, "GET", "v2");

  const [deCuenta, diario, videos] = await Promise.allSettled([
    leer(`metrics/insights?${consulta({ fromDate: rango[dias]! })}`),
    leer(
      `metrics/insights?${consulta({
        fromDate: rango[0]!,
        granularity: "day",
        metrics: "video_views,likes,comments,shares,profile_views",
      })}`,
    ),
    leer(`metrics/posts?${consulta({ fromDate: rango[dias]!, include: "post", limit: "100" })}`),
  ]);

  // Las tres caídas por la misma causa (clave, permiso) sí son un error de la pantalla.
  if (deCuenta.status === "rejected" && diario.status === "rejected" && videos.status === "rejected") {
    throw deCuenta.reason instanceof SocialError
      ? deCuenta.reason
      : new SocialError("Não foi possível ler o TikTok agora.");
  }
  const valor = (r: PromiseSettledResult<unknown>) => (r.status === "fulfilled" ? r.value : null);
  return {
    cuenta: { usuario: cuenta.username ?? cuenta.displayName ?? null },
    ...montarDesempenoDeTikTok({
      cuentaCruda: valor(deCuenta),
      diarioCrudo: valor(diario),
      videosCrudos: valor(videos),
      hasta,
      dias,
    }),
    incompleto: [deCuenta, diario, videos].some((r) => r.status === "rejected"),
    leidoEn: agora.toISOString(),
  };
}
