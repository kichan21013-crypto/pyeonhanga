// Candidate-only deployment check. No live service access or credentials.
import { readdir, stat, readFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { assertDeploymentConfig, isWorkersPreview } from './public-config.js';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const files=[];
async function scan(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=resolve(dir,entry.name);
    if(entry.isDirectory())await scan(path);
    else if(entry.isFile())files.push({path,name:relative(root,path),size:(await stat(path)).size});
    else throw Error('Unexpected non-file asset: '+relative(root,path));
  }
}
await scan(root);
assert.ok(files.length>0 && files.length<=20000,'Cloudflare Free static asset file limit');
assert.ok(files.every(x=>x.size<=25*1024*1024),'Cloudflare static asset individual size limit');
const html=files.filter(x=>x.name.endsWith('.html'));
for(const {path,name} of html){
  assert.match(await readFile(path,'utf8'),/<meta name="robots" content="noindex,nofollow">/,name+' must remain noindex before approval');
}
const headers=await readFile(resolve(root,'_headers'),'utf8');
assert.match(headers,/X-Robots-Tag: noindex, nofollow/);
assert.match(headers,/frame-ancestors 'none'/);
const config=await readFile(resolve(root,'config.js'),'utf8');
const match=config.match(/^export default (\{.*\});\s*$/s);
assert.ok(match,'Generated config must be a static JSON export');
const parsed=JSON.parse(match[1]);
assert.deepEqual(assertDeploymentConfig(parsed),parsed);
if(isWorkersPreview())assert.deepEqual(parsed,{supabaseUrl:'',supabaseAnonKey:''},'Preview must not connect to production data');
const largest=files.reduce((a,b)=>a.size>b.size?a:b);
console.log(JSON.stringify({assets:files.length,html:html.length,totalBytes:files.reduce((n,x)=>n+x.size,0),largest:{name:largest.name,bytes:largest.size},noindex:true,config:parsed.supabaseUrl?'public credentials configured':'offline preview'},null,2));
