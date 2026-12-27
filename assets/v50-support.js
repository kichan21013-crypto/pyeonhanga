import {companionRpc} from './v19-companion-service.js';
import {escapeHtml as e} from '../ui.js';
import {SUPPORT_EMAIL,SUPPORT_MAILTO} from './v89-contact.js';
const labels={question:'이용 문의',safety:'안전·불편 신고',access:'개인정보 열람',rectify:'개인정보 정정',erase:'개인정보 삭제',restrict:'처리정지',withdraw:'회원 탈퇴 요청'};
const states={received:'접수',reviewing:'검토 중',answered:'답변 등록',closed:'처리 완료'};
const date=v=>Number.isFinite(new Date(v).getTime())?new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'';
const endpoint='nagachi_support_request_v89';
const mail='<a class="n89-support-mail" href="'+SUPPORT_MAILTO+'">'+SUPPORT_EMAIL+'</a>';
export function supportMarkup(admin=false){
 return '<section class="n50-support" aria-label="'+(admin?'고객 문의 관리':'고객 문의와 권리행사')+'"><h2>'+(admin?'고객 문의·개인정보 요청':'고객센터')+'</h2><p>'+(admin?'실제 처리와 결과 안내가 끝난 건만 처리 완료로 변경하세요.':'서비스 이용에 도움이 필요하신가요? 운영자에게 문의해 주세요.')+'</p><div class="n89-support-contact"><strong>이메일 문의</strong>'+mail+'<small>'+(admin?'이메일로 접수된 문의는 앱 내 목록과 별도로 확인해 주세요.':'로그인 없이 문의하거나 개인정보 권리를 요청할 수 있어요.')+'</small></div>'+(admin?'':'<p class="n89-support-help">비밀번호·주민번호·타인 정보는 보내지 마세요. 응급 상황은 112 또는 119에 연락하세요.</p>')+'<p data-support-status role="status">연결 확인 중</p><div data-support-content></div><button type="button" data-support-refresh>새로고침</button></section>';
}
export function mountSupport(root,getToken,admin=false){
 if(!root)return {load:async()=>{},reset:()=>{}};
 let seq=0,busy=false;
 root.innerHTML=supportMarkup(admin);
 const status=root.querySelector('[data-support-status]'),content=root.querySelector('[data-support-content]');
 const say=s=>{status.textContent=s};
 const rpc=(args,t)=>companionRpc(endpoint,args,t);
 function reset(){seq++;busy=false;content.replaceChildren();say(admin?'로그인 후 문의를 확인할 수 있습니다.':'앱 내 문의와 답변은 로그인 후 확인할 수 있어요.')}
 async function load(){
  const t=getToken(),n=++seq;if(!t){reset();return}
  content.replaceChildren();say('문의 내역 확인 중');
  const r=await rpc({p_action:admin?'queue':'mine'},t);
  if(n!==seq||getToken()!==t)return;
  if(!r.ok||!Array.isArray(r.data)){say('앱 내 문의가 연결되지 않았어요. 접수된 것으로 처리되지 않습니다. 이메일로 문의해 주세요.');return}
  let retention='';
  if(admin){
   const c=await rpc({p_action:'retention'},t);if(n!==seq||getToken()!==t)return;
   const count=c.ok&&Number.isSafeInteger(c.data)&&c.data>=0?c.data:null;
   retention='<div class="n89-support-retention"><strong>보관 만료</strong><span>'+(count===null?'확인할 수 없음':count+'건')+'</span><small>완료 후 90일이 지난 요청만 정리됩니다. 법령상 별도 보존이 필요한 건은 정리 전 분리 관리하세요.</small>'+(count>0?'<button type="button" data-support-purge>만료 요청 삭제</button>':'')+'</div>';
  }
  say('');
  const items=r.data.filter(x=>Number.isSafeInteger(Number(x.id))&&Object.hasOwn(labels,x.kind)&&Object.hasOwn(states,x.state));
  const form=admin?retention:'<form data-support-create><label>문의 유형<select name="kind">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+e(v)+'</option>').join('')+'</select></label><label>문의 내용 (선택, 500자 이내)<textarea name="body" maxlength="500" placeholder="도움이 필요한 내용을 입력해 주세요"></textarea></label><p>계정 ID, 문의 내용·유형, 답변, 처리·동의 시각을 문의 처리에 이용합니다. 후속 문의 대응이 필요한 경우 처리 완료일부터 최대 90일간 보관합니다. <a href="/privacy.html#n50-rights">개인정보 처리 안내</a></p><label class="n89-support-consent"><input type="checkbox" name="confirm" required> 문의 처리를 위한 개인정보 이용에 동의합니다.</label><button type="submit">문의 접수</button></form>';
  content.innerHTML=form+(items.length?items.map(x=>'<article><h3>#'+Number(x.id)+' · '+e(labels[x.kind])+'</h3><p>'+e(states[x.state])+' · '+e(date(x.created_at))+'</p>'+(admin?'<p>계정 ID: <code>'+e(String(x.user_id||''))+'</code></p>':'')+'<p>'+e(x.body||'')+'</p>'+(x.reply?'<p>운영자 답변: '+e(x.reply)+'</p>':'')+(admin?'<form data-support-reply="'+Number(x.id)+'"><label>상태<select name="state">'+['reviewing','answered','closed'].map(v=>'<option value="'+v+'"'+(v===x.state?' selected':'')+'>'+states[v]+'</option>').join('')+'</select></label><label>답변<textarea name="reply" required minlength="2" maxlength="800">'+e(x.reply||'')+'</textarea></label><button type="submit">답변 저장</button></form>'+(x.state==='closed'?'<button type="button" data-support-erase="'+Number(x.id)+'">이 요청 파기</button>':''):'')+'</article>').join(''):'<p>접수된 문의가 없습니다.</p>');
 }
 async function erase(action,id){
  const t=getToken(),n=seq;if(!admin||busy||!t)return;
  const msg=action==='purge'?'완료 후 90일이 지난 요청을 삭제할까요? 법적으로 보존할 정보가 있다면 먼저 별도로 보존하세요. 삭제 후 복구할 수 없습니다.':'이미 처리 완료된 이 요청의 개인정보를 삭제할까요? 법적으로 보존할 정보가 있다면 먼저 별도로 보존하세요. 삭제 후 복구할 수 없습니다.';
  if(!confirm(msg))return;
  busy=true;const r=await rpc({p_action:action,...(id?{p_id:id}:{})},t);
  if(n!==seq||getToken()!==t){busy=false;return}
  busy=false;
  if(!r.ok||(action==='purge'?!(Number.isSafeInteger(r.data)&&r.data>=0):r.data!==true)){say('요청을 삭제하지 못했습니다. 다시 확인해 주세요.');return}
  await load();if(getToken()===t)say(action==='purge'?r.data+'건을 삭제했습니다.':'처리 완료 요청을 삭제했습니다.');
 }
 root.addEventListener('click',ev=>{
  if(ev.target.closest('[data-support-refresh]')&&!busy)void load();
  if(ev.target.closest('[data-support-purge]'))void erase('purge');
  const b=ev.target.closest('[data-support-erase]');if(b)void erase('erase_closed',Number(b.dataset.supportErase));
 });
 root.addEventListener('submit',async ev=>{
  const f=ev.target;if(!f.matches('[data-support-create],[data-support-reply]'))return;ev.preventDefault();
  if(busy||!f.reportValidity())return;
  const t=getToken(),n=seq;if(!t)return;
  const data=new FormData(f),create=f.hasAttribute('data-support-create');
  if(create&&admin||!create&&!admin)return;
  if(create&&data.get('kind')==='withdraw'&&!confirm('회원 탈퇴 요청을 접수할까요? 즉시 계정이 삭제되는 것은 아닙니다. 처리 결과는 운영자가 별도로 안내합니다.'))return;
  if(!create&&data.get('state')==='closed'&&!confirm('실제 요청 처리를 완료하고 결과를 안내했나요? 처리 완료 상태로 변경합니다.'))return;
  const args=create?{p_action:'create',p_kind:data.get('kind'),p_body:data.get('body'),p_consent:data.get('confirm')==='on'}:{p_action:'reply',p_id:Number(f.dataset.supportReply),p_state:data.get('state'),p_reply:data.get('reply')};
  busy=true;const b=f.querySelector('[type=submit]');b.disabled=true;
  const r=await rpc(args,t);
  if(n!==seq||getToken()!==t){busy=false;return}
  busy=false;b.disabled=false;
  const ok=r.ok&&(create?Number.isSafeInteger(Number(r.data))&&Number(r.data)>0:r.data===true);
  if(!ok){say('저장하지 못했습니다. 중복 요청 또는 연결 상태를 확인하세요. 이메일 문의도 가능합니다.');return}
  await load();if(getToken()===t)say(create?'문의를 접수했습니다. 답변은 이 화면에서 확인해 주세요.':'답변을 저장했습니다.');
 });
 return {load,reset};
}
