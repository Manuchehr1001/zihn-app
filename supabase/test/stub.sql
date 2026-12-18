-- Локальная заглушка того, что уже есть в базе Supabase (для проверки app-1.sql на копии).
create role anon; create role authenticated;
create schema extensions; create schema net;
create extension pgcrypto with schema extensions;
create table net.sent(url text, body jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
  returns bigint language sql as $$ insert into net.sent values (url, body); select 1::bigint $$;
create table public.app_secrets(key text primary key, value text);
create table public.sys_rows(coll text, id text, data jsonb, deleted boolean not null default false, rev bigint not null, updated_at timestamptz default now(), primary key (coll, id));
create sequence public.sys_rev_seq;
create table public.sys_sessions(token text primary key, user_id text not null, role text not null, student_id text, created_at timestamptz not null default now());
create function public.sys_sess(p_token text) returns public.sys_sessions language sql stable security definer set search_path = public as $$
  select * from public.sys_sessions where token = p_token and created_at > now() - interval '120 days' $$;
create table public.leads(id bigserial primary key, created_at timestamptz not null default now(), name text not null, phone text not null,
  course text, format text, who text, note text, lang text, kind text not null default 'course', data jsonb, file_url text);
create table if not exists public.sys_counters(name text primary key, val bigint not null);
