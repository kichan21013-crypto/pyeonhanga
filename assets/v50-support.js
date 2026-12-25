import {companionRpc} from './v19-companion-service.js';
import {escapeHtml as e} from '../ui.js';
const labels={question:'이용 문의',safety:'안전·불편 신고',access:'개인정보 열람',rectify:'개인정보 정정',erase:'개인정보 삭제',restrict:'처리정지',withdraw:'회원 탈퇴 요청'};
const states={received:'접수',reviewing:'검토 중',answered:'답변 등록'};
const date=v=>Number.isFinite(new Date(v).getTime())?new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'';
export function supportMarkup(admin=false){
 return '<section class="n50-support" aria-label="'+(admin?'고객 문의 관리':'고객 문의와 권리행사')+'"><h2>'+(admin?'고객 문의·권리행사 처리':'고객 문의·개인정보 요청')+'</h2><p>'+(admin?'답변 등록은 삭제 완료를 의미하지 않습니다. 실제 처리 및 결과 통지 절차를 별도로 확인하세요.':'비공개로 운영자에게 문의할 수 있습니다. 비밀번호·주민번호·타인 정보는 쓰지 마세요. 탈퇴 요청은 즉시 삭제가 아닙니다. 응급 상황은 112 또는 119에 연락하세요.')+'</p><p data-support-status role="status">연결 확인 중</p><div data-support-content></div><button type="button" data-support-refresh>새로고침</button></section>';
}
export function mountSupport(root,getToken,admin=false){
 if(!root)return {load:async()=>{},reset:()=>{}};
 let seq=0,busy=false;
 root.innerHTML=supportMarkup(admin);
 const status=root.querySelector('[data-support-status]'),content=root.querySelector('[data-support-content]');
 const say=s=>{status.textContent=s};
 function reset(){seq++;busy=false;content.replaceChildren();say('문의 내역은 로그인 후 확인할 수 있어요.')}
 async function load(){
  const t=getToken(),n=++seq;if(!t){reset();return}
  content.replaceChildren();say('연결 확인 중');
  const r=await companionRpc('nagachi_support_request',{p_action:admin?'queue':'mine'},t);
  if(n!==seq||getToken()!==t)return;
  if(!r.ok||!Array.isArray(r.data)){say('문의 서버를 사용할 수 없습니다. 접수된 것으로 처리되지 않습니다. 잠시 후 다시 시도해 주세요.');return}
  say('');
  const items=r.data.filter(x=>Number.isSafeInteger(Number(x.id))&&Object.hasOwn(labels,x.kind)&&Object.hasOwn(states,x.state));
  content.innerHTML=(admin?'':'<form data-support-create><label>요청 유형<select name="kind">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+e(v)+'</option>').join('')+'</select></label><label>내용 (선택, 500자 이내)<textarea name="body" maxlength="500"></textarea></label><p>계정 ID, 요청 유형·내용·답변·처리 시각이 비공개로 저장됩니다. 실제 보관·파기 기준은 공개 전 확정합니다.</p><label><input type="checkbox" name="confirm" required> 문의 처리를 위한 정보 이용에 동의합니다.</label><button type="submit">요청 접수</button></form>')+
  (items.length?items.map(x=>'<article><h3>#'+Number(x.id)+' · '+e(labels[x.kind])+'</h3><p>'+e(states[x.state])+' · '+e(date(x.created_at))+'</p>'+(admin?'<p>계정 ID: <code>'+e(String(x.user_id||''))+'</code></p>':'')+'<p>'+e(x.body||'')+'</p>'+(x.reply?'<p>운영자 답변: '+e(x.reply)+'</p>':'')+(admin?'<form data-support-reply="'+Number(x.id)+'"><label>상태<select name="state"><option value="reviewing">검토 중</option><option value="answered">답변 등록</option></select></label><label>답변<textarea name="reply" required minlength="2" maxlength="800"></textarea></label><button type="submit">답변 저장</button></form>':'')+'</article>').join(''):'<p>접수된 요청이 없습니다.</p>');
 }
 root.addEventListener('click',e=>{if(e.target.closest('[data-support-refresh]')&&!busy)void load()});
 root.addEventListener('submit',async ev=>{
  const f=ev.target;if(!f.matches('[data-support-create],[data-support-reply]'))return;ev.preventDefault();
  if(busy||!f.reportValidity())return;
  const t=getToken(),n=seq;if(!t)return;
  const data=new FormData(f),create=f.hasAttribute('data-support-create');
  if(create&&admin||!create&&!admin)return;
  if(create&&data.get('kind')==='withdraw'&&!confirm('회원 탈퇴 요청을 접수할까요? 즉시 계정이 삭제되는 것은 아닙니다. 처리 결과는 운영자가 별도로 안내합니다.'))return;
  const args=create?{p_action:'create',p_kind:data.get('kind'),p_body:data.get('body'),p_consent:data.get('confirm')==='on'}:{p_action:'reply',p_id:Number(f.dataset.supportReply),p_state:data.get('state'),p_reply:data.get('reply')};
  busy=true;const b=f.querySelector('[type=submit]');b.disabled=true;
  const r=await companionRpc('nagachi_support_request',args,t);
  if(n!==seq||getToken()!==t){busy=false;return}
  busy=false;b.disabled=false;
  const ok=r.ok&&(create?Number.isSafeInteger(Number(r.data))&&Number(r.data)>0:r.data===true);
  if(!ok){say('저장하지 못했습니다. 중복 요청 또는 연결 상태를 확인하세요.');return}
  await load();if(getToken()===t)say(create?'요청을 접수했습니다. 실제 처리는 운영자 확인 후 진행됩니다.':'답변을 저장했습니다.');
 });
 return {load,reset};
}
