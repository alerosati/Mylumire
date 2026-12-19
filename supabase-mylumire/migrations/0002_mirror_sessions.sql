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
