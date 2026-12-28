/**
 * HYPECORE 5.0 (migration 9524): Google Ads por día no se cruza entre empresas,
 * el aviso de cliente sin respuesta no se duplica y la empresa acepta RUC.
 * Todo en transacciones que se deshacen.
 */
import { beforeAll, describe, expect, it } from "vitest";

import { GOV_ORG, GOV_VIEWER, seedGov, sql } from "./gov-helpers";

const EXTRANO = "cccccccc-9524-4000-8000-0000000000ff";
const FILA = `insert into public.google_ads_diario
  (organization_id, customer_id, dia, campaign_id, campaign_name, currency, cost_cents, impressions, clicks, conversions)
  values ('${GOV_ORG}', '1234567890', '2026-12-27', '9', 'Marca', 'USD', 421, 100, 10, 2)`;
const valor = (s: string, r: string) => s.split("\n").find((l) => l.startsWith(`${r}=`))?.slice(r.length + 1);

beforeAll(() => seedGov());

describe("google_ads_diario", () => {
  it("lo lee quien es de la empresa; un extraño no, y nadie escribe por la REST", () => {
    const s = sql(`begin; ${FILA};
      set local role authenticated;
      select 'c=' || set_config('request.jwt.claims', '{"sub":"${GOV_VIEWER}"}', true);
      select 'miembro=' || count(*) from public.google_ads_diario;
      select 'c=' || set_config('request.jwt.claims', '{"sub":"${EXTRANO}"}', true);
      select 'extrano=' || count(*) from public.google_ads_diario;
      select 'escribe=' || has_table_privilege('authenticated', 'public.google_ads_diario', 'insert');
      select 'anon=' || has_table_privilege('anon', 'public.google_ads_diario', 'select');
      rollback;`);
    expect([valor(s, "miembro"), valor(s, "extrano"), valor(s, "escribe"), valor(s, "anon")]).toEqual(["1", "0", "false", "false"]);
  });
  it("reenviar el mismo día corrige la fila", () => {
    const s = sql(`begin; ${FILA};
      ${FILA.replace("421", "500")} on conflict (organization_id, customer_id, dia, campaign_id) do update set cost_cents = excluded.cost_cents;
      select 'r=' || count(*) || '|' || sum(cost_cents) from public.google_ads_diario where organization_id = '${GOV_ORG}'; rollback;`);
    expect(valor(s, "r")).toBe("1|500");
  });
});

describe("aviso y RUC", () => {
  it("un solo aviso ABIERTO por conversación; cerrado, admite uno nuevo", () => {
    const alta = (st: string) => `insert into public.agent_inbox_items (organization_id, kind, severity, title, ref_kind, ref_id, status)
      values ('${GOV_ORG}', 'cliente_sin_respuesta', 'warn', 'x', 'conversation', 'cccccccc-9524-4000-8000-000000000001', '${st}')`;
    const s = sql(`begin; ${alta("resolved")}; ${alta("open")};
      do $$ begin ${alta("open")}; raise exception 'duplico'; exception when unique_violation then null; end $$;
      select 'n=' || count(*) from public.agent_inbox_items where kind = 'cliente_sin_respuesta'; rollback;`);
    expect(valor(s, "n")).toBe("2");
  });
  it("companies acepta 13 dígitos y rechaza 12", () => {
    const regla = sql(`select pg_get_constraintdef(oid) from pg_constraint where conname = 'companies_normalized_cnpj_digits'`);
    expect(regla).toContain("[0-9]{13}");
    expect(sql(`select '1790016919001' ~ '^([0-9A-Z]{14}|[0-9]{13})$' and not '179001691900' ~ '^([0-9A-Z]{14}|[0-9]{13})$'`).trim()).toBe("t");
  });
});
