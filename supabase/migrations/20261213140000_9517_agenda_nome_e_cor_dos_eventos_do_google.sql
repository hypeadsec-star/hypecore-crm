-- manifest: HYPECORE — Agenda mostra el nombre y el color de los eventos de Google, por opt-in de quien conectó. calendar_connections.share_event_titles (boolean, default false = comportamiento de siempre) y calendar_external_events.color_id; fn_google_calendar (acción item) guarda title/color_id solo con la opción activa y si no, nulo; fn_agenda_ocupacao_google_rotulada_do_dono devuelve la ocupación con nombre/color SOLO de conexiones con la opción activa. La columna title sigue sin SELECT para authenticated (0261). Idempotente. Espejo al final del baseline.
-- Contexto: la agenda conectada es PERSONAL y la pantalla es multi-tenant (ver la 0225 y la
-- 0261). El default sigue siendo no leer ni guardar el título. La dueña de la conexión
-- puede activar, en su propia tarjeta de Google, "Mostrar el nombre de mis eventos en la
-- agenda del CRM": solo entonces el sincronizador guarda `summary` y `colorId`, y solo
-- entonces la función security definer los devuelve a la pantalla. Al apagarla, el título
-- y el color guardados se borran (lo hace la ruta; el sincronizador regraba nulo).

alter table public.calendar_connections
  add column if not exists share_event_titles boolean not null default false;
comment on column public.calendar_connections.share_event_titles is
  'Opt-in de la DUEÑA de la conexión: true = el nombre (summary) y el color de sus eventos de Google se guardan en calendar_external_events y aparecen en la agenda del CRM. Default false: solo ocupación.';

alter table public.calendar_external_events
  add column if not exists color_id text;
comment on column public.calendar_external_events.color_id is
  'colorId de Google (1-11) del evento. Solo se guarda cuando la conexión tiene share_event_titles = true; si no, nulo.';

create or replace function public.fn_google_calendar(p_org uuid,p_id uuid,p_action text,p_args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.calendar_connection_calendars; cur jsonb; it jsonb; gen uuid; rebuild_full boolean; token text; v_share boolean; v_title text; v_color text;
begin
 select * into c from public.calendar_connection_calendars where organization_id=p_org and id=p_id for update;
 if not found then raise exception 'google_calendar_not_found' using errcode='P0002';end if;
 if not exists(select 1 from public.calendar_connections x join public.user_organizations m on m.organization_id=x.organization_id and m.user_id=x.user_id
  where x.organization_id=p_org and x.id=c.connection_id and m.revoked_at is null and x.status='healthy') then raise exception 'google_connection_unavailable' using errcode='42501';end if;
 if p_action='claim' then
  if c.sync_claim_until>clock_timestamp() or not c.available then return null;end if;
  cur:=c.sync_cursor;
  if cur is null then
   rebuild_full:=c.sync_token is null or c.sync_coverage is null or (c.sync_coverage->>'completed_at')::timestamptz<now()-interval '24 hours';
   cur:=jsonb_build_object('generation',gen_random_uuid(),'mode',case when rebuild_full then 'full' else 'incremental' end,
    'base_sync_token',case when rebuild_full then null else c.sync_token end,'page_token',null,
    'window_start',case when rebuild_full then now()-interval '1 day' else (c.sync_coverage->>'window_start')::timestamptz end,
    'window_end',case when rebuild_full then now()+interval '90 days' else (c.sync_coverage->>'window_end')::timestamptz end);
  end if;
  update public.calendar_connection_calendars set sync_claim_token=gen_random_uuid(),sync_claim_epoch=sync_claim_epoch+1,
   sync_claim_until=clock_timestamp()+interval '90 seconds',sync_cursor=cur where organization_id=p_org and id=p_id returning * into c;
 else
  perform public.fn_google_calendar_fence(p_org,p_id,p_args->'claim',p_args->'cursor');
  if p_action='renew' then
   update public.calendar_connection_calendars set sync_claim_until=clock_timestamp()+interval '90 seconds' where organization_id=p_org and id=p_id returning * into c;
  elsif p_action='release' then
   update public.calendar_connection_calendars set sync_claim_token=null,sync_claim_until=null where organization_id=p_org and id=p_id;return 'true';
  elsif p_action='error' then
   update public.calendar_connection_calendars set sync_error=left(p_args->>'message',200),sync_next_attempt_at=now()+interval '15 minutes' where organization_id=p_org and id=p_id;return 'true';
  elsif p_action='reset' then
   update public.calendar_connection_calendars set sync_token=null,sync_cursor=null,sync_error='A ocupação está desatualizada. Reconstruindo a leitura.',sync_next_attempt_at=now()
    where organization_id=p_org and id=p_id;return 'true';
  elsif p_action='item' then
   it:=p_args->'item';gen:=(c.sync_cursor->>'generation')::uuid;
   -- Opt-in: o nome e a cor do evento só são gravados quando a PESSOA dona da conexão
   -- optou (calendar_connections.share_event_titles). A porta é a do banco, e não só a do
   -- TypeScript: quem chamar esta função sem a opção grava nulo, como desde a 0225.
   select coalesce(x.share_event_titles,false) into v_share from public.calendar_connections x where x.organization_id=p_org and x.id=c.connection_id;
   v_title:=case when v_share then left(nullif(btrim(it->>'title'),''),200) end;
   v_color:=case when v_share then left(nullif(btrim(it->>'color_id'),''),8) end;
   -- O vínculo é resolvido antes do cache/anti-eco, também quando só chega id.
   if exists(select 1 from public.calendar_appointments where organization_id=p_org and google_connection_id=c.connection_id and google_calendar_id=c.external_calendar_id and google_event_id=it->>'external_event_id') then
    delete from public.calendar_external_events where organization_id=p_org and connection_id=c.connection_id and external_calendar_id=c.external_calendar_id and external_event_id=it->>'external_event_id';
    return 'true';
   end if;
   insert into public.calendar_external_events(organization_id,connection_id,external_calendar_id,external_event_id,title,color_id,starts_at,ends_at,status,transparency,is_all_day,seen_generation,recurring_event_id,original_start_time)
    values(p_org,c.connection_id,c.external_calendar_id,it->>'external_event_id',v_title,v_color,(it->>'starts_at')::timestamptz,(it->>'ends_at')::timestamptz,
     it->>'status',coalesce(it->>'transparency','opaque'),coalesce((it->>'is_all_day')::boolean,false),gen,it->>'recurring_event_id',it->'original_start_time')
    on conflict(organization_id,connection_id,external_calendar_id,external_event_id) do update set title=excluded.title,color_id=excluded.color_id,starts_at=excluded.starts_at,ends_at=excluded.ends_at,
     status=excluded.status,transparency=excluded.transparency,is_all_day=excluded.is_all_day,seen_generation=excluded.seen_generation,
     recurring_event_id=coalesce(excluded.recurring_event_id,calendar_external_events.recurring_event_id),original_start_time=coalesce(excluded.original_start_time,calendar_external_events.original_start_time);
   return 'true';
  elsif p_action='page' then
   token:=p_args->>'next_page_token';
   if token is not null and token=c.sync_cursor->>'page_token' then raise exception 'google_cursor_no_progress' using errcode='22023';end if;
   if token is null then
    if coalesce(p_args->>'next_sync_token','')='' then raise exception 'google_checkpoint_missing' using errcode='22023';end if;
    if c.sync_cursor->>'mode'='full' then
     delete from public.calendar_external_events where organization_id=p_org and connection_id=c.connection_id and external_calendar_id=c.external_calendar_id
      and starts_at<(c.sync_cursor->>'window_end')::timestamptz and ends_at>(c.sync_cursor->>'window_start')::timestamptz
      and seen_generation is distinct from (c.sync_cursor->>'generation')::uuid and status<>'cancelled';
    end if;
    update public.calendar_connection_calendars set sync_token=p_args->>'next_sync_token',sync_cursor=null,last_sync_at=now(),sync_error=null,
     sync_coverage=case when c.sync_cursor->>'mode'='full' then c.sync_cursor-'page_token'-'base_sync_token'-'mode'||jsonb_build_object('completed_at',now()) else c.sync_coverage end,
     sync_next_attempt_at=now()+interval '15 minutes' where organization_id=p_org and id=p_id returning * into c;
   else
    update public.calendar_connection_calendars set sync_cursor=jsonb_set(sync_cursor,'{page_token}',to_jsonb(token)),sync_next_attempt_at=now() where organization_id=p_org and id=p_id returning * into c;
   end if;
  else raise exception 'google_action_invalid' using errcode='22023';end if;
 end if;
 return to_jsonb(c)||jsonb_build_object('claim',jsonb_build_object('token',c.sync_claim_token,'epoch',c.sync_claim_epoch::text,'lease_until',c.sync_claim_until));
end;$$;
revoke all on function public.fn_google_calendar(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.fn_google_calendar(uuid,uuid,text,jsonb) to service_role;

-- La lectura de la pantalla: igual a fn_agenda_ocupacao_google_do_dono (0260) + nombre/color,
-- y estos SOLO salen de conexiones con la opción activa. `title` sigue sin SELECT para
-- `authenticated` (0261): la función es security definer y es la ÚNICA puerta de lectura.
create or replace function public.fn_agenda_ocupacao_google_rotulada_do_dono(
  p_org uuid,
  p_owner uuid,
  p_de timestamptz,
  p_ate timestamptz
)
returns table (
  starts_at timestamptz,
  ends_at timestamptz,
  transparency text,
  status text,
  connection_status text,
  title text,
  color_id text
)
language sql
stable
security definer
set search_path = public
as $$
  select e.starts_at, e.ends_at, e.transparency, e.status, c.status,
         case when c.share_event_titles then raw.title end,
         case when c.share_event_titles then raw.color_id end
    from public.calendar_selected_external_events e
    join public.calendar_external_events raw
      on raw.organization_id = e.organization_id and raw.id = e.id
    join public.calendar_connections c
      on c.organization_id = e.organization_id
     and c.id = e.connection_id
   where (auth.uid() is null
          or p_org in (select public.fn_user_org_ids())
          or public.fn_is_platform_admin())
     and e.organization_id = p_org
     and c.user_id = p_owner
     and e.starts_at < p_ate
     and e.ends_at > p_de;
$$;

revoke execute on function public.fn_agenda_ocupacao_google_rotulada_do_dono(uuid, uuid, timestamptz, timestamptz) from public, anon;
grant  execute on function public.fn_agenda_ocupacao_google_rotulada_do_dono(uuid, uuid, timestamptz, timestamptz) to authenticated, service_role;

notify pgrst, 'reload schema';
