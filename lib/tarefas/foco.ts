import { estaEncerrada, faixaDePrazo, type Tarefa } from "./tipos";

/**
 * O FOCO da tela de Tarefas: o recorte que responde "o que eu faço agora".
 *
 * É filtro de TELA, sobre o que a busca já trouxe: os cartões mostram os quatro
 * números ao mesmo tempo, e pedir um por um ao servidor seriam quatro consultas
 * para a mesma lista.
 */
export const FOCOS = ["hoje", "importantes", "atrasadas", "todas"] as const;
export type FocoDasTarefas = (typeof FOCOS)[number];

type TarefaComFoco = Pick<Tarefa, "due_date" | "status" | "priority">;

/** Importante = prioridade alta ou urgente, e ainda pede ação. */
export function ehImportante(tarefa: Pick<Tarefa, "status" | "priority">): boolean {
  return !estaEncerrada(tarefa) && (tarefa.priority === "high" || tarefa.priority === "urgent");
}

/** A MESMA régua de prazo da lista (`faixaDePrazo`), para cartão e grupo não discordarem. */
export function cabeNoFoco(tarefa: TarefaComFoco, foco: FocoDasTarefas, agora = new Date()): boolean {
  if (foco === "todas") return true;
  if (foco === "importantes") return ehImportante(tarefa);
  return faixaDePrazo(tarefa, agora) === (foco === "hoje" ? "hoje" : "atrasada");
}

export function contarPorFoco(
  tarefas: readonly TarefaComFoco[],
  agora = new Date(),
): Record<FocoDasTarefas, number> {
  const conta = { hoje: 0, importantes: 0, atrasadas: 0, todas: tarefas.length };
  for (const tarefa of tarefas) {
    if (cabeNoFoco(tarefa, "hoje", agora)) conta.hoje += 1;
    if (cabeNoFoco(tarefa, "atrasadas", agora)) conta.atrasadas += 1;
    if (ehImportante(tarefa)) conta.importantes += 1;
  }
  return conta;
}

/** Sem escolha da pessoa: abre no dia de hoje quando há algo hoje; senão, mostra tudo. */
export function focoInicial(conta: Record<FocoDasTarefas, number>): FocoDasTarefas {
  return conta.hoje > 0 ? "hoje" : "todas";
}

const PESO: Record<Tarefa["priority"], number> = { urgent: 0, high: 1, medium: 2, low: 3 };

/** O mais importante primeiro; no empate, o prazo mais próximo. */
export function porImportancia<T extends Pick<Tarefa, "due_date" | "priority">>(a: T, b: T): number {
  return (
    PESO[a.priority] - PESO[b.priority] ||
    (a.due_date ? Date.parse(a.due_date) : Infinity) - (b.due_date ? Date.parse(b.due_date) : Infinity) ||
    0
  );
}
