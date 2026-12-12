import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { PainelDeAtendimento } from "./_components/PainelDeAtendimento";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

export const dynamic = "force-dynamic";
export const generateMetadata = () => tituloDaTela((t) => t("Painel de atendimento"));

export default async function PainelPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  return <PainelDeAtendimento />;
}
