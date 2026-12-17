\set ON_ERROR_STOP on
\echo == регистрация на открытие: билет 001
select app_register('opening','Алишер Каримов','90 123 45 67',null,'self',3,'Придём с семьёй','ru','app');
\echo == тот же телефон другим форматом — тот же билет, повтор
select app_register('opening','Алишер','+992 (90) 123-45-67');
\echo == второй человек — билет 002
select app_register('opening','Мадина','+992 93 555 55 55',null,'child',1,null,'tj','telegram');
\echo == заявка на курс — без билета
select app_register('course','Умед','+992 91 000 00 00','Основы ИИ','self');
select id, name, phone, course, who, lang, note, data from leads order by id;
\echo == каталог: открытие и число регистраций
select app_catalog()->'opening';
\echo == ошибки: имя, телефон, вид
\set ON_ERROR_STOP off
select app_register('opening','А','+992 90 111 11 11');
select app_register('opening','Имя','123');
select app_register('trial','Имя','+992 90 111 11 11');
\echo == регистрация закрыта
update app_settings set value = value || '{"open": false}' where key = 'opening';
select app_register('opening','Новый','+992 92 222 22 22');
