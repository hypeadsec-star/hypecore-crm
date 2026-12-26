import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TarefasClient } from "./TarefasClient";

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (texto: string) => texto }));
vi.mock("@/hooks/i18n/useLocaleDeData", () => ({ useTagDeIdioma: () => "es-EC" }));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useUser: () => ({ id: "u-eu" }) }));
vi.mock("@/hooks/inbox/useAssignableMembers", () => ({
  useAssignableMembers: () => ({ data: [], isLoading: false }),
}));
vi.mock("@/app/actions/settings/definirFiltroDasTarefas", () => ({
  definirFiltroDasTarefas: vi.fn(),
}));

const tela = () => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <TarefasClient podeEditar filtroInicial="todos" />
  </QueryClientProvider>
);

describe("TarefasClient — o dia no título é o de quem olha", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [] }))));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("⭐ o servidor (UTC) não escreve data nenhuma: às 20h do Equador ele já está amanhã", () => {
    const html = renderToString(tela());
    expect(html).toMatch(/data-testid="tarefas-dia-de-hoje"[^>]*><\/span>/);
  });

  it("no navegador, mostra o dia local", () => {
    render(tela());
    const esperado = new Intl.DateTimeFormat("es-EC", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
    expect(screen.getByTestId("tarefas-dia-de-hoje")).toHaveTextContent(esperado);
  });
});
