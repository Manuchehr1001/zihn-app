\set ON_ERROR_STOP on
insert into app_secrets values ('tg_token','123456:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'),('tg_chat','-100123456');
insert into sys_rows(coll,id,data,rev) values
 ('courses','1005','{"id":1005,"name":"Основы ИИ","price":250,"site":{"show":true}}',nextval('sys_rev_seq')),
 ('courses','1009','{"id":1009,"name":"Скрытый","site":{"show":false}}',nextval('sys_rev_seq')),
 ('students','1','{"id":1,"first":"Алишер","last":"Каримов"}',nextval('sys_rev_seq')),
 ('students','2','{"id":2,"first":"Мадина","last":"Раҳимова"}',nextval('sys_rev_seq')),
 ('students','3','{"id":3,"first":"Чужой","last":"Ученик"}',nextval('sys_rev_seq')),
 ('groups','10','{"id":10,"name":"AI-01","teacherId":50}',nextval('sys_rev_seq')),
 ('groups','11','{"id":11,"name":"JS-02","teacherId":51}',nextval('sys_rev_seq')),
 ('enr','20','{"id":20,"studentId":1,"groupId":10,"status":"active"}',nextval('sys_rev_seq')),
 ('enr','21','{"id":21,"studentId":2,"groupId":10,"status":"active"}',nextval('sys_rev_seq')),
 ('enr','22','{"id":22,"studentId":3,"groupId":11,"status":"active"}',nextval('sys_rev_seq')),
 ('att','10|2026-11-20|1','"p"',nextval('sys_rev_seq')),
 ('att','10|2026-12-14|1','"p"',nextval('sys_rev_seq')),
 ('att','10|2026-12-15|1','"l"',nextval('sys_rev_seq')),
 ('att','10|2026-12-15|2','"a"',nextval('sys_rev_seq')),
 ('att','11|2026-12-15|3','"p"',nextval('sys_rev_seq')),
 ('grades','30','{"id":30,"studentId":1,"groupId":10,"date":"2026-12-14","hw":40,"act":40,"value":80}',nextval('sys_rev_seq')),
 ('subs','40','{"id":40,"hwId":1,"studentId":1,"date":"2026-12-15"}',nextval('sys_rev_seq')),
 ('branches','1','{"id":1,"address":"ул. Ленина 1"}',nextval('sys_rev_seq'));
insert into sys_sessions(token,user_id,role,student_id) values ('stu','90','student','1'),('par','91','parent','1'),('tch','50','teacher',null);
\echo == каталог (1 курс, без цены)
select app_catalog()->'courses' c, app_catalog()->>'address' a;
\echo == студент: XP 10+10+5 + 80/2 + 20 = 85, монеты 10+10+5+20 = 45
select app_me('stu');
\echo == игра 3/3: +60 XP, +30 монет
select app_game('stu','prompt',3,3);
select app_me('stu');
\echo == родитель видит того же ребёнка, игра от родителя тоже засчитывается ребёнку
select app_me('par')->>'xp' parent_sees; select app_game('par','prompt',3,3) parent_game;
\echo == неверный результат игры
\set ON_ERROR_STOP off
select app_game('stu','prompt',5,3);
select app_game('stu','PROMPT;drop',1,3);
\set ON_ERROR_STOP on
\echo == лимит 5 игр в день
select app_game('stu','prompt',0,3); select app_game('stu','prompt',0,3); select app_game('stu','prompt',0,3); select app_game('stu','prompt',0,3);
select app_game('stu','prompt',3,3);
\echo == рейтинг группы (Алишер и Мадина; Мадина с 0 XP скрыта), центра, месяца, учителя
select app_rank('stu','group'); select app_rank('stu','center'); select app_rank('stu','month'); select app_rank('tch','group');
\echo == учитель: не студент
select app_me('tch'); select app_game('tch','prompt',3,3);
\echo == обмен: 75 монет — не хватает на вебинар (150)
select app_redeem('stu','webinar');
insert into app_xp(student_id,kind,xp,coins) values ('1','game:bonus',0,100);
select app_redeem('stu','webinar');
select app_me('stu')->>'coins' coins_after;
select url like '%/sendMessage' ok, body->>'chat_id' chat, body->>'text' txt from net.sent;
\echo == родитель не может менять монеты на награды
\set ON_ERROR_STOP off
select app_redeem('par','webinar');
select app_me('bad-token');
