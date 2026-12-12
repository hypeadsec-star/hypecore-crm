
import { PlanosDeTarefa } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const dynamic = "force-dynamic";
export const generateMetadata = () => tituloDaTela((t) => t("Planos de tarefa"));

export default function PaginaDePlanosDeTarefa() {
  return <PlanosDeTarefa />;
}
