\set ON_ERROR_STOP 1
create table if not exists public.sys_counters(name text primary key, val bigint not null);
delete from sys_rows; delete from sys_sessions; delete from leads; delete from app_xp; truncate net.sent; delete from app_coupons; delete from app_reviews;
insert into app_secrets values ('tg_token','123456:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef12345'),('tg_chat','-1001234567') on conflict (key) do update set value=excluded.value;
-- migration applied above
select app_put('branches','1540','{"id":1540,"name":"Истаравшан"}');
-- регистрация
select app_signup('Алишер','Каримов','90 123 45 67','secret1','2010-05-01') ->> 'login' as login;
select app_signup('Алишер','Каримов','+992901234567','secret1') as again;
select data->>'code', data->>'source', data->>'phone' from sys_rows where coll='students';
select data->>'login', data->>'role', data->>'pass' from sys_rows where coll='users';
select role, student_id is not null from sys_sessions;
-- профиль
select app_profile_save((select token from sys_sessions limit 1), '{"av":"https://aahjtzbuymprgugrpwnt.supabase.co/storage/v1/object/public/zihn/av/1.webp","school":"Школа 3","city":"Истаравшан","code":"Z9999"}');
select data->>'school', data->>'city', data->>'av', data->>'code' from sys_rows where coll='students';
select app_profile_save((select token from sys_sessions limit 1), '{"av":"https://evil.example.com/x.png"}');
select data->>'av' from sys_rows where coll='users';
-- XP за 95+: оценка 96 → 48 + 30 = 78
select app_put('grades','g1', jsonb_build_object('studentId',(select student_id from sys_sessions limit 1),'value',96,'date','2026-12-10'));
select xp from app_scores() ;
-- игры по уровням
select app_play((select token from sys_sessions limit 1),'ai-quiz',1,5,6);
select app_play((select token from sys_sessions limit 1),'ai-quiz',2,2,6);
select app_levels((select token from sys_sessions limit 1));
-- подарки: даём 1100 XP игрой → 2 коробки
insert into app_xp(student_id, kind, xp) values ((select student_id from sys_sessions limit 1),'bonus',1100);
select app_gifts((select token from sys_sessions limit 1)) - 'coupons';
select app_box_open((select token from sys_sessions limit 1)) ->> 'ok';
select app_box_open((select token from sys_sessions limit 1)) ->> 'ok';
select app_box_open((select token from sys_sessions limit 1)) ->> 'ok' as third_should_be_false;
select jsonb_array_length(app_gifts((select token from sys_sessions limit 1))->'coupons'), app_gifts((select token from sys_sessions limit 1))->'boxes';
-- распределение купонов
select pct, count(*) from (select case when r < 0.45 then 5 when r < 0.75 then 10 when r < 0.92 then 15 else 20 end pct from (select random() r from generate_series(1,10000)) a) b group by 1 order by 1;
-- отзывы
select app_review_add((select token from sys_sessions limit 1), 5, 'Очень классная игра!', 'game', 'ai-quiz');
insert into sys_sessions values ('staff1','9','director',null);
select jsonb_array_length(sys_reviews('staff1'));
select sys_review_set('staff1', (select max(id) from app_reviews), 'published');
select app_catalog()->'reviews';
select app_my_reviews((select token from sys_sessions where role='student' limit 1));
-- купоны в системе
select sys_coupon_use('staff1', (select code from app_coupons limit 1)) ->> 'ok';
select jsonb_array_length(sys_coupons('staff1'));
-- пробный урок
select app_register('trial','Мадина','901112233','Основы ИИ',null,1,null,'ru','site');
select app_register('trial','Мадина','901112233','Основы ИИ',null,1,null,'ru','site');
select note, data from leads where data->>'event'='trial';
-- рейтинг с фото
select app_rank((select token from sys_sessions where role='student' limit 1),'center');
select count(*) as tg_messages from net.sent;
