/**
 * PUT /api/v1/agenda/google/nomes-dos-eventos — o opt-in de privacidade.
 *
 * Prende: só a DONA da conexão (filtro por `user_id` da sessão), Zod estrito,
 * ligar refaz a leitura, desligar APAGA o nome já guardado, e a trilha de auditoria.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminClient } from "@/lib/supabase/admin";

vi.mock("@/lib/audit", () => ({
  audit: vi.fn(async () => undefined),
  isServiceRoleConfigured: vi.fn(() => true),
}));
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

const ORG = "22222222-2222-4222-8222-222222222222";
const ANA = "11111111-1111-4111-8111-111111111111";
const CONEXAO = "33333333-3333-4333-8333-333333333333";

let gravacoes: Array<{ tabela: string; linha: Record<string, unknown>; filtros: Array<[string, unknown]> }> = [];
let filtrosDaLeitura: Array<[string, unknown]> = [];
let conexoes: Array<{ id: string }> = [];

function pedido(corpo: unknown): NextRequest {
  return new NextRequest("https://crm.exemplo/api/v1/agenda/google/nomes-dos-eventos", {
    method: "PUT",
    body: JSON.stringify(corpo),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  gravacoes = [];
  filtrosDaLeitura = [];
  conexoes = [{ id: CONEXAO }];
  vi.mocked(requireRole).mockResolvedValue({
    ok: true,
    user: { id: ANA } as never,
    org: { orgId: ORG } as never,
  });
  vi.mocked(createAdminClient).mockReturnValue({
    from: (tabela: string) => ({
      select: () => {
        const cadeia = {
          eq: (c: string, v: unknown) => {
            filtrosDaLeitura.push([c, v]);
            return cadeia;
          },
          neq: () => cadeia,
          then: (r: (v: unknown) => unknown) => r({ data: conexoes, error: null }),
        };
        return cadeia;
      },
      update: (linha: Record<string, unknown>) => {
        const registro = { tabela, linha, filtros: [] as Array<[string, unknown]> };
        gravacoes.push(registro);
        const cadeia = {
          eq: (c: string, v: unknown) => {
            registro.filtros.push([c, v]);
            return cadeia;
          },
          in: () => cadeia,
          then: (r: (v: unknown) => unknown) => r({ error: null }),
        };
        return cadeia;
      },
    }),
  } as never);
});

describe("PUT /api/v1/agenda/google/nomes-dos-eventos", () => {
  it("só mexe na conexão de QUEM CHAMOU, no tenant da sessão", async () => {
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    const r = await PUT(pedido({ ativo: true }));
    expect(r.status).toBe(200);
    expect(filtrosDaLeitura).toContainEqual(["organization_id", ORG]);
    expect(filtrosDaLeitura).toContainEqual(["user_id", ANA]);
    const opcao = gravacoes.find((g) => g.tabela === "calendar_connections");
    expect(opcao?.linha).toEqual({ share_event_titles: true });
    expect(opcao?.filtros).toContainEqual(["user_id", ANA]);
  });

  it("não aceita user_id no corpo — gestor não liga a agenda de outra pessoa", async () => {
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    const r = await PUT(pedido({ ativo: true, user_id: "99999999-9999-4999-8999-999999999999" }));
    expect(r.status).toBe(422);
    expect(gravacoes).toEqual([]);
  });

  it("corpo inválido é 422 e não grava nada", async () => {
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    expect((await PUT(pedido({ ativo: "sim" }))).status).toBe(422);
    expect((await PUT(pedido({}))).status).toBe(422);
    expect(gravacoes).toEqual([]);
  });

  it("LIGAR zera o cursor das agendas para refazer a janela", async () => {
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    await PUT(pedido({ ativo: true }));
    const leitura = gravacoes.find((g) => g.tabela === "calendar_connection_calendars");
    expect(leitura?.linha).toMatchObject({ sync_token: null, sync_cursor: null });
    expect(gravacoes.find((g) => g.tabela === "calendar_external_events")).toBeUndefined();
  });

  it("DESLIGAR apaga o nome e a cor já guardados", async () => {
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    await PUT(pedido({ ativo: false }));
    const limpeza = gravacoes.find((g) => g.tabela === "calendar_external_events");
    expect(limpeza?.linha).toEqual({ title: null, color_id: null });
    expect(limpeza?.filtros).toContainEqual(["organization_id", ORG]);
  });

  it("sem conexão própria é 404 e não audita", async () => {
    conexoes = [];
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    expect((await PUT(pedido({ ativo: true }))).status).toBe(404);
    expect(audit).not.toHaveBeenCalled();
  });

  it("audita uma linha por conexão", async () => {
    const { PUT } = await import("@/app/api/v1/agenda/google/nomes-dos-eventos/route");
    await PUT(pedido({ ativo: true }));
    expect(audit).toHaveBeenCalledTimes(1);
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "agenda.google.nomes_dos_eventos_alterado",
        organizationId: ORG,
        resourceId: CONEXAO,
        metadata: expect.objectContaining({ ativo: true, user_id: ANA }),
      }),
    );
  });
});

// Este teste isola o handler; autoridade de suporte é exercitada na suíte própria.
vi.mock("@/lib/impersonate/support", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/impersonate/support")>()),
  requireSupportWrite: vi.fn(async () => null),
  authenticatedSessionId: vi.fn(async () => "f2200000-0000-4000-8000-000000000099"),
}));
