-- Manual bootstrap for the current empty public schema in Supabase project Mylumire.
-- Open Supabase SQL Editor, review, then run once. The existing mylumire_admin schema migration 0008 is intentionally excluded.
-- No photo, OpenAI key, Stripe secret, or Resend credential is stored by this script.
begin;

-- Source: supabase-mylumire/migrations/0001_profiles_and_roles.sql
-- Mylumire 0001: perfis e papéis. NÃO executar automaticamente.
create type public.app_role as enum ('user', 'brand', 'partner', 'admin');

-- Campos editáveis pela própria pessoa. Papéis NÃO ficam aqui.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  locale text not null default 'pt-BR' check (locale in ('pt-BR', 'pt-PT', 'en', 'es-ES', 'es-419')),
  style_intent text not null default '' check (char_length(style_intent) <= 200),
  focus text check (focus in ('pele', 'sobrancelhas_cilios', 'cabelo', 'rotina_completa')),
  skin_type text check (skin_type in ('seca', 'oleosa', 'mista', 'normal', 'sensivel', 'nao_sei')),
  tone text check (tone in ('bem_humorado', 'direto', 'acolhedor')),
  voice_enabled boolean not null default true,
  onboarded_at timestamptz,
  camera_consent_at timestamptz,
  accepted_terms_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Papéis protegidos, em tabela separada.
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
-- Sem grant de insert/update/delete em user_roles: ninguém promove a própria conta.
-- Papéis só mudam pelo service role (servidor) ou pelo painel do banco.

create policy "profiles: dono lê" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles: dono cria" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles: dono edita" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "user_roles: dono lê os próprios papéis" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Cria perfil e papel "user" no cadastro.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, accepted_terms_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', ''), 80),
    nullif(new.raw_user_meta_data ->> 'accepted_terms_at', '')::timestamptz
  );
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();


-- Source: supabase-mylumire/migrations/0002_mirror_sessions.sql
-- Mylumire 0002: check-ins e checklist. NÃO executar automaticamente.
-- Apenas dados textuais, ações, data e coordenadas. Nenhuma coluna guarda imagem.
create table public.mirror_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source text not null default 'analysis' check (source in ('analysis', 'example')),
  overall_summary text not null check (char_length(overall_summary) <= 600),
  -- [{ id, face_zone, x, y, title, quick_tip, steps[] }], x e y normalizados (0 a 1)
  hotspots jsonb not null default '[]'::jsonb
    check (jsonb_typeof(hotspots) = 'array' and jsonb_array_length(hotspots) <= 6 and pg_column_size(hotspots) <= 16000),
  created_at timestamptz not null default now()
);
create index mirror_sessions_user_created on public.mirror_sessions (user_id, created_at desc);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null references public.mirror_sessions (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  face_zone text check (face_zone in ('testa_zona_t', 'olhos', 'bochechas', 'labios', 'sobrancelhas', 'cilios', 'cabelo_raiz')),
  done boolean not null default false,
  done_at timestamptz,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index checklist_items_session on public.checklist_items (session_id, position);

alter table public.mirror_sessions enable row level security;
alter table public.checklist_items enable row level security;

grant select, insert, delete on public.mirror_sessions to authenticated;
grant select, insert, update, delete on public.checklist_items to authenticated;

create policy "mirror_sessions: dono lê" on public.mirror_sessions
  for select to authenticated using (user_id = auth.uid());
create policy "mirror_sessions: dono cria" on public.mirror_sessions
  for insert to authenticated with check (user_id = auth.uid());
create policy "mirror_sessions: dono apaga" on public.mirror_sessions
  for delete to authenticated using (user_id = auth.uid());

create policy "checklist: dono lê" on public.checklist_items
  for select to authenticated using (user_id = auth.uid());
create policy "checklist: dono cria na própria sessão" on public.checklist_items
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.mirror_sessions s where s.id = session_id and s.user_id = auth.uid())
  );
create policy "checklist: dono edita" on public.checklist_items
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "checklist: dono apaga" on public.checklist_items
  for delete to authenticated using (user_id = auth.uid());


-- Source: supabase-mylumire/migrations/0003_reminders.sql
-- Mylumire 0003: lembretes. NÃO executar automaticamente.
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  time_of_day time not null,
  timezone text not null default 'America/Sao_Paulo',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reminders_user on public.reminders (user_id);

alter table public.reminders enable row level security;
grant select, insert, update, delete on public.reminders to authenticated;

create policy "reminders: dono lê" on public.reminders
  for select to authenticated using (user_id = auth.uid());
create policy "reminders: dono cria" on public.reminders
  for insert to authenticated with check (user_id = auth.uid());
create policy "reminders: dono edita" on public.reminders
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reminders: dono apaga" on public.reminders
  for delete to authenticated using (user_id = auth.uid());

create trigger reminders_touch before update on public.reminders
  for each row execute function public.touch_updated_at();


-- Source: supabase-mylumire/migrations/0004_analysis_usage.sql
-- Mylumire 0004: uso da análise, para os limites da função analyze-mirror.
-- NÃO executar automaticamente. Escrita só pelo servidor (service role).
create table public.analysis_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null default (now() at time zone 'utc')::date,
  count integer not null default 0 check (count >= 0),
  primary key (user_id, usage_date)
);

alter table public.analysis_usage enable row level security;
grant select on public.analysis_usage to authenticated;

create policy "analysis_usage: dono lê" on public.analysis_usage
  for select to authenticated using (user_id = auth.uid());

-- Soma 1 de forma atômica e devolve false quando o limite do dia já foi atingido.
create or replace function public.consume_analysis(_user_id uuid, _daily_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count integer;
begin
  insert into public.analysis_usage (user_id, count) values (_user_id, 1)
  on conflict (user_id, usage_date)
  do update set count = public.analysis_usage.count + 1
  where public.analysis_usage.count < _daily_limit
  returning count into current_count;
  return current_count is not null;
end;
$$;

revoke execute on function public.consume_analysis(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_analysis(uuid, integer) to service_role;


-- Source: supabase-mylumire/migrations/0005_multiple_preferences.sql
-- Preserve existing single selections as one-element lists.
alter table public.profiles
  drop constraint profiles_focus_check,
  drop constraint profiles_skin_type_check;

alter table public.profiles
  alter column focus type text[] using case when focus is null then '{}'::text[] else array[focus] end,
  alter column skin_type type text[] using case when skin_type is null then '{}'::text[] else array[skin_type] end;

alter table public.profiles
  add constraint profiles_focus_check check (
    focus <@ array['pele','sobrancelhas_cilios','cabelo','rotina_completa']
    and ('rotina_completa' <> all(focus) or cardinality(focus) = 1)
  ),
  add constraint profiles_skin_type_check check (
    skin_type <@ array['seca','oleosa','mista','normal','sensivel','nao_sei']
    and ('nao_sei' <> all(skin_type) or cardinality(skin_type) = 1)
  );


-- Source: supabase-mylumire/migrations/0006_account_sync.sql
-- Existing accounts predate the profile trigger. Never derive roles from metadata.
insert into public.profiles(id,display_name)
select id,left(coalesce(raw_user_meta_data->>'display_name',raw_user_meta_data->>'full_name',''),80) from auth.users
on conflict (id) do nothing;
insert into public.user_roles(user_id,role)
select id,'user' from auth.users on conflict do nothing;

revoke all on public.profiles, public.user_roles, public.mirror_sessions, public.checklist_items, public.reminders, public.analysis_usage from anon;
revoke insert,update,delete,truncate on public.user_roles, public.analysis_usage from authenticated;
revoke truncate on public.profiles, public.mirror_sessions, public.checklist_items, public.reminders from authenticated;
revoke update on public.checklist_items from authenticated;
grant update(done) on public.checklist_items to authenticated;
alter function public.has_role(uuid,public.app_role) security invoker;

-- Idempotent insert of one check-in and its tasks in a single transaction.
create function public.save_mirror_entry(entry jsonb, expected_owner uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  entry_id uuid := (entry->>'id')::uuid;
begin
  if owner_id is null or owner_id is distinct from expected_owner or jsonb_array_length(entry->'checklist') > 12 then
    raise exception 'Invalid entry';
  end if;
  insert into public.mirror_sessions(id,user_id,source,overall_summary,hotspots,created_at)
  values(entry_id,owner_id,entry->>'source',entry->>'summary',entry->'hotspots',(entry->>'date')::timestamptz)
  on conflict(id) do nothing;
  if not found then return; end if;
  insert into public.checklist_items(user_id,session_id,label,face_zone,done,position)
  select owner_id,entry_id,item->>'label',item->>'zone',(item->>'done')::boolean,ord-1
  from jsonb_array_elements(entry->'checklist') with ordinality as tasks(item,ord);
end;
$$;
revoke execute on function public.save_mirror_entry(jsonb,uuid) from public,anon;
grant execute on function public.save_mirror_entry(jsonb,uuid) to authenticated;


-- Source: supabase-mylumire/migrations/0007_guided.sql

alter table public.mirror_sessions
  drop constraint mirror_sessions_source_check,
  drop constraint mirror_sessions_hotspots_check,
  add constraint mirror_sessions_source_check check (source in ('analysis','example','guided')),
  add constraint mirror_sessions_hotspots_check check (jsonb_typeof(hotspots) = 'array' and jsonb_array_length(hotspots) <= 10 and pg_column_size(hotspots) <= 32000);
alter table public.checklist_items
  drop constraint checklist_items_face_zone_check,
  add constraint checklist_items_face_zone_check check (face_zone in ('testa_zona_t','olhos','bochechas','labios','sobrancelhas','cilios','cabelo_raiz','barba','nariz','mandibula'));

-- Source: supabase-mylumire/migrations/0009_languages_and_tones.sql
-- Apply after 0001 through 0007. Existing accounts retain their closest locale.

update public.profiles set locale=case locale when 'pt-PT' then 'pt-BR' else 'es-419' end
where locale in ('pt-PT','es-ES');
alter table public.profiles drop constraint profiles_locale_check,
 drop constraint profiles_tone_check,
 add constraint profiles_locale_check check(locale in ('pt-BR','en','es-419')),
 add constraint profiles_tone_check check(tone in ('acolhedor','bem_humorado','direto','sem_filtro','motivador','sofisticado'));

-- Source: supabase-mylumire/migrations/0010_skincare_inventory.sql
-- Mylumire 0010: inventário e scanner de rótulos do pivot.
-- Aplicar depois de 0001_profiles_and_roles.sql. Fotos nunca são persistidas.
create table public.user_vanity_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 160),
  brand text not null default '' check (char_length(brand) <= 120),
  routine_phase text not null default 'both' check (routine_phase in ('morning', 'night', 'both')),
  category text not null default 'treatment' check (category in ('cleansing', 'treatment', 'moisturizer', 'sunscreen')),
  raw_inci_text text not null default '' check (char_length(raw_inci_text) <= 12000),
  opened_at date,
  expiration_months smallint check (expiration_months between 1 and 60),
  created_at timestamptz not null default now()
);
create index user_vanity_items_user_created on public.user_vanity_items (user_id, created_at desc);
alter table public.user_vanity_items enable row level security;
grant select, insert, update, delete on public.user_vanity_items to authenticated;
create policy "vanity: dono lê" on public.user_vanity_items for select to authenticated using (user_id = auth.uid());
create policy "vanity: dono cria" on public.user_vanity_items for insert to authenticated with check (user_id = auth.uid());
create policy "vanity: dono edita" on public.user_vanity_items for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "vanity: dono apaga" on public.user_vanity_items for delete to authenticated using (user_id = auth.uid());

create table public.product_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 160),
  brand text not null default '' check (char_length(brand) <= 120),
  raw_inci_text text not null check (char_length(raw_inci_text) between 1 and 12000),
  detected_conflicts jsonb not null default '[]'::jsonb check (jsonb_typeof(detected_conflicts) = 'array'),
  is_saved_to_vanity boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_scans_user_created on public.product_scans (user_id, created_at desc);
alter table public.product_scans enable row level security;
grant select, insert, update, delete on public.product_scans to authenticated;
create policy "scans: dono lê" on public.product_scans for select to authenticated using (user_id = auth.uid());
create policy "scans: dono cria" on public.product_scans for insert to authenticated with check (user_id = auth.uid());
create policy "scans: dono edita" on public.product_scans for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "scans: dono apaga" on public.product_scans for delete to authenticated using (user_id = auth.uid());

commit;
