// Headless Chrome from the CI runner; no npm dependencies or production data.
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=15000){const end=Date.now()+ms;let error;do{try{const r=await fn();if(r)return r}catch(e){error=e}await delay(180)}while(Date.now()<end);throw Error('Timed out: '+(error?.message||'condition not satisfied'))}
const bin=process.env.CHROMIUM_PATH||['google-chrome','chromium','chromium-browser'].find(x=>{try{execFileSync('which',[x]);return true}catch{return false}});
assert.ok(bin,'CI browser required');
const dir=await mkdtemp(join(tmpdir(),'ng-v51-'));
const chrome=spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
let ws;
try{
 const port=(await until(async()=>await readFile(join(dir,'DevToolsActivePort'),'utf8'),35000)).split('\n')[0];
 const tab=await (await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
 ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 let seq=0;const pending=new Map(),errors=[];
 ws.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+': '+(m.params.exceptionDetails.exception?.description||''))});
 function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
 async function ev(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 async function go(path,selector){await call('Page.navigate',{url:'http://127.0.0.1:4173'+path});await until(()=>ev('document.readyState==="complete"&&!!document.querySelector('+JSON.stringify(selector)+')'))}
 async function shot(name){
  await ev('Promise.allSettled(document.getAnimations().filter(a=>a.animationName==="appear60").map(a=>a.finished))');
  const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile('test-results/v51/'+name+'.png',Buffer.from(r.data,'base64'))}
 await mkdir('test-results/v51',{recursive:true});
 await until(async()=>(await fetch('http://127.0.0.1:4173/')).ok);
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');
 await call('Network.setBlockedURLs',{urls:['*supabase.co*','*supabase.com*','*geoapify.com*']});
 const catalogue=JSON.parse(await readFile('dist/data/places.json','utf8')).filter(p=>!p.isDemo);
 const photos=catalogue.filter(p=>p.image?.startsWith('https://'));
 console.log('PHOTO AUDIT',JSON.stringify({total:catalogue.length,https:photos.length,unique:new Set(photos.map(p=>p.image)).size}));
 const activityLinks={};
 for(const [width,height] of [[320,844],[390,844],[430,844],[320,640]]){
  const suffix=height===844?String(width):width+'x'+height;
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true,screenWidth:width,screenHeight:height});
  await go('/','.n51-hero');
  await until(()=>ev('!!document.querySelector(".n21-place-card")'));
  const info=await ev(`(()=>{const q=s=>document.querySelector(s),r=s=>q(s).getBoundingClientRect();return {width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,hero:r(".n51-hero").height,heroTop:r(".n51-hero").top,heroBottom:r(".n51-hero").bottom,communityBottom:r('.n86-community').bottom,categoryBottom:r('#n16-invites').bottom,photo:q('.n52-hero-visual img').naturalWidth,photoHeight:q('.n52-hero-visual img').naturalHeight,photoSrc:q('.n52-hero-visual img').getAttribute('src'),photoCredit:q('.n52-image-credit').textContent,shortcut:r('.n52-shortcuts').top,popular:r('#n21-popular').top,search:r("#n14-place-browse").top,categories:r("#n16-invites").top,nav:r(".n12-nav").height,button:r(".n21-popular-action").height,tiles:q("#n16-invites").children.length}})()`);
  console.log('HOME',width,JSON.stringify(info));
  assert.ok(info.scrollWidth<=info.width+2,'home horizontal overflow '+suffix);
  assert.ok(info.search<info.categories,'search above categories');assert.ok(info.search<info.heroTop&&info.heroBottom<=info.categories&&info.categoryBottom<=info.communityBottom,'approved search, full-width banner, category, community order');
  assert.ok(info.hero<230,'compact illustrated hero');assert.ok(info.popular>info.categories,'recommendations below the activity and community zones');assert.equal(info.photo,1080,'new hero photo decoded');assert.equal(info.photoHeight,360);assert.equal(info.photoSrc,'/assets/v60/hero.webp');assert.equal(info.photoCredit,'나가치 브랜드 일러스트');assert.ok(info.shortcut<info.popular,'shortcut before recommendation cards');assert.equal(info.tiles,4);assert.ok(info.button>=44,'interest tap target');
  await until(()=>ev('Array.from(document.querySelectorAll("#n16-invites button img")).filter(i=>i.complete&&i.naturalWidth>0).length===4'));
  const art=await ev(`[...document.querySelectorAll("#n16-invites button")].map(b=>{const i=b.querySelector("img"),r=i.getBoundingClientRect(),t=b.getBoundingClientRect(),s=getComputedStyle(b);return {id:b.dataset.v16Invite,src:i.getAttribute("src"),w:r.width,h:r.height,button:t.height,bg:getComputedStyle(i).backgroundColor,label:b.innerText.trim()}})`);
  console.log('ILLUSTRATIONS',width,JSON.stringify(art));
  assert.ok(await ev('document.querySelectorAll(".activity-panel #n16-invites button").length===4 && !document.querySelector(".activity-panel .n52-shortcuts")'));
  assert.deepEqual(art.map(a=>a.id),['eat','outing','travel','hike']);
  assert.deepEqual(art.map(a=>a.label),['맛집','나들이','여행','산행']);
  for(const a of art){assert.equal(a.src,'/assets/v93/'+a.id+'.webp');assert.ok(a.w>=44&&a.h>=44&&a.button>=44,'recognizable art and tap target');}
  assert.ok(await ev('[...document.querySelectorAll("#n16-invites button img")].every(i=>i.naturalWidth===192&&getComputedStyle(i).filter==="none"&&getComputedStyle(i).mixBlendMode==="normal")'),"category icons render without tinting");
  assert.ok(art.every(a=>a.bg==='rgba(0, 0, 0, 0)'),'no coloured tile behind the icon');
  assert.ok(art.every(a=>a.button<=88),'compact single-row category choices');
  assert.ok(await ev('document.querySelector(".activity-panel").getBoundingClientRect().height<=150'),'activity area no longer dominates the first screen');
  assert.ok(await ev('document.querySelector("#n16-invites-title").textContent==="어디로 함께 갈까요?"'),'first activity prompt describes the together experience');

  assert.ok(await ev('[...document.querySelectorAll("#n16-invites button img")].every(i=>i.naturalHeight===192&&getComputedStyle(i).objectFit==="contain")'), 'new category icons are fully visible, not cropped');
  assert.ok(await ev('(()=>{const h=document.querySelector(".n51-hero").getBoundingClientRect(),p=document.querySelector(".day-scene").getBoundingClientRect(),t=document.querySelector(".day-open strong").getBoundingClientRect();return Math.abs(p.width-h.width)<=2&&t.left>=h.left&&t.right<h.left+h.width*.6})()'), 'approved full-width video and left overlay are preserved');
  const cards=await ev(`(()=>{const a=document.querySelector('.n21-place-card'),b=a.querySelector('.n21-popular-action'),r=a.getBoundingClientRect(),s=b.getBoundingClientRect();return {bottom:r.bottom-s.bottom,save:a.querySelector('.n30-save').getBoundingClientRect().width,program:!document.querySelector('.n49-program-link').hidden,nav:[...document.querySelectorAll('.n12-nav span')].map(x=>x.textContent)}})()`);
  console.log('CARD',width,JSON.stringify(cards));assert.ok(cards.bottom<=20&&cards.bottom>=0,'compact card footer');assert.ok(cards.save>=44&&cards.program,'save target and programme entry visible');
  assert.deepEqual(cards.nav,['홈','장소 찾기','모임','게시판','저장']);
  const v55=await ev(`(()=>{const q=s=>document.querySelector(s),r=s=>q(s).getBoundingClientRect(),c=s=>getComputedStyle(q(s));return {version:q('.n12-home').dataset.release,columns:c('#n16-invites').gridTemplateColumns.split(' ').length,tileDirection:c('#n16-invites button').flexDirection,primary:c('.n51-recommend').backgroundColor,secondary:c('.n49-program-link').backgroundColor,primaryHeight:r('.n51-recommend').height,programHeight:r('.n49-program-link').height,icons:q('.n12-nav').querySelectorAll('.n55-icon').length,primaryIcon:q('.n51-recommend').querySelectorAll('.n55-icon').length,navSingleLine:[...q('.n12-nav').querySelectorAll('span')].every(l=>l.getBoundingClientRect().height<=parseFloat(getComputedStyle(l).lineHeight)+2),majorLabelOnOneLine:!q('.n29-section-head h2').getBoundingClientRect().height||q('.n29-section-head h2').getBoundingClientRect().height<=parseFloat(c('.n29-section-head h2').lineHeight)+2,categoryHeadingSameRow:Math.abs(r('.n29-section-head h2').top-r('#n29-region').top)<24}})()`);
  console.log('V55 PRODUCT',suffix,JSON.stringify(v55));assert.equal(v55.version,'v94');assert.equal(v55.columns,4);assert.equal(v55.tileDirection,'column');assert.equal(v55.primary,'rgba(0, 0, 0, 0)');assert.equal(v55.secondary,v55.primary);assert.ok(v55.primaryHeight>=48&&v55.programHeight>=48);assert.equal(v55.icons,5);assert.equal(v55.primaryIcon,1);assert.ok(v55.navSingleLine,'bottom menu text fits one line');assert.ok(v55.majorLabelOnOneLine&&v55.categoryHeadingSameRow,'category heading and region fit one row');
  await until(()=>ev('Array.from(document.querySelectorAll(".n56-feature-art")).every(i=>i.complete&&i.naturalWidth>0)'));
  // Remote tourist photos are not guaranteed by CI; give the existing real photos time to decode.
  await ev('Promise.race([Promise.all([...document.querySelectorAll(".n21-popular-photo img")].slice(0,2).map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,3500))])');
  assert.ok(await ev('[...document.querySelectorAll(".n52-shortcuts :is(b,strong)")].every(x=>x.getBoundingClientRect().height<=parseFloat(getComputedStyle(x).lineHeight)+2)'),'shortcut names fit on one line');
  assert.ok(await ev('document.querySelector(".n86-community").getBoundingClientRect().bottom<=document.querySelector(".n52-shortcuts").getBoundingClientRect().top'),'community and discovery sections distinct');
  await ev('document.querySelector(".day-scene").decode()');
  await shot('home-'+suffix);
  if(width===390){
   const preview=await ev(`[...document.querySelectorAll('.n21-place-card')].slice(0,2).map(card=>{
    const rect=s=>card.querySelector(s).getBoundingClientRect();
    return {photo:rect('.n21-popular-photo').height,interest:rect('.n21-popular-action').bottom,nav:document.querySelector('.n12-nav').getBoundingClientRect().top};
   })`);
   console.log('PREVIEW',JSON.stringify(preview));
   assert.ok(preview.length===2&&preview.every(x=>x.photo>=100),'recommendation previews retain usable photos');
   await ev('document.querySelector("[data-n30-all]").click()');
   assert.ok(await ev('document.querySelector("#n21-popular").classList.contains("n30-expanded")'));
   await ev('document.querySelector("#n21-popular").scrollIntoView({block:"center",behavior:"instant"})');
   await delay(400);
   await shot('recommendations-390');
   await ev('document.querySelector("[data-n30-all]").click();window.scrollTo({top:0,behavior:"instant"})');
   await delay(200);
   await until(()=>ev('document.querySelector(".day-film.ready")?.currentTime>0'));
   assert.ok(await ev('document.querySelector(".day-film").muted&&document.querySelector(".day-film").playsInline'));
   await ev('document.querySelector(".day-motion").click()');
   assert.ok(await ev('document.querySelector(".day-film").paused'));
   await ev('document.querySelector(".day-motion").click()');
   await until(()=>ev('!document.querySelector(".day-film").paused'));
   await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   await until(()=>ev('!document.querySelector(".day-film")&&document.querySelector(".day-motion").hidden'));
   await call('Emulation.setEmulatedMedia',{features:[]});
   for(const id of ['outing','hike','eat','brand','travel']){
    await ev('document.querySelector(".day-controls button:last-child").click()');
    await ev('document.querySelector(".day-scene").decode()');
    await until(()=>ev('document.querySelector(".day-film.ready")?.currentTime>0'));
    assert.equal(await ev('document.querySelector(".day-film").getAttribute("src")'),"/assets/v76/"+id+".mp4");
    assert.equal(await ev('document.querySelector(".day-scene").getAttribute("src")'),"/assets/v76/"+id+".webp");
    assert.ok(await ev('document.querySelectorAll(".day-film").length===1&&document.querySelector(".day-film").videoWidth===800&&document.querySelector(".day-film").duration===5'));
    await delay(300);
    await shot('cover-'+id);
   }
   await go('/','.n51-hero');
   await until(()=>ev('!!document.querySelector(".n21-place-card")'));
  }
  if(width===390){
    await ev('document.querySelector(".n12-home").dispatchEvent(new CustomEvent("public-feature",{detail:{scheduled:false,item:{title:"산행과 식사 · 검수 예시",activity:"hike"}}}))');
    assert.equal(await ev('document.querySelector(".day-open").hash'),'#n22-public-course-list');
    await ev('document.querySelector(".day-scene").decode()');
    assert.ok(await ev('document.querySelector(".day-scene").naturalWidth===1080'));
    await shot('course-cover-390');
    await ev('document.querySelector(".day-controls button:last-child").click()');
  }
  await ev('document.querySelector(".day-controls button:last-child").click()');
  assert.equal(await ev('document.querySelector(".n51-hero").dataset.scene'),'outing');
  await ev('document.querySelector(".day-controls button").click()');
  assert.equal(await ev('document.querySelector(".n51-hero").dataset.scene'),'travel');
  if(width===390&&height===844){
   assert.ok(await ev(`(()=>{const i=document.querySelector('.n21-popular-photo img');if(!i.naturalWidth)return true;i.dispatchEvent(new Event('error'));const m=i.nextElementSibling,shown=m?.classList.contains('n59-photo-message')&&m.textContent.includes('사진');i.dispatchEvent(new Event('load'));return shown&&!i.classList.contains('n59-photo-missing')})()`),'photo failure has an honest message and recovers');
  }
  await ev('document.querySelector(".n51-recommend").click()');
  assert.ok(await ev('!!document.querySelector("#n21-popular").offsetHeight&&!document.querySelector("#n22-public-programs").offsetHeight'));
  assert.ok(await ev('document.querySelector(".day-controls output").getBoundingClientRect().top>=document.querySelector(".n51-hero").getBoundingClientRect().bottom'));

  await ev('document.querySelector("[data-n12-programs]").click()');
  await until(()=>ev('location.hash==="#n22-public-programs"'));
  assert.ok(await ev('!document.querySelector("#n21-popular").offsetHeight&&!!document.querySelector("#n22-public-programs").offsetHeight'));
  await shot('program-'+suffix);
  // Isolated visual fixture in the test DOM only. The place comes from the real local catalog;
  // the course is explicitly a design fixture, not a published course or database write.
  await until(()=>ev('!document.querySelector("[data-n54-program-status]").textContent.includes("확인하고 있어요")'));
  const fixture=await ev(`(async()=>{const {courseCard}=await import('/assets/v22-public-programs.js?v=20261207-v50&ui=v54');const list=document.querySelector('#n22-public-course-list'),catalog=await (await fetch('/data/places.json')).json();const p=catalog.find(x=>x.name==='서대문독립공원')||catalog.find(x=>x.image);list.innerHTML=courseCard({title:'검수용 코스 · 화면 예시',description:'실제 모집 정보가 아닌 카드 디자인 검수용 예시입니다.',activity:'outing',region:p.region,duration:'반나절',places:[p]});document.querySelector('[data-n50-course-label]').hidden=false;document.querySelector('[data-n54-program-status]').hidden=true;const c=list.firstElementChild;return {width:c.getBoundingClientRect().width,list:list.clientWidth,button:c.querySelector('button').getBoundingClientRect().height}})()`);
  assert.ok(fixture.width>=fixture.list-4&&fixture.button>=44,'single course fills the list and has a touch target');
  await ev('document.querySelector("#n22-public-programs").scrollIntoView({block:"start",behavior:"instant"})');
  await ev('Promise.race([document.querySelector("img.n22-public-photo").decode().catch(()=>{}),new Promise(r=>setTimeout(r,3000))])');
  assert.ok(await ev('(()=>{const c=document.querySelector(".walk-cover"),a=c.querySelector("strong").getBoundingClientRect(),b=c.querySelector("small").getBoundingClientRect(),r=c.getBoundingClientRect();return a.bottom<=b.top&&b.bottom<=r.bottom&&a.right<=r.left+r.width*.49})()'),'course labels stay on the clear left side');
  await shot('program-fixture-'+suffix);
  if(width===390){
    await ev(`(async()=>{const {courseCard}=await import('/assets/v22-public-programs.js?v=20261207-v50&ui=v61');
      const catalog=await (await fetch('/data/places.json')).json(),p=catalog.find(x=>x.name==='성수노루')||catalog.find(x=>x.image);
      document.querySelector('#n22-public-course-list').innerHTML=courseCard({title:'산행과 식사 · 검수 예시',activity:'hike',description:'화면 검수용 예시입니다.',region:p.region,duration:'반나절',places:[p]});
      await document.querySelector('.walk-cover>img').decode()})()`);
    assert.ok(await ev('document.querySelector(".walk-cover>img").width>document.querySelector("img.n22-public-photo").offsetWidth'));
    await ev('Promise.race([document.querySelector("img.n22-public-photo").decode().catch(()=>{}),new Promise(r=>setTimeout(r,3500))])');
    assert.equal(await ev('document.querySelector(".n22-public-route a").search'),'?activity=hike');
    assert.ok(await ev('document.querySelector(".walk-cover>div strong").getBoundingClientRect().bottom<=document.querySelector(".walk-cover>div small").getBoundingClientRect().top'));
    await ev('document.querySelector(".n51-recommend").click();document.querySelector(".day-controls button").click();document.querySelector(".day-open").click()');
    await until(()=>ev('location.hash==="#n22-public-course-list"&&!!document.querySelector("#n22-public-course-list").offsetHeight'));
    assert.ok(await ev('document.querySelector(".n49-program-link").getAttribute("aria-current")==="true"'));
    assert.ok(await ev('document.querySelector(".route-note")?.textContent.includes("산행지 미공개")'),'a restaurant alone does not identify a trail');
    assert.ok(await ev('document.querySelector(".n52-shortcuts").getBoundingClientRect().top>=document.querySelector(".site-header").getBoundingClientRect().bottom-1'),'featured course keeps both tabs below header');
    await shot('hike-program-'+suffix);
    await ev('document.querySelector(".course-info summary").click();document.querySelector(".course-info").scrollIntoView({block:"center",behavior:"instant"})');
    assert.ok(await ev('document.querySelector(".course-info").open&&document.querySelector(".course-info dd").offsetHeight&&document.querySelector(".course-info").textContent.includes("관심 등록은 무료")'));
    await shot('course-info-390');
    await ev('document.querySelector(".course-info summary").click()');
    await ev('document.querySelector(".n22-public-card [data-companion-interest]").click()');
    await until(()=>ev('!!document.querySelector("dialog[open] .interest-context")'));
    assert.ok(await ev('document.querySelector(".interest-context").textContent.includes("산행과 식사")'));
    await shot('course-interest-'+suffix);
    await ev('document.querySelector("dialog[open] .close-dialog").click()');
  }
  if(width===390){
    await ev('document.querySelector(".n12-nav [data-n12-home]").click()');
    assert.ok(await ev('!location.hash&&!!document.querySelector("#n21-popular").offsetHeight&&!document.querySelector("#n22-public-programs").offsetHeight'));
  }
  await ev('document.querySelector("#n22-public-course-list").replaceChildren();document.querySelector("[data-n50-course-label]").hidden=true;document.querySelector("[data-n54-program-status]").hidden=false');

  await ev('document.querySelector(".n51-recommend").click()');
  assert.ok(await ev('!!document.querySelector("#n21-popular").offsetHeight&&!document.querySelector("#n22-public-programs").offsetHeight'));
  await ev('document.querySelector("#n14-place-browse summary").click()');
  await until(()=>ev('!!document.querySelector("#n12-grid .n12-card")'));
  assert.ok(await ev('document.querySelector("#n14-place-browse").open'),'search opens');
  await ev('document.querySelector("#n14-place-browse summary").click()');
  await ev(`for(const id of ['eat','outing','hike','travel'])document.querySelector('[data-v16-invite="'+id+'"]').click()`);
  await until(()=>ev('!!document.querySelector("#n16-venues [data-companion-activity=travel]")'));
  assert.ok(await ev('document.querySelector("[data-v16-invite=travel]").getAttribute("aria-pressed")==="true"'));
  await ev('document.querySelector("#n16-venues .venue-save").click()');
  await until(()=>ev('document.querySelector("#n16-venues .venue-save").getAttribute("aria-pressed")==="true"'));
  await ev('document.querySelector("#n16-venues .venue-save").click()');
  assert.ok(await ev('document.querySelector("#toast").getBoundingClientRect().bottom<=document.querySelector(".n12-nav").getBoundingClientRect().top'),'toast above navigation');
  await ev('document.querySelector(".n12-nav button[data-n12-home]").click()');
  assert.ok(await ev('document.querySelector("#n16-journey").hidden && !!document.querySelector(".n52-shortcuts").offsetHeight'));
  await ev('document.querySelector("#n16-invites button").click()');
  await until(()=>ev('!!document.querySelector("#n16-venues .n16-venue-card")'));
  assert.ok(await ev('document.querySelector("#n16-invites button").getAttribute("aria-pressed")==="true"'),'category selected state retained');
  assert.ok(await ev('document.querySelector(".n29-discover").nextElementSibling.id==="n16-journey"'),'category results immediately follow category selection');
  await until(()=>ev('document.querySelector(".n57-journey-art").complete&&document.querySelector(".n57-journey-art").naturalWidth>0'));
  await ev('document.querySelector(".n29-discover").scrollIntoView({block:"start",behavior:"instant"})');
  await ev('Promise.race([Promise.all([...document.querySelectorAll("#n16-venues img")].slice(0,4).map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,3000))])');
  await shot('journey-'+suffix);
  assert.equal(await ev('getComputedStyle(document.querySelector("#n16-invites [aria-pressed=true] img")).borderTopWidth'),"0px");
  assert.equal(await ev('document.querySelector(".n57-journey-art").getAttribute("src")'),'/assets/v76/eat.webp');
  if(width===390&&height===844){
   for(const id of ['outing','travel','hike','eat']){
    await ev('document.querySelector("#n16-invites [data-v16-invite='+id+']").click()');
    await until(()=>ev('document.querySelector(".n57-journey-art").getAttribute("src")==="/assets/v76/'+id+'.webp"&&document.querySelector(".n57-journey-art").complete&&document.querySelector(".n57-journey-art").naturalWidth>0&&!!document.querySelector("#n16-venues .n16-venue-card")'));
    await ev('document.querySelector(".n29-discover").scrollIntoView({block:"start",behavior:"instant"})');
    assert.ok(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth+2'),'category scene fits');
    await ev('Promise.race([Promise.all([...document.querySelectorAll("#n16-venues img")].slice(0,4).map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,3000))])');
    activityLinks[id]=await ev('document.querySelector("#n16-venues .n16-venue-photo").getAttribute("href")');
    await shot('scene-'+id+'-'+suffix);
   }
  }
  await ev('document.querySelector("#n16-venues [data-companion-interest]").click()');
  await until(()=>ev('!!document.querySelector("dialog[open].n20-interest-dialog")'));
  const dock=await ev(`(()=>{const d=document.querySelector("dialog[open]"),b=d.querySelector("[data-n13-next]"),a=d.getBoundingClientRect(),r=b.getBoundingClientRect();const scroll=d.querySelector('[data-n13-step="1"] .n49-step-scroll'),end=d.querySelector('.n19-chosen-status').getBoundingClientRect();return {button:r.height,inside:r.bottom<=a.bottom+1&&r.top>=a.top,viewport:r.bottom<=innerHeight+1,gap:scroll.getBoundingClientRect().bottom-end.bottom,outerGap:a.bottom-r.bottom}})()`);
  console.log('DIALOG',width,JSON.stringify(dock));assert.ok(dock.button>=44&&dock.inside&&dock.viewport,'interest action reachable');assert.ok(dock.gap<=45&&dock.outerGap<=36,'no unused space after last activity choice or action dock');
  assert.ok(await ev('Math.abs(document.querySelector("dialog[open]").getBoundingClientRect().bottom-innerHeight)<=2'),'mobile interest bottom sheet');
  assert.ok(await ev('!document.querySelector(".activity-edit").open&&!!document.querySelector("#chosen-label").textContent'));
  assert.ok(await ev('!!document.querySelector("dialog[open] .n18-selected-place svg")'),"location marker remains independent of activity");
  await shot('interest-'+suffix);
  await ev('document.querySelector(".activity-edit summary").click()');
  await ev('document.querySelector("[name=activity-interest]:not(:checked)").click()');
  assert.equal(await ev('document.querySelector("#n19-choice-total").textContent'),'2개');
  await ev('document.querySelector("[name=activity-interest]:checked:not([value=food])").click();document.querySelector(".activity-edit summary").click()');
  await until(()=>ev('Array.from(document.querySelectorAll("dialog[open] .n54-choice-art")).every(i=>i.complete&&i.naturalWidth>0)'));
  await ev('document.querySelector("dialog[open] [name=age]").click();document.querySelector("dialog[open] [data-n13-next]").click()');
  await until(()=>ev('!document.querySelector("dialog[open] .n20-last-step").hidden'));
  const stage2=await ev(`(()=>{const d=document.querySelector('dialog[open]'),c=d.querySelector('[name=consent]'),b=d.querySelector('[type=submit]'),r=c.getBoundingClientRect(),s=b.getBoundingClientRect(),a=d.getBoundingClientRect();return {consent:r.height,button:s.height,unchecked:!c.checked,inside:r.top>=a.top&&s.bottom<=a.bottom+1,viewport:s.bottom<=innerHeight+1,order:r.bottom<=s.top,collapsed:!d.querySelector('.n54-extra').open,gap:d.querySelector('.n20-last-step .n49-step-scroll').getBoundingClientRect().bottom-d.querySelector('.n19-updates-optin').getBoundingClientRect().bottom,outerGap:a.bottom-d.querySelector('[data-n13-back]').getBoundingClientRect().bottom}})()`);
  console.log('CONSENT',width,JSON.stringify(stage2));assert.ok(stage2.consent>=20&&stage2.button>=44&&stage2.unchecked&&stage2.inside&&stage2.viewport&&stage2.order&&stage2.collapsed,'visible unselected consent and reachable submit');assert.ok(stage2.gap<=45&&stage2.outerGap<=36,'no unused space after optional details or action dock');
  await shot('interest-confirm-'+suffix);
  const expanded=await ev(`(()=>{const d=document.querySelector('dialog[open]'),scroll=d.querySelector('.n20-last-step .n49-step-scroll'),extra=d.querySelector('.n54-extra'),group=d.querySelector('.n50-optional');extra.open=true;group.open=true;scroll.scrollTop=scroll.scrollHeight;const last=d.querySelector('.n19-updates-optin').getBoundingClientRect(),sr=scroll.getBoundingClientRect(),b=d.querySelector('[type=submit]').getBoundingClientRect();return {scrolls:scroll.scrollHeight>scroll.clientHeight,reachesEnd:last.bottom<=sr.bottom+2,submitVisible:b.bottom<=innerHeight+1,consentVisible:d.querySelector('[name=consent]').getBoundingClientRect().top>=d.getBoundingClientRect().top}})()`);
  console.log('OPTIONAL',width,height,JSON.stringify(expanded));assert.ok(expanded.reachesEnd&&expanded.submitVisible&&expanded.consentVisible,'long optional questions scroll; consent and action remain visible');
  await ev("document.querySelector('.n50-optional').open=false;document.querySelector('.n54-extra').open=false;document.querySelector('.n20-last-step .n49-step-scroll').scrollTop=0");
  await ev('document.querySelector("dialog[open] [type=submit]").click()');
  assert.ok(await ev('document.querySelector("dialog[open] .survey-status").textContent.includes("동의")'),'no-consent submit rejected');
  await shot('interest-no-consent-'+suffix);
  // Design-only success-state fixture: the transport stays blocked; no success is asserted for a real submission.
  await ev(`(()=>{const d=document.querySelector('dialog[open]');d.querySelector('.dialog-content').innerHTML='<div class="n18-done"><span class="n18-done-icon" aria-hidden="true">✓</span><h2>동행 관심을 남겼어요!</h2><p>화면 검수용 예시 · 실제 저장하지 않았어요.</p><p><a href="/account.html#n50-interests">이 기기의 관심 동행 보기</a></p><button type="button" class="button primary full">계속 둘러보기</button></div>'})()`);
  assert.ok(await ev('document.querySelector(".n18-done .button").getBoundingClientRect().height>=44'));
  await shot('success-fixture-'+suffix);
  await ev('document.querySelector("dialog[open]").close()');
  await go('/companion.html','.n16-hub-choice');
  await until(()=>ev('Array.from(document.querySelectorAll(".n16-hub-choice img")).filter(i=>i.complete&&i.naturalWidth>0).length===4'));
  assert.deepEqual(await ev('[...document.querySelectorAll(".n16-hub-choice img")].map(i=>i.getAttribute("src"))'),['/assets/v93/eat.webp','/assets/v93/hike.webp','/assets/v93/outing.webp','/assets/v93/travel.webp']);
  assert.ok(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth+2'),'companion horizontal overflow');
  assert.ok(await ev(`[...document.querySelectorAll('.n-mobile-nav>a')].every(a=>{const icon=a.querySelector('svg').getBoundingClientRect(),label=a.querySelector('span').getBoundingClientRect(),r=a.getBoundingClientRect();return getComputedStyle(a).flexDirection==='column'&&label.top>=icon.bottom-2&&label.left>=r.left-1&&label.right<=r.right+1;})`),'guide navigation labels do not overlap');
  await until(()=>ev('document.querySelector(".n56-companion-hero").complete&&document.querySelector(".n56-companion-hero").naturalWidth>0'));
  assert.ok(await ev(`(()=>{const h=document.querySelector('.n15-hero h1'),em=h.querySelector('em'),art=document.querySelector('.n15-hero-people');return em.getBoundingClientRect().right<=art.getBoundingClientRect().left+2})()`),'guide headline does not overlap brand artwork');
  assert.equal(await ev('document.querySelector(".n56-companion-hero").getAttribute("src")'),'/assets/v60/scene-guide.webp');
  await shot('companion-'+suffix);
  await go('/design-review.html','.n54-review-grid');await shot('design-review-'+suffix);
  await go('/community.html','#n45-community');
  await until(()=>ev('document.querySelector(".n56-board-art").complete&&document.querySelector(".n56-board-art").naturalWidth===330'));
  assert.equal(await ev('document.querySelector(".n56-board-art").getAttribute("src")'),'/assets/v60/scene-community.webp');
  await shot('community-'+suffix);
  assert.ok(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth+2'),'community horizontal overflow');
  await go('/account.html','#n40-account');
  await until(()=>ev('!!document.querySelector("#n40-account [data-login]")&&!!document.querySelector(".n58-history-empty")'));
  assert.ok(await ev('document.querySelector("#n40-account [data-login]").getBoundingClientRect().height>=44'));
  await until(()=>ev('document.querySelector(".n58-account-intro img").complete&&document.querySelector(".n58-account-intro img").naturalWidth===330'));
  assert.equal(await ev('document.querySelector(".n58-account-intro img").getAttribute("src")'),'/assets/v60/scene-account.webp');
  await shot('account-'+suffix);
  await until(()=>ev('!!document.querySelector("#n50-support a[href=\'mailto:soulmateri@naver.com\']")'));
  assert.equal(await ev('document.querySelector("#n50-support a[href=\'mailto:soulmateri@naver.com\']").textContent'),'soulmateri@naver.com');
  await ev('document.querySelector("#n50-support").scrollIntoView({block:"center",behavior:"instant"})');
  await until(()=>ev('(()=>{const m=document.querySelector(".n89-support-mail").getBoundingClientRect(),nav=document.querySelector(".n-mobile-nav").getBoundingClientRect();return m.top>=0&&m.bottom<=nav.top})()'));
  assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,'support must not overflow mobile');
  await shot('support-'+suffix);
  assert.ok(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth+2'),'account horizontal overflow');
  await go('/saved.html','.n58-saved-heading');
  await until(()=>ev('!!document.querySelector(".n58-empty-art")'));
  assert.equal(await ev('document.querySelector("#n58-saved-count").textContent'),'0');
  await until(()=>ev('document.querySelector(".n58-saved-heading img").complete&&document.querySelector(".n58-saved-heading img").naturalWidth===330'));
  assert.equal(await ev('document.querySelector(".n58-saved-heading img").getAttribute("src")'),'/assets/v60/scene-saved.webp');
  await shot('saved-empty-'+suffix);
  if(width===390&&height===844){
    await go('/?together=hike','#n16-invites');
    await until(()=>ev('!!document.querySelector("#n16-venues .n16-venue-photo")'));
    assert.ok(await ev('!document.querySelector(".n51-hero").offsetHeight'));
    const trail=await ev('document.querySelector("#n16-venues .n16-venue-photo").getAttribute("href")');
    assert.match(trail,/\?activity=hike$/);
    const bulam=catalogue.find(p=>p.name==='불암산');
    assert.ok(bulam);
    const paths=Object.entries(activityLinks);
    paths.push(['hike','/places/'+encodeURIComponent(bulam.slug)+'/?activity=hike']);
    for(const [id,path] of paths){
      assert.ok(path.endsWith('?activity='+id));
      await go(path,'#companion-open');
      await until(()=>ev('document.querySelector("#companion-open").dataset.companionActivity==="'+id+'"'));
      if(id==='hike')await shot('trail-detail-390');
      await ev('document.querySelector("#companion-open").click()');
      await until(()=>ev('!!document.querySelector("dialog[open]")'));
      assert.equal(await ev('document.querySelector("[name=activity-interest]:checked").value'),id==='eat'?'food':id);
      await ev('document.querySelector("dialog[open] [name=age]").click();document.querySelector("[data-n13-next]").click()');
      const summary=await ev('document.querySelector("#n20-interest-summary").textContent');
      console.log('ACTIVITY CHECK',id,summary);
      assert.match(summary,{eat:/한 끼/,outing:/산책/,travel:/여행/,hike:/산행/}[id]);
      assert.ok(await ev('!document.querySelector(".n20-submit-interest.unavailable")||getComputedStyle(document.querySelector(".n20-submit-interest")).backgroundColor==="rgb(89, 101, 116)"'),"offline status has neutral tone");
      if(id==='hike')await shot('trail-confirm-390');
      await ev('document.querySelector("dialog[open]").close()');
    }
  }
  const place=await ev(`(async()=>{const p=await(await fetch('/data/places.json')).json();return p.find(x=>x.name==='서대문독립공원')||p.find(x=>!x.isDemo&&x.image)})()`);
  await go('/places/'+encodeURIComponent(place.slug)+'/','.n13-detail-companion');
  await until(()=>ev('!!document.querySelector(".n58-detail-quick-actions [data-save]")'));
  const detailGeometry=await ev(`(()=>{let b=document.querySelector("#companion-open");return {button:b.getBoundingClientRect().height,color:getComputedStyle(b).color,scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth,overflow:[...document.querySelectorAll('body *')].filter(x=>x.getBoundingClientRect().right>innerWidth+2&&x.getBoundingClientRect().width>1).slice(0,8).map(x=>[x.className?.baseVal||x.className,x.getBoundingClientRect().right])}})()`);
  console.log('DETAIL',suffix,JSON.stringify(detailGeometry));
  await shot('detail-debug-'+suffix);
  assert.ok(detailGeometry.button>=44&&detailGeometry.color==='rgb(255, 255, 255)'&&detailGeometry.scroll<=detailGeometry.width+2,'detail controls and layout');
  await ev('Promise.race([document.querySelector(".detail-image img").decode().catch(()=>{}),new Promise(r=>setTimeout(r,3000))])');
  await shot('detail-'+suffix);
  await ev('document.querySelector(".n58-detail-quick-actions [data-save]").click()');
  await until(()=>ev('document.querySelector(".n58-detail-quick-actions [data-save]").getAttribute("aria-pressed")==="true"'));
  await go('/saved.html','.n58-saved-card');
  assert.equal(await ev('document.querySelector("#n58-saved-count").textContent'),'1');
  assert.ok(await ev('document.querySelector(".n58-saved-card [data-save]").getBoundingClientRect().width>=44&&document.documentElement.scrollWidth<=document.documentElement.clientWidth+2'),'saved card tap target and layout');
  await ev('Promise.race([document.querySelector(".n58-saved-photo img").decode().catch(()=>{}),new Promise(r=>setTimeout(r,3000))])');
  assert.ok(await ev('document.querySelector(".n58-saved-card").getBoundingClientRect().width<=document.querySelector("#places-grid").clientWidth*0.55'),'two-column saved list');
  await shot('saved-'+suffix);
  await ev('document.querySelector(".n58-saved-card [data-save]").click()');
  await until(()=>ev('!!document.querySelector(".n58-empty-art")'));
  assert.equal(await ev('document.querySelector("#n58-saved-count").textContent'),'0');

 }
 // Separate browser-only mock. All Supabase requests remain blocked at network level.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const intercept=event=>{
  const msg=JSON.parse(event.data);
  if(msg.method!=='Fetch.requestPaused')return;
  const body=Buffer.from('export default {supabaseUrl:"https://mock-only.supabase.co",supabaseAnonKey:"sb_publishable_fixture"}').toString('base64');
  call('Fetch.fulfillRequest',{requestId:msg.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body});
 };
 ws.addEventListener('message',intercept);
 await call('Network.setCacheDisabled',{cacheDisabled:true});
 await call('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:4173/config.js*'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`{
  const original=window.fetch;
  window.requests=[];window.reads=0;
  window.fetch=async (url,opt)=>{
   if(!String(url).startsWith('https://mock-only.supabase.co/'))return original(url,opt);
   if(location.pathname==='/community.html'||location.pathname==='/admin.html'||location.pathname==='/account.html'){
    const key=String(url).split('/').pop(),admin=opt?.headers?.Authorization==='Bearer fixture-admin';
    const reply=(data,status=200)=>new Response(JSON.stringify(data),{status});
    const sample=[{id:1,title:'검수 산책',body:'한강의 봄',nickname:'검수회원',category:'trip',created_at:'2026-12-25T00:00:00Z',reports:0},{id:2,title:'검수 식사',body:'따뜻한 국물',nickname:'검수회원',category:'food',created_at:'2026-12-25T01:00:00Z',reports:2}];
    window.opsReads??=[];window.opsReads.push(key);
    if(key==='nagachi_account_is_admin')return reply(admin);
    if(key==='nagachi_community_feed')return reply(sample.map(({reports,...x})=>x));
    if(key==='nagachi_admin_community')return admin?reply(sample):reply({},403);
    if(key==='nagachi_admin_dashboard')return admin?reply({notices:[],interest_counts:[],subscribers:[]}):reply({},403);
    if(key==='nagachi_admin_operations')return admin?reply({courses:[{id:7,title:'검수 코스',activity:'outing',region:'서울',description:'검수용 코스입니다.',duration:'반나절',place_ids:[],status:'published'}],meetups:[{id:8,title:'검수 모임',activity:'outing',intro:'검수용 모임입니다.',course_id:7,stage:'announced',preferred_size:4,meet_at:new Date(Date.now()+86400000).toISOString(),meet_place:'검수 집결지'}],pricing:[]}):reply({},403);
    if(key==='nagachi_admin_party_list')return admin?reply({capacity:4,open:true,applications:[{id:9,status:'pending',requested_at:new Date().toISOString()}]}):reply({},403);
    if(key==='nagachi_admin_owner_summary')return admin?reply({members:3,new_today:1,subscribed_members:2,pending:1,owners:1,pending_groups:[{id:8,title:'검수 모임',pending:1}]}):reply({},403);
    if(key==='nagachi_account_news')return reply({items:[],activities:['outing']});
    if(key==='nagachi_account_party_list')return reply([{meetup_id:8,title:'검수 모임',status:'pending',meet_at:new Date().toISOString()}]);
    if(key==='nagachi_admin_comment_report_queue')return admin?reply([]):reply({},403);
    if(key==='nagachi_support_request_v89')return reply(JSON.parse(opt.body).p_action==='retention'?0:[]);
    return reply([]);
   }
   if(location.search==='?qa=slow'&&url.endsWith('/nagachi_public_popular_places')){
    await new Promise(resolve=>window.finishCounts=resolve);
    return new Response('[]');
   }
   if(location.search==='?qa=events'&&url.endsWith('/nagachi_public_courses')){
    const p=(await (await original('/data/places.json')).json()).find(p=>p.name==='성수노루');
    return new Response(JSON.stringify([{id:77,title:'코스 일정 검수',activity:'hike',description:'검수 전용',region:'서울',duration:'반나절',place_ids:[p.id]}]));
   }
   if(location.search==='?qa=events'&&url.endsWith('/nagachi_public_meetups')){
    return new Response(JSON.stringify([0,1].map(i=>({id:i+1,course_id:77,activity:'hike',title:i?'산행 일정 예시':'지난 일정 예시',intro:'검수 전용',stage:'announced',meet_at:new Date(Date.now()+(i?1:-1)*86400000).toISOString()}))));
   }
   if(location.search==='?qa=events')return new Response('[]');
   if(url.endsWith('/nagachi_public_courses')&&++window.reads===1)return new Response('{}',{status:503});
   if(!url.endsWith('/record_event'))return new Response('[]');
   window.requests.push(JSON.parse(opt.body).payload);
   await new Promise(resolve=>setTimeout(resolve,100));
   return new Response('{}',{status:window.requests.length===1?503:200});
  };
 }`});
 await go('/?qa=69','.n51-hero');
 await until(()=>ev('window.reads===1&&!!document.querySelector(".program-actions button")'));
 await ev('document.querySelector(".n49-program-link").click();document.querySelector(".program-actions button").click()');
 await until(()=>ev('window.reads===2&&document.querySelector(".n54-program-status").textContent.includes("아직 공개된")'));
 await shot('empty-meetups-390');
 await ev('document.querySelector(".program-actions button").click()');
 await until(()=>ev('!!document.querySelector(".n21-popular-action")?.offsetHeight'));
 await ev('document.querySelector(".n21-popular-action").click()');
 await until(()=>ev('!!document.querySelector("dialog[open] [name=age]")'));
 await ev('document.querySelector("dialog[open] [name=age]").click();document.querySelector("[data-n13-next]").click();document.querySelector(".n20-submit-interest").click()');
 assert.equal(await ev('requests.length'),0);
 await ev('document.querySelector("dialog[open] [name=consent]").click();document.querySelector(".n20-submit-interest").click();document.querySelector(".n20-submit-interest").click()');
 await until(()=>ev('requests.length===1&&document.querySelector(".survey-status").dataset.state==="error"'));
 assert.ok(await ev('!document.querySelector(".n18-done")&&document.querySelector("[name=consent]").checked&&!document.querySelector(".n20-submit-interest").disabled'));
 await shot('retry-390');
 await ev('document.querySelector(".n20-submit-interest").click()');
 await until(()=>ev('!!document.querySelector("#survey-done")'));
 assert.ok(await ev('requests.length===4&&requests[0].details.response_id&&requests[0].details.response_id===requests[1].details.response_id&&requests[0].place_id===requests[1].place_id&&!!document.querySelector(".receipt-place").textContent'));
 await ev('Promise.race([Promise.allSettled([...document.querySelectorAll(".n21-popular-photo img")].slice(0,2).map(i=>i.decode())),new Promise(r=>setTimeout(r,2500))])');
 await shot('receipt-390');
 await go('/?qa=events','.n51-hero');
 await until(()=>ev('document.querySelector(".day-open strong")?.textContent==="산행 일정 예시"'));
 await ev('document.querySelector(".day-open").click()');
 await until(()=>ev('!!document.querySelector(".n22-meetup-preview")?.offsetHeight'));
 assert.ok(await ev('document.querySelector(".n22-meetup-preview h3").textContent==="산행 일정 예시"&&!document.querySelector("[data-n25-apply]")'));
 await until(()=>ev('document.querySelector("[data-n50-state]")?.textContent.includes("모집 전")'));
 assert.ok(await ev('document.querySelector(".n22-meetup-bottom small").textContent.includes("한국 시간")&&parseFloat(getComputedStyle(document.querySelector(".n22-meetup-bottom small")).fontSize)>=15'));
 await ev('document.querySelector("#n22-public-meetups").scrollIntoView({behavior:"instant",block:"start"})');
 assert.ok(await ev('document.querySelector(".n22-public-tag").textContent==="일정 공개"&&document.querySelector(".course-info dd").textContent===document.querySelector(".n22-meetup-bottom small").textContent'));
 await ev('document.querySelector(".event-art img").decode()');
 assert.ok(await ev('document.querySelector(".event-art").textContent.includes("서울")&&document.querySelector("[data-course-jump]").dataset.courseJump==="77"'));
 await shot('scheduled-390');
 await ev('document.querySelector("[data-course-jump]").click()');
 assert.ok(await ev('document.activeElement.closest("[data-course-key]")?.dataset.courseKey==="77"'));
 await go('/?qa=slow','.n51-hero');
 await until(()=>ev('!!window.finishCounts&&!!document.querySelector(".n21-place-card")'));
 assert.ok(await ev('document.querySelector(".n21-popular-content h3 a").href===document.querySelector(".n21-popular-photo").href'));
 await ev('document.querySelector(".n21-popular-content h3 a").focus();window.finishCounts()');
 await delay(200);
 assert.ok(await ev('document.activeElement.matches(".n21-popular-content h3 a")'));
 // V95 operations and community proof: isolated in-browser reads, fixture-only data.
 await go('/community.html','#n95-board-search');
 await until(()=>ev('document.querySelectorAll(".n46-row").length===2'));
 await ev('document.querySelector("#n95-board-query").value="한강";document.querySelector("#n95-board-search").requestSubmit()');
 assert.equal(await ev('document.querySelectorAll(".n46-row").length'),1);
 assert.ok(await ev('document.querySelector(".n46-row").textContent.includes("검수 산책")'));
 await ev('document.querySelector("[data-clear-query]").click();document.querySelector("[data-filter=food]").click()');
 assert.ok(await ev('document.querySelectorAll(".n46-row").length===1&&document.querySelector(".n46-row").textContent.includes("검수 식사")'));
 await ev('document.querySelector("[data-filter=all]").click()');
 await shot('v95-community-list-390');
 await go('/community.html?manage=1','#n95-board-search');
 await until(()=>ev('document.querySelectorAll(".n46-row").length===2'));
 assert.ok(await ev('!window.opsReads.includes("nagachi_admin_community")&&!document.querySelector(".n95-manage-banner")'),'anonymous never receives moderation records');
 await ev('sessionStorage.setItem("nagachi.v40.auth",JSON.stringify({token:"fixture-member",expires:Date.now()+3600000}))');
 await go('/community.html?manage=1','#n95-board-search');
 await until(()=>ev('document.querySelectorAll(".n46-row").length===2'));
 assert.ok(await ev('!window.opsReads.includes("nagachi_admin_community")'),'non-admin never requests moderation records');
 await go('/account.html','#n40-account');
 await until(()=>ev('!!document.querySelector(".n95-account-settings")&&document.querySelector("#n45-meetup-news").textContent.includes("승인 대기")'));
 assert.ok(await ev('!document.querySelector(".n95-account-settings").open&&document.querySelector("#n45-meetup-news").getBoundingClientRect().top<document.querySelector(".n95-account-settings").getBoundingClientRect().top'));
 await shot('v95-account-member-390');
 await ev('sessionStorage.setItem("nagachi.v40.auth",JSON.stringify({token:"fixture-admin",expires:Date.now()+3600000}))');
 await go('/admin.html','#n19-admin-panel');
 await until(()=>ev('!document.querySelector("#n19-admin-panel").hidden&&!!document.querySelector("[data-n22-edit-course]")'));
 await ev('document.querySelector("[data-n22-tab=courses]").click()');
 assert.ok(await ev('!document.querySelector("#n95-course-editor").open&&document.querySelector("#n22-course-list").getBoundingClientRect().top<document.querySelector("#n95-course-editor").getBoundingClientRect().top'));
 await shot('v95-admin-courses-390');
 await ev('document.querySelector("[data-n22-edit-course]").click()');
 assert.ok(await ev('document.querySelector("#n95-course-editor").open&&document.querySelector("#n22-course-form").elements.title.value==="검수 코스"'));
 await ev('document.querySelector("[data-n22-tab=meetups]").click();document.querySelector("[data-n25-manage]").click()');
 await until(()=>ev('document.querySelector("#n25-party-panel").textContent.includes("승인 대기")||document.querySelector("#n25-party-panel").textContent.includes("신청 대기")'));
 assert.ok(await ev('!document.querySelector("#n95-meetup-editor").open&&!!document.querySelector("[data-n25-decision=approved]")'));
 await shot('v95-admin-applications-390');
 await ev('document.querySelector("[data-n22-tab=overview]").click()');
 assert.ok(await ev('!document.querySelector("#n19-admin-panel").hidden&&document.querySelector(".n42-actions a").getAttribute("href")==="/community.html?manage=1"'));
 await shot('v95-admin-overview-390');
 await go('/community.html?manage=1','#n95-board-search');
 await until(()=>ev('!!document.querySelector(".n95-manage-banner")&&document.querySelectorAll(".n46-row").length===2'));
 assert.ok(await ev('document.querySelector(".n46-row").textContent.includes("검수 식사")&&window.opsReads.includes("nagachi_admin_community")'));
 await shot('v95-community-admin-390');
 await ev('sessionStorage.removeItem("nagachi.v40.auth")');
 await call('Fetch.disable');ws.removeEventListener('message',intercept);
 assert.deepEqual(errors,[],'uncaught browser JS errors');
 console.log('v51 local browser layout checks passed. Production database requests blocked; mock-only retry and consent flow verified.');
}finally{ws?.close();chrome.kill();await delay(350);await rm(dir,{recursive:true,force:true,maxRetries:3}).catch(()=>{})}

