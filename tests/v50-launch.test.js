import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {interestHistory,rememberInterest,clearInterestHistory} from '../assets/v50-interest-history.js';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('v50 interest receipt follows successful explicit consent and is local only',async()=>{
 const a=await read('app.js'),s=await read('assets/v50-interest-history.js');
 assert.ok(a.indexOf('const localSaved=rememberInterest(p)')>a.indexOf('if(!success){',a.indexOf('const success=analyticsEnabled&&form.elements.consent.checked&&')));
 assert.doesNotMatch(s,/fetch\(/);
 assert.match(a,/name==='group_size'&&v==='상관없음'/);
 assert.match(a,/기본값은 성별·인원 상관없음/);
});
test('v50 interest receipt deduplicates and expires, excludes demo',()=>{
 const storage=new Map(),old=globalThis.localStorage;
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 try{
  const p={id:'test',name:'test',isDemo:false},now=1700000000000;
  assert.equal(rememberInterest({...p,isDemo:true},now),false);
  assert.equal(rememberInterest(p,now),true);assert.equal(rememberInterest(p,now+1000),true);
  assert.equal(interestHistory(now+1000).length,1);
  assert.equal(interestHistory(now+1000+90*86400000).length,0);
  assert.equal(clearInterestHistory(),true);assert.deepEqual(interestHistory(now+1000),[]);
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old}
});
test('v50 recruitment label uses authoritative open RPC and distinguishes candidate courses',async()=>{
 const a=await read('assets/v22-public-programs.js');
 assert.match(a,/partyReady&&partyOpen.has\(id\)/);assert.match(a,/모집 상태 확인 불가/);assert.match(await read('assets/v12-direct-home.js'),/기획 후보 · 일정 미정/);assert.match(a,/courseLabel.hidden=!shownCourses.length/);
});
test('v50 account and safety entry points exist with honest rights status',async()=>{
 const a=await read('dist/account.html'),p=await read('dist/privacy.html'),s=await read('dist/safety.html');
 assert.match(a,/id="n50-interests"/);assert.match(p,/id="n50-rights"/);assert.match(p,/회원 탈퇴, 개인정보 열람·정정·삭제·처리정지/); assert.match(p,/mailto:soulmateri@naver\.com/);assert.match(s,/112 또는 119/);
 assert.match(await read('dist/index.html'),/v50-launch\.css\?v=20261207-v50/);
});

test('v50 support draft is private, authenticated and not confused with actual account deletion',async()=>{
 const sql=await read('supabase/v50-support-requests.sql'),js=await read('assets/v50-support.js');
 const a=await read('dist/account.html'),admin=await read('dist/admin.html');
 assert.match(a,/id="n50-support"/);assert.match(admin,/id="n50-admin-support"/);
 assert.match(sql,/enable row level security/);assert.match(sql,/r.user_id=u/);assert.match(sql,/auth.sessions/);assert.match(sql,/nagachi_companion_admins/);
 assert.match(sql,/security invoker/);assert.doesNotMatch(sql,/delete from auth.users/i);
 assert.match(sql,/grant execute on function public.nagachi_support_request_v89\(text,text,text,bigint,text,text,boolean\) to authenticated/);
 assert.match(js,/접수된 것으로 처리되지 않습니다/);assert.match(js,/즉시 계정이 삭제되는 것은 아닙니다/);
 assert.match(js,/e\(x.body/);assert.match(js,/e\(x.reply/);
});

test('v50 support modules parse and clear private data on session change',async()=>{
 const {execFileSync}=await import('node:child_process');const {fileURLToPath}=await import('node:url');
 for(const p of ['assets/v50-support.js','assets/v40-account-page.js','assets/v19-admin.js'])execFileSync(process.execPath,['--check',fileURLToPath(new URL('../'+p,import.meta.url))]);
 const support=await read('assets/v50-support.js'),account=await read('assets/v40-account-page.js'),admin=await read('assets/v19-admin.js');
 assert.match(support,/n!==seq\|\|getToken\(\)!==t/);assert.match(support,/content\.replaceChildren\(\)/);assert.match(account,/support\.reset\(\)/);assert.match(admin,/operations\.reset\(\);support\.reset\(\)/);
});

