/* 운영자가 실제로 게시한 코스/모임 준비 소식만 일반 홈에서 보여줍니다.
 * 운영 초안, 예상 수익, 정확한 만남 장소, 실제 참가 정보는 공개하지 않습니다.
 */
import { companionRpc } from './v19-companion-service.js';
import { readLocal, writeLocal } from '../storage.js';
import { escapeHtml, safeUrl, placeUrl } from '../ui.js';
import { ADMIN_ACTIVITY_LABELS, sanitizePublicCourses } from './v22-operations-model.js?v=20261125-v44';
import {externalPlace} from './v43-external-places.js?v=20261125-v44';
import {rememberActivities,accountToken,rememberReturn} from './v40-account-auth.js?v=20261125-v45';
const $=(s,root=document)=>root.querySelector(s);
const activityToInvite={food:'eat',hike:'hike',outing:'outing',travel:'travel'};
function dateText(value){
 if(!value)return '일정 조율 중';
 const d=new Date(value);
 return Number.isNaN(d.getTime())?'일정 조율 중':
   new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',year:'numeric',weekday:'short',hour:'numeric',minute:'2-digit'}).format(d);
}
export function courseCard(course,meeting=null){
 const dated=meeting?.meet_at&&new Date(meeting.meet_at).getTime()>Date.now();
 const when=dated?escapeHtml(dateText(meeting.meet_at))+' (한국 시간)':'공개된 날짜가 없어요.';
 const artwork=activityToInvite[course.activity]||'outing';
 const first=course.places[0];
 const title=escapeHtml(course.title);
 const mealsOnly=course.activity==='hike'&&course.places.every(p=>p.category==='맛집');
 const routeNote=mealsOnly?'<p class="route-note"><strong>산행지 미공개</strong> 식사 장소를 먼저 확인하세요.</p>':'';
 const info='<details class="course-info"><summary>일정 · 비용 · 참여 방법</summary><dl>'+
  '<dt>일정</dt><dd>'+when+'</dd>'+
  (course.activity==='hike'?'<dt>산행</dt><dd>거리와 난이도는 모임 안내에서 확인해 주세요.</dd>':'')+
  '<dt>비용</dt><dd>관심 등록은 무료예요. 식비와 교통비는 별도로 확인해 주세요.</dd>'+
  '<dt>참여 방법</dt><dd>‘참가 모집 중’ 표시가 있는 모임에서 따로 신청해 주세요.</dd></dl></details>';
 const stopUrl=p=>placeUrl(p)+'?activity='+activityToInvite[course.activity];
 const stops=course.places.map((p,i)=>{
  const index='<i>'+(mealsOnly?'식사':String(i+1).padStart(2,'0'))+'</i>';
  if(p.external)return '<span class="partner-stop">'+index+escapeHtml(p.name)+'</span>';
  const src=safeUrl(p.image);
  return '<a href="'+escapeHtml(stopUrl(p))+'">'+index+(src?'<img class="n22-public-photo" loading="lazy" src="'+escapeHtml(src)+'" alt="">':'')+escapeHtml(p.name)+'<b aria-hidden="true">›</b></a>';
 }).join('');
 const links=course.places.filter(p=>p.external).map(p=>'<a class="n43-map-link" href="'+safeUrl(p.map_url)+'" target="_blank" rel="noopener noreferrer"><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.address)+'</small><span>'+escapeHtml(p.provider)+'에서 확인 ↗</span></a>').join('');
 return '<article class="n22-public-card">'+
  (first.external?'<div class="n43-map-cover"><span aria-hidden="true">⌖</span><strong>'+escapeHtml(first.name)+'</strong><small>운영자 등록 · 지도에서 장소 확인</small></div>':'<div class="walk-cover" data-kind="'+artwork+'"><img src="/assets/v76/'+artwork+'.webp" alt="활동 테마 이미지 (실제 코스 사진 아님)">'+
  '<div><span class="n22-public-tag">'+(dated?'일정 공개':'일정 미정')+'</span><strong>'+escapeHtml(ADMIN_ACTIVITY_LABELS[course.activity]||'동행')+'</strong>'+
  '<small>'+escapeHtml([course.region,course.duration].filter(Boolean).join(' · '))+'</small></div></div>')+
  '<div class="n22-public-card-copy">'+
  '<h3>'+title+'</h3><p class="n22-public-desc">'+escapeHtml(course.description)+'</p>'+
  routeNote+(stops?'<div role="group" class="n22-public-route" aria-label="코스에 포함된 장소">'+stops+'</div>':'')+links+(course.places.some(p=>p.source==='geoapify')?'<small class="n44-attribution">Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></small>':'')+
  info+'<div class="n22-public-bottom">'+
  (first.external?'<button type="button" data-n43-course-news="'+escapeHtml(course.activity)+'">이 활동 일정 소식 받기 →</button>':'<button type="button" data-companion-interest="'+escapeHtml(first.id)+'" data-companion-activity="'+escapeHtml(course.activity)+'">장소에 관심 남기기 →</button>')+'</div></div></article>';
}
const interestKey='nagachi.meetup-interest-token';
const validToken=t=>typeof t==='string'&&/^[0-9a-f]{64}$/.test(t);
function storedToken(){const t=readLocal(interestKey,'');return validToken(t)?t:'';}
function ensureToken(){
 const existing=storedToken();if(existing)return existing;
 if(!globalThis.crypto?.getRandomValues)return '';
 const t=[...globalThis.crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');
 return writeLocal(interestKey,t)&&storedToken()===t?t:'';
}
const partyLabels={pending:'승인 대기',approved:'참가 승인',waitlisted:'대기자',cancelled:'운영자 취소'};
function meetupCard(meetup,course){
 const art=activityToInvite[meetup.activity]||'outing';
 const destination=course?'<button type="button" data-course-jump="'+Number(course.id)+'">코스와 장소 보기 ›</button>':
   '<button type="button" data-n22-open-activity="'+art+'">같은 활동의 다른 장소 ›</button>';
 const region=course?[course.region,course.duration].filter(Boolean).join(' · '):'';
 const theme=escapeHtml(ADMIN_ACTIVITY_LABELS[meetup.activity]||'동행');
 return '<article class="n22-meetup-preview event-card">'+
   '<div class="event-art" data-kind="'+art+'"><img loading="lazy" alt="" src="/assets/v76/'+art+'.webp"><div><strong>'+theme+'</strong>'+
   (region?'<span>'+escapeHtml(region)+'</span>':'')+'</div></div>'+
   '<span class="n22-meetup-kicker" data-n50-state>일정 확인 중 · '+escapeHtml(ADMIN_ACTIVITY_LABELS[meetup.activity]||'동행')+'</span>'+
   '<h3>'+escapeHtml(meetup.title)+'</h3><p>'+escapeHtml(meetup.intro)+'</p>'+
   '<div class="n22-meetup-bottom"><small>'+escapeHtml(dateText(meetup.meet_at))+
    (meetup.meet_at?' (한국 시간)':'')+'</small>'+
   destination+'</div>'+
   '<div class="n24-interest"><button type="button" data-n24-interest="'+Number(meetup.id)+'" aria-pressed="false" disabled>관심 확인 중</button>'+
   '<p role="status" data-n24-message></p></div><div class="n24-interest" data-n25-slot="'+Number(meetup.id)+'" hidden></div></article>';
}

// Lower cards use a still until the visitor chooses to play. This keeps the
// main editorial banner and the actual course information visually distinct.
const filmSessions=new WeakMap();
function mountProgramFilms(section){
 const old=filmSessions.get(section)||[];
 for(const stop of old)stop();
 const stops=[];filmSessions.set(section,stops);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 for(const box of section.querySelectorAll('.walk-cover[data-kind],.event-art[data-kind]')){
  const id=box.dataset.kind;if(!['eat','outing','travel','hike'].includes(id))continue;
  const v=document.createElement('video');v.className='program-film';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');
  const button=document.createElement('button');button.type='button';button.className='program-motion';
  let visible=!('IntersectionObserver' in window),wanted=false;
  function label(){button.textContent=v.paused?'▶':'Ⅱ';button.setAttribute('aria-label',v.paused?'활동 테마 영상 재생':'활동 테마 영상 일시정지');button.hidden=motion.matches;}
  function sync(){
   if(!box.isConnected||!visible||document.hidden||motion.matches||!wanted){v.pause();return;}
   if(!v.getAttribute('src'))v.src='/assets/v76/'+id+'.mp4';
   v.play().catch(()=>{wanted=false;label();});
  }
  function stopOnHidden(){if(document.hidden)wanted=false;sync();}
  function changeMotion(){if(motion.matches)wanted=false;sync();label();}
  v.onplaying=()=>{v.classList.add('ready');label();};v.onpause=label;v.onerror=()=>{wanted=false;v.classList.remove('ready');button.hidden=true;};
  button.onclick=()=>{wanted=v.paused;if(wanted){visible=true;sync();}else{v.pause();label();}};
  box.prepend(v);box.append(button);label();
  let observer;
  if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{visible=entries.at(-1).intersectionRatio>=.5;if(!visible)wanted=false;sync();},{threshold:[0,.5]});observer.observe(box);}
  document.addEventListener('visibilitychange',stopOnHidden);motion.addEventListener?.('change',changeMotion);
  stops.push(()=>{observer?.disconnect();document.removeEventListener('visibilitychange',stopOnHidden);motion.removeEventListener?.('change',changeMotion);v.pause();v.remove();button.remove();});
 }
}

export function setupPublicPrograms({home,loadPlaces}){
 const section=$('#n22-public-programs',home);
 if(!section)return;
 const programLink=$('.n49-program-link',home);
 const programStatus=section.querySelector('[data-n54-program-status]');
 const setStatus=(message)=>{if(programStatus){programStatus.textContent=message;programStatus.hidden=!message;}};
 const list=$('#n22-public-course-list',home);
 const meetups=$('#n22-public-meetups',home);
 let mine=new Set(),openIds=new Set(),ready=false,busy=false;
 let partyOpen=new Set(),partyRows=[],partyReady=false,partyBusy=false,subscribed=new Set(),subReady=false;
 async function refreshParty(){
  const token=accountToken();
  const [open,own,subs]=await Promise.all([companionRpc('nagachi_public_party_open'),token?companionRpc('nagachi_account_party_list',{},token):Promise.resolve({ok:true,data:[]}),token?companionRpc('nagachi_account_meetup_news',{},token):Promise.resolve({ok:true,data:[]})]);
  subReady=subs.ok&&Array.isArray(subs.data);subscribed=new Set(subReady?subs.data.map(x=>Number(x.meetup_id)):[]);
  partyReady=open.ok&&Array.isArray(open.data)&&own.ok&&Array.isArray(own.data);
  partyOpen=open.ok&&Array.isArray(open.data)?new Set(open.data.map(x=>Number(x.meetup_id))):new Set();
  if(own.ok&&Array.isArray(own.data))partyRows=own.data.filter(x=>Number.isSafeInteger(Number(x.meetup_id))&&Object.hasOwn(partyLabels,x.status));
  else partyRows=[];
  renderParty();
 }
 function renderParty(){
  for(const slot of meetups.querySelectorAll('[data-n25-slot]')){
   const id=Number(slot.dataset.n25Slot),own=partyRows.find(x=>Number(x.meetup_id)===id);
   slot.hidden=false;
   const label=slot.closest('article')?.querySelector('[data-n50-state]');
   if(label){const isOpen=partyReady&&partyOpen.has(id)&&openIds.has(id);label.textContent=!partyReady?'모집 상태 확인 불가':isOpen?'참가 모집 중':openIds.has(id)?'모임 준비 중 · 모집 전':'관심 접수 종료';label.dataset.open=String(isOpen);}
   slot.innerHTML=(openIds.has(id)||subscribed.has(id)?'<button type="button" data-n45-subscribe="'+id+'" '+(partyBusy||!subReady?'disabled':'')+'>'+(subscribed.has(id)?'모임 알림 해지':'일정 알림 받기')+'</button> ':'')+(own?'<strong>'+escapeHtml(partyLabels[own.status])+'</strong>':partyReady&&partyOpen.has(id)&&openIds.has(id)?'<button type="button" data-n25-apply="'+id+'" '+(partyBusy?'disabled':'')+'>무료 동행 참가 신청</button>':'');
  }
  const panel=meetups.querySelector('[data-n25-own]');
  if(!panel)return;
  panel.hidden=!accountToken();
  panel.innerHTML='<h3>내 동행 신청</h3>'+
   (!partyReady?'<p>신청 상태를 확인하지 못했습니다. 새로고침 후 다시 확인해 주세요.</p>':
    partyRows.length?partyRows.map(x=>'<article class="n22-meetup-preview"><strong>'+escapeHtml(x.title)+'</strong><p>'+escapeHtml(dateText(x.meet_at))+' · '+escapeHtml(partyLabels[x.status])+'</p>'+
     (x.status==='approved'&&x.meet_place?'<p>집결지: '+escapeHtml(x.meet_place)+'</p>':'')+
     '<button type="button" data-n25-withdraw="'+Number(x.meetup_id)+'" '+(partyBusy?'disabled':'')+'>신청 취소·기록 삭제</button></article>').join(''):'<p>등록한 참가 신청이 없습니다.</p>');
 }

 function renderInterest(){
  for(const b of meetups.querySelectorAll('[data-n24-interest]')){
   const id=Number(b.dataset.n24Interest),active=mine.has(id),open=openIds.has(id);
   b.hidden=ready&&!active&&!open;
   b.disabled=busy||!ready||(!active&&!open);
   b.setAttribute('aria-pressed',String(active));
   b.textContent=!ready?'관심 확인 불가':active?'관심 등록됨 · 취소하기':!open?'관심 접수 종료':'관심 남기기';
  }
  const clear=meetups.querySelector('[data-n24-clear]');if(clear)clear.disabled=busy;
 }
 async function loadMine(){
  const token=storedToken();
  if(!token){mine=new Set();ready=true;return;}
  const r=await companionRpc('nagachi_my_meetup_interest',{p_token:token});
  ready=r.ok&&Array.isArray(r.data);
  if(ready)mine=new Set(r.data.map(x=>Number(x.meetup_id)).filter(x=>Number.isSafeInteger(x)&&x>0));
 }
 let loading=false;
 function showNext(failed,title){
  if(!programStatus)return;
  programStatus.hidden=false;
  programStatus.innerHTML=failed
   ? '<strong>'+title+'</strong><span>다시 시도하거나 추천 장소를 먼저 둘러보세요.</span>'
   : '<strong>'+title+'</strong><span>함께 가고 싶은 곳에 관심을 남겨주세요. 나가치가 코스를 짤 때 참고할게요.</span>';
  const actions=document.createElement('span');
  actions.className='program-actions';
  const action=(text,fn)=>{
   const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;actions.append(b);
  };
  if(failed)action('다시 시도',refresh);
  action('추천 장소 보기',()=>{const tab=home.querySelector('.n51-recommend');tab.click();tab.focus({preventScroll:true});});
  programStatus.append(actions);
 }
 async function refresh(){
  if(loading)return;
  loading=true;
  setStatus('모임 일정을 확인하고 있어요.');
  try{await load();}
  catch{section.hidden=false;if(programLink)programLink.hidden=false;showNext(true,'모임 소식을 불러오지 못했어요');}
  finally{loading=false;}
 }
 async function load(){
  const [courseRes,meetRes,externalRes]=await Promise.all([
   companionRpc('nagachi_public_courses'),companionRpc('nagachi_public_meetups'),companionRpc('nagachi_public_external_places_v44')
  ]);
  const courses=courseRes.ok&&Array.isArray(courseRes.data)?courseRes.data:[];
  const events=meetRes.ok&&Array.isArray(meetRes.data)?meetRes.data:[];
  let shownCourses=[];
  if(courses.length){
   let catalog=[];try{catalog=await loadPlaces();}catch{}
   const external=externalRes.ok&&Array.isArray(externalRes.data)?externalRes.data.map(externalPlace).filter(Boolean):[];
   shownCourses=sanitizePublicCourses(courses,[...(Array.isArray(catalog)?catalog:[]),...external]);
  }
  const shownEvents=events.filter(m=>m&&Number.isSafeInteger(Number(m.id))&&
     ['food','hike','outing','travel'].includes(m.activity)&&
     m.stage==='announced'&&typeof m.title==='string'&&typeof m.intro==='string');
  openIds=new Set(shownEvents.filter(m=>!m.meet_at||new Date(m.meet_at).getTime()>Date.now()).map(m=>Number(m.id)));
  // The next dated meeting precedes undated proposals and past events.
  const group=m=>!openIds.has(Number(m.id))?2:m.meet_at?0:1;
  shownEvents.sort((a,b)=>group(a)-group(b)||(group(a)===0?Date.parse(a.meet_at)-Date.parse(b.meet_at):0));
  if(programLink)programLink.hidden=false;
  const listingsReady=courseRes.ok&&Array.isArray(courseRes.data)&&meetRes.ok&&Array.isArray(meetRes.data);
  const preview=programLink?.querySelector('[data-program-preview]');
  programLink?.classList.toggle('has-news',!!(openIds.size||shownCourses.length));
  if(preview){
   const event=shownEvents.find(m=>openIds.has(Number(m.id)));
   if(event||shownCourses.length)home.dispatchEvent(new CustomEvent('public-feature',{detail:{item:event||shownCourses[0],scheduled:!!event}}));
   preview.textContent=event?'일정 · '+event.title:shownCourses.length?'기획 중 · '+shownCourses[0].title:
     !listingsReady?'소식 확인하기':shownEvents.length?'지난 모임 보기':'다음 모임 준비 중';
  }
  setStatus('');
  if(!listingsReady||(!shownEvents.length&&!shownCourses.length)){
   showNext(!listingsReady,!listingsReady?'모임 소식을 불러오지 못했어요':'아직 공개된 모임이 없어요');
  }
  list.innerHTML=shownCourses.length?shownCourses.map(course=>courseCard(course,shownEvents.find(m=>Number(m.course_id)===Number(course.id)&&m.activity===course.activity&&new Date(m.meet_at).getTime()>Date.now()))).join(''):'';
  list.querySelectorAll('.n22-public-card').forEach((card,i)=>{
   card.dataset.courseKey=String(Number(shownCourses[i].id));
   card.querySelector('h3').tabIndex=-1;
  });
  const courseLabel=section.querySelector('[data-n50-course-label]');if(courseLabel)courseLabel.hidden=!shownCourses.length;
  section.querySelector('.n22-public-heading')?.after(meetups);
  meetups.innerHTML=shownEvents.length?
   '<div class="n22-meetup-header"><h3>나가치 모임 일정</h3>'+
   '<p>‘참가 모집 중’인 모임만 신청할 수 있어요.</p></div>'+
   '<div class="n22-meetup-grid">'+shownEvents.slice(0,6).map(m=>meetupCard(m,shownCourses.find(c=>Number(c.id)>0&&Number(c.id)===Number(m.course_id)&&c.activity===m.activity))).join('')+'</div>':'';
  if(shownEvents.length||storedToken())meetups.insertAdjacentHTML('beforeend','<div class="n24-interest-privacy"><small>관심은 이 기기에 연결됩니다. 아직 실제 참가 예약은 아닙니다. <a href="/privacy.html">데이터 안내</a></small> <button type="button" data-n24-clear>이 기기의 모든 모임 관심 취소</button><p role="status" data-n24-clear-message></p></div>');
  meetups.insertAdjacentHTML('beforeend','<div class="n24-interest" data-n25-own hidden></div><p role="status" data-n25-message></p>');
  section.hidden=false;
  mountProgramFilms(section);
  const anchor=document.getElementById(location.hash.slice(1));
  if(anchor && section.contains(anchor) && anchor.offsetHeight)anchor.scrollIntoView({block:'start',behavior:'instant'});
  if(!shownEvents.length&&!storedToken()&&!accountToken())return;
  await Promise.all([loadMine(),refreshParty()]);renderInterest();
 }
 home.addEventListener('click',async e=>{
  const sub=e.target.closest('[data-n45-subscribe]');if(sub&&meetups.contains(sub)){const id=Number(sub.dataset.n45Subscribe),token=accountToken();if(!token){rememberReturn('/#n22-public-programs');location.href='/account.html';return;}if(partyBusy||!subReady)return;const enabled=!subscribed.has(id);if(!confirm(enabled?'이 모임의 일정·모집 소식을 계정에 90일간 저장하고 앱에서 확인하시겠습니까?':'이 모임 알림을 해지할까요?'))return;partyBusy=true;renderParty();const r=await companionRpc('nagachi_account_meetup_subscribe',{p_meetup_id:id,p_enabled:enabled},token);partyBusy=false;await refreshParty();meetups.querySelector('[data-n25-message]').textContent=r.ok&&r.data===true?(enabled?'이 모임 알림을 신청했습니다. 내 계정에서 확인하세요.':'알림을 해지했습니다.'):'알림 설정을 저장하지 못했습니다.';return;}
  const news=e.target.closest('[data-n43-course-news]');if(news){rememberActivities([news.dataset.n43CourseNews]);location.href='/account.html';return;}
  const apply=e.target.closest('[data-n25-apply]'),withdraw=e.target.closest('[data-n25-withdraw]');
  if(apply||withdraw){
   if(partyBusy||!partyReady||!meetups.contains(apply||withdraw))return;
   const id=Number(apply?apply.dataset.n25Apply:withdraw.dataset.n25Withdraw);
   if(apply&&(!partyOpen.has(id)||partyRows.some(x=>Number(x.meetup_id)===id)))return;
   if(withdraw&&!partyRows.some(x=>Number(x.meetup_id)===id))return;
   const token=accountToken();if(!token){rememberReturn('/#n22-public-programs');location.href='/account.html';return;}
   if(apply&&!confirm('만 19세 이상이며 무료 시범 동행에 참가 신청하시겠습니까? 계정 ID, 모임 ID, 신청·변경 시각과 상태를 저장합니다. 승인 전에는 참가가 확정되지 않습니다. 일정 30일 이후 운영자가 기록을 정리하며, 로그인한 계정에서 신청 취소·삭제할 수 있습니다. 식비 등 현장 비용은 각자 부담합니다. 개인정보·안전 안내를 확인하고 동의할 때만 신청해 주세요.'))return;
   if(withdraw&&!confirm('신청을 취소하고 서버의 해당 신청 기록을 삭제할까요?'))return;
   const msg=meetups.querySelector('[data-n25-message]');
   partyBusy=true;renderParty();msg.textContent='서버 확인 중…';
   const result=await companionRpc(apply?'nagachi_account_party_apply':'nagachi_account_party_withdraw',{p_meetup_id:id},token);
   partyBusy=false;await refreshParty();
   msg.textContent=result.ok&&result.data===true?(apply?'신청을 접수했습니다. 운영자 승인 여부는 내 동행 신청에서 확인하세요.':'신청을 취소하고 기록을 삭제했습니다.'):'처리 여부를 확인하지 못했습니다. 내 동행 신청을 확인하고 다시 시도해 주세요.';
   return;
  }
  const interest=e.target.closest('[data-n24-interest]');
  const clear=e.target.closest('[data-n24-clear]');
  if(interest||clear){
   if(busy||!meetups.contains(interest||clear))return;
   const id=interest?Number(interest.dataset.n24Interest):0;
   const msg=interest?interest.parentElement.querySelector('[data-n24-message]'):meetups.querySelector('[data-n24-clear-message]');
   if(interest&&(!ready||(!mine.has(id)&&!openIds.has(id))))return;
   const add=interest&&!mine.has(id);
   if(add&&!confirm('이 모임에 대한 관심 의사와 무작위 기기 비밀값의 해시를 서버에 기록하고 90일간 집계하는 데 동의하시나요? 만료 기록은 운영자가 정리합니다. 참가 신청·확정이나 결제가 아닙니다. 언제든 이 기기에서 취소할 수 있습니다.'))return;
   if(clear&&!confirm('이 기기에 등록한 모든 모임 관심을 취소할까요?'))return;
   const token=add?ensureToken():storedToken();
   if(!token){msg.textContent=add?'이 기기에서 안전한 저장 공간을 사용할 수 없습니다.':'취소할 기기 관심 기록이 없습니다.';return;}
   busy=true;renderInterest();msg.textContent='서버 확인 중…';
   const r=clear?await companionRpc('nagachi_clear_meetup_interest',{p_token:token}):await companionRpc('nagachi_set_meetup_interest',{p_meetup_id:id,p_token:token,p_interested:!!add});
   if(r.ok&&r.data===true){
    if(clear)mine.clear();else if(add)mine.add(id);else mine.delete(id);
    msg.textContent=clear?'모든 모임 관심을 취소했습니다.':add?'관심 의사를 저장했어요. 참가 확정은 아닙니다.':'관심 의사를 취소했습니다.';
    if(clear)ready=true;
   }else{msg.textContent='저장 또는 취소 여부를 확인하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';await loadMine();}
   busy=false;renderInterest();return;
  }
  const jump=e.target.closest('[data-course-jump]');
  if(jump&&meetups.contains(jump)){
   const card=[...list.querySelectorAll('[data-course-key]')].find(c=>c.dataset.courseKey===jump.dataset.courseJump);
   if(card){
    card.querySelector('h3').focus({preventScroll:true});
    card.scrollIntoView({block:'start',behavior:'instant'});
   }
   return;
  }
  const button=e.target.closest('[data-n22-open-activity]');
  if(!button)return;
  home.querySelector('[data-v16-invite="'+button.dataset.n22OpenActivity+'"]')?.click();
 });
 document.addEventListener('nagachi:interest-saved',()=>{ /* public listing does not expose individual responses */ });
 refresh();
}
