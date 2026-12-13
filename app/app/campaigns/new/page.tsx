
import { moduloLigado } from "@/lib/instalacao/modulos";
import { createAdminClient } from "@/lib/supabase/admin";

import { NovaCampanha } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const dynamic = "force-dynamic";
export const generateMetadata = () => tituloDaTela((t) => t("Nova campanha"));

export default async function NovaCampanhaPage() {
  // Doc 305 (A): a opção "E-mail" segue o módulo `campanha_por_email`, desligado de fábrica.
  return <NovaCampanha emailLigado={await moduloLigado(createAdminClient(), "campanha_por_email")} />;
}
