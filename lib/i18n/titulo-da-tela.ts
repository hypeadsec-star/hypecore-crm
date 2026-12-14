/**
 * O TÍTULO DA ABA DE QUALQUER TELA, no idioma de quem a abre.
 *
 * As páginas declaravam `export const metadata = { title: "Início" }`: um objeto fixo, montado antes de qualquer
 * requisição, que não tem como saber o idioma de quem abre. Com a organização em espanhol, o corpo da tela saía em
 * espanhol e a aba seguia « Início · Marca » — a primeira coisa que se lê, e a que fica na barra de favoritos.
 *
 * O idioma é o MESMO que a casca entrega ao `IdiomaProvider`: `loadAuthUser().idioma` (pessoa → organização ativa →
 * padrão). `loadAuthUser` é `cache()` do React, e o Next compartilha esse cache entre `generateMetadata` e a
 * renderização da mesma requisição — então o título não custa uma consulta a mais para quem já está dentro do app.
 * Sem sessão (termos, privacidade, consentimento do OAuth), vale o que `idiomaDoVisitante` decide para quem chega.
 *
 * NUNCA lança: um título não pode derrubar a tela. Falhou a leitura da sessão, o idioma cai para o do visitante.
 *
 * As telas de acesso do grupo `(public)` seguem com `tituloDaTelaPublica`, que espelha a expressão de idioma do corpo
 * delas. O título chega como função que recebe o tradutor — `tituloDaTela((t) => t("Início"))` — pelo mesmo motivo
 * de lá: o literal mora na página, onde a cerca `i18n-espanhol-cobre-a-tela` o vê.
 */
import type { Metadata } from "next";

import { loadAuthUser } from "@/lib/auth/server";
import { traduzir } from "@/lib/i18n/dicionario";
import { idiomaDoVisitante } from "@/lib/i18n/idiomaAnonimo";
import { IDIOMA_DA_INTERFACE, type Idioma } from "@/lib/i18n/idiomas";

/** O idioma de quem abre a tela, para o que vive fora do corpo dela (título, descrição). */
export async function idiomaDaAba(): Promise<Idioma> {
  try {
    const user = await loadAuthUser();
    if (user) return user.idioma;
  } catch {
    // Sessão ilegível ou leitura falhou: o título segue pelo visitante, a tela decide o resto.
  }
  try {
    return await idiomaDoVisitante(null);
  } catch {
    return IDIOMA_DA_INTERFACE;
  }
}

export async function tituloDaTela(titulo: (t: (texto: string) => string) => string): Promise<Metadata> {
  const idioma = await idiomaDaAba();
  return { title: titulo((texto) => traduzir(texto, idioma)) };
}
