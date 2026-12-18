import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const files=['eat','outing','travel','hike','together','calendar','community','saved','cafe','culture','walk','photo','map','bell','interest','empty-calendar','hero'];
test('v56 17 original, light, local brand illustrations remain available in the built design library',async()=>{
 let total=0; const review=await read('dist/design-review.html');
 for(const id of files){
 const path='assets/v56/'+id+'.webp';
 const data=await readFile(new URL('../'+path,import.meta.url));total+=data.length;
 assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.deepEqual(data,await readFile(new URL('../dist/'+path,import.meta.url)));
 assert.ok(review.includes('/'+path),id);
 }
 assert.ok(total<400000,'all illustrations under 400KB');
 for(const legacy of ['v54-group-hero.webp','v38-hero.webp','nagachi-share-v54.jpg'])assert.ok(review.includes(legacy));
});
test('v56 consistently loads brand layer and preserves current service access',async()=>{
 const place=(await readdir(new URL('../dist/places/',import.meta.url)))[0];
 for(const p of ['index.html','account.html','community.html','companion.html','saved.html','places/'+place+'/index.html']){
 const html=await read('dist/'+p);
 assert.equal((html.match(/v56-design\.css\?v=20261217-v56/g)||[]).length,1,p);
 assert.ok(html.indexOf('v56-design.css')>html.indexOf('v55-product.css'),p);
 assert.match(html,/noindex,nofollow/);
 }
 const css=await read('assets/v56-design.css');
 assert.doesNotMatch(css,/@import|https?:\/\//);
 const home=await read('assets/v12-direct-home.js');
 assert.ok(home.includes('/assets/v60/hero.webp'));
 for(const id of ['calendar','together','community','scene-guide'])assert.ok(home.includes('/assets/v59/'+id+'.webp'));
 assert.match(home,/aria-pressed="false"/);assert.match(home,/data-n54-program-status/);
 assert.ok((await read('app.js')).includes('/assets/v59/'));
});

test('v59 original new brand art is local, complete, lightweight and used across service surfaces',async()=>{
 const review=await read('dist/design-review.html');
 let total=0;
 for(const id of files){
  const path='assets/v59/'+id+'.webp';
  const data=await readFile(new URL('../'+path,import.meta.url));total+=data.length;
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.deepEqual(data,await readFile(new URL('../dist/'+path,import.meta.url)));
  assert.ok(review.includes('/'+path),id);
 }
 assert.ok(total<400000,'all new art under 400KB');
 const place=(await readdir(new URL('../dist/places/',import.meta.url)))[0];
 for(const p of ['index.html','account.html','community.html','companion.html','saved.html','places/'+place+'/index.html']){
  const html=await read('dist/'+p);
  assert.equal((html.match(/v59-brand\.css\?v=20261218-v59/g)||[]).length,1,p);
  assert.ok(html.indexOf('v59-brand.css')>html.indexOf('v58-service.css'),p);
  assert.match(html,/noindex,nofollow/);
 }
 for(const p of ['app.js','ui.js','assets/v12-direct-home.js','assets/v16-together.js','assets/v45-community.js'])assert.ok((await read(p)).includes('/assets/v59/'),p);
 assert.doesNotMatch(await read('assets/v59-brand.css'),/@import|https?:\/\//);
});

test('v59 eight distinct local background scenes ship with the original asset collection',async()=>{
 const review=await read('dist/design-review.html');
 let total=0;
 for(const id of ['eat','outing','travel','hike','guide','community','saved','account']){
  const path='assets/v59/scene-'+id+'.webp';
  const image=await readFile(new URL('../'+path,import.meta.url));
  total+=image.length;
  assert.equal(image.toString('ascii',0,4),'RIFF');
  assert.equal(image.toString('ascii',8,12),'WEBP');
  assert.deepEqual(image,await readFile(new URL('../dist/'+path,import.meta.url)));
  assert.ok(review.includes('/'+path),id);
 }
 assert.ok(total<400000,'eight optimized backgrounds less than 400 KB');
 assert.match(await read('assets/v16-together.js'),/scene-'\+scene\+'\.webp/);
});
test('v60 ships thirteen optimized assets and the new UI layer',async()=>{
 const ids=['eat','outing','travel','hike'];
 let total=0;
 for(const id of ['hero',...ids,...[...ids,'account','community','saved','guide'].map(x=>'scene-'+x)]){
  const path='assets/v60/'+id+'.webp';
  const data=await readFile(path);
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.deepEqual(data,await readFile('dist/'+path));
  total+=data.length;
 }
 assert.ok(total<500000);
 for(const file of ['index','companion','account','community','saved']){
  const html=await read('dist/'+file+'.html');
  assert.ok(html.indexOf('v60.css')>html.indexOf('v59-brand.css'));
 }
});
