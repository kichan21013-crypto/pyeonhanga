import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {operatorMarkup} from '../assets/v22-admin-markup.js';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('V95: existing operations lists precede closed editor drawers',()=>{
 const html=operatorMarkup();
 for(const key of ['course','meetup','revenue']){
  const section=html.indexOf('id="n22-'+key+'-list"');
  const drawer=html.indexOf('id="n95-'+key+'-editor"');
  assert.ok(section>0&&drawer>section&&html.indexOf('id="n22-'+key+'-form"')>drawer);
  assert.ok(!html.includes('id="n95-'+key+'-editor" open'));
 }
 assert.match(html,/id="n19-admin-panel" hidden/);
 assert.match(html,/href="\/community\.html\?manage=1"/);
});
test('V95: account and board scripts independently versioned; home banner version unchanged',async()=>{
 const [home,admin,account,community]=await Promise.all(['index','admin','account','community'].map(x=>read('dist/'+x+'.html')));
 assert.match(home,/v12-direct-home-v94\.js/);assert.doesNotMatch(home,/v95-operations/);
 assert.match(admin,/v19-admin-v95\.js/);
 assert.match(account,/v40-account-page-v95\.js/);
 assert.match(community,/v45-community-v95\.js/);
 assert.match(await read('dist/assets/v19-admin-v95.js'),/v22-operations-admin-v95\.js/);
 assert.match(await read('dist/assets/v45-community-v95.js'),/v40-account-auth-v95\.js/);
});
test('V95: moderation route is gated by the account role and not just a URL parameter',async()=>{
 const code=await read('assets/v45-community.js');
 assert.match(code,/admin=role\.ok&&role\.data===true;if\(initialManage\)\{manage=admin/);
 assert.match(code,/if\(!admin\)manage=false/);
 assert.match(code,/manage\?companionRpc\('nagachi_admin_community',\{\},t\)/);
 assert.match(code,/e\(query\)/);
});
