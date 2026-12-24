/* Geogl3 클라이언트 — Supabase SDK와 같은 모양으로 Cloudflare Worker(/api)를 부른다.
   본편(js/account.js)·Abyss·Earth가 예전 코드를 거의 그대로 쓸 수 있게, 실제로 쓰던 호출만 흉내 낸다:
     from(t).select(cols).eq(..).in(..).order(..).maybeSingle()/single()
     from(t).insert(v).select().single() · update(v).eq(..) · upsert(v,{onConflict}) · delete().eq(..)
     rpc(name, args) · storage.from('avatars').upload(path, file)/getPublicUrl(path)
     auth.getSession / onAuthStateChange / signInWithOAuth / signInWithPassword / signUp / signOut
   모든 결과는 { data, error } 이다(예전과 같다). */

async function call(path, body, method = 'POST') {
  try {
    const r = await fetch(path, {
      method, credentials: 'same-origin',
      headers: body instanceof Blob || body instanceof ArrayBuffer ? { 'content-type': body.type || 'application/octet-stream' } : { 'content-type': 'application/json' },
      body: body == null ? undefined : (body instanceof Blob || body instanceof ArrayBuffer ? body : JSON.stringify(body)),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.error) j.error = { message: 'HTTP ' + r.status };
    if (j.error && typeof j.error === 'string') j.error = { message: j.message || j.error };
    return { data: j.data !== undefined ? j.data : null, error: j.error || null, raw: j };
  } catch (e) { return { data: null, error: { message: e.message || 'network error' } }; }
}

class Query {
  constructor(table) { this.q = { table, op: 'select', filters: [] }; }
  select(columns) { if (this.q.op === 'select') this.q.columns = columns || '*'; else this.q.returning = true; return this; }
  insert(values) { this.q.op = 'insert'; this.q.values = Array.isArray(values) ? values[0] : values; return this; }
  update(values) { this.q.op = 'update'; this.q.values = values; return this; }
  upsert(values, opts) { this.q.op = 'upsert'; this.q.values = Array.isArray(values) ? values[0] : values; this.q.onConflict = opts && opts.onConflict; return this; }
  delete() { this.q.op = 'delete'; return this; }
  eq(col, val) { this.q.filters.push([col, 'eq', val]); return this; }
  in(col, vals) { this.q.filters.push([col, 'in', vals]); return this; }
  order(col, opts) { this.q.order = [col, !(opts && opts.ascending === false)]; return this; }
  maybeSingle() { this.q.single = 'maybe'; return this; }
  single() { this.q.single = 'single'; return this; }
  then(res, rej) { return call('/api/db', this.q).then(({ data, error }) => ({ data, error })).then(res, rej); }
}

/* 로그인 상태 — 세션은 HttpOnly 쿠키라 화면에서 직접 못 읽으므로 /api/auth/session 으로 묻는다 */
const listeners = new Set();
let current;          // undefined = 아직 모름, null = 로그아웃
async function refresh() {
  const { raw } = await call('/api/auth/session', null, 'GET');
  current = (raw && raw.session) || null;
  return current;
}
function emit(evt) { listeners.forEach((cb) => { try { cb(evt, current); } catch (e) {} }); }

const auth = {
  async getSession() { if (current === undefined) await refresh(); return { data: { session: current }, error: null }; },
  onAuthStateChange(cb) { listeners.add(cb); return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } }; },
  async signInWithOAuth({ provider, options } = {}) {
    if (provider !== 'google') return { error: { message: provider + ' 로그인은 지원하지 않아요' } };
    const next = (options && options.redirectTo) || location.href;
    location.href = '/api/auth/google?next=' + encodeURIComponent(next);
    return { data: null, error: null };
  },
  async signInWithPassword({ email, password }) {
    const { raw, error } = await call('/api/auth/login', { email, password });
    if (error) return { data: null, error };
    current = raw.session; emit('SIGNED_IN');
    return { data: { session: current, user: current && current.user }, error: null };
  },
  async signUp({ email, password }) {
    const { raw, error } = await call('/api/auth/signup', { email, password });
    if (error) return { data: null, error };
    current = raw.session; emit('SIGNED_IN');
    return { data: { session: current, user: current && current.user }, error: null };
  },
  async signOut() { await call('/api/auth/logout', {}); current = null; emit('SIGNED_OUT'); return { error: null }; },
};

const storage = {
  from() {
    return {
      async upload(path, file) {
        const { data, error } = await call('/api/avatar', file);
        return { data, error };
      },
      getPublicUrl(path) { return { data: { publicUrl: '/api/avatar/' + String(path).split('/')[0] } }; },
    };
  },
};

export function createClient() {
  return {
    from: (table) => new Query(table),
    rpc: (name, args) => call('/api/rpc/' + name, args || {}).then(({ data, error }) => ({ data, error })),
    storage, auth,
  };
}
/* 로그인했을 수도 있다는 표시(내용 없는 쿠키) — 게스트는 서버에 묻지도 않아 첫 화면이 빠르다 */
export function maybeSignedIn() { return /(?:^|;\s*)g3in=1/.test(document.cookie); }
/* 구글 로그인에서 돌아왔는데 실패했으면 주소 끝에 #login_error=… 가 붙어 온다 */
export function takeLoginError() {
  const m = location.hash.match(/login_error=([a-z_]+)/);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  return m[1];
}
