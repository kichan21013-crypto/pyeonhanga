/* 나가치 v16 실제 장소를 통해 "같이 가고 싶다"는 의향을 구체화하는 화면. */
import { savedIds } from '../storage.js';
import { escapeHtml, safeUrl, placeUrl, icon, visitFactsMarkup } from '../ui.js';
import { trackRhythm } from '../analytics.js';
import { TOGETHER_INVITES, invitationById, TOGETHER_REGIONS, MEAL_TAGS,
  cleanTogetherRegion, cleanMealTag, togetherPlaceMatches, orderCandidates } from './v16-together-model.js?v=65';
const $=(sel,root=document)=>root.querySelector(sel);
const $$=(sel,root=document)=>[...root.querySelectorAll(sel)];

function venueCard(place,interest){
  const name=escapeHtml(place.name);
  const photo=safeUrl(place.image)||'/assets/garden.svg';
  const link=placeUrl(place)+'?activity='+encodeURIComponent(interest);
  const saved=savedIds().includes(place.id);
  const area=(place.address||'').split(/\s+/).slice(1,3).find(x=>/[구군시]$/.test(x));
  const location=area?.startsWith(place.region)?area:[place.region,area].filter(Boolean).join(' ');
  return '<article class="n16-venue-card n18-venue-card">' +
    '<div class="n18-venue-visual">' +
    '<a href="'+link+'" class="n16-venue-photo" aria-label="'+name+' 장소 상세 보기">' +
    '<img loading="lazy" src="'+photo+'" alt="'+name+' 장소 사진" width="640" height="450"></a>' +
    '<button type="button" class="save-icon n12-save venue-save '+(saved?'is-saved':'')+'" data-save="'+escapeHtml(place.id)+'" aria-label="'+name+' 저장하기" aria-pressed="'+saved+'">'+icon('heart')+'</button></div>' +
    '<div class="n16-venue-info">' +
    '<span class="n16-venue-category">'+escapeHtml(location)+' · '+escapeHtml(({eat:'맛집',outing:'나들이',travel:'여행',hike:'산행'})[interest]||place.category)+'</span>' +
    '<h3><a href="'+link+'" aria-label="'+name+' 장소 정보 보기">'+name+' <span aria-hidden="true">›</span></a></h3>' +
    visitFactsMarkup(place,2)+
    '<button type="button" class="n16-venue-together" data-companion-interest="'+escapeHtml(place.id)+
    '" data-companion-activity="'+interest+'" aria-label="관심 남기기 · '+name+' · 여기, 같이 가보고 싶어요">같이 가고 싶어요 <span aria-hidden="true">→</span></button>' +
    '</div></article>';
}
export function setupTogetherJourney({home,loadPlaces}){
  const invites=$('#n16-invites',home);
  const section=$('#n16-journey',home);
  if(!invites||!section)return;
  const region=$('#n16-region',section);
  const menu=$('#n16-meals',section);
  const grid=$('#n16-venues',section);
  const count=$('#n16-count',section);
  const more=$('#n16-more',section);
  const heading=$('#n16-journey-heading',section);
  const subtitle=$('#n16-journey-subtitle',section);
  const art=$('.n57-journey-art',section);
  const status=$('#n16-journey-status',section);

  // Reuse the existing licensed v76 theme clips; only play the visible category.
  const banner=art?.parentElement;
  let film=null,scene='',visible=false,paused=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const net=navigator.connection;
  const control=document.createElement('button');
  control.type='button';control.className='journey-motion';control.hidden=true;
  banner?.append(control);
  function label(playing){
    control.textContent=playing?'Ⅱ':'▶';
    control.setAttribute('aria-label',playing?'테마 영상 일시정지':'테마 영상 재생');
  }
  function clearFilm(){
    if(film){const old=film;film=null;old.pause();old.removeAttribute('src');old.load();old.remove();}
    control.hidden=true;
  }
  function syncFilm(){
    if(!scene||motion.matches||net?.saveData||section.hidden){clearFilm();return;}
    if(!visible||document.hidden||paused){film?.pause();return;}
    if(!film){
      const v=document.createElement('video');film=v;
      v.className='journey-film';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;
      v.setAttribute('aria-hidden','true');v.preload='none';
      v.onplaying=()=>{if(film===v){v.classList.add('ready');control.hidden=false;label(true);}};
      v.onpause=()=>{if(film===v)label(false);};
      v.onerror=()=>{if(film===v)clearFilm();};
      v.src='/assets/v76/'+scene+'.mp4';banner.prepend(v);
    }
    const v=film;
    v.play().catch(e=>{if(film!==v||e.name==='AbortError')return;if(e.name==='NotAllowedError'){paused=true;control.hidden=false;label(false);}else clearFilm();});
  }
  control.onclick=()=>{paused=!!film&&!film.paused;if(paused){film.pause();label(false);}else syncFilm();};
  if(banner&&'IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries.at(-1).intersectionRatio>=.25;syncFilm();},{threshold:[0,.25]}).observe(banner);
  motion.addEventListener?.('change',syncFilm);net?.addEventListener?.('change',syncFilm);
  document.addEventListener('visibilitychange',syncFilm);
  home.addEventListener('reset-journey',()=>{scene='';clearFilm();});
  function themeFilm(id){
    if(scene!==id){clearFilm();scene=id;paused=false;}
    syncFilm();
  }

  const state={interest:null,region:'',mealTag:'',visible:6,requestId:0};
  const sync=()=>{
    $$('[data-v16-invite]',invites).forEach(button=>
      button.setAttribute('aria-pressed',String(button.dataset.v16Invite===state.interest)));
    region.value=state.region;
    menu.hidden=state.interest!=='eat';
    $$('[data-v16-meal]',menu).forEach(button=>
      button.setAttribute('aria-pressed',String(button.dataset.v16Meal===state.mealTag)));
    const item=invitationById(state.interest);
    const themes={
      eat:['함께 먹는 한 끼','먹고 싶은 메뉴를 골라보세요.'],
      outing:['산책과 커피 한 잔','가볍게 걸을 곳이나 카페를 찾아보세요.'],
      travel:['함께 떠나는 여행','마음에 드는 여행지를 골라보세요.'],
      hike:['같이 걷는 산길','함께 오르고 싶은 산이나 숲길을 찾아보세요.']
    };
    const theme=themes[item?.id];
    heading.textContent=theme?.[0]||'어디로 함께 갈까요?';
    if(art){
      const scene=item?.id||'guide';
      art.src=item?'/assets/v76/'+scene+'.webp':'/assets/v59/scene-guide.webp';
      themeFilm(item?.id||'');
      art.parentElement.dataset.scene=scene;
    }
    subtitle.textContent=theme?.[1]||'';
  };
  const render=async({scroll=false}={})=>{
    const requestId=++state.requestId;
    sync();
    grid.setAttribute('aria-busy','true');
    grid.innerHTML='<div class="n16-loading" aria-hidden="true"></div><div class="n16-loading" aria-hidden="true"></div>';
    count.textContent='장소를 찾는 중';
    more.hidden=true;
    try{
      const catalog=await loadPlaces();
      if(requestId!==state.requestId)return;
      const matches=orderCandidates(catalog.filter(place=>togetherPlaceMatches(place,state)),state.interest);
      if(state.interest==='travel'&&!state.region){
        const buckets=new Map();
        for(const p of matches){
          if(!buckets.has(p.region))buckets.set(p.region,[]);
          buckets.get(p.region).push(p);
        }
        let i=0;
        while(i<matches.length)for(const bucket of buckets.values())if(bucket.length)matches[i++]=bucket.shift();
      }
      count.textContent=matches.length+'곳';
      grid.innerHTML=matches.length
        ? matches.slice(0,state.visible).map(place=>venueCard(place,state.interest)).join('')
        : '<div class="n16-empty"><strong>확인된 장소가 없어요</strong>' +
          '<p>선택한 지역·활동에 맞는 장소가 아직 부족합니다. 다른 지역이나 메뉴를 선택해 주세요.</p></div>';
      more.hidden=matches.length<=state.visible;
      more.textContent='다른 장소 더 보기 ('+Math.min(state.visible,matches.length)+' / '+matches.length+')';
      grid.removeAttribute('aria-busy');
      status.textContent=matches.length+'곳의 실제 장소를 찾았습니다. 동행 모집 확정 정보는 아닙니다.';
    }catch{
      if(requestId!==state.requestId)return;
      grid.removeAttribute('aria-busy');
      grid.innerHTML='<div class="n16-empty"><strong>장소를 불러오지 못했어요</strong>' +
        '<p>네트워크 상태를 확인한 후 다시 시도해 주세요.</p>' +
        '<button type="button" data-v16-retry>다시 시도</button></div>';
      count.textContent='불러오기 실패';
      status.textContent='장소 데이터 연결 실패';
    }
    if(scroll)invites.closest('.n29-discover').scrollIntoView({behavior:'instant',block:'start'});
  };
  invites.addEventListener('click',event=>{
    const button=event.target.closest('[data-v16-invite]');
    if(!button)return;
    const item=invitationById(button.dataset.v16Invite);
    if(!item)return;
    state.interest=item.id;
    state.visible=6;
    state.mealTag='';
    const discover=invites.closest('.n29-discover');
    const previousTop=discover.getBoundingClientRect().top;
    section.hidden=false;
    home.classList.add('activity-open');
    if(previousTop<72)discover.scrollIntoView({block:'start',behavior:'instant'});
    invites.closest('.n29-discover')?.after(section);
    trackRhythm('activity_selected',{activities:[item.activity],desires:[item.desire]});
    // 결과가 느린 네트워크에서도 먼저 선택 영역을 보여줍니다.
    render();
    // Keep the activity row still across rapid taps. Only move if results are below the fold.
    if(section.getBoundingClientRect().top>window.innerHeight-140){
      invites.closest('.n29-discover').scrollIntoView({behavior:'instant',block:'start'});
    }
  });
  home.addEventListener('reset-journey',()=>{
    state.requestId++;
    state.interest=null;
    state.mealTag='';
    section.hidden=true;
    home.classList.remove('activity-open');
    grid.replaceChildren();
    grid.removeAttribute('aria-busy');
    $$('[data-v16-invite]',invites).forEach(button=>button.setAttribute('aria-pressed','false'));
  });
  region.addEventListener('change',event=>{
    state.region=cleanTogetherRegion(event.target.value);
    state.visible=6;
    if(state.interest)render();
  });
  menu.addEventListener('click',event=>{
    const button=event.target.closest('[data-v16-meal]');
    if(!button)return;
    state.mealTag=cleanMealTag(button.dataset.v16Meal);
    state.visible=6;
    render();
  });
  section.addEventListener('click',event=>{
    if(event.target.closest('[data-v16-retry]'))render();
    if(event.target.closest('#n16-more')){state.visible+=6;render();}
  });
  const requested=new URLSearchParams(location.search).get('together');
  if(invitationById(requested)){
    state.interest=requested;
    const discover=invites.closest('.n29-discover');
    const previousTop=discover.getBoundingClientRect().top;
    section.hidden=false;
    home.classList.add('activity-open');
    if(previousTop<72)discover.scrollIntoView({block:'start',behavior:'instant'});
    invites.closest('.n29-discover')?.after(section);
    render({scroll:true});
  }
}

