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
