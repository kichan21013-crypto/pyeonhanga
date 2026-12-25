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
 assert.match(core,/정식 회원 탈퇴.*준비 중/);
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
