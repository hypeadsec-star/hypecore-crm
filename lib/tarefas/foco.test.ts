import { describe, expect, it } from "vitest";

import { cabeNoFoco, contarPorFoco, focoInicial, porImportancia } from "./foco";
import type { Tarefa } from "./tipos";

const AGORA = new Date(2026, 11, 25, 18, 0);
const tarefa = (due: Date | null, priority: Tarefa["priority"], status: Tarefa["status"] = "pending") => ({
  due_date: due?.toISOString() ?? null,
  priority,
  status,
});

describe("foco das tarefas", () => {
  const lista = [
    tarefa(new Date(2026, 11, 13, 11), "high"),
    tarefa(new Date(2026, 11, 25, 9), "medium"),
    tarefa(new Date(2026, 11, 25, 22), "urgent"),
    tarefa(null, "low"),
    tarefa(new Date(2026, 11, 25, 10), "urgent", "done"),
  ];

  it("conta hoje, atrasadas e importantes sem somar as encerradas", () => {
    expect(contarPorFoco(lista, AGORA)).toEqual({ hoje: 2, atrasadas: 1, importantes: 2, todas: 5 });
  });

  it("a tarefa de hoje cuja hora já passou continua em hoje", () => {
    expect(cabeNoFoco(lista[1]!, "hoje", AGORA)).toBe(true);
    expect(cabeNoFoco(lista[1]!, "atrasadas", AGORA)).toBe(false);
  });

  it("abre em hoje quando há algo hoje, senão mostra tudo", () => {
    expect(focoInicial({ hoje: 1, importantes: 0, atrasadas: 9, todas: 10 })).toBe("hoje");
    expect(focoInicial({ hoje: 0, importantes: 3, atrasadas: 9, todas: 10 })).toBe("todas");
  });

  it("ordena por importância e, no empate, pelo prazo; duas sem prazo não quebram a ordem", () => {
    const ordem = [...lista.slice(0, 4), tarefa(null, "low")].sort(porImportancia).map((t) => t.priority);
    expect(ordem).toEqual(["urgent", "high", "medium", "low", "low"]);
  });
});
