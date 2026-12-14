-- manifest: HYPECORE — vocabulário semeado no idioma da organização (parte 2). Em organização com locale 'es', troca as etiquetas oficiais de conversa que são EXATAMENTE a semente portuguesa da 0033 (dúvida, reclamação, troca, devolução, orçamento, pós-venda → duda, reclamo, cambio, devolución, cotización, posventa) em settings.canonical_conversation_tags e em conversations.tags, deduplicando preservando a ordem; valor digitado por alguém não casa e não é tocado; contacts/crm_leads.tags e categorias de perda não são reescritos. Idempotente. Espelho no fim do baseline.
-- HYPECORE: o vocabulário que o produto SEMEOU no banco (etiquetas oficiais de
-- conversa, migration 0033) ficou em português mesmo em organização em espanhol:
-- "dúvida, reclamação, troca, devolução, elogio, orçamento, pós-venda, urgente"
-- no filtro de etiquetas do Inbox. Tradução de tela não alcança linha gravada.
--
-- Só organização com `locale` começando em 'es', e só valor IDÊNTICO à semente
-- portuguesa: o que alguém digitou ("garantía", "VIP", "Urgente" com maiúscula)
-- não casa e não é tocado. Cada array é lido elemento a elemento, trocado pelo
-- par em espanhol e deduplicado preservando a ordem — se a organização já tinha
-- "duda" e "dúvida", sobra um só. Rodar de novo não muda nada: depois da
-- primeira passada o valor português não existe mais.
--
-- Escopo deliberado:
--   - `settings.canonical_conversation_tags` (a lista oficial) e
--     `conversations.tags` (as conversas que já usam a semente) mudam juntos,
--     senão o filtro oferece "duda" e as conversas seguem com "dúvida";
--   - `contacts.tags` e `crm_leads.tags` NÃO mudam: a semente nunca as gravou, e
--     "urgente" ali é, em regra, escolha de quem usa a etiqueta do contato;
--   - as categorias de perda de fábrica (Cliente/Concorrência/Mérito/Nós/
--     Ausência) NÃO são reescritas no banco: `categoria` de um motivo é dado do
--     funil, e o padrão de fábrica por motivo (`CATEGORIA_PADRAO_DO_MOTIVO`) vive
--     no código — trocar só um lado desagruparia o relatório. Quem as mostra
--     passa por `categoriaDePerdaNoIdioma` (lib/i18n/vocabulario-semente.ts).
--
-- O par português/espanhol é o de `lib/i18n/vocabulario-semente.ts`, vigiado por
-- `tests/unit/vocabulario-semente.test.ts` contra este arquivo.

-- A lista oficial.
update public.organizations o
   set settings = jsonb_set(
         o.settings,
         '{canonical_conversation_tags}',
         (
           select coalesce(jsonb_agg(to_jsonb(d.valor) order by d.ordem), '[]'::jsonb)
             from (
               select distinct on (x.valor) x.valor, x.ordem
                 from (
                   select coalesce(m.es, e.valor) as valor, e.ordem
                     from jsonb_array_elements_text(o.settings -> 'canonical_conversation_tags')
                          with ordinality as e(valor, ordem)
                     left join (values
                            ('dúvida',     'duda'),
                            ('reclamação', 'reclamo'),
                            ('troca',      'cambio'),
                            ('devolução',  'devolución'),
                            ('elogio',     'elogio'),
                            ('orçamento',  'cotización'),
                            ('pós-venda',  'posventa'),
                            ('urgente',    'urgente')
                          ) as m(pt, es) on m.pt = e.valor
                 ) x
                order by x.valor, x.ordem
             ) d
         )
       )
 where o.locale like 'es%'
   and jsonb_typeof(o.settings -> 'canonical_conversation_tags') = 'array'
   -- Só quando tudo ali é texto: um elemento que não é string não pode virar string.
   and not exists (
         select 1 from jsonb_array_elements(o.settings -> 'canonical_conversation_tags') z
          where jsonb_typeof(z) <> 'string'
       )
   -- Só quando há o que traduzir (idempotência: segunda passada não escreve nada).
   and exists (
         select 1 from jsonb_array_elements_text(o.settings -> 'canonical_conversation_tags') w(valor)
          where w.valor in ('dúvida', 'reclamação', 'troca', 'devolução', 'orçamento', 'pós-venda')
       );

-- As conversas que já usam a semente.
update public.conversations c
   set tags = (
         select coalesce(array_agg(d.valor order by d.ordem), '{}'::text[])
           from (
             select distinct on (x.valor) x.valor, x.ordem
               from (
                 select coalesce(m.es, e.valor) as valor, e.ordem
                   from unnest(c.tags) with ordinality as e(valor, ordem)
                   left join (values
                          ('dúvida',     'duda'),
                          ('reclamação', 'reclamo'),
                          ('troca',      'cambio'),
                          ('devolução',  'devolución'),
                          ('elogio',     'elogio'),
                          ('orçamento',  'cotización'),
                          ('pós-venda',  'posventa'),
                          ('urgente',    'urgente')
                        ) as m(pt, es) on m.pt = e.valor
               ) x
              order by x.valor, x.ordem
           ) d
       )
  from public.organizations o
 where c.organization_id = o.id
   and o.locale like 'es%'
   and c.tags && array['dúvida', 'reclamação', 'troca', 'devolução', 'orçamento', 'pós-venda']::text[];
