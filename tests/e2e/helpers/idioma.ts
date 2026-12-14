import { expect, type Page } from "@playwright/test";

/**
 * A interface é SÓ em espanhol (decisão do dono da HYPECORE) e não há seletor
 * de idioma na tela. Este helper ficou para os specs que o chamavam: pedir
 * `es` apenas confere que a página já está em espanhol; pedir `pt-BR` é um
 * erro, porque não existe mais caminho de tela para isso.
 */
export async function trocarIdiomaPelaTela(page: Page, codigo: "pt-BR" | "es"): Promise<void> {
  if (codigo !== "es") {
    throw new Error("A interface é só em espanhol: não há como trocar para " + codigo);
  }
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
}
