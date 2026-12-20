begin;
alter table public.mirror_sessions
  drop constraint mirror_sessions_source_check,
  drop constraint mirror_sessions_hotspots_check,
  add constraint mirror_sessions_source_check check (source in ('analysis','example','guided')),
  add constraint mirror_sessions_hotspots_check check (jsonb_typeof(hotspots) = 'array' and jsonb_array_length(hotspots) <= 10 and pg_column_size(hotspots) <= 32000);
alter table public.checklist_items
  drop constraint checklist_items_face_zone_check,
  add constraint checklist_items_face_zone_check check (face_zone in ('testa_zona_t','olhos','bochechas','labios','sobrancelhas','cilios','cabelo_raiz','barba','nariz','mandibula'));
commit;
