import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {productIcon} from '../assets/v55-icons.js';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('v55 local product icon family is distinct and accessible by its labelled controls',()=>{
 const all=['home','search','people','calendar','board','heart','bell','account','forward'].map(productIcon);
 assert.equal(new Set(all).size,9);
 for(const art of all){assert.match(art,/class="n55-icon"/);assert.match(art,/aria-hidden="true"/);assert.doesNotMatch(art,/<script|<foreignObject|href=/i);}
 assert.throws(()=>productIcon('invalid'));
});
test('v55 layer ships after v54 with cache versioning; preserves noindex and all core controls',async()=>{
 const place=(await readdir(new URL('../dist/places/',import.meta.url)))[0];
 for(const p of ['index.html','account.html','community.html','companion.html','saved.html','places/'+place+'/index.html']){
  const html=await read('dist/'+p);assert.equal((html.match(/v55-product\.css\?v=20261216-v55/g)||[]).length,1,p);
  assert.ok(html.indexOf('v55-product.css')>html.indexOf('v54-commercial.css'),p);
  assert.match(html,/noindex,nofollow/);
 }
 const home=await read('assets/v12-direct-home.js'),css=await read('assets/v55-product.css');
 assert.match(home,/data-v16-invite/);assert.match(home,/setupTogetherJourney\(\{home,loadPlaces:loadCatalog\}\)/);
 assert.match(home,/setupPublicPrograms\(\{home,loadPlaces:loadCatalog\}\)/);
 assert.match(home,/v93\/'/);assert.match(home,/v60\/hero\.webp/);
 assert.doesNotMatch(css,/@import|https?:\/\//);
 assert.match(css,/min-height:58px/);assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/focus-visible/);assert.match(css,/prefers-reduced-motion/);
 const index=await read('dist/index.html');assert.match(index,/v12-direct-home-v94\.js\?v=20261207-v50&ui=v94/);
 assert.match(index,/nagachi-share-v54.jpg/);
});

