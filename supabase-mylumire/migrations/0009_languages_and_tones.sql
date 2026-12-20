-- Apply after 0001 through 0007. Existing accounts retain their closest locale.
begin;
update public.profiles set locale=case locale when 'pt-PT' then 'pt-BR' else 'es-419' end
where locale in ('pt-PT','es-ES');
alter table public.profiles drop constraint profiles_locale_check,
 drop constraint profiles_tone_check,
 add constraint profiles_locale_check check(locale in ('pt-BR','en','es-419')),
 add constraint profiles_tone_check check(tone in ('acolhedor','bem_humorado','direto','sem_filtro','motivador','sofisticado'));
commit;
