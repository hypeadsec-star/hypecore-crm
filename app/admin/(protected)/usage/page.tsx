import { UsageClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Uso & Custo — Admin Plataforma"));

export default function AdminUsagePage() {
  return <UsageClient />;
}
