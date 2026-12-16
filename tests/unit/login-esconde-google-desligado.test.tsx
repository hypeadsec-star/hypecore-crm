/**
 * 0.4.4 — el botón "Entrar con Google" solo aparece cuando el proveedor está
 * habilitado en la instalación. Antes salía siempre y, al pulsarlo, respondía
 * "Google no está habilitado en esta instalación".
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  estado: vi.fn(),
}));

vi.mock("@/lib/auth/provedor-google", () => ({ estadoDoProvedorGoogle: mocks.estado }));
vi.mock("@/lib/branding/saida", () => ({ marcaDaSaida: vi.fn(async () => ({ nome: "HYPECORE" })) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { getUser: vi.fn(async () => ({ data: { user: null } })) } })),
}));
vi.mock("@/lib/i18n/idiomaAnonimo", () => ({ idiomaDoVisitante: vi.fn(async () => "es") }));
vi.mock("@/lib/i18n/dicionario", () => ({ traduzir: (texto: string) => texto }));
vi.mock("@/components/auth/LoginForm", () => ({ LoginForm: () => null }));
vi.mock("@/components/auth/EntrarComGoogle", () => ({ EntrarComGoogle: () => <span>BOTON-GOOGLE</span> }));

async function render() {
  const { default: LoginPage } = await import("@/app/(public)/login/page");
  return renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }));
}

describe("botón de Google en la pantalla de entrada", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.estado.mockReset();
  });

  it("no aparece cuando Google está apagado en la instalación", async () => {
    mocks.estado.mockResolvedValue("desligado");
    expect(await render()).not.toContain("BOTON-GOOGLE");
  });

  it("aparece cuando Google está encendido", async () => {
    mocks.estado.mockResolvedValue("ligado");
    expect(await render()).toContain("BOTON-GOOGLE");
  });

  it("si no se pudo leer el estado, sigue visible (el clic avisa)", async () => {
    mocks.estado.mockResolvedValue("desconhecido");
    expect(await render()).toContain("BOTON-GOOGLE");
  });
});
