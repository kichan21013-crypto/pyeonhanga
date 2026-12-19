// Public programme data is already filtered in setupPublicPrograms. Suggestions never imply bookings.
const ideas=[
 ['travel','바다로 가는\n기차 나들이','여행지 둘러보기'],
 ['outing','강변 산책과\n커피 한 잔','산책할 곳 찾기'],
 ['hike','나란히 걷는\n초록 산길','산행지 둘러보기'],
 ['eat','따뜻한 한 끼\n함께해요','맛집 둘러보기'],
 ['brand','가고 싶은 곳,\n함께할 사람.','나가치 모임 보기']
];
export function setupFeature(home){
 const hero=home.querySelector('.n51-hero');
 const box=document.createElement('div');
 box.className='day-cover';
 box.innerHTML='<img class="day-scene" alt=""><a class="day-open"><span></span><strong></strong><b></b></a><div class="day-controls"><button type="button" aria-label="이전 제안">‹</button><output aria-live="polite"></output><button type="button" aria-label="다음 제안">›</button></div>';
 hero.append(box);
 hero.after(box.querySelector('.day-controls'));
 const image=box.querySelector('img'),link=box.querySelector('a');
 const slides=ideas.map(([id,title,action])=>({id,title,action,label:id==='brand'?'나가치가 준비하는 소모임':'나가치 소모임 제안'}));
 image.addEventListener('error',()=>{
  if(image.getAttribute('src')==='/assets/v72/coast.webp')image.src='/assets/v67/travel.webp';
  if(image.getAttribute('src')==='/assets/v70/ridge.webp')image.src='/assets/v67/hike.webp';
 });
 let index=0,interacted=false,start;
 function paint(){
  const {id,title,action,label,target}=slides[index];
  hero.dataset.scene=id;
  hero.dataset.featured=String(!!target);
  image.hidden=id==='brand';
  if(!image.hidden)image.src=id==='travel'?'/assets/v72/coast.webp':id==='hike'?'/assets/v70/ridge.webp':'/assets/v67/'+id+'.webp';
  link.querySelector('span').textContent=label;
  link.querySelector('strong').textContent=title;
  link.querySelector('b').textContent=action+'  →';
  link.setAttribute('aria-label',label+' '+title+' '+action);
  link.href=target||(id==='brand'?'#n22-public-programs':'/?together='+id);
  const out=home.querySelector('.day-controls output');
  out.setAttribute('aria-label',(index+1)+' / '+slides.length);
  out.replaceChildren(...slides.map((s,i)=>{const dot=document.createElement('i');dot.classList.toggle('on',i===index);return dot;}));
 }
 function move(by){interacted=true;index=(index+by+slides.length)%slides.length;paint();}
 const [back,next]=home.querySelectorAll('.day-controls button');
 back.onclick=()=>move(-1);next.onclick=()=>move(1);
 link.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 link.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6){if(e.cancelable)e.preventDefault();move(dx<0?1:-1);}
 });
 link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const {id,target}=slides[index];
  if(target||id==='brand'){home.dispatchEvent(new Event('show-programs'));return;}
  e.preventDefault();home.querySelector('[data-v16-invite="'+id+'"]').click();
  home.querySelector('[data-v16-invite="'+id+'"]').focus({preventScroll:true});
 };
 home.addEventListener('public-feature',e=>{
  const {item,scheduled}=e.detail;
  if(!item)return;
  const id={food:'eat',outing:'outing',travel:'travel',hike:'hike'}[item.activity];
  if(!id||!item.title?.trim())return;
  const entry={id,title:item.title,label:scheduled?'나가치 모임 · 일정 안내':'나가치 기획 코스 · 일정 미정',action:scheduled?'모임 소식 보기':'코스 살펴보기',target:scheduled?'#n22-public-meetups':'#n22-public-course-list'};
  const prior=slides.findIndex(s=>s.target);
  if(prior>=0)slides[prior]=entry;
  else if(interacted||hero.contains(document.activeElement))slides.push(entry);
  else slides.unshift(entry);
  paint();
 });
 paint();
}
