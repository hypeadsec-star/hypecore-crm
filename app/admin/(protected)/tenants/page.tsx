import { TenantsClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Tenants — Admin Plataforma"));

export default function AdminTenantsPage() {
  return <TenantsClient />;
}
