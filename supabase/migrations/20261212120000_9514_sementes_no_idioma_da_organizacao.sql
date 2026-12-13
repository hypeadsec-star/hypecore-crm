-- manifest: HYPECORE — sementes no idioma da organização. `fn_seed_default_pipeline_for_org` e `fn_semear_tipos_de_agendamento` leem `organizations.locale` (já presente no INSERT): com 'es' o funil "Pedidos" nasce com etapas em espanhol (Carrito abandonado, Esperando pago, Pagado, En preparación, Enviado, Entregado, Postventa, Cancelado) e vocabulário neutro em espanhol (Contacto/Negocio/Ganado/Perdido), e os tipos de agenda como Consulta/Reunión/Atención; pt-BR inalterado, slugs inalterados. Backfill só para locale='es' e só em nomes idênticos à semente portuguesa (renomeado pelo usuário não é tocado; vocabulário só quando idêntico ao padrão português, neutro da 9080 ou de loja). Espelho no baseline antes da VARREDURA anon.
-- HYPECORE: instalação em espanhol (`organizations.locale = 'es'`) nascia com
-- DADO em português — o funil "Pedidos" com "Carrinho abandonado", "Aguardando
-- pagamento", "Pago"…, o vocabulário do funil em português (Contato/Negócio/
-- Ganho/Perdido, o padrão da coluna desde a 9080; Cliente/Pedido/Pago/Cancelado
-- antes dela) e os tipos de agenda "Reunião" e "Atendimento". Tradução de tela
-- não alcança isso: é linha gravada.
--
-- Os dois gatilhos de semente passam a ler o idioma da organização. O locale JÁ
-- está na linha quando eles disparam: são `after insert` em `organizations`, e
-- tanto o `install.sh` quanto o `scripts/bootstrap-owner.ts` gravam `locale` no
-- próprio INSERT. `pt-BR` (e qualquer valor que não seja 'es') segue EXATAMENTE
-- como antes — mesmos nomes, mesmo vocabulário padrão da coluna.
--
-- Os SLUGS não mudam em idioma nenhum: `fn_ligar_funil_pulado` e o restante do
-- produto reconhecem a etapa semeada pelo slug (`aguardando_pagamento`, `pago`,
-- `cancelado`), nunca pelo nome.
--
-- Backfill: SÓ organizações com locale = 'es', e SÓ linhas com o nome exato que
-- a semente em português gravou (no funil de slug `pedidos` / no tipo de slug
-- semeado). Etapa ou tipo que alguém renomeou não casa e não é tocado. Rodar de
-- novo não muda nada: depois da primeira passada o nome português não existe mais.
create or replace function public.fn_seed_default_pipeline_for_org() returns trigger
  language plpgsql
  set search_path to 'public', 'pg_temp'
as $$
declare
  v_pipeline_id uuid;
  v_position numeric := 1000;
  v_es boolean := coalesce(new.locale, 'pt-BR') = 'es';
  r record;
begin
  if v_es then
    insert into public.crm_pipelines (organization_id, name, slug, is_default, position, vocabulary)
    values (new.id, 'Pedidos', 'pedidos', true, 1000,
            -- O espelho em espanhol do padrão NEUTRO da coluna (9080), que é o que
            -- o funil semeado em pt-BR recebe hoje.
            jsonb_build_object('lead', 'Contacto', 'lead_plural', 'Contactos',
                               'deal', 'Negocio', 'deal_plural', 'Negocios',
                               'won', 'Ganado', 'lost', 'Perdido',
                               'stage', 'Etapa', 'stage_plural', 'Etapas'))
    returning id into v_pipeline_id;
  else
    insert into public.crm_pipelines (organization_id, name, slug, is_default, position)
    values (new.id, 'Pedidos', 'pedidos', true, 1000)
    returning id into v_pipeline_id;
  end if;

  for r in
    select * from (values
      ('Carrinho abandonado',  'Carrito abandonado', 'carrinho_abandonado',  false, false),
      ('Aguardando pagamento', 'Esperando pago',     'aguardando_pagamento', false, false),
      ('Pago',                 'Pagado',             'pago',                 true,  false),
      ('Em separação',         'En preparación',     'em_separacao',         false, false),
      ('Enviado',              'Enviado',            'enviado',              false, false),
      ('Entregue',             'Entregado',          'entregue',             false, false),
      ('Pós-venda',            'Postventa',          'pos_venda',            false, false),
      ('Cancelado',            'Cancelado',          'cancelado',            false, true)
    ) as t(nome_pt, nome_es, stage_slug, won, lost)
  loop
    insert into public.crm_stages (organization_id, pipeline_id, name, slug, position, is_won, is_lost)
    values (new.id, v_pipeline_id, case when v_es then r.nome_es else r.nome_pt end,
            r.stage_slug, v_position, r.won, r.lost);
    v_position := v_position + 1000;
  end loop;

  return new;
end$$;

create or replace function public.fn_semear_tipos_de_agendamento(p_organization_id uuid)
returns integer
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_criados integer := 0;
  v_es boolean;
  r record;
begin
  select coalesce(o.locale, 'pt-BR') = 'es'
    into v_es
    from public.organizations o
   where o.id = p_organization_id;
  v_es := coalesce(v_es, false);

  for r in
    select * from (values
      ('Consulta',    'Consulta', 'consulta',    'consulta', 30, 1000::numeric),
      ('Reunião',     'Reunión',  'reuniao',     'reuniao',  30, 2000::numeric),
      ('Atendimento', 'Atención', 'atendimento', 'outro',    30, 3000::numeric)
    ) as t(nome_pt, nome_es, slug, categoria, duracao, posicao)
  loop
    insert into public.calendar_event_types
      (organization_id, name, slug, category, duration_minutes, position)
    values
      (p_organization_id, case when v_es then r.nome_es else r.nome_pt end,
       r.slug, r.categoria, r.duracao, r.posicao)
    on conflict (organization_id, slug) do nothing;

    if found then
      v_criados := v_criados + 1;
    end if;
  end loop;

  return v_criados;
end;
$$;

-- Os mesmos privilégios de antes: o `create or replace` preserva o ACL, e os
-- revokes repetidos são idempotentes. Gatilho não checa EXECUTE.
revoke execute on function public.fn_seed_default_pipeline_for_org() from public, anon;
revoke execute on function public.fn_semear_tipos_de_agendamento(uuid) from public, anon, authenticated;
grant  execute on function public.fn_semear_tipos_de_agendamento(uuid) to service_role;

-- Backfill das instalações em espanhol que já existem.
update public.crm_stages s
   set name = v.nome_es
  from (values
         ('carrinho_abandonado',  'Carrinho abandonado',  'Carrito abandonado'),
         ('aguardando_pagamento', 'Aguardando pagamento', 'Esperando pago'),
         ('pago',                 'Pago',                 'Pagado'),
         ('em_separacao',         'Em separação',         'En preparación'),
         ('entregue',             'Entregue',             'Entregado'),
         ('pos_venda',            'Pós-venda',            'Postventa')
       ) as v(slug, nome_pt, nome_es),
       public.crm_pipelines p,
       public.organizations o
 where s.pipeline_id = p.id
   and s.organization_id = o.id
   and p.organization_id = o.id
   and o.locale = 'es'
   and p.slug = 'pedidos'
   and s.slug = v.slug
   and s.name = v.nome_pt
   and not exists (
         select 1 from public.crm_stages outra
          where outra.pipeline_id = s.pipeline_id
            and outra.name = v.nome_es
       );

-- Vocabulário: só o que é IDÊNTICO a um padrão português — o neutro da 9080 ou
-- o de loja de antes dela —, em qualquer funil da organização es (funil criado
-- pela tela também nasce com o padrão da coluna). Vocabulário editado não casa.
update public.crm_pipelines p
   set vocabulary = v.es
  from (values
         (jsonb_build_object('lead', 'Contato', 'lead_plural', 'Contatos',
                             'deal', 'Negócio', 'deal_plural', 'Negócios',
                             'won', 'Ganho', 'lost', 'Perdido',
                             'stage', 'Etapa', 'stage_plural', 'Etapas'),
          jsonb_build_object('lead', 'Contacto', 'lead_plural', 'Contactos',
                             'deal', 'Negocio', 'deal_plural', 'Negocios',
                             'won', 'Ganado', 'lost', 'Perdido',
                             'stage', 'Etapa', 'stage_plural', 'Etapas')),
         (jsonb_build_object('lead', 'Cliente', 'lead_plural', 'Clientes',
                             'deal', 'Pedido', 'deal_plural', 'Pedidos',
                             'won', 'Pago', 'lost', 'Cancelado',
                             'stage', 'Etapa', 'stage_plural', 'Etapas'),
          jsonb_build_object('lead', 'Cliente', 'lead_plural', 'Clientes',
                             'deal', 'Pedido', 'deal_plural', 'Pedidos',
                             'won', 'Pagado', 'lost', 'Cancelado',
                             'stage', 'Etapa', 'stage_plural', 'Etapas'))
       ) as v(pt, es),
       public.organizations o
 where p.organization_id = o.id
   and o.locale = 'es'
   and p.vocabulary = v.pt;

update public.calendar_event_types t
   set name = v.nome_es
  from (values
         ('reuniao',     'Reunião',     'Reunión'),
         ('atendimento', 'Atendimento', 'Atención')
       ) as v(slug, nome_pt, nome_es),
       public.organizations o
 where t.organization_id = o.id
   and o.locale = 'es'
   and t.slug = v.slug
   and t.name = v.nome_pt
   and not exists (
         select 1 from public.calendar_event_types outro
          where outro.organization_id = t.organization_id
            and outro.name = v.nome_es
       );
