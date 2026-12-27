-- CI-only. Use synthetic users in launch_ci; the entire journey rolls back.
begin;
do $$ begin if current_database()<>'launch_ci' then raise exception 'Isolated launch_ci database required'; end if; end $$;
insert into public.nagachi_companion_admins(user_id) values ('00000000-0000-0000-0000-000000000003');
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}';
do $$ declare cid bigint; mid bigint; begin
 if not public.nagachi_account_is_admin() then raise exception 'operator rejected'; end if;
 cid:=public.nagachi_admin_save_course('CI 산책 코스','outing','서울','격리 환경에서만 확인하는 산책 코스입니다.',array['fixture-place'],'반나절',true);
 mid:=public.nagachi_admin_save_meetup('CI 산책 모임','outing','격리 환경에서만 확인하는 모임 일정입니다.',cid,null,null,2,'planning');
 if cid<>1 or mid<>1 then raise exception 'unexpected fixture id'; end if;
 begin perform public.nagachi_admin_party_open(mid,true); raise exception 'undated meetup opened'; exception when invalid_parameter_value then null; end;
 perform public.nagachi_admin_save_meetup('CI 산책 모임','outing','격리 환경에서만 확인하는 모임 일정입니다.',cid,now()+interval '7 days','CI 집결지',2,'announced',mid);
 if not public.nagachi_admin_party_open(mid,true) then raise exception 'recruitment did not open'; end if;
end $$;
set local role anon;
set local request.jwt.claims='{"role":"anon"}';
do $$ begin
 if (select count(*) from public.nagachi_public_courses())<>1 or (select count(*) from public.nagachi_public_party_open())<>1 then raise exception 'public course/meetup unavailable'; end if;
 begin perform public.nagachi_admin_operations(); raise exception 'anonymous administrator access'; exception when insufficient_privilege then null; end;
 begin perform public.nagachi_account_party_apply(1); raise exception 'anonymous application'; exception when insufficient_privilege then null; end;
 begin perform public.nagachi_community_post('CI','daily','CI 게시글','CI 내용'); raise exception 'anonymous post'; exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ declare pid bigint; begin
 if public.nagachi_account_is_admin() then raise exception 'ordinary member received admin'; end if;
 begin perform public.nagachi_admin_operations(); raise exception 'member read administrator data'; exception when insufficient_privilege then null; end;
 begin perform public.nagachi_admin_party_open(1,false); raise exception 'member closed recruitment'; exception when insufficient_privilege then null; end;
 if not public.nagachi_account_party_apply(1) then raise exception 'apply failed'; end if;
 if not public.nagachi_account_party_apply(1) then raise exception 'duplicate apply failed'; end if;
 if (select count(*) from public.nagachi_account_party_list())<>1 or not exists(select 1 from public.nagachi_account_party_list() where status='pending' and meet_place is null) then raise exception 'duplicate or premature location'; end if;
 if not public.nagachi_account_meetup_subscribe(1,true) then raise exception 'meetup subscription write failed'; end if;
 if (select count(*) from public.nagachi_account_meetup_news())<>1 then raise exception 'meetup subscription read failed'; end if;
 pid:=public.nagachi_community_post('회원 한명','daily','CI 게시글','격리 환경 게시글입니다.');
 if pid<>1 or (select count(*) from public.nagachi_community_mine())<>1 then raise exception 'post ownership failed'; end if;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}';
do $$ declare comment_id bigint; begin
 if (select count(*) from public.nagachi_account_party_list())<>0 or (select count(*) from public.nagachi_account_meetup_news())<>0 or (select count(*) from public.nagachi_community_mine())<>0 then raise exception 'cross-account visibility'; end if;
 if public.nagachi_community_delete(1) then raise exception 'deleted another member post'; end if;
 if not public.nagachi_community_set_like(1,true) or not public.nagachi_community_report(1) then raise exception 'community action failed'; end if;
 comment_id:=public.nagachi_community_comment_add(1,'회원 두명','격리 환경 댓글입니다.');
 if comment_id is null or (select count(*) from public.nagachi_community_comments_list(1,false))<>1 then raise exception 'comment failed'; end if;
 begin perform public.nagachi_admin_community(); raise exception 'ordinary member moderation'; exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}';
do $$ declare app_id bigint; begin
 app_id:=(public.nagachi_admin_party_list(1)->'applications'->0->>'id')::bigint;
 if app_id is null or not public.nagachi_admin_party_decide(1,app_id,'approved') then raise exception 'approval failed'; end if;
 if not exists(select 1 from public.nagachi_admin_community() where id=1 and reports=1) then raise exception 'report queue missing'; end if;
 if not public.nagachi_admin_community_hide(1,true) then raise exception 'moderation failed'; end if;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ begin
 if not exists(select 1 from public.nagachi_account_party_list() where status='approved' and meet_place='CI 집결지') then raise exception 'approval not reflected'; end if;
 if not public.nagachi_account_party_withdraw(1) then raise exception 'withdraw failed'; end if;
 if (select count(*) from public.nagachi_account_party_list())<>0 then raise exception 'withdraw not reflected'; end if;
 if not public.nagachi_account_meetup_subscribe(1,false) then raise exception 'unsubscribe failed'; end if;
 if (select count(*) from public.nagachi_account_meetup_news())<>0 then raise exception 'unsubscribe not reflected'; end if;
end $$;
set local role anon;
set local request.jwt.claims='{"role":"anon"}';
do $$ begin
 if (select count(*) from public.nagachi_community_feed())<>0 or (select count(*) from public.nagachi_community_comments_list(1,false))<>0 then raise exception 'hidden content remains publicly visible'; end if;
 begin perform 1 from public.nagachi_party_applications; raise exception 'direct private access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'launch journey passed: publish, apply, approve, withdraw, subscribe, post, report, hide, authorization' as result;
