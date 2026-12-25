import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('release candidate keeps approved assets, customer copy and private release controls',async()=>{
 const place=(await readdir(new URL('../dist/places/',import.meta.url)))[0];
 for(const name of ['index.html','account.html','community.html','companion.html','saved.html','admin.html','places/'+place+'/index.html']){
  const html=await read('dist/'+name);
  assert.equal((html.match(/v89-release\.css\?v=89/g)||[]).length,1,name);
  assert.match(html,/noindex,nofollow/,name);
  assert.doesNotMatch(html,/시장 검증용 MVP|관리자 전용 · v44/,name);
 }
 const home=await read('assets/v12-direct-home.js');
 assert.match(home,/data-n12-programs/);assert.match(home,/switchList\(1\);setNav\('programs'\)/);
 assert.doesNotMatch(home,/향후 수익모델|class="n34-version"/);
 const core=await read('scripts/build-core.js');
 assert.match(core,/const INDEXING_ENABLED = false/);
 assert.match(core,/회원 탈퇴, 개인정보 열람·정정·삭제·처리정지/);
});
test('interest flow does not collect pricing opinion, retains consent gates and actual save result',async()=>{
 const src=await read('app.js');
 assert.doesNotMatch(src,/향후 서비스비 의견|radio\('willingness',/);
 assert.match(src,/values\.willingness='아직 모르겠음'/);
 assert.match(src,/if\(!form\.elements\.consent\.checked\)/);
 assert.match(src,/await recordConsentedSurvey/);
 assert.ok(src.indexOf('const localSaved=rememberInterest(p)')>src.indexOf('if(!success){',src.indexOf('const success=analyticsEnabled')));
 assert.match(src,/참가 신청은 별도입니다/);
});
test('account loading, admin error visibility, lower movie opt-in and real support result',async()=>{
 const account=await read('assets/v40-account-page.js'),admin=await read('assets/v19-admin.js');
 const css=await read('assets/v89-release.css'),video=await read('assets/v22-public-programs.js');
 assert.match(account,/계정을 확인하고 있어요/);
 assert.match(account,/root\.setAttribute\('aria-busy','false'\)/);
 assert.match(admin,/msg\(''\)/);
 assert.match(css,/#n22-load-status:empty/);
 assert.match(video,/wanted=false/);
 assert.match(video,/button\.onclick=\(\)=>\{wanted=v\.paused/);
 assert.match(video,/v\.preload='none'/);
 assert.match(video,/document\.removeEventListener\('visibilitychange',stopOnHidden\)/);
 assert.match(await read('assets/v50-support.js'),/접수된 것으로 처리되지 않습니다/);
});
test('customer support exposes approved guest email and keeps resolution distinct from reply',async()=>{
 const html=await read('dist/privacy.html'),js=await read('assets/v50-support.js'),sql=await read('supabase/v50-support-requests.sql');
 assert.match(html,/mailto:soulmateri@naver\.com/);
 assert.match(html,/이메일 문의는 로그인하지 않아도 가능합니다/);
 assert.match(html,/처리 완료일부터 최대 90일/);
 assert.match(js,/nagachi_support_request_v89/);
 assert.match(js,/처리 완료/);
 assert.match(sql,/r\.state='closed' and r\.closed_at<=now\(\)-interval '90 days'/);
 assert.match(sql,/nagachi_companion_admins/);
 assert.match(js,/p_consent:data\.get\('confirm'\)==='on'/);
});

test('privacy page identifies actual overseas database and authentication provider metadata',async()=>{
 const html=await read('dist/privacy.html');
 assert.match(html,/운영·개인정보 문의 담당: 나가치 운영자/);
 assert.match(html,/호주 시드니/);
 assert.match(html,/프로필 이미지 주소, 이메일 등 제공된 항목/);
 assert.match(html,/서비스별 정보는 위에 명시한 기간/);
 assert.match(html,/Cloudflare/);
 assert.match(html,/개인정보 처리와 국외 처리에 관한 문의는 <a href="mailto:soulmateri@naver\.com">soulmateri@naver\.com/);
 assert.match(html,/supabase\.com\/legal\/privacy-resources\/data-residency-and-transfers-faq/);
 assert.doesNotMatch(html,/참가 신청 양식에는 실명·연락처·결제 정보를 수집하지 않습니다/);
});

test('commercial safety and meetup copy uses a real support route without test language',async()=>{
 const safety=await read('dist/safety.html');
 assert.match(safety,/mailto:soulmateri@naver\.com/);
 assert.doesNotMatch(safety,/시범|제한 테스트|정식 공개 전/);
 for(const p of ['assets/v22-public-programs.js','assets/v22-operations-admin.js','assets/v22-admin-markup.js','assets/v26-business-dashboard.js'])assert.doesNotMatch(await read(p),/무료 시범/);
 assert.match(await read('assets/v40-account-page.js'),/href="#n50-support">고객센터/);
});

test('Cloudflare Worker Preview configuration is explicit and production data is isolated',async()=>{
 const cfg=JSON.parse(await read('wrangler.jsonc'));
 assert.deepEqual(cfg.previews,{});
 assert.equal(cfg.assets.directory,'./dist');
 assert.equal(cfg.name,'pyeonhanga');
 const {isWorkersPreview}=await import('../scripts/public-config.js');
 assert.equal(isWorkersPreview({WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'}),false);
 assert.equal(isWorkersPreview({WORKERS_CI:'1',WORKERS_CI_BRANCH:'release/v89-commercial-readiness-20261225'}),true);
 assert.throws(()=>isWorkersPreview({WORKERS_CI:'1'}),/branch unavailable/);
 assert.equal(isWorkersPreview({}),false);
 assert.match(await read('scripts/build-core.js'),/if \(isWorkersPreview\(\)\) \{\s*configInput = \{\}/);
});

test('home product candidate loads its latest style without modifying non-home pages',async()=>{
 const home=await read('dist/index.html'),account=await read('dist/account.html');
 assert.equal((home.match(/v93-layout\.css\?v=93/g)||[]).length,1);
 assert.doesNotMatch(account,/v93-layout\.css/);
 assert.match(home,/v12-direct-home-v93\.js\?v=20261207-v50&ui=v93/);
});
