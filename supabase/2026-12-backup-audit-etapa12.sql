-- VendaMais | Etapa 12 — auditoria central de cópias e recuperação
-- Executar no SQL Editor do Supabase DEPOIS de schema.sql,
-- 2026-11-professional-upgrade.sql e 2026-11-audit-trail-etapa18.sql.
-- Migração aditiva: não altera dados operacionais nem permite editar/apagar auditoria.

create or replace function public.record_vendamais_backup_audit(p_event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company_id uuid := public.current_company_id();
  v_actor_id uuid := auth.uid();
  v_role text;
  v_action text;
  v_outcome text;
  v_backup_id text;
  v_detail text;
  v_event_data jsonb;
  v_id uuid;
begin
  if v_actor_id is null or v_company_id is null then
    raise exception 'Inicie sessão numa empresa para registar a auditoria.';
  end if;

  select role into v_role
    from public.profiles
   where id = v_actor_id and company_id = v_company_id and active = true;
  if v_role is distinct from 'Administrador' then
    raise exception 'Apenas um administrador activo pode registar operações de cópias.';
  end if;

  v_action := left(trim(coalesce(p_event ->> 'action', '')), 60);
  if v_action = '' or v_action not in (
    'Análise de cópia automática', 'Descarga de cópia automática',
    'Recuperação de cópia automática', 'Restauro de ficheiro',
    'Análise de cópia online', 'Descarga de cópia online'
  ) then
    raise exception 'Tipo de operação de cópia não permitido.';
  end if;

  v_outcome := coalesce(p_event ->> 'outcome', 'success');
  if v_outcome not in ('success', 'failure', 'cancelled', 'started') then
    raise exception 'Resultado da operação inválido.';
  end if;

  v_backup_id := left(coalesce(p_event ->> 'backup_id', ''), 100);
  v_detail := left(coalesce(p_event ->> 'detail', ''), 500);
  v_event_data := jsonb_build_object(
    'outcome', v_outcome,
    'backup_id', v_backup_id,
    'audit_category', 'backup_recovery'
  );

  insert into public.audit_events(
    company_id, actor_id, action, detail, event_data,
    entity_type, entity_id, severity
  ) values (
    v_company_id, v_actor_id, v_action, nullif(v_detail, ''), v_event_data,
    'backup_recovery', nullif(v_backup_id, ''),
    case when v_outcome = 'failure' then 'warning' else 'info' end
  ) returning id into v_id;

  return jsonb_build_object('recorded', true, 'id', v_id);
end;
$$;

revoke all on function public.record_vendamais_backup_audit(jsonb) from public;
revoke all on function public.record_vendamais_backup_audit(jsonb) from anon;
grant execute on function public.record_vendamais_backup_audit(jsonb) to authenticated;

comment on function public.record_vendamais_backup_audit(jsonb) is
  'Regista eventos de cópias e recuperação no trilho central. Empresa e actor são derivados da sessão autenticada; apenas administradores activos podem inserir.';

-- Verificação após executar:
-- select action, detail, event_data, actor_id, created_at
-- from public.audit_events where entity_type = 'backup_recovery'
-- order by created_at desc limit 50;
