
import { ColdCall } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const dynamic = "force-dynamic";
export const generateMetadata = () => tituloDaTela((t) => t("Cold Call"));

export default function ColdCallPage() {
  return <ColdCall />;
}
