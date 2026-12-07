-- VendaMais | Etapa 15 — registo central de dispositivos e sincronização
-- Executar no SQL Editor DEPOIS das migrações base e das Etapas 12 e 13.
-- A migração só acrescenta monitorização; não altera dados comerciais.

create table if not exists public.vendamais_device_presence (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  device_id text not null check (length(device_id) between 8 and 100),
  device_label text not null default 'Dispositivo' check (length(device_label) <= 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  location_id text,
  pending_count integer not null default 0 check (pending_count between 0 and 100000),
  last_seen_at timestamptz not null default now(),
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, device_id)
);

create index if not exists vendamais_device_presence_company_seen_idx
  on public.vendamais_device_presence(company_id, last_seen_at desc);

alter table public.vendamais_device_presence enable row level security;
revoke all on public.vendamais_device_presence from anon, authenticated;

create or replace function public.register_vendamais_device_heartbeat(
  p_device_id text,
  p_device_label text default 'Dispositivo',
  p_pending_count integer default 0,
  p_sync_confirmed boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company_id uuid := public.current_company_id();
  v_user_id uuid := auth.uid();
  v_location_id text;
  v_id uuid;
begin
  if v_user_id is null or v_company_id is null then
    raise exception 'Inicie sessão numa empresa para registar este dispositivo.';
  end if;
  select location_id into v_location_id from public.profiles
   where id = v_user_id and company_id = v_company_id and active = true;
  if not found then raise exception 'Perfil inactivo ou sem acesso à empresa.'; end if;
  if length(coalesce(trim(p_device_id), '')) < 8 or length(p_device_id) > 100 then
    raise exception 'Identificador do dispositivo inválido.';
  end if;

  insert into public.vendamais_device_presence(
    company_id, device_id, device_label, user_id, location_id,
    pending_count, last_seen_at, last_sync_at, updated_at
  ) values (
    v_company_id, trim(p_device_id), left(coalesce(nullif(trim(p_device_label), ''), 'Dispositivo'), 80),
    v_user_id, v_location_id, greatest(0, least(coalesce(p_pending_count, 0), 100000)),
    now(), case when coalesce(p_sync_confirmed, false) then now() else null end, now()
  )
  on conflict (company_id, device_id) do update set
    device_label = excluded.device_label,
    user_id = excluded.user_id,
    location_id = excluded.location_id,
    pending_count = excluded.pending_count,
    last_seen_at = now(),
    last_sync_at = case when coalesce(p_sync_confirmed, false) then now() else public.vendamais_device_presence.last_sync_at end,
    updated_at = now()
  returning id into v_id;

  return jsonb_build_object('registered', true, 'device_record_id', v_id);
end;
$$;

create or replace function public.list_vendamais_company_devices()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company_id uuid := public.current_company_id();
  v_result jsonb;
begin
  if auth.uid() is null or v_company_id is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.company_id = v_company_id
      and p.active = true and p.role = 'Administrador'
  ) then
    raise exception 'Apenas o administrador activo pode consultar os dispositivos da empresa.';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'device_id', d.device_id,
    'device_label', d.device_label,
    'user_id', d.user_id,
    'user_name', p.full_name,
    'role', p.role,
    'location_id', d.location_id,
    'pending_count', d.pending_count,
    'last_seen_at', d.last_seen_at,
    'last_sync_at', d.last_sync_at,
    'created_at', d.created_at
  ) order by d.last_seen_at desc), '[]'::jsonb)
  into v_result
  from public.vendamais_device_presence d
  join public.profiles p on p.id = d.user_id and p.company_id = d.company_id
  where d.company_id = v_company_id;

  return v_result;
end;
$$;

revoke all on function public.register_vendamais_device_heartbeat(text,text,integer,boolean) from public, anon;
revoke all on function public.list_vendamais_company_devices() from public, anon;
grant execute on function public.register_vendamais_device_heartbeat(text,text,integer,boolean) to authenticated;
grant execute on function public.list_vendamais_company_devices() to authenticated;

comment on table public.vendamais_device_presence is
  'Presença operacional dos dispositivos VendaMais por empresa. Sem dados de clientes, produtos ou vendas.';

-- Verificação depois de executar:
-- select device_label, user_id, location_id, pending_count, last_seen_at, last_sync_at
-- from public.vendamais_device_presence where company_id = public.current_company_id()
-- order by last_seen_at desc;
