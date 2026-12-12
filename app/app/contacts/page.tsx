import { ContactsListClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const dynamic = "force-dynamic";
export const generateMetadata = () => tituloDaTela((t) => t("Contatos"));

export default function ContactsPage() {
  return <ContactsListClient />;
}
