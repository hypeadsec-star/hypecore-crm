/**
 * Com que idioma, fuso, moeda e país uma empresa nasce no cadastro aberto.
 *
 * ─── O defeito ─────────────────────────────────────────────────────────────
 *
 * Quem abria `/signup` em espanhol (o `Accept-Language` do navegador decide a
 * tela pública), confirmava o e-mail — e caía num onboarding inteiro em
 * português. `signUp` não guardava o idioma de quem se cadastrava, e a
 * organização nascia com os DEFAULTS da coluna: `pt-BR`, `America/Sao_Paulo`,
 * `BRL`, sem país. Como a interface de quem não escolheu idioma próprio segue o
 * da organização ativa (`lib/auth/server.ts`), a pessoa que se cadastrou numa
 * tela em espanhol passava a ver o produto em português.
 *
 * ─── A regra (HYPECORE: só Ecuador, só espanhol) ───────────────────────────
 *
 * O dono decidiu vender apenas no Ecuador e só em espanhol. Toda empresa nasce,
 * portanto, com `locale = es`, país `EC` (o único em `paisesOferecidos`), moeda
 * `USD` e o fuso do NAVEGADOR quando ele é um fuso oferecido — senão
 * `America/Guayaquil`. As pistas de idioma (`idioma`, `acceptLanguage`) não
 * decidem mais nada: ficam na assinatura para o `signUp` não mudar de contrato.
 *
 * Pura de propósito: quem a chama decide de onde vêm as pistas (metadados do
 * cadastro, URL de volta do Google, cabeçalho), e o teste a mede sem banco.
 */
import { PAIS_DA_ORGANIZACAO_NOVA } from "@/lib/legal/perfil-do-pais";
import { idiomaDaInterface, normalizarIdioma, type Idioma } from "@/lib/i18n/idiomas";
import { type MoedaServida } from "@/lib/money";
import { FUSO_DA_HYPECORE, FUSOS_OFERECIDOS, fusoValido } from "@/lib/tempo/fusos";

/** As pistas que o cadastro tem de quem está chegando. Todas não confiáveis. */
export interface PistasDoCadastro {
  /** O idioma em que a tela de cadastro foi desenhada (`es`, `pt-BR`). */
  idioma?: string | null;
  /** `Intl.DateTimeFormat().resolvedOptions().timeZone` do navegador. */
  fuso?: string | null;
  /** O cabeçalho `Accept-Language` cru. */
  acceptLanguage?: string | null;
}

/** As colunas de `organizations` que o nascimento grava. Ausente = default da coluna. */
export interface PerfilDaEmpresaNova {
  locale: Idioma;
  timezone?: string;
  currency?: MoedaServida;
  country?: string;
}

/** O fuso da empresa nova que não trouxe fuso oferecido: o do Ecuador. */
const FUSO_DA_EMPRESA_NOVA = FUSO_DA_HYPECORE;

export function perfilDaEmpresaNova(pistas: PistasDoCadastro): PerfilDaEmpresaNova {
  // O idioma é sempre o da interface (só espanhol); `normalizarIdioma` já o decide.
  const locale = idiomaDaInterface();

  const fusoBruto = pistas.fuso?.trim() ?? "";
  // Só um fuso que as telas de configuração conseguem MOSTRAR: fora da lista, o
  // <select> de Configurações exibiria outro fuso enquanto a coluna guarda este.
  const fusoDoNavegador =
    fusoBruto !== "" && fusoValido(fusoBruto) && FUSOS_OFERECIDOS.some((f) => f.codigo === fusoBruto)
      ? fusoBruto
      : null;

  // A HYPECORE vende só no Ecuador (decisão do dono): a empresa nasce com o país
  // EC (o único oferecido), em dólar (`USD` é servido) e no fuso do navegador
  // quando ele é um fuso oferecido; senão, o de Quito/Guayaquil.
  const currency: MoedaServida = "USD";
  return {
    locale,
    timezone: fusoDoNavegador ?? FUSO_DA_EMPRESA_NOVA,
    currency,
    country: PAIS_DA_ORGANIZACAO_NOVA,
  };
}

/**
 * As pistas que o `signUp` guarda no `user_metadata` para o provisionamento ler
 * no `/auth/confirm`. Chaves PRÓPRIAS, e não `locale`/`timezone`: essas duas são
 * a preferência PESSOAL da pessoa (`lib/auth/server.ts`), e gravá-las no cadastro
 * faria uma troca posterior do idioma da empresa não alcançar quem a criou.
 */
export const CHAVE_IDIOMA_DO_CADASTRO = "idioma_do_cadastro";
export const CHAVE_FUSO_DO_CADASTRO = "fuso_do_cadastro";

/** Saneia as pistas antes de irem para o `user_metadata` (ou para a URL do Google). */
export function pistasParaGuardar(bruto: { idioma?: unknown; fuso?: unknown }): {
  idioma?: Idioma;
  fuso?: string;
} {
  const idioma =
    typeof bruto.idioma === "string" && normalizarIdioma(bruto.idioma) === bruto.idioma
      ? (bruto.idioma as Idioma)
      : undefined;
  const fuso =
    typeof bruto.fuso === "string" && bruto.fuso.length <= 64 && fusoValido(bruto.fuso) ? bruto.fuso : undefined;
  return { ...(idioma ? { idioma } : {}), ...(fuso ? { fuso } : {}) };
}
