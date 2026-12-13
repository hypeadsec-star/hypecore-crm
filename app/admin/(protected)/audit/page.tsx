import { AuditClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Audit Log — Admin"));

export default function AdminAuditPage() {
  return <AuditClient />;
}
