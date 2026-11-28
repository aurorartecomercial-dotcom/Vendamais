-- VendaMais | Etapa 18 — auditoria operacional detalhada
-- Executar no SQL Editor do Supabase DEPOIS das migrações base já usadas pelo projecto.
-- Migração aditiva: não apaga nem altera vendas, stock, clientes ou movimentos.

alter table public.audit_events add column if not exists entity_type text;
alter table public.audit_events add column if not exists entity_id text;
alter table public.audit_events add column if not exists location_id text;
alter table public.audit_events add column if not exists severity text not null default 'info';

create index if not exists audit_events_company_entity_created_idx
  on public.audit_events(company_id, entity_type, created_at desc);
create index if not exists audit_events_company_location_created_idx
  on public.audit_events(company_id, location_id, created_at desc);

-- O histórico central é append-only para utilizadores normais.
-- A escrita continua a ocorrer apenas por funções SECURITY DEFINER autorizadas.
revoke update, delete, truncate on public.audit_events from anon, authenticated;
grant select on public.audit_events to authenticated;

-- Grava no trilho central a primeira acção do snapshot sincronizado, incluindo
-- o contexto estruturado enviado pelo cliente. Não aceita IDs de empresa do cliente.
create or replace function public.save_vendamais_state(p_state jsonb, p_expected_revision bigint)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_company_id uuid := public.current_company_id();
  v_next_revision bigint;
  v_action text;
  v_detail text;
  v_event_data jsonb;
  v_entity_type text;
  v_entity_id text;
  v_location_id text;
  v_severity text;
begin
  if v_company_id is null then raise exception 'Utilizador sem empresa atribuída.'; end if;
  update public.business_snapshots
     set state = coalesce(p_state, '{}'::jsonb),
         revision = public.business_snapshots.revision + 1,
         updated_at = now(), updated_by = auth.uid()
   where public.business_snapshots.company_id = v_company_id
     and public.business_snapshots.revision = p_expected_revision
  returning public.business_snapshots.revision into v_next_revision;
  if not found then return null; end if;

  v_action := coalesce(p_state #>> '{auditLog,0,action}', 'Dados sincronizados');
  v_detail := coalesce(p_state #>> '{auditLog,0,detail}', 'Alteração operacional sincronizada');
  v_event_data := coalesce(p_state #> '{auditLog,0,eventData}', '{}'::jsonb)
    || jsonb_build_object(
      'user_name', coalesce(p_state #>> '{auditLog,0,userName}', 'Utilizador'),
      'role', coalesce(p_state #>> '{auditLog,0,role}', ''));
  v_entity_type := nullif(p_state #>> '{auditLog,0,entityType}', '');
  v_entity_id := nullif(p_state #>> '{auditLog,0,entityId}', '');
  v_location_id := nullif(p_state #>> '{auditLog,0,locationId}', '');
  v_severity := coalesce(nullif(p_state #>> '{auditLog,0,severity}', ''), 'info');
  if v_severity not in ('info','warning','critical') then v_severity := 'info'; end if;

  insert into public.audit_events(company_id, actor_id, action, detail, event_data, entity_type, entity_id, location_id, severity)
  values (v_company_id, auth.uid(), v_action, v_detail, v_event_data, v_entity_type, v_entity_id, v_location_id, v_severity);

  if not exists (select 1 from public.business_backups where company_id = v_company_id and created_at::date = current_date) then
    insert into public.business_backups(company_id, state, created_by) values (v_company_id, p_state, auth.uid());
  end if;
  return jsonb_build_object('revision', v_next_revision);
end;
$$;

comment on table public.audit_events is
  'Histórico central append-only de acções operacionais do VendaMais; não substitui auditoria externa ou arquivo fiscal oficial.';

-- Verificação rápida após executar:
-- select column_name from information_schema.columns
-- where table_schema='public' and table_name='audit_events'
-- order by ordinal_position;
