import { readFile, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import './build-core.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Use actual new filenames: a cached module can ignore a changed query parameter.
// Version transitive modules as well so a stale cached module cannot hide V94.
const output = resolve(root,'dist');
await copyFile(resolve(output,'ui.js'),resolve(output,'ui-v94.js'));
for (const [canonical,versioned] of [
  ['app.js','app-v94.js'],
  ['assets/v12-direct-home.js','assets/v12-direct-home-v94.js'],
  ['assets/v16-together.js','assets/v16-together-v94.js'],
  ['assets/v21-popular-first.js','assets/v21-popular-first-v94.js'],
]) {
  const source=await readFile(resolve(output,canonical),'utf8');
  await writeFile(resolve(output,versioned),source
    .replace(/ui\.js'/g,"ui-v94.js'")
    .replace(/v16-together\.js\?[^']+'/g,"v16-together-v94.js'")
    .replace(/v21-popular-first\.js\?[^']+'/g,"v21-popular-first-v94.js'"));
}
// V95 is scoped to the account, community and operations pages; home stays V94.
for(const file of ['v40-account-auth','v40-account-page','v45-community','v19-admin','v22-operations-admin']){
  const source=await readFile(resolve(output,'assets',file+'.js'),'utf8');
  await writeFile(resolve(output,'assets',file+'-v95.js'),source
    .replace(/v40-account-auth\.js(?:\?[^']+)?'/g,"v40-account-auth-v95.js'")
    .replace(/v22-operations-admin\.js(?:\?[^']+)?'/g,"v22-operations-admin-v95.js'"));
}
const headersPath = resolve(root, 'dist', '_headers');
const headers = await readFile(headersPath, 'utf8');
await writeFile(headersPath, headers.replace("img-src 'self' https:;", "img-src 'self' https: data:;").replace('  Referrer-Policy:', '  Cache-Control: no-cache, must-revalidate\n  Referrer-Policy:'));

// 모바일 클라이언트 캐시 버전. 기능 수정 배포 시 URL 자체를 바꿔 이전 JS 캐시와 섞이지 않게 합니다.
const CLIENT_VERSION = '20261125-v44';

// 홈 전용 앱형 UI 레이어. 기존 추천 엔진은 유지하고 홈 DOM만 재배치합니다.
const indexPath = resolve(root, 'dist', 'index.html');
const index = await readFile(indexPath, 'utf8');
const versionedIndex = index
  .replace('src="/app.js"', `src="/app-v94.js?v=20261207-v50&ui=v94"`)
  .replace('</head>', `<link rel="stylesheet" href="/assets/v12-direct-home.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v13-companion.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v14-companion-first.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v15-party-program.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v16-together.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v18-premium.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v19-cohorts.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v20-interest-priority.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v21-popular-first.css?v=${CLIENT_VERSION}"><link rel="stylesheet" href="/assets/v22-public-programs.css?v=20261125-v46"><link rel="stylesheet" href="/assets/v48-test-ready.css?v=20261126-v48"><link rel="stylesheet" href="/assets/v49-final.css?v=20261127-v49"><link rel="stylesheet" href="/assets/v50-launch.css?v=20261207-v50"><link rel="stylesheet" href="/assets/v51-product.css?v=20261207-v51"><link rel="stylesheet" href="/assets/v52-visual.css?v=20261207-v52"><link rel="stylesheet" href="/assets/v53-illustrated.css?v=20261207-v53"><link rel="stylesheet" href="/assets/v54-commercial.css?v=20261216-v54-final"><link rel="stylesheet" href="/assets/v55-product.css?v=20261216-v55"><link rel="stylesheet" href="/assets/v56-design.css?v=20261217-v56"><link rel="stylesheet" href="/assets/v57-polish.css?v=20261218-v57"><link rel="stylesheet" href="/assets/v58-service.css?v=20261218-v58"><link rel="stylesheet" href="/assets/v59-brand.css?v=20261218-v59"><link rel="stylesheet" href="/assets/v60.css?v=61"><link rel="stylesheet" href="/assets/v62.css?v=62"><link rel="stylesheet" href="/assets/v65.css?v=65"><link rel="stylesheet" href="/assets/v66.css?v=66"><link rel="stylesheet" href="/assets/v67.css?v=67"><link rel="stylesheet" href="/assets/v68.css?v=68"><link rel="stylesheet" href="/assets/v69.css?v=69"><link rel="stylesheet" href="/assets/v70.css?v=70"><link rel="stylesheet" href="/assets/v71.css?v=71"><link rel="stylesheet" href="/assets/v72.css?v=76"><link rel="stylesheet" href="/assets/v77.css?v=88"><link rel="stylesheet" href="/assets/v89-release.css?v=89"><link rel="stylesheet" href="/assets/v93-layout.css?v=93"><link rel="stylesheet" href="/assets/v94-product.css?v=94"></head>`)
  .replace('</body>', `<script type="module" src="/assets/v12-direct-home-v94.js?v=20261207-v50&ui=v94"></script></body>`);
await writeFile(indexPath, versionedIndex);
