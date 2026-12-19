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
