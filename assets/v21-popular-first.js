/* 나가치 홈 인기 동행 먼저: 실제 동의 기반 관심만 공개하며 데이터 없으면 취향 탐색 제공.
   실제 참가 확정자/운영 중인 모임/좋아요 수를 가장하거나 만들지 않습니다. */
import { escapeHtml, safeUrl, placeUrl, icon, visitFactsMarkup, quickVisitFacts } from '../ui.js';
import { savedIds } from '../storage.js';
import { togetherPlaceMatches, orderCandidates } from './v16-together-model.js?v=65';
import { fetchPublicInterestCounts, fetchPopularCompanionPlaces } from './v19-companion-service.js';
import { POPULAR_ACTIVITIES, normalizePopularPlaces, rankPopularActivities,choosePopularView } from './v21-popular-model.js';
const $=(s,root=document)=>root.querySelector(s);
const labelFor=id=>POPULAR_ACTIVITIES.find(a=>a.id===id);
const bottomLine='<p class="n21-real-note">최근 90일 동의·저장된 관심 기준 · 실제 참가 인원 아님</p>';
const categoryLabel={food:'맛집',outing:'나들이',travel:'여행',hike:'산행'};

function placeCard(entry,index=0){
 const p=entry.place,ranked=Number.isSafeInteger(entry.interestedCount)&&entry.interestedCount>=5;
 const image=safeUrl(p.image)||'/assets/garden.svg',title=escapeHtml(p.name);
 const district=String(p.address||'').split(/\s+/).slice(1,3).find(x=>/^[가-힣]{1,6}[구군시]$/.test(x));
 const location=[p.region,district].filter(Boolean).join(' ');
 const saved=savedIds().includes(p.id);
 const meta=escapeHtml(location)+' · '+escapeHtml(categoryLabel[entry.activity.id]||p.category);
 return '<article class="n21-popular-card n21-place-card">'+
  '<div class="n30-card-media"><a class="n21-popular-photo" href="'+placeUrl(p)+'?activity='+encodeURIComponent(entry.activity.invite)+'" aria-label="'+title+' 장소 자세히 보기">'+
  '<img src="'+image+'" alt="'+title+' 장소 사진" loading="lazy" width="480" height="340"></a>'+
  '<span class="n30-rank '+(ranked?'is-ranked':'')+'">'+(ranked?'인기 '+(index+1)+'위':'동행 추천')+'</span>'+
  '<button type="button" class="save-icon n12-save n30-save '+(saved?'is-saved':'')+'" data-save="'+escapeHtml(p.id)+'" aria-label="'+title+' 저장하기" aria-pressed="'+saved+'">'+icon('heart')+'</button></div>'+
  '<div class="n21-popular-content"><h3><a href="'+placeUrl(p)+'?activity='+encodeURIComponent(entry.activity.invite)+'">'+title+'</a></h3>'+
  '<div class="n30-meta"><span class="n21-popular-type">'+icon('pin')+meta+'</span>'+
  (ranked?'<span class="n30-count">'+icon('people')+entry.interestedCount+'건 관심</span>':'')+'</div>'+
  visitFactsMarkup(p,2)+
  '<button type="button" aria-label="'+title+' 관심 남기기" data-companion-interest="'+escapeHtml(p.id)+'" data-companion-activity="'+entry.activity.id+'" class="n21-popular-action">같이 가고 싶어요</button></div></article>';
}
function activityCard(item){
 return '<article class="n21-popular-card n21-activity-card">'+
    
    '<div class="n21-popular-content"><span class="n21-popular-type">'+escapeHtml(item.tag)+'</span>'+
    '<h3>'+escapeHtml(item.name)+'</h3><span class="n21-popular-count">♥ 관심 표현 '+item.interestedCount+'건</span>'+
    '<button type="button" data-n21-activity="'+item.id+'" class="n21-popular-action">'+
    '함께 갈 곳 보기 <span aria-hidden="true">→</span></button></div></article>';
}
// Reviewed suggestions apply only to unranked cards from the filtered catalogue.
const featuredIdeas={
 food:['tour-2895179','성수 라멘 한 그릇'],
 outing:['tour-749216','나무 그늘 따라 산책'],
 travel:['tour-2723542','애월 바닷길 걷기'],
 hike:['tour-126482','불암산 함께 오르기']
};
function discovery(catalog){
 const candidates=[];
 for(const activity of ['food','outing','travel','hike']){
   const item=labelFor(activity);
   const [preferred,idea]=featuredIdeas[activity];
   const ordered=orderCandidates(catalog,item.invite);
   const eligible=ordered.filter(p=>p&&!p.isDemo&&p.id&&p.name&&safeUrl(p.image)&&!candidates.some(x=>x.place.id===p.id||x.place.image===p.image)&&togetherPlaceMatches(p,{interest:item.invite}));
   const place=eligible.find(p=>p.id===preferred&&quickVisitFacts(p).length>=2)||eligible.find(p=>quickVisitFacts(p).length>=2)||eligible.find(p=>p.id===preferred)||eligible[0];
   if(place)candidates.push({place,activity:item,idea:place.id===preferred?idea:''});
 }
 return candidates.length?'<div class="n21-popular-rail n29-candidate-rail">'+candidates.map(placeCard).join('')+'</div>':'<p class="n29-empty-note">해당 지역의 동행 후보를 찾지 못했어요. 다른 지역을 선택해 주세요.</p>';
}
export function setupPopularFirst({home,loadPlaces,scrollToInvites}){
 if(!home||home.dataset.n21Popular)return;
 home.dataset.n21Popular='ready';
 const target=$('#n21-popular',home);
 const heading=$('#n21-popular-heading',target);
 const sub=$('#n21-popular-sub',target);
 const content=$('#n21-popular-content',target);
 const find=$('[data-n21-find]',target);
 const regionSelect=$('#n29-region',home);
 const all=$('[data-n30-all]',target),heroLabel=$('[data-n30-hero-label]',home);
 function setExpanded(value){target.classList.toggle('n30-expanded',value);if(!all)return;all.setAttribute('aria-expanded',String(value));all.textContent=value?'접기':'전체보기';}
 all?.addEventListener('click',()=>setExpanded(all.getAttribute('aria-expanded')!=='true'));
 let serial=0;
 async function refresh(){
  const request=++serial;
  // 빠른 로컬 장소 자료와 Supabase 공개 집계만 사용; 로그인/연락처 요구 없음.
  const counts=Promise.allSettled([fetchPopularCompanionPlaces(),fetchPublicInterestCounts()]);
  const region=regionSelect?.value||'';
  let catalog;
  try{catalog=await loadPlaces();}catch{catalog=null;}
  if(request!==serial||!target.isConnected)return;
  if(!Array.isArray(catalog)||!catalog.length){
   heading.textContent='추천 장소';sub.textContent='장소 정보를 불러오지 못했어요.';
   content.innerHTML='<button type="button" class="n21-popular-action" data-reload-places>장소 다시 불러오기</button>';
   all.hidden=true;
   return;
  }
  const regionalCatalog=catalog.filter(p=>!region||p.region===region);
  // Show the local list promptly. Never replace a card while someone is using it.
  let interacted=false;
  const protect=()=>{interacted=true;};
  const events=['pointerdown','focusin','keydown'];
  events.forEach(name=>target.addEventListener(name,protect));
  if(!content.querySelector('.n21-place-card')||target.dataset.region!==region){
   target.dataset.region=region;
   render('discovery',[],[]);
  }
  const [popularResult,activityResult]=await counts;
  events.forEach(name=>target.removeEventListener(name,protect));
  if(request!==serial||!target.isConnected||interacted||target.contains(document.activeElement))return;
  const pop=popularResult.status==='fulfilled'?popularResult.value:{ok:false};
  const acts=activityResult.status==='fulfilled'?activityResult.value:{ok:false};
  const places=pop.ok?normalizePopularPlaces(pop.items,regionalCatalog):[];
  const activities=acts.ok&&!region?rankPopularActivities(acts.counts):[];
  const view=choosePopularView({places,activities});
  if(view!=='discovery'||target.dataset.view!==view)render(view,places,activities);
  function render(view,places,activities){
  target.dataset.view=view;
  setExpanded(false);
  if(heroLabel){heroLabel.title=view==='discovery'?'추천 동행 보기':'인기 동행 보기';heroLabel.textContent=view==='discovery'?'추천 장소':view==='places'?'인기 장소':'인기 활동';}
  if(view==='places'){
    heading.textContent=(region?region+' · ':'')+'지금 인기 있는 동행';
    sub.textContent='지금 가장 많은 관심을 받고 있는 동행을 만나보세요.';
    content.innerHTML='<div class="n21-popular-rail">'+places.map(placeCard).join('')+'</div>'+bottomLine;
  }else if(view==='activities'){
    heading.textContent='지금 인기 있는 활동';
    sub.textContent='많은 분이 함께하고 싶다고 고른 활동부터 만나보세요.';
    content.innerHTML='<div class="n21-popular-rail">'+activities.map(activityCard).join('')+'</div>'+bottomLine;
  }else{
    heading.textContent=(region?region+' · ':'')+'나가치 추천 동행';
    sub.textContent=region?region+' 추천 장소':'함께 가기 좋은 곳';
    content.innerHTML=discovery(regionalCatalog)+'<div class="host-guide"><p>추천 장소는 아직 모집 중인 모임이 아니에요. 관심을 남겨보세요.</p><a href="#n22-public-programs" data-host-list>나가치 주최 모임 보기 <span aria-hidden="true">›</span></a></div>';
  }
  if(all)all.hidden=content.querySelectorAll('.n21-popular-card').length<3;
  find.textContent='다른 장소 더 찾아보기 →';
  }
 }
 target.addEventListener('click',event=>{
  if(event.target.closest('[data-host-list]')&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
    const tab=home.querySelector('.n52-shortcuts .n49-program-link');
    if(tab){
      event.preventDefault();
      tab.click();
      tab.focus({preventScroll:true});
      tab.parentElement.scrollIntoView({block:'start',behavior:'instant'});
    }
    return;
  }
  if(event.target.closest('[data-reload-places]')){refresh();return;}
  const activity=event.target.closest('[data-n21-activity]');
  if(activity){
    const item=labelFor(activity.dataset.n21Activity);
    if(!item)return;
    const button=home.querySelector('[data-v16-invite="'+item.invite+'"]');
    if(button){
      button.click(); // 기존 636개 장소 추천 로직을 그대로 사용
      return;
    }
    scrollToInvites();
  }
  if(event.target.closest('[data-n21-find]'))scrollToInvites();
 });
 regionSelect?.addEventListener('change',refresh);
 document.addEventListener('nagachi:interest-saved',refresh);
 refresh();
}

