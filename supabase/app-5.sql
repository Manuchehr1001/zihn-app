-- Роли: каждый сотрудник меняет в базе только своё.
--   director — всё; manager — всё, кроме руководителей (director);
--   admin — заявки, заказы, отклики, студенты, запись в группы, группы, оплаты, сертификаты, доступы студентов и родителей;
--   accountant — финансы (оплаты, расходы, доходы, взносы) и заказы;
--   teacher — посещаемость, оценки, задания и работы студентов.
-- Свою запись (фото, пароль) может менять каждый, но не роль и не филиал.
-- Админ не получает финансы центра (расходы, доходы, взносы, партнёрские данные).
-- Смена пароля из приложения: app_pass. Настройки приложения и бота меняет только руководство.

create or replace function sys_push(p_token text, p_rows jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; r jsonb; c text; i text; d jsonb; old jsonb; del boolean; n int := 0; dels int;
  colls text[]; delc text[]; urole text[]; nr text; orl text;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  select count(*) into dels from jsonb_array_elements(p_rows) e where coalesce((e->>'deleted')::boolean, false);
  if dels > 200 then raise exception 'too many deletions (%), refused to protect data', dels; end if;
  perform set_config('zihn.user', s.user_id, true);
  -- что роль может создавать/менять (colls), удалять (delc) и какие роли пользователей заводить (urole)
  case s.role
    when 'director' then colls := null; delc := null; urole := null;
    when 'manager' then colls := null; delc := null; urole := array['admin', 'accountant', 'teacher', 'student', 'parent'];
    when 'admin' then colls := array['students', 'enr', 'pays', 'groups', 'leads', 'orders', 'apps', 'certs', 'users'];
                      delc := array['leads']; urole := array['student', 'parent'];
    when 'accountant' then colls := array['pays', 'exps', 'incs', 'contribs', 'orders', 'users'];
                      delc := array['pays', 'exps', 'incs', 'contribs']; urole := array[]::text[];
    when 'teacher' then colls := array['att', 'grades', 'hw', 'subs', 'users'];
                      delc := array['att', 'grades', 'hw', 'subs']; urole := array[]::text[];
    else colls := array['users', 'subs']; delc := array[]::text[]; urole := array[]::text[];
  end case;
  for r in select * from jsonb_array_elements(p_rows) loop
    c := r->>'coll'; i := r->>'id'; d := r->'data'; del := coalesce((r->>'deleted')::boolean, false);
    if c is null or i is null then continue; end if;
    select data into old from sys_rows where coll = c and id = i;
    if s.role not in ('director', 'manager', 'admin', 'teacher', 'accountant') then
      -- студент, родитель, партнёр: только своё фото и пароль, и сдача своих работ
      if c = 'users' and i = s.user_id and not del and old is not null then
        d := old || jsonb_build_object('pass', coalesce(d->'pass', old->'pass'), 'av', coalesce(d->'av', 'null'::jsonb));
      elsif c = 'subs' and not del and old is null and d->>'studentId' = s.student_id then
        d := d - 'grade';
      else
        continue;
      end if;
    else
      if colls is not null and not (c = any(colls)) then continue; end if;
      if del and delc is not null and not (c = any(delc)) then continue; end if;
      if c = 'users' then
        orl := old->>'role';
        if del then
          -- удалять сотрудников и руководителей может только руководитель; менеджер — не руководителей
          if i = s.user_id then continue; end if;
          if s.role <> 'director' and (s.role <> 'manager' or orl = 'director') then continue; end if;
        elsif i = s.user_id then
          -- своя запись: всё, кроме роли, филиала и логина
          d := coalesce(old, '{}'::jsonb) || (d - 'role' - 'branchId' - 'login' - 'studentId');
        elsif urole is not null then
          nr := coalesce(d->>'role', orl);
          if old is not null then d := old || d; end if;
          if nr is null or not (nr = any(urole)) or (orl is not null and not (orl = any(urole))) then continue; end if;
        elsif old is not null then
          d := old || d;
        end if;
      end if;
    end if;
    if del then
      update sys_rows set deleted = true, rev = nextval('sys_rev_seq'), updated_at = now() where coll = c and id = i;
    else
      insert into sys_rows(coll, id, data, deleted, rev) values (c, i, d, false, nextval('sys_rev_seq'))
      on conflict (coll, id) do update set data = excluded.data, deleted = false, rev = excluded.rev, updated_at = now();
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Админу не отдаём финансы центра и пароли сотрудников (как и раньше)
do $$
declare src text;
begin
  src := pg_get_functiondef('public.sys_pull(text,bigint)'::regprocedure);
  if position('admin_hide' in src) = 0 then
    src := replace(src,
      'into out from sys_rows where rev > p_after and rev <= mx;',
      'into out from sys_rows where rev > p_after and rev <= mx
         and not (s.role = ''admin'' and (coll in (''exps'', ''incs'', ''contribs'') or (coll = ''meta'' and id in (''partner'', ''bak''))));  -- admin_hide');
    execute src;
  end if;
  src := pg_get_functiondef('public.sys_settings_set(text,text,jsonb)'::regprocedure);
  src := replace(src, 's.role not in (''director'', ''manager'', ''admin'')', 's.role not in (''director'', ''manager'')');
  execute src;
end $$;

-- Смена своего пароля (приложение): старый пароль обязателен; новый — от 6 символов, буквы и цифры
create or replace function app_pass(p_token text, p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s sys_sessions; u jsonb;
begin
  s := sys_sess(p_token);
  if s.token is null then raise exception 'auth'; end if;
  select data into u from sys_rows where coll = 'users' and id = s.user_id and not deleted;
  if u is null then raise exception 'auth'; end if;
  if coalesce(u->>'pass', '') <> coalesce(p_old, '') then perform pg_sleep(0.5); return jsonb_build_object('ok', false, 'wrong', true); end if;
  if length(coalesce(p_new, '')) < 6 or p_new !~ '[0-9]' or p_new !~ '[A-Za-zА-Яа-яЁё]' then return jsonb_build_object('ok', false, 'weak', true); end if;
  if p_new = p_old then return jsonb_build_object('ok', false, 'same', true); end if;
  perform set_config('zihn.user', s.user_id, true);
  perform app_put('users', s.user_id, u || jsonb_build_object('pass', p_new));
  -- остальные входы этого человека завершаются, текущий остаётся
  delete from sys_sessions where user_id = s.user_id and token <> p_token;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function app_pass(text, text, text) from public;
grant execute on function app_pass(text, text, text) to anon, authenticated;
