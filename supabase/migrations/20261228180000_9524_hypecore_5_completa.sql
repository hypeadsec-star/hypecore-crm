-- manifest: HYPECORE 5.0: aviso de cliente sin respuesta, RUC de 13 dígitos en empresas y tabla de Google Ads por día (llega por script)
--
-- Tres piezas de la misma entrega, idempotentes y sin función nueva:
--   1. `agent_inbox_items.kind` acepta 'cliente_sin_respuesta', con índice único
--      parcial de ABIERTO por conversación (dos pasadas del cron no duplican).
--   2. `companies.normalized_cnpj` acepta también el RUC ecuatoriano (13 dígitos).
--   3. `google_ads_diario`: gasto y resultados por día y campaña que un script de
--      Google Ads envía al CRM, para quien no tiene acceso a la API de Google Ads.
alter table public.agent_inbox_items
  drop constraint if exists agent_inbox_items_kind_check;

alter table public.agent_inbox_items
  add constraint agent_inbox_items_kind_check check (kind in (
    'appointment_outcome_required',
    'appointment_recovery_review',
    'qr_rescan',
    'routing_unassigned',
    'job_dead',
    'event_dead',
    'budget_exceeded',
    'handoff',
    'promotion_review',
    'judge_unaligned',
    'followup_dead',
    'snooze_expired',
    'next_action_ambiguous',
    'risk_backlog_seeded',
    'reactivation_expired',
    'capabilities_missing',
    'message_send_stuck',
    'midia_nao_lida',
    'channel_template_review',
    'channel_number_alert',
    'promise_unfulfilled',
    'contact_proposal_expired',
    'budget_warning',
    'conhecimento_nao_indexado',
    'voice_call_missed',
    'case_stale',
    'aviso_de_caso_nao_entregue',
    'followup_sem_agente',
    'canal_mudo_sem_numero',
    'proposal_expired_notice',
    'proposal_acceptance_rate_drop',
    'proposal_promised_not_created',
    'proposta_travada',
    'proposta_pronta_para_revisao',
    'org_reativada',
    'jev_pedido_de_humano',
    'jev_parar_de_receber',
    'canal_pausado',
    'cobranca',
    'email_de_login_trocado',
    'task_due',
    'task_overdue',
    'recuperacao_da_queda',
    'cliente_sem_resposta_na_queda',
    'assinatura_desconectada',
    'channel_template_review_direct',
    'routing_ia_wait_expired',
    'followup_descartado',
    'cliente_sin_respuesta',
    'other'
  ));

create unique index if not exists agent_inbox_items_cliente_sin_respuesta_abierto_uidx
  on public.agent_inbox_items (organization_id, ref_id)
  where kind = 'cliente_sin_respuesta' and status = 'open';

alter table public.companies drop constraint if exists companies_normalized_cnpj_digits;
alter table public.companies add constraint companies_normalized_cnpj_digits
  check (normalized_cnpj is null or normalized_cnpj ~ '^([0-9A-Z]{14}|[0-9]{13})$');

create table if not exists public.google_ads_diario (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id text not null check (customer_id ~ '^[0-9]{10}$'),
  dia date not null,
  campaign_id text not null check (campaign_id ~ '^[0-9]{1,20}$'),
  campaign_name text not null check (char_length(campaign_name) between 1 and 300),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  cost_cents bigint not null check (cost_cents >= 0),
  impressions bigint not null check (impressions >= 0),
  clicks bigint not null check (clicks >= 0),
  conversions numeric(14, 2) not null check (conversions >= 0),
  received_at timestamptz not null default now(),
  primary key (organization_id, customer_id, dia, campaign_id)
);

comment on table public.google_ads_diario is
  'Google Ads por día y campaña, enviado por un script de la cuenta (POST /api/v1/ads/google/diario). Reenviar un día lo corrige, no lo duplica. HYPECORE 9524.';

create index if not exists idx_google_ads_diario_org_dia
  on public.google_ads_diario (organization_id, dia desc);

alter table public.google_ads_diario enable row level security;
revoke all on public.google_ads_diario from public, anon, authenticated;
grant select on public.google_ads_diario to authenticated;
grant select, insert, update, delete on public.google_ads_diario to service_role;

drop policy if exists tenant_isolation_google_ads_diario_select on public.google_ads_diario;
create policy tenant_isolation_google_ads_diario_select on public.google_ads_diario
  for select to authenticated
  using (organization_id in (select public.fn_user_org_ids()));

-- Las trabas de soporte se aplican recorriendo pg_class: hay que volver a pasar.
do $f$ begin perform public.fn_aplicar_travas_de_suporte(); end $f$;

notify pgrst, 'reload schema';
