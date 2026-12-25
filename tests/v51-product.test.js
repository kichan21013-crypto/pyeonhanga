import test from 'node:test';import assert from 'node:assert/strict';import {readFile,readdir} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('v51 compact brand introduction, direct search and real programme ordering',async()=>{
 const home=await read('assets/v12-direct-home.js');
 assert.match(home,/class="n51-hero"/);assert.match(home,/src="\/assets\/v60\/hero.webp"/);
 assert.match(home,/class="n51-search-label"/);assert.match(home,/home\.querySelector\('\.n51-hero'\)\.before\(home\.querySelector\('#n14-place-browse'\)\)/);
 assert.match(home,/querySelector\('\.n29-discover'\)\.after\(home\.querySelector\('#n21-popular'\)\)/);
 assert.match(home,/home\.dataset\.release = 'v89'/);assert.doesNotMatch(home,/class="n34-version"/);
});
test('v51 product layer loads once after v50 across customer pages and preserves pilot noindex',async()=>{
 const place=(await readdir(new URL('../dist/places/',import.meta.url)))[0];
 for(const p of ['index.html','account.html','community.html','companion.html','saved.html','places/'+place+'/index.html']){
  const html=await read('dist/'+p);assert.equal((html.match(/v51-product\.css\?v=20261207-v51/g)||[]).length,1,p);
  assert.ok(html.indexOf('v51-product.css')>html.indexOf('v50-launch.css'),p);assert.ok(html.indexOf('v52-visual.css')>html.indexOf('v51-product.css'),p);assert.equal((html.match(/v53-illustrated\.css\?v=20261207-v53/g)||[]).length,1,p);assert.ok(html.indexOf('v53-illustrated.css')>html.indexOf('v52-visual.css'),p);assert.match(html,/noindex,nofollow/);
 }
 const css=await read('assets/v51-product.css');assert.doesNotMatch(css,/@import|https?:\/\//);assert.match(css,/min-height:46px/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/focus-visible/);
});

