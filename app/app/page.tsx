import { redirect } from "next/navigation";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { modulosLigados } from "@/lib/instalacao/modulos";
import { homeDaInterface } from "@/lib/navigation/interface";
import { capacidadesDaOrganizacao } from "@/lib/organizacao/capacidades";
import { createAdminClient } from "@/lib/supabase/admin";
export default async function AppHome() {
  const user = await requireAuth();
  const org = await resolveActiveOrg(user);
  // A entrada só pode ser uma porta que o menu mostraria: com a lista dos módulos e das
  // capacidades ligados, `inicio` apontando para módulo desligado cai na regra de sempre.
  const admin = createAdminClient();
  const [modulos, capacidades] = org
    ? await Promise.all([modulosLigados(admin, org.orgId), capacidadesDaOrganizacao(admin, org.orgId)])
    : [undefined, undefined];
  redirect(
    homeDaInterface(
      org?.interface_settings,
      user.is_platform_admin && !user.support,
      org?.role ?? null,
      modulos,
      capacidades,
    ),
  );
}
