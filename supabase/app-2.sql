-- ============================================================
-- Zihn AI — приложение, шаг 2: день открытия (регистрация, билеты на розыгрыш) и заявки на курс.
-- Пробных уроков нет: вместо них — открытие центра в один день, регистрация всех желающих,
-- розыгрыш и призы. Заявки идут в ту же таблицу leads (система «Заявки» + Telegram менеджерам).
-- Можно запускать повторно. Ничего не удаляет.
-- ============================================================

-- 1. Настройки дня открытия (дату, место и призы меняем здесь — приложение и бот берут их отсюда)
create table if not exists public.app_settings (key text primary key, value jsonb not null);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings(key, value) values ('opening', jsonb_build_object(
  'date', null,          -- '2027-01-15'
  'time', null,          -- '15:00'
  'place', null,         -- {"ru": "...", "tj": "..."}
  'prizes', '[]'::jsonb, -- [{"ru": "...", "tj": "..."}]
  'open', true))         -- false — регистрация закрыта
on conflict (key) do nothing;

-- 2. Регистрация на открытие и заявка на курс — одной функцией.
--    p_kind: 'opening' (билет на розыгрыш, один телефон — один билет) или 'course' (заявка на курс).
--    Возвращает {ok, ticket, again}: ticket — номер билета, again — этот телефон уже был зарегистрирован.
create or replace function public.app_register(
  p_kind text, p_name text, p_phone text, p_course text default null, p_who text default null,
  p_guests int default 1, p_note text default null, p_lang text default 'ru', p_source text default 'app'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text := left(trim(coalesce(p_name, '')), 80); ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
        old jsonb; n int; g int := greatest(1, least(coalesce(p_guests, 1), 10)); id bigint;
begin
  if p_kind not in ('opening', 'course') then raise exception 'bad kind'; end if;
  if length(nm) < 2 then raise exception 'name'; end if;
  if length(ph) = 9 then ph := '992' || ph; end if;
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
  end if;
  insert into leads(kind, name, phone, course, who, note, lang, data)
  values ('course', nm, '+' || ph, nullif(left(trim(coalesce(p_course, '')), 80), ''),
          case p_who when 'child' then 'Ребёнок' when 'self' then 'Сам' end,
          concat_ws(' · ',
            case when p_kind = 'opening' then '🎉 День открытия · билет № ' || lpad(n::text, 3, '0') || ' · гостей: ' || g end,
            nullif(left(trim(coalesce(p_note, '')), 500), ''),
            case p_source when 'app' then 'Приложение' when 'telegram' then 'Telegram' end),
          case when p_lang = 'tj' then 'tj' else 'ru' end,
          jsonb_strip_nulls(jsonb_build_object('source', p_source, 'event', case when p_kind = 'opening' then 'opening' end,
            'ticket', n, 'guests', case when p_kind = 'opening' then g end, 'phone', ph)))
  returning leads.id into id;
  return jsonb_build_object('ok', true, 'ticket', n, 'again', false);
end $$;
grant execute on function public.app_register(text, text, text, text, text, int, text, text, text) to anon, authenticated;

-- 3. Каталог для приложения: + день открытия и число зарегистрированных
create or replace function public.app_catalog() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'courses', coalesce((select jsonb_agg(jsonb_build_object('id', data->'id', 'name', data->'name', 'cat', data->'cat',
                  'col', data->'col', 'months', data->'months', 'site', data->'site') order by id)
                from sys_rows where coll = 'courses' and not deleted and coalesce((data#>>'{site,show}')::boolean, true)), '[]'::jsonb),
    'news', coalesce((select jsonb_agg(data order by data->>'date' desc)
                from sys_rows where coll = 'news' and not deleted), '[]'::jsonb),
    'address', (select data->>'address' from sys_rows where coll = 'branches' and not deleted order by id limit 1),
    'opening', (select value from app_settings where key = 'opening')
               || jsonb_build_object('count', (select count(*) from leads where data->>'event' = 'opening')));
$$;
grant execute on function public.app_catalog() to anon, authenticated;
