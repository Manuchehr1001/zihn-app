-- ============================================================
-- Zihn AI — приложение, шаг 3:
--   • пробный урок (первый урок бесплатно) — заявка из приложения и с сайта;
--   • самостоятельная регистрация студента в приложении и профиль (фото и данные);
--   • XP: +30 за каждую оценку 95+; игры по уровням;
--   • подарочные коробки: каждые 500 XP — коробка, внутри купон 5/10/15/20% на курс;
--   • отзывы (после игр, тестов, курса, подарка) с модерацией в системе;
--   • каталог: магазин, библиотека, моменты (работы студентов), опубликованные отзывы;
--   • рейтинг всего центра с фото и уровнями.
-- Можно запускать повторно. Ничего не удаляет.
-- ============================================================

-- 0. Общие помощники ------------------------------------------------------------
create or replace function public.app_phone(p text) returns text language sql immutable as $$
  select case when length(d) = 9 then '992' || d else d end
    from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') d) x;
$$;

-- запись в базу системы (как sys_push): система увидит изменения при следующей синхронизации
create or replace function public.app_put(p_coll text, p_id text, p_data jsonb) returns void
language sql security definer set search_path = public as $$
  insert into sys_rows(coll, id, data, deleted, rev) values (p_coll, p_id, p_data, false, nextval('sys_rev_seq'))
  on conflict (coll, id) do update set data = excluded.data, deleted = false, rev = excluded.rev, updated_at = now();
$$;
revoke execute on function public.app_put(text, text, jsonb) from public, anon, authenticated;

-- сообщение менеджерам в Telegram
create or replace function public.app_tg(p_text text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare tok text; chat text;
begin
  select value into tok from app_secrets where key = 'tg_token';
  select value into chat from app_secrets where key = 'tg_chat';
  if tok !~ '^\d+:[A-Za-z0-9_-]{30,}$' or chat !~ '^-?\d{5,}$' then return; end if;
  perform net.http_post(url := 'https://api.telegram.org/bot' || tok || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text', p_text));
end $$;
revoke execute on function public.app_tg(text) from public, anon, authenticated;

-- 1. Пробный урок + день открытия + заявка на курс ------------------------------
--    p_kind: 'trial' (пробный урок: первый урок бесплатно), 'opening', 'course'.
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
    -- повторная запись на пробный урок с того же номера за 30 дней — не дублируем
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

-- 2. Регистрация студента в приложении ------------------------------------------
--    Создаёт карточку студента и вход (логин = ID студента, Z0001…), сразу открывает сеанс.
create or replace function public.app_signup(p_first text, p_last text, p_phone text, p_pass text,
  p_birth text default null, p_lang text default 'ru') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare f text := left(trim(coalesce(p_first, '')), 40); l text := left(trim(coalesce(p_last, '')), 40);
        ph text := app_phone(p_phone); mx bigint; v bigint; code text; sid text; uid text; tok text; br text;
begin
  if length(f) < 2 then raise exception 'name'; end if;
  if length(ph) < 9 or length(ph) > 15 then raise exception 'phone'; end if;
  if length(coalesce(p_pass, '')) < 6 or length(p_pass) > 40 then raise exception 'pass'; end if;
  if p_birth is not null and p_birth !~ '^\d{4}-\d{2}-\d{2}$' then p_birth := null; end if;
  perform pg_advisory_xact_lock(hashtext('app_signup'));
  if exists (select 1 from sys_rows where coll = 'students' and not deleted and app_phone(data->>'phone') = ph) then
    return jsonb_build_object('ok', false, 'exists', true);
  end if;
  -- не больше 20 регистраций в час на всё приложение (защита от спама)
  if (select count(*) from sys_rows where coll = 'students' and data->>'source' = 'app'
       and updated_at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('ok', false, 'busy', true);
  end if;
  select coalesce(max(substring(data->>'code' from 2)::bigint), 0) into mx
    from sys_rows where coll = 'students' and data->>'code' ~ '^Z[0-9]+$';
  insert into sys_counters(name, val) values ('code', mx + 1)
  on conflict (name) do update set val = greatest(sys_counters.val + 1, mx + 1) returning val into v;
  code := 'Z' || lpad(v::text, 4, '0');
  sid := ((extract(epoch from clock_timestamp()) * 1000000)::bigint + floor(random() * 1000)::bigint)::text;
  uid := (sid::bigint + 1)::text;
  select id into br from sys_rows where coll = 'branches' and not deleted order by id limit 1;
  perform app_put('students', sid, jsonb_strip_nulls(jsonb_build_object(
    'id', sid::bigint, 'first', f, 'last', l, 'phone', '+' || ph, 'birth', p_birth, 'code', code,
    'created', to_char(now() + interval '5 hours', 'YYYY-MM-DD'), 'branchId', br::bigint,
    'source', 'app', 'userId', uid::bigint)));
  perform app_put('users', uid, jsonb_build_object(
    'id', uid::bigint, 'login', code, 'pass', p_pass, 'role', 'student', 'name', trim(f || ' ' || l),
    'phone', '+' || ph, 'studentId', sid::bigint));
  tok := encode(gen_random_bytes(24), 'hex');
  insert into sys_sessions(token, user_id, role, student_id) values (tok, uid, 'student', sid);
  perform app_tg('📱 Новый студент зарегистрировался в приложении' || chr(10) || '👤 ' || trim(f || ' ' || l) ||
    chr(10) || '📞 +' || ph || chr(10) || '🆔 ' || code || chr(10) || 'Карточка уже в системе: «Студенты».');
  return jsonb_build_object('ok', true, 'token', tok, 'user_id', uid::bigint, 'login', code);
end $$;
grant execute on function public.app_signup(text, text, text, text, text, text) to anon, authenticated;

-- 3. Профиль: фото и данные ------------------------------------------------------
create or replace function public.app_profile_save(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; u jsonb; st jsonb; k text; allowed text[] := array['phone', 'birth', 'school', 'city', 'about', 'parentPhone'];
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  select data into u from sys_rows where coll = 'users' and id = s.user_id and not deleted;
  if u is null then raise exception 'auth'; end if;
  if p ? 'av' then
    if coalesce(p->>'av', '') = '' then u := u - 'av';
    elsif p->>'av' ~ '^https://[a-z0-9.-]+\.supabase\.co/storage/v1/object/public/zihn/' then u := u || jsonb_build_object('av', p->>'av');
    end if;
    perform app_put('users', s.user_id, u);
  end if;
  if s.role = 'student' and s.student_id is not null then
    select data into st from sys_rows where coll = 'students' and id = s.student_id and not deleted;
    if st is not null then
      foreach k in array allowed loop
        if p ? k then
          st := case when coalesce(trim(p->>k), '') = '' then st - k else st || jsonb_build_object(k, left(trim(p->>k), 300)) end;
        end if;
      end loop;
      if st->>'av' is distinct from u->>'av' then st := case when u ? 'av' then st || jsonb_build_object('av', u->'av') else st - 'av' end; end if;
      perform app_put('students', s.student_id, st);
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.app_profile_save(text, jsonb) to anon, authenticated;

-- 4. XP: оценка 95+ даёт ещё +30 XP; фото и уровни в рейтинге ---------------------
create or replace function public.app_scores(p_since date default null)
returns table (student_id text, name text, xp int, coins int)
language sql stable security definer set search_path = public as $$
  with st as (
    select id as sid, trim(coalesce(data->>'first', '') || ' ' || left(coalesce(data->>'last', ''), 1) || '.') as nm
      from sys_rows where coll = 'students' and not deleted
  ), att as (
    select split_part(id, '|', 3) sid,
           sum(case data #>> '{}' when 'p' then 10 when 'l' then 5 else 0 end) x
      from sys_rows where coll = 'att' and not deleted
       and (p_since is null or split_part(id, '|', 2) >= p_since::text)
     group by 1
  ), gr as (
    select data->>'studentId' sid,
           sum(coalesce((data->>'value')::numeric, 0)) / 2
           + 30 * count(*) filter (where coalesce((data->>'value')::numeric, 0) >= 95) x
      from sys_rows where coll = 'grades' and not deleted
       and (p_since is null or data->>'date' >= p_since::text)
     group by 1
  ), hw as (
    select data->>'studentId' sid, count(*) * 20 x
      from sys_rows where coll = 'subs' and not deleted
       and (p_since is null or data->>'date' >= p_since::text)
     group by 1
  ), gm as (
    select student_id sid, sum(xp) x, sum(coins) c
      from app_xp where p_since is null or created_at >= p_since
     group by 1
  ), sp as (
    select student_id sid, sum(cost) c from app_redeems where status <> 'cancelled' group by 1
  )
  select st.sid, st.nm,
         (coalesce(att.x, 0) + coalesce(gr.x, 0) + coalesce(hw.x, 0) + coalesce(gm.x, 0))::int,
         (coalesce(att.x, 0) + coalesce(hw.x, 0) + coalesce(gm.c, 0) - coalesce(sp.c, 0))::int
    from st
    left join att on att.sid = st.sid left join gr on gr.sid = st.sid left join hw on hw.sid = st.sid
    left join gm on gm.sid = st.sid left join sp on sp.sid = st.sid;
$$;
revoke execute on function public.app_scores(date) from public, anon, authenticated;

-- фото студента (из профиля; у студента или его учётной записи)
create or replace function public.app_av(p_sid text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select data->>'av' from sys_rows where coll = 'students' and id = p_sid),
    (select data->>'av' from sys_rows where coll = 'users' and not deleted and data->>'role' = 'student'
       and data->>'studentId' = p_sid limit 1));
$$;
revoke execute on function public.app_av(text) from public, anon, authenticated;

-- рейтинг: group — моя группа (у учителя — его группы), center — весь центр, month — этот месяц
create or replace function public.app_rank(p_token text, p_scope text default 'group') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions; sid text; ids text[];
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  sid := s.student_id;
  if p_scope = 'group' then
    select array_agg(distinct e.data->>'studentId') into ids from sys_rows e
     where e.coll = 'enr' and not e.deleted and e.data->>'status' = 'active'
       and e.data->>'groupId' in (
         select data->>'groupId' from sys_rows where coll = 'enr' and not deleted and sid is not null and data->>'studentId' = sid
         union select id from sys_rows where coll = 'groups' and not deleted and sid is null and data->>'teacherId' = s.user_id);
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('name', name, 'xp', xp, 'me', student_id = sid,
      'av', app_av(student_id), 'lvl', (app_level(xp)->>'level')::int) order by xp desc, name)
    from (select * from app_scores(case when p_scope = 'month' then date_trunc('month', now() + interval '5 hours')::date end)
           where (p_scope <> 'group' or student_id = any(coalesce(ids, '{}'))) and (xp > 0 or student_id = sid)
           order by xp desc, name limit 50) q), '[]'::jsonb);
end $$;
grant execute on function public.app_rank(text, text) to anon, authenticated;

-- 5. Игры по уровням -------------------------------------------------------------
--    Уровень пройден, если правильно ≥ 70%. XP = правильные × (10 + 5 × уровень). До 10 наград в день.
create or replace function public.app_play(p_token text, p_game text, p_level int, p_correct int, p_total int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; sid text; today int; x int; c int; passed boolean;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  sid := s.student_id;
  if p_game !~ '^[a-z0-9_-]{2,30}$' or p_level not between 1 and 10 or p_total not between 1 and 20
     or p_correct not between 0 and p_total then raise exception 'bad result'; end if;
  passed := p_correct * 10 >= p_total * 7;
  if s.role <> 'student' or sid is null then return jsonb_build_object('rewarded', false, 'passed', passed, 'reason', 'not_student'); end if;
  -- следующий уровень открывается только после предыдущего
  if p_level > 1 and not exists (select 1 from app_xp where student_id = sid and kind = 'lvl:' || p_game || ':' || (p_level - 1)) then
    raise exception 'locked';
  end if;
  if passed and not exists (select 1 from app_xp where student_id = sid and kind = 'lvl:' || p_game || ':' || p_level) then
    insert into app_xp(student_id, kind, xp, coins) values (sid, 'lvl:' || p_game || ':' || p_level, 0, 0);
  end if;
  select count(*) into today from app_xp where student_id = sid and kind like 'game:%'
     and created_at >= date_trunc('day', now() + interval '5 hours') - interval '5 hours';
  if today >= 10 then return jsonb_build_object('rewarded', false, 'passed', passed, 'reason', 'limit'); end if;
  x := p_correct * (10 + 5 * p_level); c := p_correct * 5;
  insert into app_xp(student_id, kind, xp, coins) values (sid, 'game:' || p_game || ':' || p_level, x, c);
  return jsonb_build_object('rewarded', true, 'passed', passed, 'xp', x);
end $$;
grant execute on function public.app_play(text, text, int, int, int) to anon, authenticated;

-- пройденные уровни игр
create or replace function public.app_levels(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  return coalesce((select jsonb_object_agg(g, lv) from (
    select split_part(kind, ':', 2) g, max(split_part(kind, ':', 3)::int) lv
      from app_xp where student_id = s.student_id and kind like 'lvl:%' group by 1) q), '{}'::jsonb);
end $$;
grant execute on function public.app_levels(text) to anon, authenticated;

-- 6. Подарочные коробки и купоны --------------------------------------------------
create table if not exists public.app_coupons (
  id         bigserial primary key,
  student_id text not null,
  code       text not null unique,
  pct        int  not null check (pct in (5, 10, 15, 20)),
  status     text not null default 'new',    -- new / used / cancelled
  scratched  boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days',
  used_at    timestamptz
);
create index if not exists app_coupons_student on public.app_coupons (student_id);
alter table public.app_coupons enable row level security;
revoke all on public.app_coupons from anon, authenticated;

create or replace function public.app_box_step() returns int language sql immutable as $$ select 500 $$;

create or replace function public.app_gifts(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions; mx int; opened int;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  if s.student_id is null then return jsonb_build_object('boxes', 0, 'coupons', '[]'::jsonb); end if;
  select coalesce(xp, 0) into mx from app_scores() where student_id = s.student_id;
  mx := coalesce(mx, 0);
  select count(*) into opened from app_coupons where student_id = s.student_id;
  return jsonb_build_object(
    'xp', mx, 'step', app_box_step(),
    'boxes', case when s.role = 'student' then greatest(0, mx / app_box_step() - opened) else 0 end,
    'next', (mx / app_box_step() + 1) * app_box_step(),
    'coupons', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', code, 'pct', pct, 'scratched', scratched,
        'status', case when status = 'new' and expires_at < now() then 'expired' else status end,
        'date', to_char(created_at + interval '5 hours', 'YYYY-MM-DD'),
        'until', to_char(expires_at + interval '5 hours', 'YYYY-MM-DD')) order by id desc)
      from app_coupons where student_id = s.student_id), '[]'::jsonb));
end $$;
grant execute on function public.app_gifts(text) to anon, authenticated;

-- открыть коробку: случайный купон (5% — 45%, 10% — 30%, 15% — 17%, 20% — 8%)
create or replace function public.app_box_open(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s sys_sessions; mx int; opened int; r float := random(); p int; cd text; cid bigint; who text;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  if s.role <> 'student' or s.student_id is null then raise exception 'only students'; end if;
  perform pg_advisory_xact_lock(hashtext('app_box:' || s.student_id));
  select coalesce(xp, 0) into mx from app_scores() where student_id = s.student_id;
  select count(*) into opened from app_coupons where student_id = s.student_id;
  if coalesce(mx, 0) / app_box_step() - opened <= 0 then return jsonb_build_object('ok', false); end if;
  p := case when r < 0.45 then 5 when r < 0.75 then 10 when r < 0.92 then 15 else 20 end;
  loop
    cd := 'ZIHN-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
    exit when not exists (select 1 from app_coupons where code = cd);
  end loop;
  insert into app_coupons(student_id, code, pct) values (s.student_id, cd, p) returning id into cid;
  select trim(coalesce(data->>'first', '') || ' ' || coalesce(data->>'last', '')) into who
    from sys_rows where coll = 'students' and id = s.student_id;
  perform app_tg('🎁 Студент открыл подарок в приложении' || chr(10) || '👤 ' || coalesce(who, s.student_id) ||
    chr(10) || '🏷 Купон ' || cd || ' — скидка ' || p || '% на курс (90 дней)');
  return jsonb_build_object('ok', true, 'id', cid, 'pct', p, 'code', cd);
end $$;
grant execute on function public.app_box_open(text) to anon, authenticated;

create or replace function public.app_scratch(p_token text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  update app_coupons set scratched = true where id = p_id and student_id = s.student_id;
  return found;
end $$;
grant execute on function public.app_scratch(text, bigint) to anon, authenticated;

-- 7. Отзывы ----------------------------------------------------------------------
create table if not exists public.app_reviews (
  id         bigserial primary key,
  user_id    text,
  student_id text,
  name       text not null,
  role       text,
  rating     int  not null check (rating between 1 and 5),
  text       text not null,
  ctx        text not null default 'app',      -- game / quiz / course / gift / app / site
  ref        text,
  course     text,
  status     text not null default 'pending',  -- pending / published / hidden
  created_at timestamptz not null default now()
);
create index if not exists app_reviews_status on public.app_reviews (status, created_at desc);
alter table public.app_reviews enable row level security;
revoke all on public.app_reviews from anon, authenticated;

create or replace function public.app_review_add(p_token text, p_rating int, p_text text, p_ctx text default 'app',
  p_ref text default null, p_course text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; u jsonb; nm text; tx text := left(trim(coalesce(p_text, '')), 1000);
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  if p_rating not between 1 and 5 then raise exception 'rating'; end if;
  if length(tx) < 3 then raise exception 'text'; end if;
  if p_ctx not in ('game', 'quiz', 'course', 'gift', 'app') then p_ctx := 'app'; end if;
  if (select count(*) from app_reviews where user_id = s.user_id and created_at > now() - interval '1 day') >= 5 then
    return jsonb_build_object('ok', false, 'limit', true);
  end if;
  select data into u from sys_rows where coll = 'users' and id = s.user_id;
  nm := coalesce((select trim(coalesce(data->>'first', '') || ' ' || left(coalesce(data->>'last', ''), 1) || '.')
                    from sys_rows where coll = 'students' and id = s.student_id), u->>'name', '—');
  insert into app_reviews(user_id, student_id, name, role, rating, text, ctx, ref, course)
  values (s.user_id, s.student_id, nm, s.role, p_rating, tx, p_ctx, left(p_ref, 60), left(p_course, 80));
  perform app_tg('⭐ Новый отзыв в приложении (' || p_rating || '/5)' || chr(10) || '👤 ' || nm || chr(10) ||
    '💬 ' || left(tx, 300) || chr(10) || 'Опубликовать можно в системе: «Сайт» → «Отзывы».');
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.app_review_add(text, int, text, text, text, text) to anon, authenticated;

-- мои отзывы (чтобы не спрашивать дважды про тот же курс)
create or replace function public.app_my_reviews(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  return coalesce((select jsonb_agg(ctx || ':' || coalesce(ref, '')) from app_reviews where user_id = s.user_id), '[]'::jsonb);
end $$;
grant execute on function public.app_my_reviews(text) to anon, authenticated;

-- модерация: список и публикация (руководство и менеджеры)
create or replace function public.sys_reviews(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null or s.role not in ('director', 'manager', 'admin') then raise exception 'auth'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'role', role, 'rating', rating, 'text', text,
      'ctx', ctx, 'course', course, 'status', status, 'av', app_av(student_id),
      'date', to_char(created_at + interval '5 hours', 'YYYY-MM-DD HH24:MI')) order by id desc)
    from (select * from app_reviews order by id desc limit 300) r), '[]'::jsonb);
end $$;
grant execute on function public.sys_reviews(text) to anon, authenticated;

create or replace function public.sys_review_set(p_token text, p_id bigint, p_status text) returns boolean
language plpgsql security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null or s.role not in ('director', 'manager', 'admin') then raise exception 'auth'; end if;
  if p_status = 'deleted' then delete from app_reviews where id = p_id; return found; end if;
  if p_status not in ('pending', 'published', 'hidden') then raise exception 'status'; end if;
  update app_reviews set status = p_status where id = p_id;
  return found;
end $$;
grant execute on function public.sys_review_set(text, bigint, text) to anon, authenticated;

-- купоны для системы: список и «использован»
create or replace function public.sys_coupons(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null or s.role not in ('director', 'manager', 'admin', 'accountant') then raise exception 'auth'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'code', c.code, 'pct', c.pct, 'studentId', c.student_id,
      'name', (select trim(coalesce(data->>'first', '') || ' ' || coalesce(data->>'last', '')) from sys_rows where coll = 'students' and id = c.student_id),
      'status', case when c.status = 'new' and c.expires_at < now() then 'expired' else c.status end,
      'date', to_char(c.created_at + interval '5 hours', 'YYYY-MM-DD'), 'until', to_char(c.expires_at + interval '5 hours', 'YYYY-MM-DD'),
      'used', to_char(c.used_at + interval '5 hours', 'YYYY-MM-DD')) order by c.id desc)
    from (select * from app_coupons order by id desc limit 500) c), '[]'::jsonb);
end $$;
grant execute on function public.sys_coupons(text) to anon, authenticated;

create or replace function public.sys_coupon_use(p_token text, p_code text, p_used boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; c app_coupons;
begin
  s := sys_sess(p_token);
  if s.token is null or s.role not in ('director', 'manager', 'admin', 'accountant') then raise exception 'auth'; end if;
  update app_coupons set status = case when p_used then 'used' else 'new' end,
         used_at = case when p_used then now() end
   where upper(code) = upper(trim(p_code)) returning * into c;
  if c.id is null then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'pct', c.pct, 'studentId', c.student_id);
end $$;
grant execute on function public.sys_coupon_use(text, text, boolean) to anon, authenticated;

-- 8. Каталог: курсы, новости, магазин, библиотека, моменты, отзывы ------------------
--    Библиотека (coll 'library') и моменты (coll 'moments') ведутся в системе: «Сайт».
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
    'boxStep', app_box_step());
$$;
grant execute on function public.app_catalog() to anon, authenticated;
