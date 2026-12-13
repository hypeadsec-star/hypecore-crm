import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

/**
 * HYPECORE: AS SEMENTES SEGUEM O IDIOMA DA ORGANIZAÇÃO (migration 9514).
 *
 * Instalação em espanhol nascia com DADO em português: o funil "Pedidos" com
 * "Carrinho abandonado", o vocabulário com won = "Pago" e a agenda com "Reunião".
 * Tradução de tela não alcança linha gravada.
 *
 * Quatro metades:
 *  1. `pt-BR` continua EXATAMENTE como antes (nomes, vocabulário padrão);
 *  2. `es` nasce em espanhol, com os MESMOS slugs (quem reconhece a etapa
 *     semeada, como `fn_ligar_funil_pulado`, lê o slug);
 *  3. o backfill renomeia só organização `es` e só o nome idêntico à semente —
 *     o que o dono renomeou fica;
 *  4. re-aplicar a migration não muda nada.
 */

const container = process.env.TEST_DB_CONTAINER;
if (!container) throw new Error("TEST_DB_CONTAINER not set — rode via `pnpm test:db`");
const containerName: string = container;

function sql(script: string): string {
  return execFileSync(
    "docker",
    ["exec", "-i", containerName, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-tA", "-f", "-"],
    { input: script, encoding: "utf8" },
  ).trim();
}

function linhas(script: string): string[] {
  return sql(script).split("\n").map((s) => s.trim()).filter(Boolean);
}

const MIGRATION = (() => {
  const dir = join(process.cwd(), "supabase", "migrations");
  const nome = readdirSync(dir).find((f) => /_9514_sementes_no_idioma_da_organizacao\.sql$/.test(f));
  if (!nome) throw new Error("migration 9514 não encontrada");
  return readFileSync(join(dir, nome), "utf8");
})();

const ORG_PT = "5eed0000-0000-4000-8000-0000000009a1";
const ORG_ES = "5eed0000-0000-4000-8000-0000000009a2";
const ORG_ES_ANTIGA = "5eed0000-0000-4000-8000-0000000009a3";

function etapas(org: string): string[] {
  return linhas(`select s.slug || '=' || s.name from public.crm_stages s
                   join public.crm_pipelines p on p.id = s.pipeline_id
                  where s.organization_id = '${org}' and p.slug = 'pedidos'
                  order by s.position;`);
}

function vocabularioWon(org: string): string {
  return sql(`select vocabulary->>'won' from public.crm_pipelines
               where organization_id = '${org}' and slug = 'pedidos';`);
}

function tipos(org: string): string[] {
  return linhas(`select slug || '=' || name from public.calendar_event_types
                  where organization_id = '${org}' order by position;`);
}

const PT = [
  "carrinho_abandonado=Carrinho abandonado",
  "aguardando_pagamento=Aguardando pagamento",
  "pago=Pago",
  "em_separacao=Em separação",
  "enviado=Enviado",
  "entregue=Entregue",
  "pos_venda=Pós-venda",
  "cancelado=Cancelado",
];

const ES = [
  "carrinho_abandonado=Carrito abandonado",
  "aguardando_pagamento=Esperando pago",
  "pago=Pagado",
  "em_separacao=En preparación",
  "enviado=Enviado",
  "entregue=Entregado",
  "pos_venda=Postventa",
  "cancelado=Cancelado",
];

beforeAll(() => {
  sql(`insert into public.organizations (id, slug, legal_name, display_name, locale) values
         ('${ORG_PT}', 'semente-pt', 'Semente PT', 'Semente PT', 'pt-BR'),
         ('${ORG_ES}', 'semente-es', 'Semente ES', 'Semente ES', 'es')
       on conflict (id) do nothing;`);
});

describe("sementes no idioma da organização", () => {
  it("pt-BR nasce exatamente como antes", () => {
    expect(etapas(ORG_PT)).toEqual(PT);
    expect(vocabularioWon(ORG_PT)).toBe("Ganho");
    expect(tipos(ORG_PT)).toEqual(["consulta=Consulta", "reuniao=Reunião", "atendimento=Atendimento"]);
  });

  it("es nasce em espanhol, com os mesmos slugs", () => {
    expect(etapas(ORG_ES)).toEqual(ES);
    expect(vocabularioWon(ORG_ES)).toBe("Ganado");
    expect(tipos(ORG_ES)).toEqual(["consulta=Consulta", "reuniao=Reunión", "atendimento=Atención"]);
  });

  it("o backfill traduz só a semente intocada de organização es — e re-aplicar não muda nada", () => {
    // Uma instalação es ANTERIOR à 9514: a semente saiu em português. Simula-se
    // nascendo pt-BR e passando a es depois; o dono já renomeou uma etapa e um tipo.
    sql(`insert into public.organizations (id, slug, legal_name, display_name, locale)
           values ('${ORG_ES_ANTIGA}', 'semente-es-antiga', 'Antiga', 'Antiga', 'pt-BR')
         on conflict (id) do nothing;
         update public.organizations set locale = 'es' where id = '${ORG_ES_ANTIGA}';
         update public.crm_stages set name = 'Pago confirmado'
          where organization_id = '${ORG_ES_ANTIGA}' and slug = 'pago';
         update public.calendar_event_types set name = 'Reunião de alinhamento'
          where organization_id = '${ORG_ES_ANTIGA}' and slug = 'reuniao';
         -- organização de antes da 9080: o funil semeado tinha o vocabulário de loja
         update public.crm_pipelines
            set vocabulary = jsonb_build_object('lead', 'Cliente', 'lead_plural', 'Clientes',
                                                'deal', 'Pedido', 'deal_plural', 'Pedidos',
                                                'won', 'Pago', 'lost', 'Cancelado',
                                                'stage', 'Etapa', 'stage_plural', 'Etapas')
          where organization_id = '${ORG_ES_ANTIGA}' and slug = 'pedidos';
         -- funil criado pela tela: nasce com o padrão NEUTRO português da coluna
         insert into public.crm_pipelines (organization_id, name, slug, position)
         values ('${ORG_ES_ANTIGA}', 'Funil da tela', 'funil-da-tela', 2000);`);
    expect(etapas(ORG_ES_ANTIGA)).toContain("carrinho_abandonado=Carrinho abandonado");

    sql(MIGRATION);

    const esperado = ES.map((e) => (e === "pago=Pagado" ? "pago=Pago confirmado" : e));
    expect(etapas(ORG_ES_ANTIGA)).toEqual(esperado);
    expect(vocabularioWon(ORG_ES_ANTIGA)).toBe("Pagado");
    expect(
      sql(`select vocabulary->>'won' || '/' || (vocabulary->>'lead') from public.crm_pipelines
            where organization_id = '${ORG_ES_ANTIGA}' and slug = 'funil-da-tela';`),
    ).toBe("Ganado/Contacto");
    expect(tipos(ORG_ES_ANTIGA)).toEqual([
      "consulta=Consulta",
      "reuniao=Reunião de alinhamento",
      "atendimento=Atención",
    ]);
    // A organização pt-BR não é tocada pelo backfill.
    expect(etapas(ORG_PT)).toEqual(PT);
    expect(tipos(ORG_PT)).toEqual(["consulta=Consulta", "reuniao=Reunião", "atendimento=Atendimento"]);

    sql(MIGRATION);
    expect(etapas(ORG_ES_ANTIGA)).toEqual(esperado);
    expect(etapas(ORG_ES)).toEqual(ES);
  });
});
