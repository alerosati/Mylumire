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
