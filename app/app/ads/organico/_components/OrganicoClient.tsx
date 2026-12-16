"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  atualizarDesempenho,
  chaveDoDesempenho,
  useOrganicoDesempenho,
  useOrganicoPaginas,
} from "@/hooks/ads/useOrganicoMeta";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { ApiError } from "@/lib/api/types";
import type { DesempenhoDaRede } from "@/lib/plataformas-de-anuncio/meta/organico";
import type {
  AvisoOrganico,
  OndeFalhou,
  PermissaoOrganica,
  PublicacaoOrganica,
} from "@/lib/plataformas-de-anuncio/meta/organico-normalizacao";

/**
 * O corpo da tela de Redes (orgânico): escolher Página, escolher período, ler.
 *
 * A falha de permissão aparece com a FRASE da permissão que falta, e não como
 * "erro ao carregar": quem lê precisa saber qual caixa marcar ao refazer o token.
 * As frases são tabelas de topo, uma entrada por permissão — todas passam por
 * `t()` pelo valor da tabela, que é como a catraca do espanhol as enxerga.
 */

const MENSAGEM_POR_CODIGO: Record<string, string> = {
  ads_token_invalido:
    "A plataforma recusou o token de acesso — ele expirou ou foi revogado. Gere um novo em Configurações › Meta Ads.",
  ads_limite_de_chamadas:
    "A plataforma limitou as chamadas por excesso de consultas. Espere alguns minutos antes de atualizar de novo.",
  ads_sem_conexao: "Nenhuma conta da Meta conectada.",
  ads_cifra_indisponivel:
    "A chave de criptografia da instalação não está disponível, então o token guardado não pode ser lido. Isso é configuração do servidor.",
  organico_permissao_insuficiente:
    "O token não tem a permissão necessária para ler esta Página. Refaça o token marcando as permissões listadas em Configurações › Meta Ads.",
  upstream_unavailable: "Não consegui falar com a plataforma agora. Tente atualizar em instantes.",
  forbidden_role: "Seu papel não permite ver os dados desta tela.",
};

const FRASE_DA_PERMISSAO: Record<PermissaoOrganica, string> = {
  pages_show_list:
    "Falta a permissão pages_show_list no token: sem ela não dá para listar as suas Páginas.",
  pages_read_engagement:
    "Falta a permissão pages_read_engagement no token: sem ela não dá para ler os seguidores e as publicações da Página.",
  read_insights:
    "Falta a permissão read_insights no token: sem ela não dá para ler alcance, visualizações e interações da Página.",
  instagram_basic:
    "Falta a permissão instagram_basic no token: sem ela não dá para ler a conta de Instagram e as publicações dela.",
  instagram_manage_insights:
    "Falta a permissão instagram_manage_insights no token: sem ela não dá para ler alcance, visualizações e interações do Instagram.",
  pages_read_user_content:
    "Falta a permissão pages_read_user_content no token: sem ela não dá para contar as curtidas e os comentários das publicações do Facebook.",
};

const ONDE_FALHOU: Record<OndeFalhou, string> = {
  paginas: "Lista de Páginas",
  facebook_conta: "Facebook",
  facebook_metricas: "Facebook: números do período",
  facebook_posts: "Facebook: publicações",
  instagram_conta: "Instagram",
  instagram_metricas: "Instagram: números do período",
  instagram_posts: "Instagram: publicações",
};

const FRASE_DO_AVISO_SEM_PERMISSAO: Record<"token" | "limite" | "indisponivel" | "incompleto", string> = {
  token: "A plataforma recusou o token de acesso nesta leitura.",
  limite: "A plataforma limitou as chamadas nesta leitura. Espere alguns minutos e atualize.",
  indisponivel: "A plataforma não respondeu a esta leitura. Tente atualizar em instantes.",
  incompleto:
    "Em períodos acima de 30 dias o Instagram entrega os números em blocos de 30 dias: o alcance soma os blocos, então quem apareceu em dois deles conta duas vezes.",
};

const TIPO_DA_PUBLICACAO: Record<string, string> = {
  IMAGE: "Imagem",
  VIDEO: "Vídeo",
  CAROUSEL_ALBUM: "Carrossel",
  REELS: "Reel",
};

const PERIODOS = [7, 28, 90] as const;

function MensagemDoAviso({ aviso }: { aviso: AvisoOrganico }) {
  const t = useT();
  const frase =
    aviso.tipo === "permissao" && aviso.permissao
      ? t(FRASE_DA_PERMISSAO[aviso.permissao])
      : t(FRASE_DO_AVISO_SEM_PERMISSAO[aviso.tipo === "permissao" ? "indisponivel" : aviso.tipo]);
  return (
    <li>
      {frase} <span className="text-muted-foreground">({t(ONDE_FALHOU[aviso.onde])})</span>
      {aviso.meta ? (
        <span className="ml-1 font-mono text-xs text-muted-foreground">
          [Meta {aviso.meta.codigo}
          {aviso.meta.subcodigo !== undefined ? `/${aviso.meta.subcodigo}` : ""}]
        </span>
      ) : null}
    </li>
  );
}

function Numero({ valor, formato }: { valor: number | null; formato: Intl.NumberFormat }) {
  // Ausente não é zero: a plataforma não devolveu a métrica, e "0" afirmaria que mediu.
  return <>{valor === null ? "—" : formato.format(valor)}</>;
}

function Ficha({
  rotulo,
  valor,
  formato,
}: {
  rotulo: string;
  valor: number | null;
  formato: Intl.NumberFormat;
}) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">
        <Numero valor={valor} formato={formato} />
      </p>
    </div>
  );
}

function CartaoDePublicacao({
  p,
  formato,
}: {
  p: PublicacaoOrganica;
  formato: Intl.NumberFormat;
}) {
  const t = useT();
  const conhecido = p.tipo !== null && p.tipo in TIPO_DA_PUBLICACAO;
  const corpo = (
    <>
      {p.miniatura ? (
        // eslint-disable-next-line @next/next/no-img-element -- miniatura de CDN da Meta, endereço assinado e de vida curta
        <img src={p.miniatura} alt="" className="h-28 w-full rounded-t-md object-cover" loading="lazy" />
      ) : (
        <div className="h-28 w-full rounded-t-md bg-muted" />
      )}
      <div className="flex flex-col gap-1 p-3">
        {conhecido && p.tipo ? (
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t(TIPO_DA_PUBLICACAO[p.tipo] as string)}
          </span>
        ) : null}
        <p className="line-clamp-3 text-sm">{p.titulo ?? t("Sem texto")}</p>
        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
          {t("Interações")}: <Numero valor={p.interacoes} formato={formato} />
          {p.alcance !== null && (
            <>
              {" · "}
              {t("Alcance")}: <Numero valor={p.alcance} formato={formato} />
            </>
          )}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("Curtidas")}: <Numero valor={p.curtidas} formato={formato} />
          {" · "}
          {t("Comentários")}: <Numero valor={p.comentarios} formato={formato} />
          {p.salvos !== null && (
            <>
              {" · "}
              {t("Salvos")}: <Numero valor={p.salvos} formato={formato} />
            </>
          )}
          {p.compartilhamentos !== null && (
            <>
              {" · "}
              {t("Compartilhamentos")}: <Numero valor={p.compartilhamentos} formato={formato} />
            </>
          )}
        </p>
      </div>
    </>
  );
  return p.link ? (
    <a
      href={p.link}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-md border hover:bg-muted/40"
    >
      {corpo}
    </a>
  ) : (
    <div className="rounded-md border">{corpo}</div>
  );
}

function BlocoDaRede({
  titulo,
  seguidoresDe,
  rede,
  formato,
}: {
  titulo: string;
  seguidoresDe?: string | null;
  rede: DesempenhoDaRede;
  formato: Intl.NumberFormat;
}) {
  const t = useT();
  return (
    <section className="flex flex-col gap-3" aria-label={titulo}>
      <h2 className="text-lg font-semibold">
        {titulo}
        {seguidoresDe ? <span className="ml-2 text-sm font-normal text-muted-foreground">{seguidoresDe}</span> : null}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Ficha rotulo={t("Seguidores")} valor={rede.seguidores} formato={formato} />
        <Ficha rotulo={t("Alcance")} valor={rede.alcance} formato={formato} />
        <Ficha rotulo={t("Visualizações")} valor={rede.visualizacoes} formato={formato} />
        <Ficha rotulo={t("Interações")} valor={rede.interacoes} formato={formato} />
      </div>
      <h3 className="text-sm font-medium">{t("Melhores publicações do período")}</h3>
      {rede.melhores.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("Nenhuma publicação encontrada neste período.")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rede.melhores.map((p) => (
            <CartaoDePublicacao key={p.id} p={p} formato={formato} />
          ))}
        </div>
      )}
    </section>
  );
}

export function OrganicoClient() {
  const t = useT();
  const tag = useTagDeIdioma();
  const queryClient = useQueryClient();
  const formato = useMemo(() => new Intl.NumberFormat(tag), [tag]);

  const [paginaEscolhida, setPaginaEscolhida] = useState<string | null>(null);
  const [dias, setDias] = useState<number>(28);
  const [atualizando, setAtualizando] = useState(false);
  // O erro do "Atualizar" vale só para a Página e o período em que aconteceu.
  const [falhaAoAtualizar, setFalhaAoAtualizar] = useState<{ para: string; erro: unknown } | null>(null);

  const paginas = useOrganicoPaginas(true);
  const lista = useMemo(() => paginas.data?.data.paginas ?? [], [paginas.data]);

  const paginaId = paginaEscolhida ?? lista[0]?.id ?? null;
  const desempenho = useOrganicoDesempenho({ paginaId, dias });

  const escopo = `${paginaId ?? ""}:${dias}`;
  const erroDeAtualizar = falhaAoAtualizar?.para === escopo ? falhaAoAtualizar.erro : null;

  async function atualizar() {
    if (!paginaId) return;
    setAtualizando(true);
    setFalhaAoAtualizar(null);
    try {
      const nova = await atualizarDesempenho({ paginaId, dias });
      queryClient.setQueryData(chaveDoDesempenho(paginaId, dias), nova);
    } catch (e) {
      setFalhaAoAtualizar({ para: escopo, erro: e });
    } finally {
      setAtualizando(false);
    }
  }

  function mensagemDeErro(erro: unknown): string {
    if (erro instanceof ApiError) {
      return t(MENSAGEM_POR_CODIGO[erro.code] ?? "Não consegui carregar os dados agora.");
    }
    return t("Não consegui carregar os dados agora.");
  }

  const erro = paginas.error ?? desempenho.error ?? erroDeAtualizar;
  const carregando = paginas.isLoading || desempenho.isFetching || atualizando;
  const dados = desempenho.data?.data ?? null;
  const avisosDaLista = paginas.data?.data.avisos ?? [];
  const semPaginas = paginas.isSuccess && lista.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pagina">{t("Página")}</Label>
          <Select
            value={paginaId ?? ""}
            onValueChange={setPaginaEscolhida}
            disabled={lista.length === 0}
          >
            <SelectTrigger id="pagina" className="w-72">
              <SelectValue placeholder={paginas.isLoading ? t("Carregando…") : t("Nenhuma Página")} />
            </SelectTrigger>
            <SelectContent>
              {lista.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nome}
                  {p.instagram?.usuario ? ` · @${p.instagram.usuario}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="periodo-organico">{t("Período")}</Label>
          <Select value={String(dias)} onValueChange={(v) => setDias(Number(v))}>
            <SelectTrigger id="periodo-organico" className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODOS.map((p) => (
                <SelectItem key={p} value={String(p)}>
                  {p === 7 ? t("Últimos 7 dias") : p === 28 ? t("Últimos 28 dias") : t("Últimos 90 dias")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={atualizar} disabled={carregando || !paginaId}>
          {carregando ? t("Atualizando…") : t("Atualizar")}
        </Button>
      </div>

      {erro ? (
        <div role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm">
          <p className="font-medium">{mensagemDeErro(erro)}</p>
          {erro instanceof ApiError && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t("Código")}: {erro.code} · {t("Requisição")}: {erro.requestId}
            </p>
          )}
        </div>
      ) : null}

      {avisosDaLista.length > 0 && (
        <ul role="status" className="list-disc space-y-1 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 pl-8 text-sm">
          {avisosDaLista.map((a) => (
            <MensagemDoAviso key={`${a.tipo}:${a.onde}:${a.permissao ?? ""}`} aviso={a} />
          ))}
        </ul>
      )}

      {semPaginas && avisosDaLista.length === 0 && (
        <div className="rounded-md border p-6 text-sm">
          <p className="font-medium">{t("Nenhuma Página encontrada para este token.")}</p>
          <p className="mt-1 text-muted-foreground">
            {t(
              "Use um token de usuário do sistema com as Páginas atribuídas a ele no Gerenciador de Negócios, e as permissões listadas em Configurações › Meta Ads.",
            )}
          </p>
        </div>
      )}

      {dados && !erro && (
        <>
          {dados.avisos.length > 0 && (
            <ul role="status" className="list-disc space-y-1 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 pl-8 text-sm">
              {dados.avisos.map((a) => (
                <MensagemDoAviso key={`${a.tipo}:${a.onde}:${a.permissao ?? ""}`} aviso={a} />
              ))}
            </ul>
          )}

          <BlocoDaRede titulo={t("Facebook")} seguidoresDe={dados.pagina.nome} rede={dados.facebook} formato={formato} />

          {dados.instagram ? (
            <BlocoDaRede
              titulo={t("Instagram")}
              seguidoresDe={dados.instagram.conta.usuario ? `@${dados.instagram.conta.usuario}` : null}
              rede={dados.instagram}
              formato={formato}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("Esta Página não tem uma conta de Instagram Business ligada.")}
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            {t("Período")}: {dados.periodo.de} {t("a")} {dados.periodo.ate} · {t("lido em")}{" "}
            {new Date(dados.lido_em).toLocaleString(tag)}
          </p>
        </>
      )}
    </div>
  );
}
