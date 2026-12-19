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
