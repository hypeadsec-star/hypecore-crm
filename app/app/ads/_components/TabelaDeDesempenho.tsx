"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useT } from "@/hooks/i18n/useT";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import type { LinhaDeDesempenho } from "@/lib/plataformas-de-anuncio/types";

/**
 * A tabela de TikTok Ads e LinkedIn Ads — as colunas que as duas plataformas
 * medem do mesmo jeito.
 *
 * A regra que atravessa o arquivo, herdada de `ads/meta/_components/TabelaDeCampanhas`:
 * ausência vira "—", nunca `0`. Campanha que não veiculou não teve CTR zero, ela
 * não teve medição, e "0,00%" seria uma afirmação falsa com aparência de dado.
 *
 * Colunas que NENHUMA linha preenche (Estado no TikTok, Reproduções no LinkedIn,
 * Frequência quando a plataforma não a devolve) não aparecem: uma coluna inteira
 * de "—" só ensina a ignorar a tabela.
 */
const TRACO = "—";

/** O estado da campanha na plataforma → português (a chave do dicionário). */
const ESTADO_LEGIVEL: Record<string, string> = {
  ACTIVE: "Ativa",
  PAUSED: "Pausada",
  ARCHIVED: "Arquivada",
  COMPLETED: "Concluída",
  CANCELED: "Cancelada",
  DRAFT: "Rascunho",
  PENDING_DELETION: "Exclusão pendente",
  REMOVED: "Excluída",
};

const TOM_DO_ESTADO: Record<string, string> = {
  ACTIVE: "text-emerald-600 dark:text-emerald-400",
  PENDING_DELETION: "text-amber-600 dark:text-amber-400",
};

interface Props {
  linhas: LinhaDeDesempenho[];
  /** A moeda da CONTA, não a da instalação. */
  moeda: string;
}

export function TabelaDeDesempenho({ linhas, moeda }: Props) {
  const t = useT();
  const tag = useTagDeIdioma();

  const numero = (valor: number | null, casas = 0) =>
    valor === null ? (
      <span className="text-muted-foreground">{TRACO}</span>
    ) : (
      <>
        {valor.toLocaleString(tag, { minimumFractionDigits: casas, maximumFractionDigits: casas })}
      </>
    );

  const percentual = (valor: number | null) =>
    valor === null ? (
      <span className="text-muted-foreground">{TRACO}</span>
    ) : (
      <>{valor.toLocaleString(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</>
    );

  const dinheiro = (valor: number | null) => {
    if (valor === null) return <span className="text-muted-foreground">{TRACO}</span>;
    let texto: string;
    try {
      texto = valor.toLocaleString(tag, { style: "currency", currency: moeda });
    } catch {
      // Código de moeda que o `Intl` não conhece: mostra o número com o código.
      texto = `${valor.toLocaleString(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${moeda}`;
    }
    return <>{texto}</>;
  };

  if (linhas.length === 0) {
    return (
      <p className="rounded-md border p-4 text-sm text-muted-foreground">
        {t(
          "Nenhuma campanha neste período. Ou a conta ainda não tem campanhas, ou elas foram criadas depois da data escolhida.",
        )}
      </p>
    );
  }

  const temEstado = linhas.some((l) => l.status !== null);
  const temFrequencia = linhas.some((l) => l.frequencia !== null);
  const temReproducoes = linhas.some((l) => l.reproducoes !== null);

  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="sticky left-0 z-10 bg-bg">{t("Campanha")}</TableHead>
            {temEstado && <TableHead>{t("Status")}</TableHead>}
            <TableHead className="text-right">{t("Valor Gasto")}</TableHead>
            <TableHead className="text-right">{t("Impressões")}</TableHead>
            <TableHead className="text-right">{t("Alcance")}</TableHead>
            <TableHead className="text-right">{t("Cliques")}</TableHead>
            <TableHead className="text-right">{t("CTR")}</TableHead>
            <TableHead className="text-right">{t("CPC")}</TableHead>
            <TableHead className="text-right">{t("CPM")}</TableHead>
            {temFrequencia && <TableHead className="text-right">{t("Frequência")}</TableHead>}
            <TableHead className="text-right">{t("Resultados")}</TableHead>
            <TableHead className="text-right">{t("Custo por Resultado")}</TableHead>
            {temReproducoes && <TableHead className="text-right">{t("Reproduções de vídeo")}</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {linhas.map((linha) => (
            <TableRow key={linha.campanhaId}>
              <TableCell className="sticky left-0 z-10 max-w-[9rem] bg-bg font-medium md:max-w-[22rem]">
                <span className="block max-w-[9rem] truncate md:max-w-[22rem]" title={linha.nome}>
                  {linha.nome}
                </span>
              </TableCell>
              {temEstado && (
                <TableCell>
                  {linha.status ? (
                    <span className={TOM_DO_ESTADO[linha.status] ?? ""}>
                      {t(ESTADO_LEGIVEL[linha.status] ?? linha.status)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{TRACO}</span>
                  )}
                </TableCell>
              )}
              <TableCell className="text-right">{dinheiro(linha.gasto)}</TableCell>
              <TableCell className="text-right">{numero(linha.impressoes)}</TableCell>
              <TableCell className="text-right">{numero(linha.alcance)}</TableCell>
              <TableCell className="text-right">{numero(linha.cliques)}</TableCell>
              <TableCell className="text-right">{percentual(linha.ctr)}</TableCell>
              <TableCell className="text-right">{dinheiro(linha.cpc)}</TableCell>
              <TableCell className="text-right">{dinheiro(linha.cpm)}</TableCell>
              {temFrequencia && <TableCell className="text-right">{numero(linha.frequencia, 2)}</TableCell>}
              <TableCell className="text-right">{numero(linha.resultados)}</TableCell>
              <TableCell className="text-right">{dinheiro(linha.custoPorResultado)}</TableCell>
              {temReproducoes && <TableCell className="text-right">{numero(linha.reproducoes)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
