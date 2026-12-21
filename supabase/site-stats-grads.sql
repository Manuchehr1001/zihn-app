-- Выпускники: первые 2 окончили до системы, поэтому finished = 2 + окончившие в системе (применено в базе).
create or replace function public.site_stats() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'students',(select count(*) from sys_rows where coll='students' and not deleted),
    'active',(select count(distinct data->>'studentId') from sys_rows where coll='enr' and not deleted and data->>'status'='active'),
    'finished', 2 + (select count(distinct data->>'studentId') from sys_rows where coll='enr' and not deleted and data->>'status'='finished'),
    'courses',(select count(*) from sys_rows where coll='courses' and not deleted));
$$;
