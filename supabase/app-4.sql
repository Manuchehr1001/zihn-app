-- ============================================================
-- Zihn AI — приложение, шаг 4: приложение, сайт и бот управляются из системы центра.
--   app_settings:
--     trial    — пробный урок: включён ли, текст, для каких курсов
--     opening  — день открытия: дата, время, место, призы, регистрация открыта (уже был)
--     contacts — телефон, WhatsApp, Telegram-бот, Instagram, сайт, адрес
--     features — какие разделы приложения показывать: магазин, библиотека, игры, моменты, подарки
--     gifts    — сколько XP нужно на одну подарочную коробку
--   Читают все (app_catalog), меняют руководитель, руководитель филиала и администратор (sys_settings_set).
-- Можно запускать повторно. Ничего не удаляет.
-- ============================================================

insert into public.app_settings(key, value) values
  ('trial', jsonb_build_object('on', true, 'text', null, 'courses', '[]'::jsonb)),
  ('contacts', jsonb_build_object('phone', '+992 90 748 76 78', 'wa', '992907487678', 'tg', 'zihnai_bot',
     'ig', 'zihn_ai', 'site', 'https://zihnai.org', 'address', null)),
  ('features', jsonb_build_object('shop', true, 'library', true, 'games', true, 'feed', true, 'gifts', true)),
  ('gifts', jsonb_build_object('step', 500))
on conflict (key) do nothing;

-- шаг подарочной коробки — из настроек (от 100 до 5000 XP)
create or replace function public.app_box_step() returns int language sql stable security definer set search_path = public as $$
  select greatest(100, least(5000, coalesce((select (value->>'step')::int from app_settings where key = 'gifts'), 500)));
$$;

-- все настройки (для системы)
create or replace function public.sys_settings(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null or s.role not in ('director', 'manager', 'admin') then raise exception 'auth'; end if;
  return coalesce((select jsonb_object_agg(key, value) from app_settings
                    where key in ('trial', 'opening', 'contacts', 'features', 'gifts')), '{}'::jsonb)
    || jsonb_build_object('stats', jsonb_build_object(
         'trial', (select count(*) from leads where data->>'event' = 'trial'),
         'trialNew', (select count(*) from leads where data->>'event' = 'trial' and created_at > now() - interval '7 days'),
         'opening', (select count(*) from leads where data->>'event' = 'opening')));
end $$;
grant execute on function public.sys_settings(text) to anon, authenticated;

-- сохранить одну настройку (значение проверяется и очищается по ключу)
create or replace function public.sys_settings_set(p_token text, p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; v jsonb := coalesce(p_value, '{}'::jsonb); t2 text;
begin
  s := sys_sess(p_token);
  if s.token is null or s.role not in ('director', 'manager', 'admin') then raise exception 'auth'; end if;
  if jsonb_typeof(v) <> 'object' then raise exception 'value'; end if;
  if p_key = 'trial' then
    v := jsonb_build_object('on', coalesce((v->>'on')::boolean, true),
      'text', case when jsonb_typeof(v->'text') = 'object' then jsonb_build_object('ru', left(coalesce(v#>>'{text,ru}', ''), 600), 'tj', left(coalesce(v#>>'{text,tj}', ''), 600)) end,
      'courses', coalesce((select jsonb_agg(x) from jsonb_array_elements(case when jsonb_typeof(v->'courses') = 'array' then v->'courses' else '[]' end) x
                            where jsonb_typeof(x) = 'number'), '[]'::jsonb));
  elsif p_key = 'opening' then
    t2 := v->>'date';
    v := jsonb_build_object('open', coalesce((v->>'open')::boolean, true),
      'date', case when t2 ~ '^\d{4}-\d{2}-\d{2}$' then t2 end,
      'time', case when v->>'time' ~ '^\d{1,2}:\d{2}$' then v->>'time' end,
      'place', case when jsonb_typeof(v->'place') = 'object' and coalesce(v#>>'{place,ru}', '') <> ''
                    then jsonb_build_object('ru', left(v#>>'{place,ru}', 200), 'tj', left(coalesce(nullif(v#>>'{place,tj}', ''), v#>>'{place,ru}'), 200)) end,
      'prizes', coalesce((select jsonb_agg(jsonb_build_object('ru', left(x->>'ru', 120), 'tj', left(coalesce(nullif(x->>'tj', ''), x->>'ru'), 120)))
                            from jsonb_array_elements(case when jsonb_typeof(v->'prizes') = 'array' then v->'prizes' else '[]' end) x
                           where coalesce(x->>'ru', '') <> ''), '[]'::jsonb));
  elsif p_key = 'contacts' then
    v := jsonb_strip_nulls(jsonb_build_object(
      'phone', nullif(left(trim(coalesce(v->>'phone', '')), 30), ''),
      'wa', nullif(regexp_replace(coalesce(v->>'wa', ''), '\D', '', 'g'), ''),
      'tg', nullif(regexp_replace(coalesce(v->>'tg', ''), '[^A-Za-z0-9_]', '', 'g'), ''),
      'ig', nullif(regexp_replace(coalesce(v->>'ig', ''), '[^A-Za-z0-9_.]', '', 'g'), ''),
      'site', case when v->>'site' ~ '^https?://[^\s]+$' then left(v->>'site', 120) end,
      'address', case when jsonb_typeof(v->'address') = 'object' and coalesce(v#>>'{address,ru}', '') <> ''
                      then jsonb_build_object('ru', left(v#>>'{address,ru}', 200), 'tj', left(coalesce(nullif(v#>>'{address,tj}', ''), v#>>'{address,ru}'), 200)) end));
  elsif p_key = 'features' then
    v := jsonb_build_object('shop', coalesce((v->>'shop')::boolean, true), 'library', coalesce((v->>'library')::boolean, true),
      'games', coalesce((v->>'games')::boolean, true), 'feed', coalesce((v->>'feed')::boolean, true), 'gifts', coalesce((v->>'gifts')::boolean, true));
  elsif p_key = 'gifts' then
    v := jsonb_build_object('step', greatest(100, least(5000, coalesce((v->>'step')::int, 500))));
  else
    raise exception 'bad key';
  end if;
  insert into app_settings(key, value) values (p_key, v) on conflict (key) do update set value = excluded.value;
  return v;
end $$;
grant execute on function public.sys_settings_set(text, text, jsonb) to anon, authenticated;

-- пробный урок можно выключить в системе
create or replace function public.app_register(
  p_kind text, p_name text, p_phone text, p_course text default null, p_who text default null,
  p_guests int default 1, p_note text default null, p_lang text default 'ru', p_source text default 'app'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text := left(trim(coalesce(p_name, '')), 80); ph text := app_phone(p_phone);
        old jsonb; n int; g int := greatest(1, least(coalesce(p_guests, 1), 10));
begin
  if p_kind not in ('opening', 'course', 'trial') then raise exception 'bad kind'; end if;
  if length(nm) < 2 then raise exception 'name'; end if;
  if length(ph) < 9 or length(ph) > 15 then raise exception 'phone'; end if;
  if p_source not in ('app', 'telegram', 'site') then p_source := 'app'; end if;
  if p_kind = 'opening' then
    if coalesce((select (value->>'open')::boolean from app_settings where key = 'opening'), true) is false then
      return jsonb_build_object('ok', false, 'closed', true);
    end if;
    perform pg_advisory_xact_lock(hashtext('app_register:opening'));
    select data into old from leads where data->>'event' = 'opening' and data->>'phone' = ph limit 1;
    if old is not null then return jsonb_build_object('ok', true, 'ticket', (old->>'ticket')::int, 'again', true); end if;
    select count(*) + 1 into n from leads where data->>'event' = 'opening';
  elsif p_kind = 'trial' then
    if coalesce((select (value->>'on')::boolean from app_settings where key = 'trial'), true) is false then
      return jsonb_build_object('ok', false, 'closed', true);
    end if;
    if exists (select 1 from leads where data->>'event' = 'trial' and data->>'phone' = ph
                and coalesce(course, '') = coalesce(nullif(left(trim(coalesce(p_course, '')), 80), ''), '')
                and created_at > now() - interval '30 days') then
      return jsonb_build_object('ok', true, 'again', true);
    end if;
  end if;
  insert into leads(kind, name, phone, course, who, note, lang, data)
  values ('course', nm, '+' || ph, nullif(left(trim(coalesce(p_course, '')), 80), ''),
          case p_who when 'child' then 'Ребёнок' when 'self' then 'Сам' end,
          concat_ws(' · ',
            case p_kind when 'opening' then '🎉 День открытия · билет № ' || lpad(n::text, 3, '0') || ' · гостей: ' || g
                        when 'trial' then '🎓 Пробный урок (первый урок бесплатно)' end,
            nullif(left(trim(coalesce(p_note, '')), 500), ''),
            case p_source when 'app' then 'Приложение' when 'telegram' then 'Telegram' when 'site' then 'Сайт' end),
          case when p_lang = 'tj' then 'tj' else 'ru' end,
          jsonb_strip_nulls(jsonb_build_object('source', p_source,
            'event', case when p_kind in ('opening', 'trial') then p_kind end,
            'ticket', n, 'guests', case when p_kind = 'opening' then g end, 'phone', ph)));
  return jsonb_build_object('ok', true, 'ticket', n, 'again', false);
end $$;
grant execute on function public.app_register(text, text, text, text, text, int, text, text, text) to anon, authenticated;

-- каталог: + настройки пробного урока, контакты, разделы приложения
create or replace function public.app_catalog() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'courses', coalesce((select jsonb_agg(jsonb_build_object('id', data->'id', 'name', data->'name', 'cat', data->'cat',
                  'col', data->'col', 'months', data->'months', 'site', data->'site') order by id)
                from sys_rows where coll = 'courses' and not deleted and coalesce((data#>>'{site,show}')::boolean, true)), '[]'::jsonb),
    'news', coalesce((select jsonb_agg(data order by data->>'date' desc)
                from sys_rows where coll = 'news' and not deleted), '[]'::jsonb),
    'shop', coalesce((select jsonb_agg(data order by (data->>'status' = 'sale') desc, id)
                from sys_rows where coll = 'shop' and not deleted), '[]'::jsonb),
    'library', coalesce((select jsonb_agg(data order by data->>'date' desc nulls last, id desc)
                from sys_rows where coll = 'library' and not deleted and coalesce((data->>'show')::boolean, true)), '[]'::jsonb),
    'moments', coalesce((select jsonb_agg(data order by data->>'date' desc nulls last, id desc)
                from sys_rows where coll = 'moments' and not deleted and coalesce((data->>'show')::boolean, true)), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'rating', rating, 'text', text,
                  'ctx', ctx, 'course', course, 'av', app_av(student_id),
                  'date', to_char(created_at + interval '5 hours', 'YYYY-MM-DD')) order by id desc)
                from (select * from app_reviews where status = 'published' order by id desc limit 40) r), '[]'::jsonb),
    'address', (select data->>'address' from sys_rows where coll = 'branches' and not deleted order by id limit 1),
    'opening', (select value from app_settings where key = 'opening')
               || jsonb_build_object('count', (select count(*) from leads where data->>'event' = 'opening')),
    'trial', (select value from app_settings where key = 'trial'),
    'contacts', (select value from app_settings where key = 'contacts'),
    'features', (select value from app_settings where key = 'features'),
    'boxStep', app_box_step());
$$;
grant execute on function public.app_catalog() to anon, authenticated;
