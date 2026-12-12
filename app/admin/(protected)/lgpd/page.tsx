import { LgpdAdminClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("LGPD — Admin"));

export default function AdminLgpdPage() {
  return <LgpdAdminClient />;
}
