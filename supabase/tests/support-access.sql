-- Run only after fixture + support migration on isolated CI Postgres.
begin;
do $$ begin
 if has_function_privilege('anon','public.nagachi_support_request_v89(text,text,text,bigint,text,text,boolean)','execute') then raise exception 'anon function grant';end if;
 if has_table_privilege('authenticated','nagachi_support.requests','select,insert,update,delete') then raise exception 'direct table grant';end if;
 if not (select relrowsecurity from pg_class where oid='nagachi_support.requests'::regclass) then raise exception 'RLS missing';end if;
end $$;
set local role anon;
do $$ begin
 begin perform public.nagachi_support_request_v89('mine');raise exception 'anonymous access allowed'; exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","session_id":"10000000-0000-0000-0000-000000000001"}',true);
do $$ declare n bigint; begin
 begin perform public.nagachi_support_request_v89('create','question','no consent');raise exception 'missing consent allowed'; exception when invalid_parameter_value then null;end;
 begin perform public.nagachi_support_request_v89('create','question',repeat('x',501),p_consent=>true);raise exception 'overlong allowed'; exception when invalid_parameter_value then null;end;
 n:=(public.nagachi_support_request_v89('create','question','A private inquiry',p_consent=>true)#>>'{}')::bigint;
 if n is distinct from 1 then raise exception 'missing receipt';end if;
 if jsonb_array_length(public.nagachi_support_request_v89('mine'))<>1 then raise exception 'own inquiry missing';end if;
 begin perform public.nagachi_support_request_v89('queue');raise exception 'member queue allowed'; exception when insufficient_privilege then null;end;
 begin perform public.nagachi_support_request_v89('purge');raise exception 'member purge allowed'; exception when insufficient_privilege then null;end;
 begin perform public.nagachi_support_request_v89('erase_closed',p_id=>n);raise exception 'member erase allowed'; exception when insufficient_privilege then null;end;
 begin perform public.nagachi_support_request_v89('reply',p_id=>n,p_state=>'answered',p_reply=>'forbidden');raise exception 'member reply allowed'; exception when insufficient_privilege then null;end;
 begin perform 1 from nagachi_support.requests;raise exception 'direct read allowed'; exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","session_id":"10000000-0000-0000-0000-000000000002"}',true);
do $$ begin
 if public.nagachi_support_request_v89('mine')<>'[]'::jsonb then raise exception 'cross-account leak';end if;
 begin perform public.nagachi_support_request_v89('reply',p_id=>1,p_state=>'answered',p_reply=>'forbidden');raise exception 'cross-account update allowed'; exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","session_id":"10000000-0000-0000-0000-000000000003"}',true);
do $$ begin
 if jsonb_array_length(public.nagachi_support_request_v89('queue'))<>1 then raise exception 'admin queue failed';end if;
 if public.nagachi_support_request_v89('reply',p_id=>1,p_state=>'answered',p_reply=>'Received')<>'true'::jsonb then raise exception 'admin reply failed';end if;
 if public.nagachi_support_request_v89('reply',p_id=>999,p_state=>'answered',p_reply=>'Received')<>'false'::jsonb then raise exception 'nonexistent reply marked success';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","session_id":"10000000-0000-0000-0000-000000000001"}',true);
do $$ begin
 if (public.nagachi_support_request_v89('mine')->0->>'reply') is distinct from 'Received' then raise exception 'customer reply missing';end if;
 perform public.nagachi_support_request_v89('create','withdraw','',p_consent=>true);
 begin perform public.nagachi_support_request_v89('create','withdraw','',p_consent=>true);raise exception 'duplicate withdrawal accepted'; exception when invalid_parameter_value then null;end;
 for i in 1..3 loop perform public.nagachi_support_request_v89('create','question','',p_consent=>true);end loop;
 begin perform public.nagachi_support_request_v89('create','question','',p_consent=>true);raise exception 'daily limit bypass'; exception when invalid_parameter_value then null;end;
end $$;
-- Close one synthetic request; a second remains unclosed even if old.
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","session_id":"10000000-0000-0000-0000-000000000003"}',true);
do $$ begin
 if public.nagachi_support_request_v89('erase_closed',p_id=>2) is distinct from 'false'::jsonb then raise exception 'unclosed request erased';end if;
 if public.nagachi_support_request_v89('reply',p_id=>1,p_state=>'closed',p_reply=>'Resolved') is distinct from 'true'::jsonb then raise exception 'close failed';end if;
 if public.nagachi_support_request_v89('retention') is distinct from '0'::jsonb then raise exception 'fresh closure eligible';end if;
 if public.nagachi_support_request_v89('purge') is distinct from '0'::jsonb then raise exception 'fresh closure purged';end if;
end $$;
reset role;
update nagachi_support.requests set closed_at=now()-interval '91 days' where id=1;
update nagachi_support.requests set created_at=now()-interval '100 days' where id=2;
set local role authenticated;
do $$ begin
 if public.nagachi_support_request_v89('retention') is distinct from '1'::jsonb then raise exception 'retention count invalid';end if;
 if public.nagachi_support_request_v89('purge') is distinct from '1'::jsonb then raise exception 'retention purge invalid';end if;
 if public.nagachi_support_request_v89('queue') @> '[{"id":1}]'::jsonb then raise exception 'closed record still visible';end if;
 if not (public.nagachi_support_request_v89('queue') @> '[{"id":2}]'::jsonb) then raise exception 'unclosed old record missing';end if;
 if public.nagachi_support_request_v89('reply',p_id=>3,p_state=>'closed',p_reply=>'Resolved') is distinct from 'true'::jsonb then raise exception 'second close failed';end if;
 if public.nagachi_support_request_v89('erase_closed',p_id=>3) is distinct from 'true'::jsonb then raise exception 'early erasure failed';end if;
end $$;
reset role;
update auth.sessions set not_after=now()-interval '1 minute' where user_id='00000000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","session_id":"10000000-0000-0000-0000-000000000001"}',true);
do $$ begin
 begin perform public.nagachi_support_request_v89('mine');raise exception 'expired session accepted'; exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000004","session_id":"10000000-0000-0000-0000-000000000004"}',true);
do $$ begin
 begin perform public.nagachi_support_request_v89('create','question','x',p_consent=>true);raise exception 'non-Kakao account accepted'; exception when insufficient_privilege then null;end;
end $$;
reset role;
delete from auth.sessions where user_id='00000000-0000-0000-0000-000000000003';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","session_id":"10000000-0000-0000-0000-000000000003"}',true);
do $$ begin
 begin perform public.nagachi_support_request_v89('queue');raise exception 'revoked session accepted'; exception when insufficient_privilege then null;end;
end $$;
rollback;
