import { idiomaDaInterface, type Idioma } from "@/lib/i18n/idiomas";

/**
 * O idioma de quem ainda não tem sessão (ou cujo perfil não tem `locale`
 * salvo) — as telas públicas (login, signup, convite, legal) ficam fora de
 * `app/app/layout.tsx`: sem `IdiomaProvider`, sem membership, sem
 * organização de quem consultar.
 *
 * É SEMPRE espanhol (decisão do dono da HYPECORE: a interface é só em
 * espanhol, sem seletor). Nem a preferência salva nem o `Accept-Language` do
 * navegador decidem mais; a função segue assíncrona e com a mesma assinatura
 * para as dezenas de páginas públicas que a chamam não mudarem.
 *
 * Server-only por herança (era `next/headers`): `lib/i18n/idiomas.ts` continua
 * puro porque componente cliente o importa.
 */
export async function idiomaDoVisitante(
  localeBruto: string | null | undefined,
): Promise<Idioma> {
  return idiomaDaInterface(localeBruto);
}
