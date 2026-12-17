-- ============================================================
-- Zihn AI — приложение, шаг 1: каталог для гостей, XP и уровни, рейтинг, игры, монеты клуба
-- Данные центра остаются в sys_rows (система управления). Здесь только то, что нужно приложению.
-- Можно запускать повторно. Ничего не удаляет.
-- ============================================================

-- 1. Очки за игры и обмен монет
create table if not exists public.app_xp (
  id         bigserial primary key,
  student_id text not null,
  kind       text not null,            -- game:<id>
  xp         int  not null default 0,
  coins      int  not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists app_xp_student on public.app_xp (student_id, created_at);

create table if not exists public.app_rewards (
  id     text primary key,
  sort   int  not null default 0,
  cost   int  not null,
  name   jsonb not null,                -- {"ru": "...", "tj": "..."}
  active boolean not null default true
);
insert into public.app_rewards(id, sort, cost, name) values
  ('webinar', 1, 150, '{"ru":"Вебинар клуба","tj":"Вебинари клуб"}'),
  ('book',    2, 300, '{"ru":"Книга курса","tj":"Китоби курс"}'),
  ('disc10',  3, 500, '{"ru":"Скидка 10% на следующий курс","tj":"Тахфифи 10% ба курси навбатӣ"}'),
  ('tshirt',  4, 800, '{"ru":"Футболка Zihn","tj":"Футболкаи Zihn"}')
on conflict (id) do nothing;

create table if not exists public.app_redeems (
  id         bigserial primary key,
  student_id text not null,
  reward_id  text not null references public.app_rewards(id),
  cost       int  not null,
  status     text not null default 'new',   -- new / given / cancelled
  created_at timestamptz not null default now()
);

alter table public.app_xp      enable row level security;
alter table public.app_rewards enable row level security;
alter table public.app_redeems enable row level security;
revoke all on public.app_xp, public.app_rewards, public.app_redeems from anon, authenticated;

-- 2. XP и монеты каждого студента (из журнала, ДЗ и игр).
--    Был на уроке +10 XP и +10 монет, опоздал +5 XP и +5 монет, балл урока (0–100) даёт половину в XP,
--    сданное ДЗ +20 XP и +20 монет, игры — по результату. p_since: считать только с этой даты (рейтинг месяца).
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
    select data->>'studentId' sid, sum(coalesce((data->>'value')::numeric, 0)) / 2 x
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

-- уровни: каждые 300 XP — новый уровень, всего 10
create or replace function public.app_level(p_xp int) returns jsonb language sql immutable as $$
  select jsonb_build_object('level', least(10, p_xp / 300 + 1),
    'from', least(9, p_xp / 300) * 300, 'to', (least(9, p_xp / 300) + 1) * 300,
    'max', p_xp >= 2700);
$$;

-- 3. Каталог для гостей: курсы, новости и адрес (без цен и личных данных)
create or replace function public.app_catalog() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'courses', coalesce((select jsonb_agg(jsonb_build_object('id', data->'id', 'name', data->'name', 'cat', data->'cat',
                  'col', data->'col', 'months', data->'months', 'site', data->'site') order by id)
                from sys_rows where coll = 'courses' and not deleted and coalesce((data#>>'{site,show}')::boolean, true)), '[]'::jsonb),
    'news', coalesce((select jsonb_agg(data order by data->>'date' desc)
                from sys_rows where coll = 'news' and not deleted), '[]'::jsonb),
    'address', (select data->>'address' from sys_rows where coll = 'branches' and not deleted order by id limit 1));
$$;
grant execute on function public.app_catalog() to anon, authenticated;

-- студент текущего входа (у студента и родителя в сеансе есть student_id)
create or replace function public.app_sid(p_token text) returns text
language plpgsql stable security definer set search_path = public as $$
declare s sys_sessions;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  return s.student_id;
end $$;
revoke execute on function public.app_sid(text) from public, anon, authenticated;

-- 4. Мои XP, уровень, монеты и место в группе
create or replace function public.app_me(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_sid text := app_sid(p_token); mx int := 0; mc int := 0; place int; total int; mon int;
begin
  if v_sid is null then return jsonb_build_object('student', false); end if;
  select coalesce(xp, 0), coalesce(coins, 0) into mx, mc from app_scores() where student_id = v_sid;
  mx := coalesce(mx, 0); mc := coalesce(mc, 0);
  select coalesce(xp, 0) into mon from app_scores(date_trunc('month', now() + interval '5 hours')::date) where student_id = v_sid;
  with mates as (
    select distinct e.data->>'studentId' sid from sys_rows e
     where e.coll = 'enr' and not e.deleted and e.data->>'status' = 'active'
       and e.data->>'groupId' in (select data->>'groupId' from sys_rows where coll = 'enr' and not deleted and data->>'studentId' = v_sid))
  select count(*) filter (where s.xp > mx) + 1, count(*) into place, total
    from app_scores() s where s.student_id in (select m.sid from mates m);
  return jsonb_build_object('student', true, 'xp', mx, 'coins', greatest(0, mc),
    'monthXp', coalesce(mon, 0), 'place', place, 'of', greatest(total, 1), 'lvl', app_level(mx));
end $$;
grant execute on function public.app_me(text) to anon, authenticated;

-- 5. Рейтинг: group — моя группа (у учителя — его группы), center — весь центр, month — за этот месяц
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
  return coalesce((select jsonb_agg(jsonb_build_object('name', name, 'xp', xp, 'me', student_id = sid) order by xp desc, name)
    from (select * from app_scores(case when p_scope = 'month' then date_trunc('month', now() + interval '5 hours')::date end)
           where (p_scope <> 'group' or student_id = any(coalesce(ids, '{}'))) and (xp > 0 or student_id = sid)
           order by xp desc, name limit 30) q), '[]'::jsonb);
end $$;
grant execute on function public.app_rank(text, text) to anon, authenticated;

-- 6. Результат игры: до 3 вопросов за раунд, награда — за первые 5 игр в день
create or replace function public.app_game(p_token text, p_game text, p_correct int, p_total int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; sid text; today int; x int; c int;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  sid := s.student_id;
  if s.role <> 'student' or sid is null then return jsonb_build_object('rewarded', false, 'reason', 'not_student'); end if;
  if p_game !~ '^[a-z0-9_-]{2,30}$' or p_total not between 1 and 10 or p_correct not between 0 and p_total then
    raise exception 'bad result';
  end if;
  select count(*) into today from app_xp where student_id = sid and kind like 'game:%'
     and created_at >= date_trunc('day', now() + interval '5 hours') - interval '5 hours';
  if today >= 5 then return jsonb_build_object('rewarded', false, 'reason', 'limit'); end if;
  x := p_correct * 20; c := p_correct * 10;
  insert into app_xp(student_id, kind, xp, coins) values (sid, 'game:' || p_game, x, c);
  return jsonb_build_object('rewarded', true, 'xp', x, 'coins', c);
end $$;
grant execute on function public.app_game(text, text, int, int) to anon, authenticated;

-- 7. Награды клуба и обмен монет
create or replace function public.app_rewards_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'cost', cost, 'name', name) order by sort), '[]'::jsonb)
    from app_rewards where active;
$$;
grant execute on function public.app_rewards_list() to anon, authenticated;

create or replace function public.app_redeem(p_token text, p_reward text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; r app_rewards; have int;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  if s.role <> 'student' or s.student_id is null then raise exception 'only students'; end if;
  select * into r from app_rewards where id = p_reward and active;
  if r.id is null then raise exception 'no reward'; end if;
  perform pg_advisory_xact_lock(hashtext('app_redeem:' || s.student_id));
  select coins into have from app_scores() where student_id = s.student_id;
  if coalesce(have, 0) < r.cost then return jsonb_build_object('ok', false, 'coins', coalesce(have, 0)); end if;
  insert into app_redeems(student_id, reward_id, cost) values (s.student_id, r.id, r.cost);
  return jsonb_build_object('ok', true, 'coins', have - r.cost);
end $$;
grant execute on function public.app_redeem(text, text) to anon, authenticated;

-- 8. Обмен монет — сразу сообщение в чат менеджеров (Telegram-бот центра)
create or replace function public.app_redeem_notify() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare tok text; chat text; who text; what text;
begin
  select value into tok from app_secrets where key = 'tg_token';
  select value into chat from app_secrets where key = 'tg_chat';
  if tok !~ '^\d+:[A-Za-z0-9_-]{30,}$' or chat !~ '^-?\d{5,}$' then return new; end if;
  select trim(coalesce(data->>'first', '') || ' ' || coalesce(data->>'last', '')) into who from sys_rows where coll = 'students' and id = new.student_id;
  select name->>'ru' into what from app_rewards where id = new.reward_id;
  perform net.http_post(url := 'https://api.telegram.org/bot' || tok || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text',
      '🎁 Обмен монет Zihn Club' || chr(10) || '👤 ' || coalesce(who, 'ID ' || new.student_id) || chr(10) ||
      '🏷 ' || coalesce(what, new.reward_id) || ' — ' || new.cost || ' монет' || chr(10) || 'Выдайте награду студенту.'));
  return new;
end $$;
drop trigger if exists app_redeem_notify on public.app_redeems;
create trigger app_redeem_notify after insert on public.app_redeems for each row execute function public.app_redeem_notify();
