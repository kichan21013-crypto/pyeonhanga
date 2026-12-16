import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('v54 explicit consent is placed before submit in the visible action dock, not in the scrolling options',async()=>{
 const app=await read('app.js'), start=app.indexOf("'<div class=\"n13-survey-step n20-last-step\"");
 const end=app.indexOf("'</form>'",start),step=app.slice(start,end);
 assert.ok(start>=0&&end>start);
 const dock=step.indexOf('class="n20-action-dock"'),consent=step.indexOf('name="consent"'),submit=step.indexOf('type="submit"');
 assert.ok(dock>=0&&consent>dock&&submit>consent);
 assert.match(step,/name="consent" value="yes" required/);
 assert.doesNotMatch(step,/name="consent"[^>]*checked/);
 assert.match(app,/analyticsEnabled&&form\.elements\.consent\.checked&&/);
 assert.match(app,/if\(!success\)/);
 assert.match(step,/무료 관심 등록 · 참가 신청 아님/);
});
test('v54 new design layer preserves approved illustrations and local free infrastructure',async()=>{
 const home=await read('assets/v12-direct-home.js'),css=await read('assets/v54-commercial.css');
 assert.match(home,/v28-'/);assert.match(home,/v54-group-hero.webp/);
 assert.doesNotMatch(css,/@import|https?:\/\//);
 for(const path of ['dist/index.html','dist/account.html','dist/saved.html','dist/companion.html']){
 const html=await read(path);assert.match(html,/v54-commercial\.css\?v=20261216-v54/);assert.match(html,/noindex,nofollow/);}
});

test('original vector artwork is local, safe and visible in the interest dialog; prior approved assets remain',async()=>{
 for(const id of ['eat','outing','travel','hike']){
  const a=await read('assets/v54-art-'+id+'.svg');assert.match(a,/viewBox="0 0 96 96"/);assert.doesNotMatch(a,/<script|<foreignObject|href=/i);assert.equal(a,await read('dist/assets/v54-art-'+id+'.svg'));
 }
 const app=await read('app.js');assert.match(app,/n54-choice-art/);assert.match(app,/class="n54-extra"/);assert.match(await read('dist/design-review.html'),/noindex,nofollow/);
});

test('v54 programme entry remains available, failed requests never imply no meetings, and navigation labels match destinations',async()=>{
 const home=await read('assets/v12-direct-home.js'),core=await read('scripts/build-core.js'),program=await read('assets/v22-public-programs.js');
 assert.match(home,/class="n49-program-link" href="#n22-public-programs">/);
 assert.match(home,/data-n54-program-status/);assert.match(program,/!listingsReady\?'모임 소식을 불러오지 못했어요/);assert.match(program,/아직 공개된 모임이 없어요/);assert.match(program,/programLink.hidden=false/);
 for(const s of [home,core]){assert.match(s,/<span>장소 찾기<\/span>/);assert.match(s,/<span>이용 안내<\/span>/);}
});
