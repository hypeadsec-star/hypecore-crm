/**
 * A cópia CURTA, em memória do processo, da leitura orgânica.
 *
 * Existe para a troca de aba e o "voltar" não gastarem cota da plataforma, não
 * para guardar métrica: nada daqui sobrevive a um reinício e nada é gravado em
 * tabela (decisão da 0.3.1). O botão Atualizar passa por cima.
 *
 * A chave SEMPRE leva a organização: duas empresas lendo a mesma Página (uma
 * agência que atende o cliente pelos dois lados) não compartilham cópia, porque
 * cada uma lê com o seu token e pode ter permissões diferentes.
 */
const VALIDADE_MS = 5 * 60_000;
const TETO_DE_ENTRADAS = 200;

interface Entrada {
  expiraEm: number;
  valor: unknown;
}

const guardado = new Map<string, Entrada>();

export function chaveOrganica(organizationId: string, ...partes: Array<string | number>): string {
  return [organizationId, ...partes].join(":");
}

export function lerDaCopia<T>(chave: string, agora: number = Date.now()): T | null {
  const e = guardado.get(chave);
  if (!e) return null;
  if (e.expiraEm <= agora) {
    guardado.delete(chave);
    return null;
  }
  return e.valor as T;
}

export function guardarNaCopia(chave: string, valor: unknown, agora: number = Date.now()): void {
  if (guardado.size >= TETO_DE_ENTRADAS) {
    // Sem LRU de propósito: a copia dura 5 minutos, e o teto é só a trava contra
    // crescimento. Varre as vencidas; se ainda cheio, descarta a mais antiga.
    for (const [k, e] of guardado) if (e.expiraEm <= agora) guardado.delete(k);
    if (guardado.size >= TETO_DE_ENTRADAS) {
      const primeira = guardado.keys().next().value;
      if (primeira !== undefined) guardado.delete(primeira);
    }
  }
  guardado.set(chave, { expiraEm: agora + VALIDADE_MS, valor });
}

/** Só para teste. */
export function esvaziarCopiaOrganica(): void {
  guardado.clear();
}
