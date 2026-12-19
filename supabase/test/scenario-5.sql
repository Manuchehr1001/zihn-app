\set ON_ERROR_STOP 1
delete from sys_sessions; delete from sys_rows where coll in ('users','students','exps','pays','att','courses','leads','enr');
select app_put('users','1','{"id":1,"login":"rahbar","pass":"Dir123","role":"director","name":"Dir"}');
select app_put('users','2','{"id":2,"login":"admin1","pass":"Adm123","role":"admin","name":"Adm"}');
select app_put('users','3','{"id":3,"login":"mgr","pass":"Mgr123","role":"manager","name":"Mgr"}');
select app_put('users','4','{"id":4,"login":"Z0001","pass":"Stu123","role":"student","name":"S","studentId":10}');
select app_put('users','5','{"id":5,"login":"tch","pass":"Tch123","role":"teacher","name":"T"}');
select app_put('exps','9','{"id":9,"amount":100}');
insert into sys_sessions(token,user_id,role,student_id) values ('dir','1','director',null),('adm','2','admin',null),('mgr','3','manager',null),('stu','4','student','10'),('tch','5','teacher',null),('adm2','2','admin',null);
-- админ: студент, запись, оплата — да; расход, курс, сотрудник, повышение роли — нет
select sys_push('adm','[{"coll":"students","id":"11","data":{"id":11,"first":"A"}},{"coll":"pays","id":"12","data":{"id":12,"amount":5}},
 {"coll":"users","id":"13","data":{"id":13,"login":"Z0002","role":"student","pass":"x"}},
 {"coll":"exps","id":"14","data":{"id":14}},{"coll":"courses","id":"15","data":{"id":15}},
 {"coll":"users","id":"16","data":{"id":16,"role":"admin"}},{"coll":"users","id":"17","data":{"id":17}},
 {"coll":"users","id":"1","data":{"pass":"hacked"}},{"coll":"users","id":"4","data":{"role":"director"}},
 {"coll":"users","id":"2","data":{"role":"director","name":"Adm2","pass":"Adm999"}},
 {"coll":"pays","id":"12","deleted":true},{"coll":"exps","id":"9","deleted":true}]') as admin_written;  -- ждём 4
select id, data->>'role' r, data->>'pass' p, data->>'name' n from sys_rows where coll='users' order by id::int;
select coll,id,deleted from sys_rows where coll in ('students','pays','exps','courses') order by 1,2;
-- админ не видит расходы
select count(*) filter (where x->>'coll'='exps') exps_for_admin from jsonb_array_elements(sys_pull('adm',0)->'rows') x;
select count(*) filter (where x->>'coll'='exps') exps_for_dir from jsonb_array_elements(sys_pull('dir',0)->'rows') x;
-- менеджер: не трогает руководителя, может завести учителя
select sys_push('mgr','[{"coll":"users","id":"1","data":{"pass":"x"}},{"coll":"users","id":"18","data":{"id":18,"role":"teacher"}},{"coll":"users","id":"19","data":{"id":19,"role":"director"}},{"coll":"users","id":"1","deleted":true}]') mgr_written; -- ждём 1
-- учитель: посещаемость да, оплата нет
select sys_push('tch','[{"coll":"att","id":"1|2026-01-01|10","data":"p"},{"coll":"pays","id":"20","data":{"id":20}}]') tch_written; -- ждём 1
-- студент: только свой пароль
select sys_push('stu','[{"coll":"users","id":"4","data":{"pass":"New123","role":"director"}}]') stu_written;
select data->>'role', data->>'pass' from sys_rows where coll='users' and id='4';
-- смена пароля
select app_pass('adm','wrong','Abc123');
select app_pass('adm','Adm999','abc');
select app_pass('adm','Adm999','Abc123');
select data->>'pass' from sys_rows where coll='users' and id='2';
select count(*) sessions_left_admin from sys_sessions where user_id='2';
-- настройки: админ больше не меняет
do $$ begin perform sys_settings_set('adm','gifts','{"step":300}'); raise exception 'should fail'; exception when others then if sqlerrm <> 'auth' then raise; end if; end $$;
select 'ok';
