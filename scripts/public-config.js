export function publicConfig(input = {}) {
  const supabaseUrl = String(input.supabaseUrl || '').replace(/\/$/, '');
  const supabaseAnonKey = String(input.supabaseAnonKey || '');
  if (Boolean(supabaseUrl) !== Boolean(supabaseAnonKey)) throw new Error('Supabase URL과 공개 키는 함께 설정하세요. 사용하지 않으면 둘 다 비워 두세요.');
  if (supabaseUrl && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabaseUrl)) throw new Error('Supabase URL 형식을 확인하세요.');
  if (supabaseAnonKey.startsWith('sb_secret_')) throw new Error('비공개 Supabase 키는 배포할 수 없습니다. anon/publishable 키를 사용하세요.');
  if (supabaseAnonKey.split('.').length === 3) {
    let payload;
    try { payload = JSON.parse(Buffer.from(supabaseAnonKey.split('.')[1], 'base64url').toString()); } catch { throw new Error('Supabase 공개 키 형식을 확인하세요.'); }
    if (payload.role !== 'anon') throw new Error('anon 역할이 아닌 Supabase 키는 배포할 수 없습니다.');
  }
  return { supabaseUrl, supabaseAnonKey };
}


// Worker preview pages are for visual verification only. Never bake production
// connection values into a non-production Cloudflare branch build.
export function isWorkersPreview(env = process.env) {
  if (env.WORKERS_CI !== '1') return false;
  if (!env.WORKERS_CI_BRANCH) throw new Error('Cloudflare build branch unavailable; cannot safely select configuration.');
  return env.WORKERS_CI_BRANCH !== 'main';
}

// Production builds must never silently replace a connected service with an
// offline preview. Local CI stays offline, and branch previews are isolated.
export function assertDeploymentConfig(config, env = process.env) {
  const parsed = publicConfig(config);
  if (isWorkersPreview(env) && parsed.supabaseUrl) {
    throw new Error('Cloudflare preview must not connect to the production database.');
  }
  if (env.WORKERS_CI === '1' && env.WORKERS_CI_BRANCH === 'main') {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !parsed.supabaseUrl) {
      throw new Error('Production build stopped: configure SUPABASE_URL and SUPABASE_ANON_KEY in Workers build variables.');
    }
    if (parsed.supabaseUrl !== 'https://hnfljhuwowaekkwbtxpt.supabase.co') {
      throw new Error('Production build stopped: Supabase project does not match Nagachi.');
    }
    if (!parsed.supabaseAnonKey.startsWith('sb_publishable_') && parsed.supabaseAnonKey.split('.').length !== 3) {
      throw new Error('Production build stopped: a Supabase publishable or legacy anon key is required.');
    }
    if (parsed.supabaseAnonKey.split('.').length === 3) {
      const claims = JSON.parse(Buffer.from(parsed.supabaseAnonKey.split('.')[1], 'base64url').toString());
      if (claims.ref !== 'hnfljhuwowaekkwbtxpt') throw new Error('Production build stopped: Supabase key does not match Nagachi.');
    }
  }
  return parsed;
}
