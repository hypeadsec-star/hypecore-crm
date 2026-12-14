import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { IdiomaProvider } from "@/lib/i18n/IdiomaProvider";
import { traduzir } from "@/lib/i18n/dicionario";
import { ProfileForm } from "./_form";

/**
 * A tela de perfil em espanhol — o que ela MOSTRA e o que ela NÃO pode perder.
 *
 * 1. SEM SELETOR DE IDIOMA (HYPECORE: só espanhol): o campo saiu da tela.
 * 2. VOZ: o espanhol é tuteio neutro ("Escribe", "Elige"). Reintroduzir
 *    voseo ("Escribí") reprova o caso 3.
 */

vi.mock("@/app/actions/settings/updateProfile", () => ({
  updateProfile: vi.fn(async () => ({ ok: true })),
}));

function renderForm(locale: "pt-BR" | "es", initialLocale: "pt-BR" | "es") {
  return render(
    <IdiomaProvider locale={locale}>
      <ProfileForm
        email="dona@empresa.com"
        initialFullName="Dona da Empresa"
        initialAvatarUrl={null}
        initialLocale={initialLocale}
        initialTimezone="America/Sao_Paulo"
      />
    </IdiomaProvider>,
  );
}

describe("ProfileForm em espanhol", () => {
  it("não há campo de idioma: a interface é só em espanhol", () => {
    renderForm("es", "es");
    expect(screen.queryByRole("combobox", { name: "Idioma" })).toBeNull();
    expect(screen.queryByText("Español")).toBeNull();
  });

  it("com locale es, os rótulos vêm do dicionário", () => {
    renderForm("es", "es");
    expect(screen.getByText("Nombre completo")).toBeTruthy();
    expect(screen.getByText("Zona horaria")).toBeTruthy();
    expect(screen.queryByText("Nome completo")).toBeNull();
  });

  it("a voz do espanhol é tuteio neutro — voseo reprova", () => {
    expect(traduzir("Escreva uma mensagem…", "es")).toBe("Escribe un mensaje…");
    expect(traduzir("Escolha um modelo aprovado…", "es")).toBe("Elige una plantilla aprobada…");
  });
});
