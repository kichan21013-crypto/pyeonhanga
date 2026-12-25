import test from 'node:test';
import assert from 'node:assert/strict';
import {quickVisitFacts,visitFactsMarkup,detailMarkup} from '../ui.js';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const fixture={name:'검수용 장소',category:'나들이',region:'서울',id:'fixture',slug:'fixture',image:'/assets/garden.svg',address:'서울',comfort:{},verifiedFacts:{verifiedAt:'2026-12-01',sourceName:'확인 자료',general:{feeText:'무료',operatingHoursText:'상시 개방',parkingText:'가능',restDayText:'연중무휴'}}};
test('V94 compact visit facts only show source-backed facts, not assumptions',()=>{
 assert.deepEqual(quickVisitFacts(fixture).map(x=>x.label),['이용요금','이용시간','주차']);
 assert.equal(quickVisitFacts({...fixture,verifiedFacts:{general:{feeText:'무료'}}}).length,0);
 assert.equal(visitFactsMarkup({...fixture,verifiedFacts:undefined}),'');
 assert.doesNotMatch(visitFactsMarkup({...fixture,verifiedFacts:{...fixture.verifiedFacts,general:{feeText:'미확인'}}}),/무료/);
});
test('V94 detail includes compact visit facts and back link, unique accessible interest action',()=>{
 const html=detailMarkup(fixture);
 assert.ok(html.indexOf('n94-detail-facts')<html.indexOf('id="companion-open"'));
 assert.match(html,/n94-detail-back/);
 assert.equal((html.match(/id="companion-open"/g)||[]).length,1);
 assert.match(html,/참가 신청 및 예약 아님/);
});
test('V94 new filenames include transitive versioned scripts while V93 icons and banner remain',async()=>{
 const home=await read('dist/index.html'),bundle=await read('dist/assets/v12-direct-home-v94.js');
 assert.match(home,/v93-layout\.css/);assert.match(home,/v94-product\.css/);
 assert.match(bundle,/v16-together-v94\.js/);assert.match(bundle,/v21-popular-first-v94\.js/);
 assert.match(bundle,/\/assets\/v93\//);assert.match(await read('dist/assets/v16-together-v94.js'),/\/assets\/v76\//);
 assert.match(await read('dist/assets/v21-popular-first-v94.js'),/ui-v94\.js/);
});
