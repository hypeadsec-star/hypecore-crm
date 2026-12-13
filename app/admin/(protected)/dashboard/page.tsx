import { DashboardClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Dashboard — Admin Plataforma"));

export default function AdminDashboardPage() {
  return <DashboardClient />;
}
