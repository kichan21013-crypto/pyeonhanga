-- Isolated CI DB only. These are synthetic auth fixtures, never production users.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create table auth.identities(user_id uuid references auth.users(id), provider text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),not_after timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
grant usage on schema auth to authenticated,anon;
create table public.nagachi_companion_admins(user_id uuid primary key);
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003'),('00000000-0000-0000-0000-000000000004');
insert into auth.identities select id,'kakao' from auth.users where id<>'00000000-0000-0000-0000-000000000004';
insert into auth.sessions select ('10000000'||substr(id::text,9))::uuid,id,null from auth.users;
insert into public.nagachi_companion_admins values ('00000000-0000-0000-0000-000000000003');
