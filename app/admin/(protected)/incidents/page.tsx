import { IncidentsClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Incidentes — Admin Plataforma"));

export default function AdminIncidentsPage() {
  return <IncidentsClient />;
}
