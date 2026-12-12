import { AuditDetailClient } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo-da-tela";

interface AuditDetailPageProps {
  params: Promise<{ entryId: string }>;
}

export const generateMetadata = () => tituloDaTela((t) => t("Audit Entry — Admin"));

export default async function AuditDetailPage({ params }: AuditDetailPageProps) {
  const { entryId } = await params;
  return <AuditDetailClient entryId={entryId} />;
}
