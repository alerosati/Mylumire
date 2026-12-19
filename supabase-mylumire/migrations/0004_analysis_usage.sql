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
