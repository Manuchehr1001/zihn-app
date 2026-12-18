\set ON_ERROR_STOP 1
\i app-4.sql
delete from leads; delete from sys_sessions;
insert into sys_sessions values ('dir','1','director',null),('stu','2','student','55'),('tch','3','teacher',null);
select app_catalog()->'trial' t, app_catalog()->'features' f, app_catalog()->'boxStep' b;
select sys_settings_set('dir','trial','{"on":false,"courses":[1005,"x"],"text":{"ru":"Только по субботам"}}');
select app_register('trial','Мадина','901112233','Основы ИИ',null,1,null,'ru','site') as closed;
select sys_settings_set('dir','trial','{"on":true}');
select app_register('trial','Мадина','901112233','Основы ИИ',null,1,null,'ru','telegram') ->> 'ok';
select sys_settings_set('dir','opening','{"date":"2027-01-15","time":"15:00","place":{"ru":"ул. Ленина 1"},"prizes":[{"ru":"Планшет"},{"ru":""}],"open":true}');
select sys_settings_set('dir','contacts','{"phone":"+992 90 748 76 78","wa":"+992 907-48-76-78","tg":"@zihnai_bot","ig":"zihn_ai","site":"javascript:alert(1)","address":{"ru":"Истаравшан, ул. Ленина 1"}}');
select sys_settings_set('dir','gifts','{"step":50}'), app_box_step();
select sys_settings_set('dir','features','{"shop":false}');
select sys_settings('dir') - 'opening';
do $$ begin perform sys_settings_set('stu','trial','{}'); raise exception 'should fail'; exception when others then if sqlerrm <> 'auth' then raise; end if; end $$;
do $$ begin perform sys_settings_set('tch','gifts','{}'); raise exception 'should fail'; exception when others then if sqlerrm <> 'auth' then raise; end if; end $$;
do $$ begin perform sys_settings_set('dir','tg_token','{}'); raise exception 'should fail'; exception when others then if sqlerrm <> 'bad key' then raise; end if; end $$;
select 'auth checks ok';
