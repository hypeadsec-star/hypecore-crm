// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { cabecalhosQueOProxyEntrega } from "./helpers/cabecalhos-do-proxy";

/**
 * URLs em espanhol no `proxy.ts` (`lib/navigation/slugs-es.ts`), com o
 * `NextResponse` REAL: o rewrite precisa aparecer como `x-middleware-rewrite`
 * apontando ao caminho interno, e o `x-pathname` que o Server Component lê tem
 * que ser o interno (é com ele que as guardas comparam).
 */
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u-1" } }, error: null }) },
  }),
}));

async function rodar(url: string, init?: { method?: string; headers?: Record<string, string> }) {
  const { proxy } = await import("@/proxy");
  const { NextRequest } = await import("next/server");
  return proxy(new NextRequest(url, init));
}

const HTML = { accept: "text/html" };

describe("proxy: URLs em espanhol", () => {
  it("caminho espanhol é reescrito para o interno e a barra não muda", async () => {
    const r = await rodar("https://crm.exemplo/app/settings/actualizacion?x=1", { headers: HTML });
    expect(r.status).toBe(200);
    expect(r.headers.get("x-middleware-rewrite")).toBe(
      "https://crm.exemplo/app/settings/atualizacao?x=1",
    );
    expect(r.headers.get("location")).toBeNull();
  });

  it("x-pathname entregue à página é o interno", async () => {
    const h = await cabecalhosQueOProxyEntrega("https://crm.exemplo/app/operacion/reportes", HTML);
    expect(h.get("x-pathname")).toBe("/app/operacao/relatorios");
  });

  it("documento por caminho português redireciona (307) para o espanhol, com a query", async () => {
    const r = await rodar("https://crm.exemplo/app/settings/atualizacao?x=1", { headers: HTML });
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://crm.exemplo/app/settings/actualizacion?x=1");
  });

  it("RSC e POST em caminho português não redirecionam", async () => {
    const rsc = await rodar("https://crm.exemplo/app/vendas?_rsc=abc", { headers: { rsc: "1" } });
    expect(rsc.status).toBe(200);
    expect(rsc.headers.get("location")).toBeNull();
    const post = await rodar("https://crm.exemplo/app/vendas", { method: "POST", headers: HTML });
    expect(post.headers.get("location")).toBeNull();
  });

  it("/api não é tocado", async () => {
    const r = await rodar("https://crm.exemplo/api/v1/vendas", { headers: HTML });
    expect(r.headers.get("location")).toBeNull();
    expect(r.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
