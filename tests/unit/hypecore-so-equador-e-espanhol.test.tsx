// @vitest-environment jsdom
/**
 * HYPECORE vende SÓ no Ecuador e a interface é SÓ em espanhol (decisão do dono:
 * "nunca vou apuntar a Brasil ni a Portugal" e "no quiero la opción de cambiar
 * entre español y portugués").
 *
 * O que este arquivo prende:
 *  - o seletor de país oferece apenas Ecuador (os perfis BR/PT continuam no
 *    registro, escondidos), e Ecuador traz lei, autoridade, documento e calendário;
 *  - o resolvedor de idioma das TELAS devolve `es` seja qual for a preferência;
 *  - nenhuma tela renderiza seletor de idioma (topo, perfil, organização).
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TenantForm } from "@/app/app/settings/tenant/_form";
import { ProfileForm } from "@/app/app/settings/profile/_form";
import { UserMenu } from "@/components/shell/UserMenu";
import { anonymize, detectResidualPii, padroesDePii } from "@/lib/ai/anonymize";
import { perfilDaEmpresaNova } from "@/lib/auth/perfil-da-empresa-nova";
import { IdiomaProvider } from "@/lib/i18n/IdiomaProvider";
import { idiomaDoVisitante } from "@/lib/i18n/idiomaAnonimo";
import { idiomaDaInterface } from "@/lib/i18n/idiomas";
import {
  citacaoDaLei,
  isValidCedulaEc,
  PAIS_DA_ORGANIZACAO_NOVA,
  PAISES_OFERECIDOS,
  PERFIS_DO_PAIS,
  paisesOferecidos,
  perfilDoPais,
} from "@/lib/legal/perfil-do-pais";
import { HOLIDAYS_EC_ISO, ULTIMO_ANO_COBERTO } from "@/lib/lgpd/holidays-ec";
import { computeDueAt } from "@/lib/lgpd/sla";
import type { TenantInput } from "@/lib/schemas/settings";

vi.mock("@/app/actions/settings/updateTenant", () => ({
  updateTenant: vi.fn(async () => ({ ok: true })),
}));
vi.mock("@/app/actions/settings/updateProfile", () => ({
  updateProfile: vi.fn(async () => ({ ok: true })),
}));
vi.mock("@/hooks/auth/AuthProvider", () => ({
  useUser: () => ({ full_name: "Ana", email: "ana@exemplo.invalid", avatar_url: null, is_platform_admin: false }),
  useAuth: () => ({ signOut: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
}));
vi.mock("@/components/theme/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "accept-language": "pt-BR,pt;q=0.9" }) }));

afterEach(cleanup);

const BASE: TenantInput = {
  display_name: "Empresa",
  legal_name: "Empresa S.A.",
  cnpj: null,
  country: "EC",
  timezone: "America/Guayaquil",
  locale: "es",
  currency: "USD",
  media_retention_days: 365,
  media_retention_enforced: true,
  dpo_email: null,
  privacy_policy_url: null,
};

describe("país: só Ecuador", () => {
  it("o seletor oferece apenas EC, mesmo com BR e PT no registro", () => {
    expect(paisesOferecidos().map((p) => p.codigo)).toEqual(["EC"]);
    expect(Object.keys(PERFIS_DO_PAIS)).toEqual(expect.arrayContaining(["BR", "PT", "EC"]));
    expect(PAISES_OFERECIDOS).toEqual(["EC"]);
    expect(PAIS_DA_ORGANIZACAO_NOVA).toBe("EC");
  });

  it("o perfil de Ecuador traz lei, autoridade, documento, empresa, telefone e fuso", () => {
    const ec = perfilDoPais("EC");
    expect(ec.codigo).toBe("EC");
    expect(ec.nome).toBe("Ecuador");
    expect(ec.lei?.nome).toBe("LOPDP");
    expect(ec.lei?.numero).toContain("Registro Oficial Suplemento 459");
    expect(ec.lei?.numero).toContain("26-may-2021");
    expect(ec.lei?.revisada).toBe(true);
    // A revisão por IA é só do perfil de Portugal (o aviso da tela fala de RGPD).
    expect(ec.lei?.revisadaPorIa).toBeUndefined();
    expect(citacaoDaLei(ec)).toContain("LOPDP");
    expect(ec.autoridadeDeSupervisao?.nome).toBe("Superintendencia de Protección de Datos Personales");
    expect(ec.documento.rotulo).toBe("Cédula de identidad");
    expect(ec.empresa.rotuloNumero).toBe("RUC");
    expect(ec.telefoneExemplo).toMatch(/^\+593/);
    expect(ec.fusoDoSugerido).toBe("America/Guayaquil");
    expect(ec.idioma).toBe("es");
  });

  it("a cédula confere o dígito verificador (módulo 10) e a forma", () => {
    expect(isValidCedulaEc("1710034065")).toBe(true);
    expect(perfilDoPais("EC").documento.valida("171003406-5")).toBe(true);
    expect(perfilDoPais("EC").documento.normaliza("171003406-5")).toBe("1710034065");
    expect(isValidCedulaEc("1710034066")).toBe(false); // verificador trocado
    expect(isValidCedulaEc("1111111111")).toBe(false); // repetida
    expect(isValidCedulaEc("9910034065")).toBe(false); // província inexistente
    expect(isValidCedulaEc("1760034065")).toBe(false); // terceiro dígito ≥ 6
    expect(isValidCedulaEc("17100340")).toBe(false); // curta
    expect(perfilDoPais("EC").documento.valida("52998224725")).toBe(false); // CPF brasileiro
  });

  it("o calendário do prazo salta os feriados do Ecuador (Carnaval, 24 de maio…)", () => {
    expect(HOLIDAYS_EC_ISO).toEqual(
      expect.arrayContaining(["2026-02-16", "2026-02-17", "2026-04-03", "2026-05-24", "2026-08-10", "2026-10-09", "2026-11-02", "2026-11-03"]),
    );
    expect(HOLIDAYS_EC_ISO.some((d) => d.startsWith(`${ULTIMO_ANO_COBERTO}-`))).toBe(true);
    // 13/02/2026 (sexta) + 1 dia útil: segunda 16 e terça 17 são Carnaval → quarta 18.
    const feriados = new Set(perfilDoPais("EC").calendario.feriados);
    expect(computeDueAt(new Date("2026-02-13T12:00:00Z"), 1, feriados).toISOString()).toBe("2026-02-18T00:00:00.000Z");
  });

  it("o anonimizador redige cédula e telefone equatorianos, e deixa o celular local em paz", () => {
    const padroes = padroesDePii([perfilDoPais("EC")]);
    const r = anonymize("mi cédula es 1710034065 y mi celular +593 99 123 4567", padroes);
    expect(r.anonymized).toContain("[CEDULA]");
    expect(r.anonymized).toContain("[TELEFONE]");
    expect(r.anonymized).not.toContain("1710034065");
    // 0991234567 (celular local): tercer dígito 9 → no es cédula (lo atrapa el
    // patrón universal de teléfono, no el de cédula).
    expect(detectResidualPii("llámame al 0991234567", padroes)).not.toBe("cedulaEC");
  });

  it("a empresa nova nasce em EC, USD, es e no fuso do navegador (ou Guayaquil)", () => {
    expect(perfilDaEmpresaNova({ idioma: "pt-BR", acceptLanguage: "pt-BR" })).toEqual({
      locale: "es",
      timezone: "America/Guayaquil",
      currency: "USD",
      country: "EC",
    });
    expect(perfilDaEmpresaNova({ fuso: "America/Bogota" }).timezone).toBe("America/Bogota");
  });

  it("Configurações › Organização mostra Ecuador mesmo se a org gravou BR, e não tem seletor de idioma", () => {
    render(
      <IdiomaProvider locale="es">
        <TenantForm initial={{ ...BASE, country: "BR", locale: "pt-BR", timezone: "America/Sao_Paulo" }} />
      </IdiomaProvider>,
    );
    expect(screen.getByLabelText("País")).toHaveTextContent("Ecuador");
    expect(screen.queryByLabelText("Idioma")).toBeNull();
    expect(screen.queryByText(/Português|Español/)).toBeNull();
  });
});

describe("idioma: só espanhol, sem seletor", () => {
  it("o resolvedor das telas devolve es seja qual for o valor gravado", async () => {
    for (const bruto of ["pt-BR", "pt-PT", "es", "en-US", "", null, undefined, "lixo"]) {
      expect(idiomaDaInterface(bruto)).toBe("es");
      expect(await idiomaDoVisitante(bruto)).toBe("es");
    }
    // Navegador em português e sem preferência salva: continua es.
    expect(await idiomaDoVisitante(null)).toBe("es");
  });

  it("o topo não renderiza seletor de idioma", () => {
    render(
      <IdiomaProvider locale="es">
        <UserMenu />
      </IdiomaProvider>,
    );
    expect(screen.queryByTestId("seletor-de-idioma")).toBeNull();
    expect(screen.queryByLabelText(/^Idioma/)).toBeNull();
  });

  it("o perfil não renderiza seletor de idioma", () => {
    render(
      <IdiomaProvider locale="es">
        <ProfileForm
          email="ana@exemplo.invalid"
          initialFullName="Ana"
          initialAvatarUrl={null}
          initialLocale="es"
          initialTimezone="America/Guayaquil"
        />
      </IdiomaProvider>,
    );
    expect(screen.queryByLabelText("Idioma")).toBeNull();
    expect(screen.queryByText(/Seguir o idioma da empresa|Seguir el idioma/)).toBeNull();
  });
});
