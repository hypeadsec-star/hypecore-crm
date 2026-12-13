import { UsersClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const generateMetadata = () => tituloDaTela((t) => t("Usuários — Admin Plataforma"));

export default function AdminUsersPage() {
  return <UsersClient />;
}
