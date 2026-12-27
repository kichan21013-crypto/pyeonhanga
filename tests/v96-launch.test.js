import test from 'node:test';
import assert from 'node:assert/strict';
import {assertDeploymentConfig} from '../scripts/public-config.js';
const live={supabaseUrl:'https://hnfljhuwowaekkwbtxpt.supabase.co',supabaseAnonKey:'sb_publishable_fixture_only'};
const production={WORKERS_CI:'1',WORKERS_CI_BRANCH:'main',SUPABASE_URL:live.supabaseUrl,SUPABASE_ANON_KEY:live.supabaseAnonKey};
const preview={...production,WORKERS_CI_BRANCH:'release/candidate'};
test('V96: production cannot replace the connected service with an offline build',()=>{
 assert.throws(()=>assertDeploymentConfig({},production),/Production build stopped/);
 assert.throws(()=>assertDeploymentConfig(live,{WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'}),/build variables/);
 assert.deepEqual(assertDeploymentConfig(live,production),live);
 assert.throws(()=>assertDeploymentConfig({...live,supabaseUrl:'https://other.supabase.co'},production),/project does not match/);
 const key='header.'+Buffer.from(JSON.stringify({role:'anon',ref:'other'})).toString('base64url')+'.signature';
 assert.throws(()=>assertDeploymentConfig({...live,supabaseAnonKey:key},production),/key does not match/);
 assert.throws(()=>assertDeploymentConfig({...live,supabaseAnonKey:'arbitrary-value'},production),/publishable/);
});
test('V96: non-production branch remains isolated even with production variables',()=>{
 assert.deepEqual(assertDeploymentConfig({},preview),{supabaseUrl:'',supabaseAnonKey:''});
 assert.throws(()=>assertDeploymentConfig(live,preview),/preview must not connect/);
 assert.deepEqual(assertDeploymentConfig({},{}),{supabaseUrl:'',supabaseAnonKey:''});
});
