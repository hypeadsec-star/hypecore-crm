import { PlatformAdminsClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Platform Admins — Admin Plataforma"));

export default function AdminPlatformAdminsPage() {
  return <PlatformAdminsClient />;
}
