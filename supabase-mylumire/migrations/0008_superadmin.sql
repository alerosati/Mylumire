create schema mylumire_admin;
revoke all on schema mylumire_admin from public,anon,authenticated;
grant usage on schema mylumire_admin to authenticated;
create table mylumire_admin.owners(email text primary key, user_id uuid unique, check(email=lower(email)));
create table mylumire_admin.plans(id uuid primary key default gen_random_uuid(),name text not null unique check(length(trim(name)) between 1 and 48),quota integer not null check(quota between 0 and 100000),active boolean not null default true);
create table mylumire_admin.assignments(user_id uuid primary key references auth.users on delete cascade,plan_id uuid references mylumire_admin.plans not null);
create table mylumire_admin.history(actor uuid not null, action text not null, target uuid, plan uuid, at timestamptz default now());
revoke all on all tables in schema mylumire_admin from public, anon, authenticated;
alter table mylumire_admin.owners enable row level security;
alter table mylumire_admin.plans enable row level security;
alter table mylumire_admin.assignments enable row level security;
alter table mylumire_admin.history enable row level security;

create function mylumire_admin.console(op text, params jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 pid uuid;
 target_id uuid;
 q text;
 page_no int;
begin
 if actor is null then return 'false'::jsonb; end if;
 if op='access' then
   update mylumire_admin.owners o set user_id=actor from auth.users u
   where o.user_id is null and u.id=actor and lower(u.email)=o.email and u.email_confirmed_at is not null
   and exists(select 1 from auth.identities i where i.user_id=actor and i.provider='google' and lower(i.identity_data->>'email')=o.email and i.identity_data->>'email_verified'='true');
 end if;
 if not exists(select 1 from mylumire_admin.owners o join auth.users u on u.id=o.user_id
   where o.user_id=actor and lower(u.email)=o.email and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()))
 then return 'false'::jsonb; end if;
 if op='access' then return 'true'::jsonb; end if;
 if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(
   select from auth.sessions where user_id=actor and id::text=auth.jwt()->>'session_id' and aal::text='aal2'
 ) then raise insufficient_privilege; end if;
 if op='list' then
   q:=lower(left(coalesce(params->>'query',''),120));
   page_no:=greatest(0,least(100000, coalesce((params->>'page')::int,0)));
   return jsonb_build_object('plans',coalesce((select jsonb_agg(p order by p.name) from mylumire_admin.plans p),'[]'),
    'users',coalesce((select jsonb_agg(r) from (
      select u.id,u.email,u.email_confirmed_at is not null verified,a.plan_id,o.user_id is not null as owner
      from auth.users u left join mylumire_admin.assignments a on a.user_id=u.id left join mylumire_admin.owners o on o.user_id=u.id
      where u.deleted_at is null and strpos(lower(u.email),q)>0 order by u.created_at desc,u.id limit 20 offset page_no*20
    ) r),'[]'));
 end if;
 pid:=(params->>'plan')::uuid;
 if op='plan' then
   if pid is null then
     insert into mylumire_admin.plans(name,quota) values(trim(params->>'name'),(params->>'quota')::int) returning id into pid;
   else
     update mylumire_admin.plans set name=trim(params->>'name'),quota=(params->>'quota')::int,active=(params->>'active')::boolean where id=pid;
     if not found then raise exception 'invalid_plan'; end if;
   end if;
 elsif op='assign' then
   target_id:=(params->>'user')::uuid;
   if pid is null then delete from mylumire_admin.assignments where user_id=target_id;
   else
    perform 1 from mylumire_admin.plans where id=pid and active for share;
    if not found then raise exception 'inactive_plan'; end if;
    insert into mylumire_admin.assignments values(target_id,pid) on conflict(user_id) do update set plan_id=excluded.plan_id;
   end if;
 else raise exception 'invalid_action'; end if;
 insert into mylumire_admin.history(actor,action,target,plan) values(actor,op,target_id,pid);
 return 'true'::jsonb;
end $$;
create function public.mylumire_console(op text,params jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$select mylumire_admin.console(op,params)$$;
revoke all on function public.mylumire_console(text,jsonb),mylumire_admin.console(text,jsonb) from public,anon;
grant execute on function public.mylumire_console(text,jsonb),mylumire_admin.console(text,jsonb) to authenticated;
