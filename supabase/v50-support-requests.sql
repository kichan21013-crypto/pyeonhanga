-- Release candidate. Apply to a verified isolated database first; V89 uses a new RPC name so the old deployed interface cannot collect requests through it. No existing data changes.
create schema if not exists nagachi_support;
revoke all on schema nagachi_support from public,anon,authenticated;
grant usage on schema nagachi_support to authenticated;
create table if not exists nagachi_support.requests(
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('question','safety','access','rectify','erase','restrict','withdraw')),
 body text not null default '' check(char_length(body)<=500),
 consented_at timestamptz not null default now(),
 consent_version text not null default 'support-v1' check(consent_version='support-v1'),
 state text not null default 'received' check(state in ('received','reviewing','answered','closed')),
 reply text not null default '' check(char_length(reply)<=800),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 closed_at timestamptz,
 check ((state='closed' and closed_at is not null) or (state<>'closed' and closed_at is null))
);
alter table nagachi_support.requests enable row level security;
revoke all on nagachi_support.requests from public,anon,authenticated;
revoke all on all sequences in schema nagachi_support from public,anon,authenticated;
create index if not exists v50_support_user on nagachi_support.requests(user_id,created_at desc);
create index if not exists v50_support_queue on nagachi_support.requests(state,created_at);
create or replace function nagachi_support.handle(p_action text,p_kind text,p_body text,p_id bigint,p_state text,p_reply text,p_consent boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n bigint;
begin
 if u is null or not exists(select 1 from auth.users a where a.id=u)
    or not exists(select 1 from auth.sessions s where s.user_id=u and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())) then
   raise exception 'Current login required' using errcode='42501';
 end if;
 if not exists(select 1 from auth.identities i where i.user_id=u and i.provider='kakao') then raise exception 'Kakao login required' using errcode='42501'; end if;
 if p_action='create' then
   if p_consent is distinct from true then raise exception 'Explicit consent required' using errcode='22023';end if;
   if p_kind is null or p_kind not in ('question','safety','access','rectify','erase','restrict','withdraw') or char_length(coalesce(p_body,''))>500 then raise exception 'Invalid request' using errcode='22023';end if;
   perform 1 from auth.users a where a.id=u for update;
   if (select count(*) from nagachi_support.requests r where r.user_id=u and r.created_at>now()-interval '1 day')>=5 then raise exception 'Daily limit' using errcode='22023';end if;
   if p_kind='withdraw' and exists(select 1 from nagachi_support.requests r where r.user_id=u and r.kind='withdraw' and r.state<>'closed') then raise exception 'Existing request' using errcode='22023';end if;
   insert into nagachi_support.requests(user_id,kind,body) values(u,p_kind,btrim(coalesce(p_body,''))) returning id into n;
   return to_jsonb(n);
 elsif p_action='mine' then
   return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id desc) from (select r.id,r.kind,r.body,r.state,r.reply,r.created_at,r.updated_at from nagachi_support.requests r where r.user_id=u order by r.created_at desc,r.id desc limit 100)x),'[]'::jsonb);
 elsif p_action in ('queue','reply','retention','purge','erase_closed') then
   if not exists(select 1 from public.nagachi_companion_admins a where a.user_id=u) then raise exception 'Not authorized' using errcode='42501';end if;
   if p_action='retention' then
     return to_jsonb((select count(*) from nagachi_support.requests r where r.state='closed' and r.closed_at<=now()-interval '90 days'));
   elsif p_action='purge' then
     delete from nagachi_support.requests r where r.state='closed' and r.closed_at<=now()-interval '90 days';
     get diagnostics n=row_count;
     return to_jsonb(n);
   elsif p_action='erase_closed' then
     delete from nagachi_support.requests r where r.id=p_id and r.state='closed';
     return to_jsonb(found);
   elsif p_action='queue' then
     return coalesce((select jsonb_agg(to_jsonb(x) order by x.priority,x.created_at,x.id) from (select r.id,r.user_id,r.kind,r.body,r.state,r.reply,r.created_at,r.updated_at,r.closed_at,case when r.state='closed' then 3 when r.state='answered' then 2 when r.kind in ('safety','withdraw','erase','access','rectify','restrict') then 0 else 1 end priority from nagachi_support.requests r order by priority,r.created_at,r.id limit 100)x),'[]'::jsonb);
   end if;
   if p_state is null or p_state not in ('reviewing','answered','closed') or char_length(btrim(coalesce(p_reply,''))) not between 2 and 800 then raise exception 'Invalid response' using errcode='22023';end if;
   update nagachi_support.requests r set state=p_state,reply=btrim(p_reply),updated_at=now(),closed_at=case when p_state='closed' then coalesce(r.closed_at,now()) else null end where r.id=p_id;
   return to_jsonb(found);
 end if;
 raise exception 'Invalid action' using errcode='22023';
end $$;
revoke all on function nagachi_support.handle(text,text,text,bigint,text,text,boolean) from public,anon,authenticated;
grant execute on function nagachi_support.handle(text,text,text,bigint,text,text,boolean) to authenticated;
create or replace function public.nagachi_support_request_v89(p_action text,p_kind text default null,p_body text default null,p_id bigint default null,p_state text default null,p_reply text default null,p_consent boolean default false)
returns jsonb language sql security invoker set search_path='' as $$ select nagachi_support.handle(p_action,p_kind,p_body,p_id,p_state,p_reply,p_consent) $$;
revoke all on function public.nagachi_support_request_v89(text,text,text,bigint,text,text,boolean) from public,anon,authenticated;
grant execute on function public.nagachi_support_request_v89(text,text,text,bigint,text,text,boolean) to authenticated;
notify pgrst,'reload schema';

