/* Geogl3 — Cloudflare Worker (정적 파일 + /api)
   Supabase를 대신한다. 화면 쪽은 js/g3client.js 가 Supabase SDK와 같은 모양으로 이 API를 부른다.

   ▸ 로그인: 구글(OAuth) · 이메일/비밀번호. 세션은 HttpOnly 쿠키(g3s), D1에는 토큰의 해시만 저장.
     화면이 "로그인돼 있을 수도 있다"는 것만 알 수 있게 g3in=1 쿠키를 같이 둔다(내용 없음).
   ▸ /api/db   : 표 하나에 대한 select/insert/update/upsert/delete. Supabase 때의 행 보안(RLS) 규칙을
                 표마다 여기서 그대로 강제한다 — 화면이 보낸 user_id는 믿지 않고 세션의 사용자로 바꾼다.
   ▸ /api/rpc/<이름> : 랭킹·위키 집계 함수(예전 Postgres 함수와 같은 이름·같은 결과 모양).
   ▸ /api/avatar : 프로필 사진(R2). */
import bcrypt from 'bcryptjs';

const SESSION_DAYS = 60;
const enc = new TextEncoder();
const nowIso = () => new Date().toISOString();

/* ── 응답·쿠키·바이트 도우미 ── */
function json(data, status = 200, headers) {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  if (headers) for (const [k, v] of (headers instanceof Headers ? headers : Object.entries(headers))) h.append(k, v);
  return new Response(JSON.stringify(data), { status, headers: h });
}
const fail = (status, error, extra) => json({ error, ...(extra || {}) }, status);
function cookies(req) {
  const out = {};
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) { try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch (e) {} }
  }
  return out;
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (u8) => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function randHex(n = 32) { return hex(crypto.getRandomValues(new Uint8Array(n))); }
async function sha256hex(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/* ── 비밀번호 ── 새로 만드는 것은 PBKDF2(Workers 기본 암호 기능), 옮겨 온 Supabase 것은 bcrypt */
const PBKDF2_ITER = 100000;
async function pbkdf2(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${PBKDF2_ITER}$${b64(salt)}$${b64(await pbkdf2(pw, salt, PBKDF2_ITER))}`;
}
async function verifyPassword(pw, stored) {
  if (!stored) return { ok: false };
  if (stored.startsWith('pbkdf2$')) {
    const [, iter, salt, hash] = stored.split('$');
    return { ok: safeEqual(await pbkdf2(pw, unb64(salt), +iter), unb64(hash)) };
  }
  if (/^\$2[aby]\$/.test(stored)) return { ok: bcrypt.compareSync(pw, stored), legacy: true };
  return { ok: false };
}

/* ── 세션 ── */
async function currentUser(req, env) {
  const tok = cookies(req).g3s;
  if (!tok || !/^[0-9a-f]{64}$/.test(tok)) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.picture, s.expires_at, COALESCE(p.is_admin,0) AS is_admin
       FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN profiles p ON p.id = u.id
      WHERE s.id = ?`).bind(await sha256hex(tok)).first();
  if (!row || row.expires_at < Date.now()) return null;
  return row;
}
async function startSession(env, userId) {
  const tok = randHex(32);
  const exp = Date.now() + SESSION_DAYS * 864e5;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?,?,?,?)').bind(await sha256hex(tok), userId, Date.now(), exp),
    env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(nowIso(), userId),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
  ]);
  const age = SESSION_DAYS * 86400;
  const h = new Headers();
  h.append('set-cookie', `g3s=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`);
  h.append('set-cookie', `g3in=1; Path=/; Secure; SameSite=Lax; Max-Age=${age}`);
  return h;
}
function clearSessionHeaders() {
  const h = new Headers();
  h.append('set-cookie', 'g3s=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
  h.append('set-cookie', 'g3in=; Path=/; Secure; SameSite=Lax; Max-Age=0');
  return h;
}
function sessionView(u) {
  if (!u) return null;
  return { user: { id: u.id, email: u.email || null,
    user_metadata: { name: u.name || null, full_name: u.name || null, avatar_url: u.picture || null, picture: u.picture || null } } };
}

/* ── 구글 로그인 ── */
function safeNext(next, origin) {
  try { const u = new URL(next || '/', origin); return u.origin === origin ? u.pathname + u.search + u.hash : '/'; }
  catch (e) { return '/'; }
}
async function googleStart(req, env, url) {
  if (!env.GOOGLE_CLIENT_ID) return fail(503, 'google_not_configured');
  const state = randHex(16);
  const next = safeNext(url.searchParams.get('next'), url.origin);
  const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/api/auth/google/callback',
    response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' });
  const h = new Headers({ location: 'https://accounts.google.com/o/oauth2/v2/auth?' + q });
  h.append('set-cookie', `g3st=${encodeURIComponent(state + '|' + next)}; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  return new Response(null, { status: 302, headers: h });
}
async function googleCallback(req, env, url) {
  const [state, next = '/'] = (cookies(req).g3st || '').split('|');
  const back = (msg) => Response.redirect(url.origin + safeNext(next, url.origin) + (msg ? '#login_error=' + msg : ''), 302);
  if (!state || state !== url.searchParams.get('state')) return back('state');
  const code = url.searchParams.get('code');
  if (!code) return back('cancelled');
  const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: url.origin + '/api/auth/google/callback', grant_type: 'authorization_code' }) });
  if (!tr.ok) return back('token');
  const tok = await tr.json();
  /* 토큰은 구글과 직접 TLS로 받았으므로 서명 검증 없이 내용을 읽어도 된다(OIDC 규정). 수신자·발급자·만료만 확인 */
  let p;
  try { p = JSON.parse(new TextDecoder().decode(unb64(tok.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(tok.id_token.split('.')[1].length / 4) * 4, '=')))); }
  catch (e) { return back('token'); }
  if (p.aud !== env.GOOGLE_CLIENT_ID || !/accounts\.google\.com$/.test(p.iss) || p.exp * 1000 < Date.now()) return back('token');
  const DB = env.DB;
  let u = await DB.prepare('SELECT id FROM users WHERE google_sub = ?').bind(p.sub).first();
  if (!u && p.email && p.email_verified) {
    u = await DB.prepare('SELECT id, email_verified FROM users WHERE email = ?').bind(p.email).first();
    if (u) {
      /* 확인 안 된 메일로 미리 가입해 둔 계정이면, 만든 사람이 메일 주인이 아닐 수 있다.
         구글이 확인해 준 진짜 주인에게 넘기면서 예전 비밀번호와 로그인 상태를 모두 끊는다 */
      if (!u.email_verified) await DB.batch([
        DB.prepare('UPDATE users SET pw_hash = NULL WHERE id = ?').bind(u.id),
        DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id),
      ]);
      await DB.prepare('UPDATE users SET google_sub = ?, email_verified = 1 WHERE id = ?').bind(p.sub, u.id).run();
    }
  }
  if (!u) {
    u = { id: crypto.randomUUID() };
    await DB.prepare('INSERT INTO users (id, email, email_verified, google_sub, name, picture) VALUES (?,?,?,?,?,?)')
      .bind(u.id, p.email_verified ? p.email : null, p.email_verified ? 1 : 0, p.sub, p.name || null, p.picture || null).run();
  } else {
    await DB.prepare('UPDATE users SET name = COALESCE(name, ?), picture = COALESCE(picture, ?) WHERE id = ?').bind(p.name || null, p.picture || null, u.id).run();
  }
  const h = await startSession(env, u.id);
  h.append('set-cookie', 'g3st=; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
  h.set('location', url.origin + safeNext(next, url.origin));
  return new Response(null, { status: 302, headers: h });
}

/* ── 이메일 로그인·가입 ── */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function emailLogin(req, env) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!EMAIL_RE.test(email || '') || !password) return fail(400, 'invalid_credentials');
  const u = await env.DB.prepare('SELECT id, email, name, picture, pw_hash FROM users WHERE email = ?').bind(email).first();
  const v = u ? await verifyPassword(password, u.pw_hash) : { ok: false };
  if (!v.ok) return fail(400, 'invalid_credentials', { message: 'Invalid login credentials' });
  if (v.legacy) await env.DB.prepare('UPDATE users SET pw_hash = ? WHERE id = ?').bind(await hashPassword(password), u.id).run();
  return json({ session: sessionView(u) }, 200, await startSession(env, u.id));
}
async function emailSignup(req, env) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!EMAIL_RE.test(email || '')) return fail(400, 'invalid_email', { message: 'Invalid email' });
  if (!password || password.length < 6) return fail(400, 'weak_password', { message: 'Password should be at least 6 characters' });
  const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (exists) return fail(400, 'user_exists', { message: 'User already registered' });
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO users (id, email, pw_hash) VALUES (?,?,?)').bind(id, email, await hashPassword(password)).run();
  return json({ session: sessionView({ id, email }) }, 200, await startSession(env, id));
}

/* ── /api/db: 표마다 Supabase 때의 행 보안 규칙 ──
   요청: { table, op, columns, filters:[[col,'eq'|'in',val]], order:[col,asc], values, single, onConflict } */
const COLS = {
  profiles: ['id', 'nickname', 'avatar_url', 'created_at', 'is_admin'],
  scores: ['id', 'user_id', 'category', 'scope', 'points', 'max_points', 'is_retry', 'cont_stats', 'correct', 'total', 'accuracy', 'created_at'],
  user_data: ['user_id', 'key', 'data', 'updated_at'],
  wiki_edits: ['id', 'iso', 'user_id', 'proposed_fact', 'status', 'admin_note', 'reviewed_by', 'reviewed_at', 'created_at'],
  wiki_comments: ['id', 'iso', 'user_id', 'body', 'created_at', 'updated_at', 'parent_id'],
};
const JSON_COLS = new Set(['cont_stats', 'data']);
const BOOL_COLS = new Set(['is_retry', 'is_admin']);
function pickCols(table, columns) {
  const all = COLS[table];
  if (!columns || columns === '*') return all;
  const want = String(columns).split(',').map((c) => c.trim()).filter(Boolean);
  const ok = want.filter((c) => all.includes(c));
  return ok.length ? ok : all;
}
function rowOut(r) {
  if (!r) return r;
  const o = { ...r };
  for (const k of Object.keys(o)) {
    if (JSON_COLS.has(k) && typeof o[k] === 'string') { try { o[k] = JSON.parse(o[k]); } catch (e) {} }
    if (BOOL_COLS.has(k) && o[k] != null) o[k] = !!o[k];
  }
  return o;
}
function filterVal(filters, col) {
  const f = (filters || []).find((x) => x[0] === col && x[1] === 'eq');
  return f ? f[2] : undefined;
}
function filterIn(filters, col) {
  const f = (filters || []).find((x) => x[0] === col && x[1] === 'in' && Array.isArray(x[2]));
  return f ? f[2].slice(0, 50).map(String) : undefined;
}
const num = (v, d = null) => (v == null || v === '' || isNaN(+v) ? d : +v);

async function dbOp(req, env, me) {
  const q = await req.json().catch(() => null);
  if (!q || !COLS[q.table]) return fail(400, 'bad_table');
  const { table, op, filters } = q;
  const DB = env.DB;
  const needMe = () => { if (!me) throw Object.assign(new Error('로그인이 필요해요'), { status: 401 }); };
  const out = (rows) => {
    rows = (rows || []).map(rowOut);
    if (q.single === 'maybe') return json({ data: rows[0] || null, error: null });
    if (q.single === 'single') return rows.length ? json({ data: rows[0], error: null }) : json({ data: null, error: { message: 'no rows' } }, 406);
    return json({ data: rows, error: null });
  };
  const errOut = (message, code, status = 400) => json({ data: null, error: { message, code } }, status);
  try {
    /* profiles: 자기 행만 읽기·만들기·고치기 */
    if (table === 'profiles') {
      needMe();
      if (op === 'select') {
        const cols = pickCols(table, q.columns).join(',');
        return out((await DB.prepare(`SELECT ${cols} FROM profiles WHERE id = ?`).bind(me.id).all()).results);
      }
      if (op === 'insert') {
        const v = q.values || {};
        let nick = String(v.nickname || 'player').slice(0, 20);
        if (await DB.prepare('SELECT 1 FROM profiles WHERE nickname = ? AND id <> ?').bind(nick, me.id).first())
          nick = nick.slice(0, 15) + '_' + Math.floor(1000 + Math.random() * 9000);
        await DB.prepare('INSERT INTO profiles (id, nickname, avatar_url) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING')
          .bind(me.id, nick, v.avatar_url || null).run();
        return out((await DB.prepare('SELECT * FROM profiles WHERE id = ?').bind(me.id).all()).results);
      }
      if (op === 'update') {
        const v = q.values || {};
        const sets = [], args = [];
        if ('nickname' in v) { sets.push('nickname = ?'); args.push(String(v.nickname || '').trim().slice(0, 20) || null); }
        if ('avatar_url' in v) { sets.push('avatar_url = ?'); args.push(v.avatar_url ? String(v.avatar_url).slice(0, 500) : null); }
        if (!sets.length) return out([]);
        try { await DB.prepare(`UPDATE profiles SET ${sets.join(', ')} WHERE id = ?`).bind(...args, me.id).run(); }
        catch (e) { if (/UNIQUE/i.test(e.message)) return errOut('duplicate key value violates unique constraint', '23505'); throw e; }
        return out((await DB.prepare('SELECT * FROM profiles WHERE id = ?').bind(me.id).all()).results);
      }
    }
    /* scores: 자기 기록만 읽기·쓰기 */
    if (table === 'scores') {
      needMe();
      if (op === 'select') {
        const cols = pickCols(table, q.columns).join(',');
        return out((await DB.prepare(`SELECT ${cols} FROM scores WHERE user_id = ? ORDER BY id`).bind(me.id).all()).results);
      }
      if (op === 'insert') {
        const v = q.values || {};
        const total = num(v.total, 0) | 0, correct = num(v.correct, 0) | 0;
        if (!v.category || total <= 0 || total > 100000) return errOut('invalid score');
        await DB.prepare(`INSERT INTO scores (user_id, category, scope, points, max_points, is_retry, cont_stats, correct, total, accuracy)
                          VALUES (?,?,?,?,?,?,?,?,?,?)`)
          .bind(me.id, String(v.category).slice(0, 20), v.scope ? String(v.scope).slice(0, 120) : null,
            num(v.points, correct), num(v.max_points, total), v.is_retry ? 1 : 0,
            v.cont_stats ? JSON.stringify(v.cont_stats).slice(0, 4000) : null, correct, total,
            Math.max(0, Math.min(100, num(v.accuracy, Math.round(correct / total * 1000) / 10)))).run();
        return out([]);
      }
    }
    /* user_data: 자기 것만 */
    if (table === 'user_data') {
      needMe();
      if (op === 'select') {
        const cols = pickCols(table, q.columns).join(',');
        const key = filterVal(filters, 'key'), keys = filterIn(filters, 'key');
        if (key !== undefined) return out((await DB.prepare(`SELECT ${cols} FROM user_data WHERE user_id = ? AND key = ?`).bind(me.id, String(key)).all()).results);
        if (keys) return out((await DB.prepare(`SELECT ${cols} FROM user_data WHERE user_id = ? AND key IN (${keys.map(() => '?').join(',')})`).bind(me.id, ...keys).all()).results);
        return out((await DB.prepare(`SELECT ${cols} FROM user_data WHERE user_id = ?`).bind(me.id).all()).results);
      }
      if (op === 'upsert' || op === 'insert') {
        const v = q.values || {};
        const data = JSON.stringify(v.data ?? null);
        if (!v.key || data.length > 500000) return errOut('invalid user_data');
        await DB.prepare(`INSERT INTO user_data (user_id, key, data, updated_at) VALUES (?,?,?,?)
                          ON CONFLICT(user_id, key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
          .bind(me.id, String(v.key).slice(0, 200), data, nowIso()).run();
        return out([]);
      }
      if (op === 'delete') {
        const key = filterVal(filters, 'key');
        if (key === undefined) return errOut('key required');
        await DB.prepare('DELETE FROM user_data WHERE user_id = ? AND key = ?').bind(me.id, String(key)).run();
        return out([]);
      }
    }
    /* wiki_edits: 제안은 자기 이름으로만, 읽기는 자기 것(관리자는 전부) */
    if (table === 'wiki_edits') {
      needMe();
      if (op === 'insert') {
        const v = q.values || {};
        const fact = String(v.proposed_fact || '').trim();
        if (!v.iso || !fact || fact.length > 4000) return errOut('invalid edit');
        await DB.prepare('INSERT INTO wiki_edits (iso, user_id, proposed_fact) VALUES (?,?,?)').bind(String(v.iso).slice(0, 10), me.id, fact).run();
        return out([]);
      }
      if (op === 'select') {
        const cols = pickCols(table, q.columns).join(',');
        const iso = filterVal(filters, 'iso');
        const who = me.is_admin && filterVal(filters, 'user_id') === undefined ? null : me.id;
        const where = [], args = [];
        if (who) { where.push('user_id = ?'); args.push(who); }
        if (iso !== undefined) { where.push('iso = ?'); args.push(String(iso)); }
        return out((await DB.prepare(`SELECT ${cols} FROM wiki_edits ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC`).bind(...args).all()).results);
      }
    }
    /* wiki_comments: 읽기는 누구나, 쓰기는 자기 이름으로, 답글은 관리자만, 수정은 자기 것, 삭제는 자기 것 또는 관리자 */
    if (table === 'wiki_comments') {
      if (op === 'select') {
        const cols = pickCols(table, q.columns).join(',');
        const iso = filterVal(filters, 'iso');
        if (iso === undefined) return errOut('iso required');
        return out((await DB.prepare(`SELECT ${cols} FROM wiki_comments WHERE iso = ? ORDER BY created_at`).bind(String(iso)).all()).results);
      }
      needMe();
      if (op === 'insert') {
        const v = q.values || {};
        const body = String(v.body || '').trim();
        if (!v.iso || !body || body.length > 500) return errOut('invalid comment');
        if (v.parent_id && !me.is_admin) return errOut('new row violates row-level security policy', '42501', 403);
        await DB.prepare('INSERT INTO wiki_comments (iso, user_id, body, parent_id) VALUES (?,?,?,?)')
          .bind(String(v.iso).slice(0, 10), me.id, body, v.parent_id ? +v.parent_id : null).run();
        return out([]);
      }
      if (op === 'update') {
        const id = num(filterVal(filters, 'id'));
        const body = String((q.values || {}).body || '').trim();
        if (!id || !body || body.length > 500) return errOut('invalid comment');
        await DB.prepare('UPDATE wiki_comments SET body = ?, updated_at = ? WHERE id = ? AND user_id = ?').bind(body, nowIso(), id, me.id).run();
        return out([]);
      }
      if (op === 'delete') {
        const id = num(filterVal(filters, 'id'));
        if (!id) return errOut('id required');
        if (me.is_admin) await DB.prepare('DELETE FROM wiki_comments WHERE id = ? OR parent_id = ?').bind(id, id).run();
        else await DB.prepare('DELETE FROM wiki_comments WHERE id = ? AND user_id = ?').bind(id, me.id).run();
        return out([]);
      }
    }
    return errOut('operation not allowed', '42501', 403);
  } catch (e) {
    return errOut(e.message || 'error', 'error', e.status || 500);
  }
}

/* ── /api/rpc: 예전 Postgres 함수들 ── */
const PROGRESS_CAT = (key) => key.startsWith('tq_x_') ? 'texp' : key.startsWith('tq_m_') ? 'timp' : key.startsWith('tq_r_') ? 'religion'
  : key.startsWith('tq_e_') ? 'tenergy' : key.startsWith('bq_') ? 'border' : key === 'kq_state_v1' ? 'korea' : 'name';
const PROGRESS_SCOPE = (key) => key.startsWith('tq_') ? key.slice(5) : key.startsWith('bq_') ? key.slice(3) : key === 'kq_state_v1' ? 'korea' : key.slice(3);
async function rpc(name, args, env, me) {
  const DB = env.DB;
  const all = async (sql, ...b) => (await DB.prepare(sql).bind(...b).all()).results;
  switch (name) {
    case 'app_leaderboard': {
      if (!me) throw Object.assign(new Error('로그인이 필요해요'), { status: 401 });
      const done = await all(`SELECT s.user_id, p.nickname, p.avatar_url, s.category, s.scope, s.accuracy, s.points, s.correct, s.cont_stats
                                FROM scores s JOIN profiles p ON p.id = s.user_id WHERE COALESCE(s.is_retry,0) = 0`);
      /* 진행 중(아직 기록 안 된) 퀴즈도 통합 점수에 넣던 규칙 그대로 */
      const prog = await all(`SELECT ud.user_id, p.nickname, p.avatar_url, ud.key, ud.data FROM user_data ud JOIN profiles p ON p.id = ud.user_id
                               WHERE ud.key <> 'wq_mode' AND ud.key NOT LIKE '%\\_\\_%' ESCAPE '\\' AND ud.key NOT LIKE 'wq\\_rq\\_%' ESCAPE '\\'
                                 AND ud.key NOT IN ('abyss_wrong','abyss_fav','earth_wrong')`);
      const rows = done.map(rowOut);
      for (const r of prog) {
        let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
        if (!d || typeof d !== 'object' || d.recorded === true) continue;
        const tq = r.key.startsWith('tq_');
        rows.push({ user_id: r.user_id, nickname: r.nickname, avatar_url: r.avatar_url, category: PROGRESS_CAT(r.key), scope: PROGRESS_SCOPE(r.key),
          accuracy: null, points: tq ? +(d.correctCountries || 0) : +(d.correct || 0), correct: (d.correct ?? d.correctCountries ?? 0) | 0, cont_stats: null });
      }
      return rows;
    }
    case 'wiki_facts_all':
      return all(`SELECT wf.iso, wf.fact, wf.updated_by, wf.updated_at, p.nickname AS user_nickname, p.avatar_url AS user_avatar
                    FROM wiki_facts wf LEFT JOIN profiles p ON p.id = wf.updated_by`);
    case 'wiki_fact_history_all':
      return all(`SELECT we.id, we.iso, we.user_id, p.nickname, p.avatar_url, we.proposed_fact, we.reviewed_at
                    FROM wiki_edits we LEFT JOIN profiles p ON p.id = we.user_id WHERE we.status = 'approved' ORDER BY we.iso, we.reviewed_at`);
    case 'wiki_comments_for':
      return all(`SELECT wc.id, wc.iso, wc.user_id, wc.body, wc.created_at, wc.updated_at, wc.parent_id, p.nickname AS user_nickname, p.avatar_url AS user_avatar
                    FROM wiki_comments wc LEFT JOIN profiles p ON p.id = wc.user_id WHERE wc.iso = ? ORDER BY wc.created_at`, String(args.p_iso || ''));
    case 'wiki_comment_counts_all':
      return all(`SELECT iso, COUNT(*) AS cnt FROM wiki_comments WHERE parent_id IS NULL GROUP BY iso`);
    case 'wiki_pending_edits':
      if (!me || !me.is_admin) return [];
      return all(`SELECT we.id, we.iso, we.user_id, we.proposed_fact, we.status, we.created_at, p.nickname AS user_nickname, p.avatar_url AS user_avatar
                    FROM wiki_edits we LEFT JOIN profiles p ON p.id = we.user_id WHERE we.status = 'pending' ORDER BY we.created_at`);
    case 'wiki_user_contributions':
      return all(`SELECT we.id, we.iso, we.proposed_fact, we.reviewed_at, p.nickname, p.avatar_url
                    FROM wiki_edits we LEFT JOIN profiles p ON p.id = we.user_id
                   WHERE we.user_id = ? AND we.status = 'approved' ORDER BY we.reviewed_at DESC`, String(args.target_user || ''));
    case 'approve_wiki_edit': {
      if (!me || !me.is_admin) throw Object.assign(new Error('관리자만 승인할 수 있습니다'), { status: 403 });
      const e = await DB.prepare(`SELECT * FROM wiki_edits WHERE id = ? AND status = 'pending'`).bind(+args.edit_id).first();
      if (!e) throw Object.assign(new Error('대기 중인 제안을 찾을 수 없습니다'), { status: 404 });
      const t = nowIso();
      await DB.batch([
        DB.prepare(`INSERT INTO wiki_facts (iso, fact, updated_by, updated_at) VALUES (?,?,?,?)
                    ON CONFLICT(iso) DO UPDATE SET fact = excluded.fact, updated_by = excluded.updated_by, updated_at = excluded.updated_at`)
          .bind(e.iso, e.proposed_fact, e.user_id, t),
        DB.prepare(`UPDATE wiki_edits SET status = 'approved', reviewed_by = ?, reviewed_at = ? WHERE id = ?`).bind(me.id, t, e.id),
      ]);
      return null;
    }
    case 'reject_wiki_edit': {
      if (!me || !me.is_admin) throw Object.assign(new Error('관리자만 반려할 수 있습니다'), { status: 403 });
      const r = await DB.prepare(`UPDATE wiki_edits SET status = 'rejected', admin_note = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'`)
        .bind(args.note || null, me.id, nowIso(), +args.edit_id).run();
      if (!r.meta.changes) throw Object.assign(new Error('대기 중인 제안을 찾을 수 없습니다'), { status: 404 });
      return null;
    }
    case 'wiki_record_view':
      await DB.prepare('INSERT INTO wiki_views (iso, views) VALUES (?, 1) ON CONFLICT(iso) DO UPDATE SET views = views + 1').bind(String(args.p_iso || '').slice(0, 10)).run();
      return null;
    case 'wiki_view_counts_all':
      return all('SELECT iso, views FROM wiki_views');
    default:
      throw Object.assign(new Error('unknown function'), { status: 404 });
  }
}

/* ── 프로필 사진 (R2) ── */
async function avatarUpload(req, env, me) {
  if (!me) return fail(401, 'login_required');
  const type = (req.headers.get('content-type') || '').split(';')[0];
  if (!/^image\/(png|jpeg|webp|gif)$/.test(type)) return json({ data: null, error: { message: '이미지 파일만 올릴 수 있어요' } }, 400);
  const body = await req.arrayBuffer();
  if (body.byteLength > 3 * 1024 * 1024) return json({ data: null, error: { message: '3MB 이하 사진만 올릴 수 있어요' } }, 400);
  await env.AVATARS.put('avatars/' + me.id, body, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=86400' } });
  return json({ data: { path: me.id, publicUrl: '/api/avatar/' + me.id }, error: null });
}
async function avatarGet(env, id) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('not found', { status: 404 });
  const o = await env.AVATARS.get('avatars/' + id);
  if (!o) return new Response('not found', { status: 404 });
  const h = new Headers(); o.writeHttpMetadata(h); h.set('etag', o.httpEtag); h.set('x-content-type-options', 'nosniff'); h.set('cache-control', 'public, max-age=86400');
  return new Response(o.body, { headers: h });
}

/* ── 라우터 ── */
async function api(req, env, url) {
  const p = url.pathname;
  const m = req.method;
  /* 다른 사이트에서 로그인 쿠키를 실어 보내는 요청(CSRF)을 막는다: 쓰기 요청은 같은 출처만 */
  if (m !== 'GET' && m !== 'HEAD') {
    const origin = req.headers.get('origin');
    if (origin && origin !== url.origin) return fail(403, 'bad_origin');
  }
  if (p === '/api/auth/google' && m === 'GET') return googleStart(req, env, url);
  if (p === '/api/auth/google/callback' && m === 'GET') return googleCallback(req, env, url);
  /* 비밀번호 대입 막기: 한 주소(IP)에서 1분에 10번까지 */
  if ((p === '/api/auth/login' || p === '/api/auth/signup') && m === 'POST' && env.AUTH_LIMIT) {
    const { success } = await env.AUTH_LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'local' });
    if (!success) return fail(429, 'too_many', { message: '시도가 너무 많아요. 1분 뒤에 다시 해 주세요' });
  }
  if (p === '/api/auth/login' && m === 'POST') return emailLogin(req, env);
  if (p === '/api/auth/signup' && m === 'POST') return emailSignup(req, env);
  if (p === '/api/auth/logout' && m === 'POST') {
    const tok = cookies(req).g3s;
    if (tok && /^[0-9a-f]{64}$/.test(tok)) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha256hex(tok)).run();
    return json({ ok: true }, 200, clearSessionHeaders());
  }
  const me = await currentUser(req, env);
  if (p === '/api/auth/session' && m === 'GET') return json({ session: sessionView(me) }, 200, me ? undefined : clearSessionHeaders());
  if (p === '/api/db' && m === 'POST') return dbOp(req, env, me);
  if (p.startsWith('/api/rpc/') && m === 'POST') {
    const args = await req.json().catch(() => ({}));
    try { return json({ data: await rpc(p.slice(9), args || {}, env, me), error: null }); }
    catch (e) { return json({ data: null, error: { message: e.message } }, e.status || 500); }
  }
  if (p === '/api/avatar' && m === 'POST') return avatarUpload(req, env, me);
  if (p.startsWith('/api/avatar/') && m === 'GET') return avatarGet(env, p.slice(12));
  return fail(404, 'not_found');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    /* 예전 주소(geogl3.xyz 등)로 들어오면 새 주소로 */
    if (env.CANONICAL_HOST && url.hostname !== env.CANONICAL_HOST && !url.hostname.endsWith('.workers.dev') && url.hostname !== 'localhost') {
      return Response.redirect(`https://${env.CANONICAL_HOST}${url.pathname}${url.search}`, 301);
    }
    /* Abyss는 자료실(/atlas/)로 합쳤다. #/… 뒤는 브라우저가 그대로 이어 붙인다 */
    if (/^\/abyss(\/|$)/.test(url.pathname)) return Response.redirect(url.origin + url.pathname.replace(/^\/abyss\/?/, '/atlas/') + url.search, 301);
    if (/^\/earth(\/|$)/.test(url.pathname)) return Response.redirect(url.origin + '/', 301); /* 없앤 지구과학 퀴즈 */
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, url); }
      catch (e) { return fail(e.status || 500, 'server_error', { message: String(e.message || e) }); }
    }
    return env.ASSETS.fetch(req);
  },
};
