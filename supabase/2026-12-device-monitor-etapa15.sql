-- VendaMais | Etapa 15 corrigida — monitorização global de dispositivos
-- Compatível com a estrutura confirmada do projecto VORA 313:
-- profiles(id, nome, role, ativo, ...), public.is_admin() e auth.uid().
-- Não depende de companies, company_id, current_company_id(), location_id ou active.
-- Executar no SQL Editor apenas depois de rever o ficheiro.

create table if not exists public.vendamais_device_presence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null check (length(device_id) between 8 and 100),
  device_label text not null default 'Dispositivo' check (length(device_label) <= 80),
  pending_count integer not null default 0 check (pending_count between 0 and 100000),
  last_seen_at timestamptz not null default now(),
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, device_id)
);

create index if not exists vendamais_device_presence_seen_idx
  on public.vendamais_device_presence(last_seen_at desc);
create index if not exists vendamais_device_presence_user_idx
  on public.vendamais_device_presence(user_id);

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
  v_user_id uuid := auth.uid();
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Inicie sessão para registar este dispositivo.';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = v_user_id and coalesce(p.ativo, true) = true
  ) then
    raise exception 'Perfil inexistente ou inactivo.';
  end if;
  if length(coalesce(trim(p_device_id), '')) < 8 or length(p_device_id) > 100 then
    raise exception 'Identificador do dispositivo inválido.';
  end if;

  insert into public.vendamais_device_presence(
    user_id, device_id, device_label, pending_count,
    last_seen_at, last_sync_at, updated_at
  ) values (
    v_user_id, trim(p_device_id),
    left(coalesce(nullif(trim(p_device_label), ''), 'Dispositivo'), 80),
    greatest(0, least(coalesce(p_pending_count, 0), 100000)),
    now(), case when coalesce(p_sync_confirmed, false) then now() else null end, now()
  )
  on conflict (user_id, device_id) do update set
    device_label = excluded.device_label,
    pending_count = excluded.pending_count,
    last_seen_at = now(),
    last_sync_at = case when coalesce(p_sync_confirmed, false)
      then now() else public.vendamais_device_presence.last_sync_at end,
    updated_at = now()
  returning id into v_id;

  return jsonb_build_object('registered', true, 'device_record_id', v_id);
end;
$$;

create or replace function public.list_vendamais_devices()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Apenas um administrador activo pode consultar os dispositivos.';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'device_id', d.device_id,
    'device_label', d.device_label,
    'user_id', d.user_id,
    'user_name', coalesce(nullif(p.nome, ''), 'Utilizador'),
    'role', coalesce(p.role::text, ''),
    'pending_count', d.pending_count,
    'last_seen_at', d.last_seen_at,
    'last_sync_at', d.last_sync_at,
    'created_at', d.created_at
  ) order by d.last_seen_at desc), '[]'::jsonb)
  into v_result
  from public.vendamais_device_presence d
  left join public.profiles p on p.id = d.user_id;

  return v_result;
end;
$$;

revoke all on function public.register_vendamais_device_heartbeat(text,text,integer,boolean) from public, anon;
revoke all on function public.list_vendamais_devices() from public, anon;
grant execute on function public.register_vendamais_device_heartbeat(text,text,integer,boolean) to authenticated;
grant execute on function public.list_vendamais_devices() to authenticated;

comment on table public.vendamais_device_presence is
  'Presença dos dispositivos VendaMais por utilizador autenticado. Sem dados comerciais.';

-- Verificação após executar (como administrador):
-- select public.list_vendamais_devices();
