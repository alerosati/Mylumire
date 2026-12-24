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
