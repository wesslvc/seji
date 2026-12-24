/* 로컬 DB를 이 폴더 밖에 두고(PERSIST) 돌린다 — 안에 두면 wrangler 가 파일이 바뀔 때마다 다시 떠서 점검이 가끔 깨진다.
     wrangler dev --local --persist-to /tmp/g3   →   PERSIST=/tmp/g3 node tools/test-api.mjs */
/* Worker API 점검 — `npx wrangler dev` 를 띄우고, 빈 로컬 DB에서 `node tools/test-api.mjs`
   권한 규칙(남의 기록을 못 보고 못 고치는지)을 중심으로 본다. */
import { execFileSync } from 'node:child_process';
import bcrypt from 'bcryptjs';
const B = process.env.BASE || 'http://localhost:8787';
const sql = (q) => { const o = execFileSync('npx', ['wrangler', 'd1', 'execute', 'geogl3', '--local', ...(process.env.PERSIST ? ['--persist-to', process.env.PERSIST] : []), '--json', '--command', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); return JSON.parse(o.slice(o.indexOf('[')))[0].results; };
let bad = 0;
const ok = (name, c, x) => { console.log((c ? '  ok  ' : ' FAIL ') + name + (c ? '' : ' → ' + JSON.stringify(x))); if (!c) bad++; };
function client() {
  let jar = {};
  return async (path, body, opt = {}) => {
    const r = await fetch(B + path, { method: opt.method || (body === undefined ? 'GET' : 'POST'), redirect: 'manual',
      headers: { cookie: Object.entries(jar).map(([k, v]) => k + '=' + v).join('; '), 'content-type': opt.type || 'application/json', ...(opt.headers || {}) },
      body: body === undefined ? undefined : (opt.raw ? body : JSON.stringify(body)) });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1); }
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
    return { s: r.status, j, h: r.headers, t };
  };
}
const db = (c, q) => c('/api/db', q);
const a = client(), b = client(), guest = client();

let r = await a('/api/auth/signup', { email: 'a@test.kr', password: 'secret1' });
ok('가입', r.s === 200 && r.j.session.user.id, r.j); const A = r.j.session.user.id;
r = await b('/api/auth/signup', { email: 'b@test.kr', password: 'secret2' }); const Bid = r.j.session.user.id;
ok('같은 메일 재가입 막힘', (await guest('/api/auth/signup', { email: 'A@test.kr', password: 'secret1' })).s === 400);
ok('세션 확인', (await a('/api/auth/session')).j.session.user.id === A);
ok('게스트 세션 없음', (await guest('/api/auth/session')).j.session === null);
ok('틀린 비밀번호', (await guest('/api/auth/login', { email: 'a@test.kr', password: 'nope99' })).s === 400);
r = await db(a, { table: 'profiles', op: 'insert', values: { id: Bid, nickname: '물까치' }, single: 'single' });
ok('프로필은 세션 사용자로만', r.j.data.id === A && r.j.data.nickname === '물까치', r.j);
r = await db(b, { table: 'profiles', op: 'insert', values: { nickname: '물까치' }, single: 'single' });
ok('닉네임 겹치면 뒤에 숫자', /^물까치_\d{4}$/.test(r.j.data.nickname), r.j);
r = await db(b, { table: 'profiles', op: 'update', values: { nickname: '물까치' }, filters: [['id', 'eq', Bid]] });
ok('닉네임 중복 수정 막힘', /duplicate/.test(r.j.error?.message || ''), r.j);
await db(b, { table: 'profiles', op: 'update', values: { is_admin: true, nickname: '비' }, filters: [['id', 'eq', A]] });
ok('관리자 승격·남의 프로필 수정 불가', sql(`select nickname n,is_admin a from profiles where id='${A}'`)[0].n === '물까치' && sql(`select is_admin a from profiles where id='${Bid}'`)[0].a === 0);

await db(a, { table: 'scores', op: 'insert', values: { user_id: Bid, category: 'name', scope: 'all', correct: 8, total: 10, accuracy: 80, points: 8, cont_stats: { as: { correct: 8, total: 10 } } } });
r = await db(a, { table: 'scores', op: 'select', columns: 'id,category,accuracy,cont_stats,is_retry', filters: [['user_id', 'eq', A]] });
ok('점수 저장·읽기', r.j.data.length === 1 && r.j.data[0].cont_stats.as.correct === 8 && r.j.data[0].is_retry === false, r.j);
ok('남의 점수 안 보임', (await db(b, { table: 'scores', op: 'select', filters: [['user_id', 'eq', A]] })).j.data.length === 0);
ok('게스트 점수 막힘', (await db(guest, { table: 'scores', op: 'select' })).s === 401);
ok('점수 삭제 불가', (await db(a, { table: 'scores', op: 'delete', filters: [['id', 'eq', 1]] })).s === 403);
r = await a('/api/rpc/app_leaderboard', {}); ok('랭킹', r.j.data.length === 1 && r.j.data[0].nickname === '물까치', r.j);
ok('게스트 랭킹 막힘', (await guest('/api/rpc/app_leaderboard', {})).s === 401);

await db(a, { table: 'user_data', op: 'upsert', values: { user_id: Bid, key: 'abyss_fav', data: { x: 1 } } });
await db(a, { table: 'user_data', op: 'upsert', values: { key: 'abyss_fav', data: { x: 2 } } });
r = await db(a, { table: 'user_data', op: 'select', columns: 'key,data', filters: [['key', 'in', ['abyss_wrong', 'abyss_fav']]] });
ok('user_data 덮어쓰기', r.j.data.length === 1 && r.j.data[0].data.x === 2, r.j);
ok('user_data 남의 것 안 보임', (await db(b, { table: 'user_data', op: 'select' })).j.data.length === 0);

await db(a, { table: 'wiki_edits', op: 'insert', values: { iso: 'kr', proposed_fact: '반도 국가입니다.', status: 'approved' } });
ok('제안은 항상 대기로', sql('select status s from wiki_edits')[0].s === 'pending');
ok('일반인 승인 불가', (await a('/api/rpc/approve_wiki_edit', { edit_id: 1 })).s === 403);
ok('일반인 대기목록 빈값', (await a('/api/rpc/wiki_pending_edits', {})).j.data.length === 0);
sql(`update profiles set is_admin=1 where id='${Bid}'`);
ok('관리자 대기목록', (await b('/api/rpc/wiki_pending_edits', {})).j.data.length === 1);
ok('관리자 승인', (await b('/api/rpc/approve_wiki_edit', { edit_id: 1 })).j.error === null);
r = await guest('/api/rpc/wiki_facts_all', {}); ok('위키 설명은 제안자 이름으로', r.j.data[0].user_nickname === '물까치', r.j);
await db(a, { table: 'wiki_comments', op: 'insert', values: { iso: 'kr', body: "안녕'); drop table users;--" } });
r = await guest('/api/rpc/wiki_comments_for', { p_iso: 'kr' }); ok('댓글(특수문자 그대로)', r.j.data[0].body.includes('drop table'), r.j);
ok('일반인 답글 불가', (await db(a, { table: 'wiki_comments', op: 'insert', values: { iso: 'kr', body: '답', parent_id: 1 } })).s === 403);
ok('게스트 댓글 불가', (await db(guest, { table: 'wiki_comments', op: 'insert', values: { iso: 'kr', body: 'x' } })).s === 401);
await guest('/api/rpc/wiki_record_view', { p_iso: 'kr' }); await guest('/api/rpc/wiki_record_view', { p_iso: 'kr' });
ok('조회수', (await guest('/api/rpc/wiki_view_counts_all', {})).j.data[0].views === 2);

ok('없는 표 거부', (await db(a, { table: 'users', op: 'select' })).s === 400);
r = await db(a, { table: 'scores', op: 'select', columns: '(select pw_hash from users),id' });
ok('열 이름 주입 막힘', r.j.data.every((x) => Object.keys(x).join() === 'id'), r.j);
ok('다른 출처 쓰기 막힘', (await a('/api/auth/logout', {}, { headers: { origin: 'https://evil.example' } })).s === 403);

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
ok('사진 올리기', (await a('/api/avatar', png, { raw: true, type: 'image/png' })).j.data.publicUrl === '/api/avatar/' + A);
ok('사진 보기', (await guest('/api/avatar/' + A)).h.get('content-type') === 'image/png');
ok('SVG 거부', (await a('/api/avatar', '<svg/>', { raw: true, type: 'image/svg+xml' })).s === 400);

/* 옮겨 온 Supabase 비밀번호(bcrypt) → 첫 로그인 뒤 새 방식으로 */
sql(`insert into users(id,email,email_verified,pw_hash) values('11111111-1111-4111-8111-111111111111','old@test.kr',1,'${bcrypt.hashSync('oldpass', 10)}')`);
const old = client();
r = await old('/api/auth/login', { email: 'old@test.kr', password: 'oldpass' }); ok('옛 비밀번호로 로그인', r.s === 200, r.j);
ok('해시 갈아끼움', sql(`select pw_hash h from users where email='old@test.kr'`)[0].h.startsWith('pbkdf2$'));
ok('바뀐 뒤에도 로그인', (await old('/api/auth/login', { email: 'old@test.kr', password: 'oldpass' })).s === 200);
await a('/api/auth/logout', {}); ok('로그아웃', (await a('/api/auth/session')).j.session === null);
ok('구글 미설정 안내', (await guest('/api/auth/google?next=/')).s === 503 || (await guest('/api/auth/google?next=/')).s === 302);
let last; for (let i = 0; i < 14; i++) last = (await guest('/api/auth/login', { email: 'a@test.kr', password: 'zzzzzz' })).s;
ok('반복 로그인 제한(429)', last === 429, last);
console.log(bad ? `\n실패 ${bad}개` : '\n모두 통과'); process.exit(bad ? 1 : 0);
