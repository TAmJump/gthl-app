// GO TO HAPPY LIFE 生活支援アプリ API（Cloudflare Worker + D1）
import catalog from '../../docs/catalog.json';

const CONSENT_VERSION = '2026-11-v1';
const SESSION_DAYS = 30;
const CERT_DAYS = 30;
const CONTRACT_CATEGORIES = ['死後事務', '生活支援', '身元保証', '財産管理', '任意後見', '遺言'];
const REQUEST_STATUS = ['received', 'quoted', 'approved', 'started', 'done', 'cancelled'];

// ---------- 共通 ----------
const now = () => new Date().toISOString();
const addDays = (d) => new Date(Date.now() + d * 864e5).toISOString();
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randToken = (n = 32) => {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const uid = (p) => p + '-' + randToken(9);

class HttpError extends Error {
  constructor(status, message, code = '') { super(message); this.status = status; this.code = code; }
}

function corsHeaders(env, req) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (allowed[0] || ''),
    ...(ok ? { 'Access-Control-Allow-Credentials': 'true' } : {}),
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });

async function body(req) {
  try { return await req.json(); } catch { throw new HttpError(400, 'JSONの形式が正しくありません'); }
}

const str = (v, max = 200) => (v == null ? '' : String(v).trim().slice(0, max));

// ---------- 暗号化（要配慮情報） ----------
async function dataKey(env) {
  if (!env.DATA_KEY) throw new HttpError(500, 'DATA_KEY が未設定です');
  return crypto.subtle.importKey('raw', unb64(env.DATA_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(env, text) {
  if (text == null || text === '') return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await dataKey(env), enc.encode(String(text)));
  return b64(iv) + '.' + b64(ct);
}
async function open(env, sealed) {
  if (!sealed) return '';
  const [iv, ct] = sealed.split('.');
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await dataKey(env), unb64(ct));
  return new TextDecoder().decode(pt);
}

// ---------- パスワード ----------
async function hashPassword(password, saltB64) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256);
  return { hash: b64(bits), salt: b64(salt) };
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// ---------- 監査ログ ----------
async function audit(env, actor, action, target = null, detail = null) {
  await env.DB.prepare('INSERT INTO audit_log(at,actor,action,target,detail) VALUES (?,?,?,?,?)')
    .bind(now(), actor, action, target, detail ? JSON.stringify(detail).slice(0, 1000) : null).run();
}

async function nextId(env, name, prefix, width) {
  const row = await env.DB.prepare('UPDATE counters SET value = value + 1 WHERE name = ? RETURNING value').bind(name).first();
  return prefix + String(row.value).padStart(width, '0');
}

// ---------- 認証 ----------
async function rateLimit(env, key, limit = 8, windowMin = 15) {
  const row = await env.DB.prepare('SELECT count, window_start FROM login_attempts WHERE key = ?').bind(key).first();
  const t = Date.now();
  if (!row || t - Date.parse(row.window_start) > windowMin * 6e4) {
    await env.DB.prepare('INSERT OR REPLACE INTO login_attempts(key,count,window_start) VALUES (?,?,?)').bind(key, 1, now()).run();
    return;
  }
  if (row.count >= limit) throw new HttpError(429, 'しばらく時間をおいて再度お試しください');
  await env.DB.prepare('UPDATE login_attempts SET count = count + 1 WHERE key = ?').bind(key).run();
}

async function createSession(env, memberId) {
  const token = randToken(32);
  await env.DB.prepare('INSERT INTO sessions(token_hash,member_id,expires_at,created_at) VALUES (?,?,?,?)')
    .bind(await sha256(token), memberId, addDays(SESSION_DAYS), now()).run();
  return token;
}

// ログイン成功時の応答：Cookie にセッションを置く（トークンは本文に返さない）。
// 従来の接続先（Cookie不可）から呼ばれた場合だけ、本文でトークンを返し、画面はメモリにのみ保持する
async function loginResponse(env, req, memberId, payload, status = 200, tokenMode = '') {
  await dropCurrentSession(env, req);
  const token = await createSession(env, memberId);
  const memoryMode = tokenMode === 'memory' && !new URL(req.url).hostname.endsWith('115en.com');
  return json({ ...payload, ...(memoryMode ? { token } : {}) }, status, { 'Set-Cookie': cookieOf(COOKIE, token, SESSION_DAYS * 86400) });
}
// ログインのたびにセッションを作り直す（以前のCookieセッションは破棄）
async function dropCurrentSession(env, req) {
  const old = readCookie(req, COOKIE);
  if (/^[A-Za-z0-9_-]{20,}$/.test(old)) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(old)).run();
}
// ログイン・登録は許可したサイトからだけ受け付ける（他サイトから勝手にログインさせる攻撃の対策）
function requireOrigin(env, req) {
  if (!originAllowed(env, req)) throw new HttpError(403, 'この操作は許可されていません');
}

// セッションCookie（LINEログイン用）。HttpOnly・Secure・SameSite=Lax。画面のJavaScriptからは読めない
const COOKIE = '__Host-gl';
const PEND_COOKIE = '__Host-gl-pend';
const cookieOf = (name, v, ageSec) => `${name}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${ageSec}`;
function readCookie(req, name) {
  for (const part of (req.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}
function originAllowed(env, req) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean);
  return allowed.includes(req.headers.get('Origin') || '');
}

async function auth(env, req, roles = null) {
  const h = req.headers.get('Authorization') || '';
  let token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) {
    token = readCookie(req, COOKIE);
    // Cookie での更新操作は、許可したサイトからの送信だけ受け付ける（CSRF対策）
    if (token && req.method !== 'GET' && !originAllowed(env, req)) throw new HttpError(403, 'この操作は許可されていません');
  }
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) throw new HttpError(401, 'ログインしてください');
  const row = await env.DB.prepare(
    `SELECT m.* , s.expires_at, s.mfa_at, s.token_hash AS sess_hash FROM sessions s JOIN members m ON m.id = s.member_id WHERE s.token_hash = ?`
  ).bind(await sha256(token)).first();
  if (!row || Date.parse(row.expires_at) < Date.now() || row.status !== 'active') throw new HttpError(401, 'ログインの有効期限が切れています');
  if (roles && !roles.includes(row.role)) throw new HttpError(403, 'この操作の権限がありません');
  return row;
}

// ふりがな（ひらがな・カタカナ）とローマ字氏名（英大文字）は必須
const KANA_RE = /^[\u3041-\u3096\u30a1-\u30f6ー・\s\u3000]+$/;
const normRoman = (v) => String(v || '').replace(/\u3000/g, ' ').toUpperCase().replace(/[^A-Z '\-.]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
// 氏名の表記ルール：ローマ字は全員必須。ふりがなは氏名に漢字が含まれる場合だけ必須
// （かなだけの氏名は氏名をそのままふりがなに。アルファベットの氏名は任意）。国籍は記録のみで、必須・任意には関係しない
const KANJI_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆]/;
function needNames(b) {
  const nat = b.nationality === 'JP' || b.nationality === 'OTHER' ? b.nationality : '';
  if (!nat) throw new HttpError(400, '国籍を選んでください');
  const name = str(b.name, 80);
  let kana = str(b.name_kana, 80);
  if (!kana && name && KANA_RE.test(name)) kana = name;
  const roman = normRoman(b.name_roman);
  if (kana && !KANA_RE.test(kana)) throw new HttpError(400, 'ふりがなを、ひらがな・カタカナで入力してください');
  if (KANJI_RE.test(name) && !kana) throw new HttpError(400, '氏名に漢字がある場合は、ふりがなを入力してください');
  if (!roman) throw new HttpError(400, '氏名のローマ字を入力してください');
  return { kana, roman, nat };
}
async function saveRoman(env, id, nm) {
  try { await env.DB.prepare('UPDATE members SET name_roman = ? WHERE id = ?').bind(nm.roman, id).run(); } catch (e) { /* 0005 未適用 */ }
  try { await env.DB.prepare('UPDATE members SET nationality = ? WHERE id = ?').bind(nm.nat, id).run(); } catch (e) { /* 0006 未適用 */ }
}

const publicMember = (m) => ({
  id: m.id, email: String(m.email || '').startsWith('line:') ? '' : m.email, role: m.role, name: m.name, name_kana: m.name_kana, name_roman: m.name_roman || '', nationality: m.nationality || '', birthdate: m.birthdate,
  phone: m.phone, lang: m.lang, identity_status: m.identity_status, identity_method: m.identity_method,
  identity_at: m.identity_at, created_at: m.created_at,
});

// ---------- ハンドラ ----------
const routes = [];
const route = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

route('GET', '/api/health', async () => json({ ok: true, consent_version: CONSENT_VERSION }));

route('POST', '/api/auth/register', async (env, req) => {
  requireOrigin(env, req);
  const b = await body(req);
  const email = str(b.email, 200).toLowerCase();
  const password = String(b.password || '');
  const name = str(b.name, 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'メールアドレスを確認してください');
  if (password.length < 8 || !/[a-z]/.test(password) || !/[0-9]/.test(password))
    throw new HttpError(400, 'パスワードは英小文字と数字を含む8文字以上にしてください');
  if (!name) throw new HttpError(400, '氏名を入力してください');
  const nm = needNames(b);
  if (b.consent !== CONSENT_VERSION) throw new HttpError(400, '利用規約・プライバシーポリシーへの同意が必要です');
  await rateLimit(env, 'reg:' + (req.headers.get('CF-Connecting-IP') || 'x'), 10, 60);
  const exists = await env.DB.prepare('SELECT id FROM members WHERE email = ?').bind(email).first();
  if (exists) throw new HttpError(409, 'このメールアドレスは登録済みです');
  const { hash, salt } = await hashPassword(password);
  const id = await nextId(env, 'member', 'GTHL-', 6);
  const t = now();
  await env.DB.prepare(
    `INSERT INTO members(id,email,pass_hash,pass_salt,name,name_kana,birthdate,phone,lang,consent_version,consent_at,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(id, email, hash, salt, name, nm.kana, str(b.birthdate, 10), str(b.phone, 20), LANG_CODES.includes(b.lang) ? b.lang : 'ja',
    CONSENT_VERSION, t, t, t).run();
  await saveRoman(env, id, nm);
  await recordConsent(env, id, CONSENT_VERSION, LANG_CODES.includes(b.lang) ? b.lang : 'ja', 'register');
  await audit(env, id, 'member.register', id);
  const m = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(id).first();
  return loginResponse(env, req, id, { member: publicMember(m) }, 201, b.token_mode);
});

route('POST', '/api/auth/login', async (env, req) => {
  requireOrigin(env, req);
  const b = await body(req);
  const email = str(b.email, 200).toLowerCase();
  await rateLimit(env, 'login:' + email);
  const m = await env.DB.prepare('SELECT * FROM members WHERE email = ? AND status = ?').bind(email, 'active').first();
  const { hash } = await hashPassword(String(b.password || ''), m ? m.pass_salt : undefined);
  if (!m || !safeEqual(hash, m.pass_hash)) throw new HttpError(401, 'メールアドレスまたはパスワードが違います');
  await env.DB.prepare('DELETE FROM login_attempts WHERE key = ?').bind('login:' + email).run();
  await audit(env, m.id, 'auth.login', m.id);
  return loginResponse(env, req, m.id, { member: publicMember(m) }, 200, b.token_mode);
});

// 以前の版で端末に保存したトークンを Cookie のセッションに切り替える（古いトークンは破棄）
route('POST', '/api/auth/session-cookie', async (env, req) => {
  requireOrigin(env, req);
  const h = req.headers.get('Authorization') || '';
  const old = h.startsWith('Bearer ') ? h.slice(7) : '';
  const m = await auth(env, req);
  if (old) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(old)).run();
  await audit(env, m.id, 'auth.session_cookie', m.id);
  return loginResponse(env, req, m.id, { ok: true });
});

route('POST', '/api/auth/logout', async (env, req) => {
  const h = req.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : readCookie(req, COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'Set-Cookie': cookieOf(COOKIE, '', 0) });
});

route('GET', '/api/me', async (env, req) => {
  const m = await auth(env, req);
  const counts = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM contracts WHERE member_id = ?1) AS contracts,
            (SELECT COUNT(*) FROM requests WHERE member_id = ?1 AND status NOT IN ('done','cancelled')) AS open_requests,
            (SELECT COUNT(*) FROM pets WHERE member_id = ?1) AS pets`
  ).bind(m.id).first();
  const line = await env.DB.prepare('SELECT linked_at FROM line_identities WHERE member_id = ?').bind(m.id).first().catch(() => null);
  return json({
    member: { ...publicMember(m), address: await open(env, m.address_enc), emergency: await open(env, m.emergency_enc),
      line_linked: !!line, line_linked_at: line ? line.linked_at : null, has_password: !!m.pass_hash, consent_ok: m.consent_version === CONSENT_VERSION },
    counts,
  });
});

route('PUT', '/api/me', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  const nm = needNames(b);
  await env.DB.prepare(
    `UPDATE members SET name=?, name_kana=?, birthdate=?, phone=?, lang=?, address_enc=?, emergency_enc=?, updated_at=? WHERE id=?`
  ).bind(str(b.name, 80) || m.name, nm.kana, str(b.birthdate, 10), str(b.phone, 20), LANG_CODES.includes(b.lang) ? b.lang : 'ja',
    await seal(env, str(b.address, 300)), await seal(env, str(b.emergency, 300)), now(), m.id).run();
  await saveRoman(env, m.id, nm);
  await audit(env, m.id, 'member.update', m.id);
  return json({ ok: true });
});

// 規約・プライバシーの改定後の再同意
route('POST', '/api/me/consent', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  if (b.consent !== CONSENT_VERSION) throw new HttpError(400, '利用規約・プライバシーポリシーへの同意が必要です');
  const t = now();
  await env.DB.prepare('UPDATE members SET consent_version = ?, consent_at = ?, updated_at = ? WHERE id = ?').bind(CONSENT_VERSION, t, t, m.id).run();
  await recordConsent(env, m.id, CONSENT_VERSION, LANG_CODES.includes(b.lang) ? b.lang : 'ja', 'reconsent');
  await audit(env, m.id, 'member.reconsent', m.id, { version: CONSENT_VERSION });
  return json({ ok: true });
});

// 表示言語の保存（言語切替のたび。他の登録情報は変えない）
const LANG_CODES = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'vi', 'id', 'th', 'fil', 'ne'];
route('PATCH', '/api/me/lang', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  if (!LANG_CODES.includes(b.lang)) throw new HttpError(400, '言語の指定が正しくありません');
  await env.DB.prepare('UPDATE members SET lang = ?, updated_at = ? WHERE id = ?').bind(b.lang, now(), m.id).run();
  return json({ ok: true });
});

route('POST', '/api/me/withdraw', async (env, req) => {
  const m = await auth(env, req);
  await env.DB.prepare(`UPDATE members SET status='withdrawn', updated_at=? WHERE id=?`).bind(now(), m.id).run();
  await env.DB.prepare(`UPDATE certificates SET revoked_at=? WHERE member_id=? AND revoked_at IS NULL`).bind(now(), m.id).run();
  await env.DB.prepare('DELETE FROM sessions WHERE member_id = ?').bind(m.id).run();
  await env.DB.prepare('DELETE FROM line_identities WHERE member_id = ?').bind(m.id).run();
  // 家財の意思登録は撤回の版を追加（記録は残す）
  try { const le = await estateLatest(env, m.id); if (le && le.status !== 'REVOKED') await estateAdd(env, m.id, 'REVOKED', JSON.parse((await open(env, le.data_enc)) || '{}')); } catch (e) { /* 0007 未適用 */ }
  await audit(env, m.id, 'member.withdraw', m.id);
  return json({ ok: true }, 200, { 'Set-Cookie': cookieOf(COOKIE, '', 0) });
});

// ---------- 証明書 ----------
route('GET', '/api/certificates', async (env, req) => {
  const m = await auth(env, req);
  const { results } = await env.DB.prepare(
    'SELECT id, scope, issued_at, expires_at, revoked_at FROM certificates WHERE member_id = ? ORDER BY issued_at DESC LIMIT 20'
  ).bind(m.id).all();
  return json({ certificates: results });
});

route('POST', '/api/certificates', async (env, req) => {
  const m = await auth(env, req);
  const t = now();
  // 有効な証明書は1枚だけにする（再発行時は旧証明書を失効）
  await env.DB.prepare('UPDATE certificates SET revoked_at = ? WHERE member_id = ? AND revoked_at IS NULL').bind(t, m.id).run();
  const id = await nextId(env, 'cert', 'C' + t.slice(2, 4) + '-', 7);
  const token = randToken(24);
  await env.DB.prepare('INSERT INTO certificates(id,member_id,token_hash,issued_at,expires_at) VALUES (?,?,?,?,?)')
    .bind(id, m.id, await sha256(token), t, addDays(CERT_DAYS)).run();
  await audit(env, m.id, 'cert.issue', id);
  return json({ id, token, issued_at: t, expires_at: addDays(CERT_DAYS) }, 201);
});

route('POST', '/api/certificates/:id/revoke', async (env, req, p) => {
  const m = await auth(env, req);
  const r = await env.DB.prepare('UPDATE certificates SET revoked_at = ? WHERE id = ? AND member_id = ? AND revoked_at IS NULL')
    .bind(now(), p.id, m.id).run();
  if (!r.meta.changes) throw new HttpError(404, '有効な証明書が見つかりません');
  await audit(env, m.id, 'cert.revoke', p.id);
  return json({ ok: true });
});

// 第三者照会（ログイン不要）。表示は必要最小限。
route('GET', '/api/verify/:token', async (env, req, p) => {
  await rateLimit(env, 'verify:' + (req.headers.get('CF-Connecting-IP') || 'x'), 60, 10);
  const c = await env.DB.prepare(
    `SELECT c.*, m.name, m.identity_status, m.identity_at, m.status AS member_status FROM certificates c
     JOIN members m ON m.id = c.member_id WHERE c.token_hash = ?`
  ).bind(await sha256(p.token)).first();
  if (!c) return json({ valid: false, reason: 'not_found' }, 404);
  let state = 'valid';
  if (c.revoked_at) state = 'revoked';
  else if (Date.parse(c.expires_at) < Date.now()) state = 'expired';
  else if (c.member_status !== 'active') state = 'withdrawn';
  await env.DB.prepare('INSERT INTO cert_lookups(certificate_id,looked_at,result) VALUES (?,?,?)').bind(c.id, now(), state).run();
  const out = { valid: state === 'valid', state, certificate_id: c.id, issued_at: c.issued_at, expires_at: c.expires_at };
  if (state === 'valid') {
    Object.assign(out, {
      name: c.name,
      identity_verified: c.identity_status === 'verified',
      identity_at: c.identity_at,
      registered: true,
      // MVPでは保証・緊急対応・代理権は証明書の対象外
      guarantee: 'none', emergency_contract: 'none', medical_consent_or_agency: 'none',
    });
  }
  return json(out);
});

// ---------- 生活支援の申込 ----------
route('GET', '/api/requests', async (env, req) => {
  const m = await auth(env, req);
  const { results } = await env.DB.prepare(
    `SELECT id, catalog_id, catalog_name, preferred_at, status, quote_amount, quote_note, approved_at, received_at, started_at, done_at
     FROM requests WHERE member_id = ? ORDER BY received_at DESC LIMIT 100`
  ).bind(m.id).all();
  return json({ requests: results });
});

route('POST', '/api/requests', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  const item = catalog.find((c) => c.id === Number(b.catalog_id));
  if (!item) throw new HttpError(400, '支援項目が見つかりません');
  const id = uid('R');
  const t = now();
  await env.DB.prepare(
    `INSERT INTO requests(id,member_id,catalog_id,catalog_name,note_enc,preferred_at,received_at,updated_at) VALUES (?,?,?,?,?,?,?,?)`
  ).bind(id, m.id, item.id, item.field + '／' + item.name, await seal(env, str(b.note, 2000)), str(b.preferred_at, 40), t, t).run();
  await audit(env, m.id, 'request.create', id, { catalog_id: item.id });
  return json({ id, status: 'received', received_at: t }, 201);
});

route('POST', '/api/requests/:id/approve', async (env, req, p) => {
  const m = await auth(env, req);
  const r = await env.DB.prepare(
    `UPDATE requests SET status='approved', approved_at=?, updated_at=? WHERE id=? AND member_id=? AND status='quoted'`
  ).bind(now(), now(), p.id, m.id).run();
  if (!r.meta.changes) throw new HttpError(409, '見積の確認ができる状態ではありません');
  await audit(env, m.id, 'request.approve', p.id);
  return json({ ok: true });
});

route('POST', '/api/requests/:id/cancel', async (env, req, p) => {
  const m = await auth(env, req);
  const r = await env.DB.prepare(
    `UPDATE requests SET status='cancelled', updated_at=? WHERE id=? AND member_id=? AND status IN ('received','quoted','approved')`
  ).bind(now(), p.id, m.id).run();
  if (!r.meta.changes) throw new HttpError(409, 'この申込は取り消しできません');
  await audit(env, m.id, 'request.cancel', p.id);
  return json({ ok: true });
});

// ---------- ペット ----------
route('GET', '/api/pets', async (env, req) => {
  const m = await auth(env, req);
  const { results } = await env.DB.prepare('SELECT * FROM pets WHERE member_id = ? ORDER BY alive DESC, created_at').bind(m.id).all();
  const pets = [];
  for (const r of results) { const { care_enc, ...rest } = r; pets.push({ ...rest, care: await open(env, care_enc) }); }
  return json({ pets });
});

async function petFields(env, b) {
  return [str(b.name, 60), str(b.species, 40), Number(b.birth_year) || null, b.alive === false || b.alive === 0 ? 0 : 1,
    str(b.vet, 200), await seal(env, str(b.care, 2000)), str(b.caretaker, 200), b.caretaker_consent ? 1 : 0, str(b.after_wish, 1000)];
}

route('POST', '/api/pets', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  if (!str(b.name)) throw new HttpError(400, '名前を入力してください');
  const id = uid('P');
  const t = now();
  await env.DB.prepare(
    `INSERT INTO pets(id,member_id,name,species,birth_year,alive,vet,care_enc,caretaker,caretaker_consent,after_wish,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(id, m.id, ...(await petFields(env, b)), t, t).run();
  await audit(env, m.id, 'pet.create', id);
  return json({ id }, 201);
});

route('PUT', '/api/pets/:id', async (env, req, p) => {
  const m = await auth(env, req);
  const b = await body(req);
  const r = await env.DB.prepare(
    `UPDATE pets SET name=?,species=?,birth_year=?,alive=?,vet=?,care_enc=?,caretaker=?,caretaker_consent=?,after_wish=?,updated_at=?
     WHERE id=? AND member_id=?`
  ).bind(...(await petFields(env, b)), now(), p.id, m.id).run();
  if (!r.meta.changes) throw new HttpError(404, '見つかりません');
  await audit(env, m.id, 'pet.update', p.id);
  return json({ ok: true });
});

route('DELETE', '/api/pets/:id', async (env, req, p) => {
  const m = await auth(env, req);
  await env.DB.prepare('DELETE FROM pets WHERE id = ? AND member_id = ?').bind(p.id, m.id).run();
  await audit(env, m.id, 'pet.delete', p.id);
  return json({ ok: true });
});

// ---------- 生前・死後の希望 ----------
route('GET', '/api/wishes', async (env, req) => {
  const m = await auth(env, req);
  const w = await env.DB.prepare('SELECT * FROM wishes WHERE member_id = ?').bind(m.id).first();
  if (!w) return json({ wishes: null });
  return json({
    wishes: {
      medical: await open(env, w.medical_enc), contact: await open(env, w.contact_enc), funeral: w.funeral,
      belongings: w.belongings, message: await open(env, w.message_enc), updated_at: w.updated_at,
    },
  });
});

route('PUT', '/api/wishes', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  await env.DB.prepare(
    `INSERT INTO wishes(member_id,medical_enc,contact_enc,funeral,belongings,message_enc,updated_at) VALUES (?,?,?,?,?,?,?)
     ON CONFLICT(member_id) DO UPDATE SET medical_enc=excluded.medical_enc, contact_enc=excluded.contact_enc,
     funeral=excluded.funeral, belongings=excluded.belongings, message_enc=excluded.message_enc, updated_at=excluded.updated_at`
  ).bind(m.id, await seal(env, str(b.medical, 2000)), await seal(env, str(b.contact, 1000)), str(b.funeral, 2000),
    str(b.belongings, 2000), await seal(env, str(b.message, 3000)), now()).run();
  await audit(env, m.id, 'wishes.update', m.id);
  return json({ ok: true });
});

// ---------- 契約の横断管理（他社契約を含む） ----------
route('GET', '/api/contracts', async (env, req) => {
  const m = await auth(env, req);
  const { results } = await env.DB.prepare('SELECT * FROM contracts WHERE member_id = ? ORDER BY category, created_at').bind(m.id).all();
  const byCat = {};
  results.forEach((c) => (byCat[c.category] = (byCat[c.category] || 0) + 1));
  const overlaps = Object.entries(byCat).filter(([, n]) => n > 1).map(([category, count]) => ({ category, count }));
  return json({ contracts: results, overlaps, categories: CONTRACT_CATEGORIES });
});

route('POST', '/api/contracts', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  if (!str(b.provider)) throw new HttpError(400, '契約先を入力してください');
  if (!CONTRACT_CATEGORIES.includes(b.category)) throw new HttpError(400, '業務区分を選んでください');
  const id = uid('K');
  const t = now();
  await env.DB.prepare(
    'INSERT INTO contracts(id,member_id,provider,category,signed_on,ends_on,note,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
  ).bind(id, m.id, str(b.provider, 120), b.category, str(b.signed_on, 10), str(b.ends_on, 10), str(b.note, 1000), t, t).run();
  await audit(env, m.id, 'contract.create', id, { category: b.category });
  return json({ id }, 201);
});

route('DELETE', '/api/contracts/:id', async (env, req, p) => {
  const m = await auth(env, req);
  await env.DB.prepare('DELETE FROM contracts WHERE id = ? AND member_id = ?').bind(p.id, m.id).run();
  await audit(env, m.id, 'contract.delete', p.id);
  return json({ ok: true });
});

// ---------- 任意寄付（Square） ----------
route('POST', '/api/donations', async (env, req) => {
  let member = null;
  try { member = await auth(env, req); } catch { /* 非会員も寄付可 */ }
  const b = await body(req);
  const amount = Math.floor(Number(b.amount));
  const frequency = b.frequency === 'monthly' ? 'monthly' : 'once';
  if (!(amount >= 100 && amount <= 1000000)) throw new HttpError(400, '金額は100円以上で指定してください');
  if (!env.SQUARE_ACCESS_TOKEN || !env.SQUARE_LOCATION_ID) {
    return json({ ready: false, message: '寄付の受付は準備中です' });
  }
  const id = uid('D');
  const base = env.SQUARE_ENV === 'production' ? 'https://connect.squareup.com' : 'https://connect.squareupsandbox.com';
  const payload = {
    idempotency_key: id,
    quick_pay: {
      name: frequency === 'monthly' ? 'GO TO HAPPY LIFE ご支援（毎月・初回）' : 'GO TO HAPPY LIFE ご支援',
      price_money: { amount, currency: 'JPY' },
      location_id: env.SQUARE_LOCATION_ID,
    },
    checkout_options: { redirect_url: (env.APP_URL || '') + '/#/donate?done=1' },
    payment_note: 'donation:' + id,
  };
  const res = await fetch(base + '/v2/online-checkout/payment-links', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.SQUARE_ACCESS_TOKEN, 'Content-Type': 'application/json', 'Square-Version': '2024-10-17' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, '決済画面の作成に失敗しました');
  await env.DB.prepare('INSERT INTO donations(id,member_id,amount,frequency,provider_ref,created_at) VALUES (?,?,?,?,?,?)')
    .bind(id, member ? member.id : null, amount, frequency, data.payment_link.order_id, now()).run();
  await audit(env, member ? member.id : 'public', 'donation.create', id, { amount, frequency });
  return json({ ready: true, url: data.payment_link.url });
});

// Square Webhook。同一Squareアカウントの他アプリの決済も届くため、application_id で絞り込む。
route('POST', '/api/square/webhook', async (env, req) => {
  const raw = await req.text();
  const sig = req.headers.get('x-square-hmacsha256-signature') || '';
  if (!env.SQUARE_WEBHOOK_KEY || !env.SQUARE_WEBHOOK_URL) throw new HttpError(503, 'not configured');
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SQUARE_WEBHOOK_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = b64(await crypto.subtle.sign('HMAC', key, enc.encode(env.SQUARE_WEBHOOK_URL + raw)));
  if (!safeEqual(mac, sig)) throw new HttpError(401, 'invalid signature');
  const ev = JSON.parse(raw);
  const pay = ev?.data?.object?.payment;
  if (!pay) return json({ ignored: true });
  if (env.SQUARE_APPLICATION_ID && pay.application_details?.application_id !== env.SQUARE_APPLICATION_ID) return json({ ignored: 'other_app' });
  if (pay.status === 'COMPLETED' && pay.order_id) {
    const r = await env.DB.prepare(`UPDATE donations SET status='paid', paid_at=? WHERE provider_ref=? AND status='pending'`)
      .bind(now(), pay.order_id).run();
    if (r.meta.changes) await audit(env, 'system', 'donation.paid', pay.order_id);
  }
  return json({ ok: true });
});

// ---------- 職員 ----------
route('GET', '/api/staff/summary', async (env, req) => {
  await staffAuth(env, req, ['staff', 'admin']);
  const r = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM members WHERE role='member' AND status='active') AS members,
            (SELECT COUNT(*) FROM members WHERE role='member' AND identity_status='verified') AS verified,
            (SELECT COUNT(*) FROM members WHERE role IN ('staff','admin') AND status='active') AS operators,
            (SELECT COUNT(*) FROM requests WHERE status IN ('received','quoted','approved','started')) AS open_requests,
            (SELECT COUNT(*) FROM requests WHERE status='received') AS new_requests,
            (SELECT COUNT(*) FROM certificates WHERE revoked_at IS NULL AND expires_at > ?) AS active_certs,
            (SELECT COALESCE(SUM(amount),0) FROM donations WHERE status='paid') AS donations_paid`
  ).bind(now()).first();
  return json(r);
});

route('GET', '/api/staff/requests', async (env, req) => {
  const s = await staffAuth(env, req, ['staff', 'admin']);
  const status = new URL(req.url).searchParams.get('status');
  const where = status && REQUEST_STATUS.includes(status) ? 'WHERE r.status = ?' : `WHERE r.status NOT IN ('done','cancelled')`;
  const stmt = env.DB.prepare(
    `SELECT r.*, m.name AS member_name, m.phone AS member_phone FROM requests r JOIN members m ON m.id = r.member_id
     ${where} ORDER BY r.received_at DESC LIMIT 200`
  );
  const { results } = await (status && REQUEST_STATUS.includes(status) ? stmt.bind(status) : stmt).all();
  const out = [];
  for (const r of results) { const { note_enc, ...rest } = r; out.push({ ...rest, note: await open(env, note_enc) }); }
  await audit(env, s.id, 'staff.requests.list', null, { status });
  return json({ requests: out });
});

route('PATCH', '/api/staff/requests/:id', async (env, req, p) => {
  const s = await staffAuth(env, req, ['staff', 'admin']);
  const b = await body(req);
  const r = await env.DB.prepare('SELECT * FROM requests WHERE id = ?').bind(p.id).first();
  if (!r) throw new HttpError(404, '見つかりません');
  const t = now();
  const sets = ['updated_at = ?'];
  const vals = [t];
  if (['done', 'cancelled'].includes(r.status) && (b.status || b.quote_amount != null)) throw new HttpError(409, '終了済みの申込です');
  if (b.status === 'done' && r.status !== 'started') throw new HttpError(409, '着手後に完了にしてください');
  if (b.quote_amount != null) {
    if (!['received', 'quoted'].includes(r.status)) throw new HttpError(409, '本人の同意後は見積を変更できません');
    const q = Math.floor(Number(b.quote_amount));
    if (!(q >= 0)) throw new HttpError(400, '見積額を確認してください');
    sets.push("quote_amount = ?", "quote_note = ?", "status = 'quoted'");
    vals.push(q, str(b.quote_note, 500));
  }
  if (b.status) {
    if (!['started', 'done', 'cancelled'].includes(b.status)) throw new HttpError(400, '状態の指定が正しくありません');
    if (b.status === 'started' && r.status !== 'approved' && !(r.quote_amount === 0 && r.status === 'quoted'))
      throw new HttpError(409, '本人の見積確認後に着手してください');
    sets.push('status = ?'); vals.push(b.status);
    if (b.status === 'started') { sets.push('started_at = ?'); vals.push(t); }
    if (b.status === 'done') { sets.push('done_at = ?'); vals.push(t); }
  }
  if (b.assignee != null) { sets.push('assignee = ?'); vals.push(str(b.assignee, 60)); }
  await env.DB.prepare(`UPDATE requests SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, p.id).run();
  await audit(env, s.id, 'staff.request.update', p.id, b);
  return json({ ok: true });
});

route('GET', '/api/staff/members', async (env, req) => {
  const s = await staffAuth(env, req, ['staff', 'admin']);
  const q = str(new URL(req.url).searchParams.get('q'), 60);
  const like = '%' + q + '%';
  const { results } = await env.DB.prepare(
    `SELECT id, name, name_kana, CASE WHEN email LIKE 'line:%' THEN '' ELSE email END AS email, phone, identity_status, identity_method, identity_at, status, created_at,
            EXISTS(SELECT 1 FROM line_identities l WHERE l.member_id = members.id) AS line_linked FROM members
     WHERE role = 'member' AND (?1 = '' OR id LIKE ?2 OR name LIKE ?2 OR name_kana LIKE ?2 OR email LIKE ?2)
     ORDER BY created_at DESC LIMIT 100`
  ).bind(q, like).all();
  await audit(env, s.id, 'staff.members.list', null, { q });
  return json({ members: results });
});

// 本人確認（JPKI導入までは職員による対面・書類確認を記録）
route('POST', '/api/staff/members/:id/identity', async (env, req, p) => {
  const s = await staffAuth(env, req, ['staff', 'admin']);
  const b = await body(req);
  const verified = b.verified !== false;
  await env.DB.prepare('UPDATE members SET identity_status=?, identity_method=?, identity_at=?, updated_at=? WHERE id=? AND role=?')
    .bind(verified ? 'verified' : 'unverified', verified ? 'staff_check' : null, verified ? now() : null, now(), p.id, 'member').run();
  await audit(env, s.id, 'staff.identity', p.id, { verified, method: 'staff_check', memo: str(b.memo, 200) });
  return json({ ok: true });
});

route('GET', '/api/staff/audit', async (env, req) => {
  await staffAuth(env, req, ['admin']);
  const { results } = await env.DB.prepare('SELECT * FROM audit_log ORDER BY id DESC LIMIT 300').all();
  return json({ audit: results });
});

route('POST', '/api/staff/role', async (env, req) => {
  const s = await staffAuth(env, req, ['admin']);
  const b = await body(req);
  if (!['member', 'staff', 'admin'].includes(b.role)) throw new HttpError(400, '権限の指定が正しくありません');
  if (b.member_id === s.id) throw new HttpError(400, '自分の権限は変更できません');
  const r = await env.DB.prepare('UPDATE members SET role=?, updated_at=? WHERE id=?').bind(b.role, now(), str(b.member_id, 20)).run();
  if (!r.meta.changes) throw new HttpError(404, '会員IDが見つかりません');
  // 職員・管理者でなくなった人の認証アプリ登録は消す（再び付与されたら登録し直し）
  if (b.role === 'member') await env.DB.prepare('DELETE FROM admin_totp WHERE member_id = ?').bind(str(b.member_id, 20)).run();
  await audit(env, s.id, 'staff.role', b.member_id, { role: b.role });
  return json({ ok: true });
});


// ---------- 管理者（ADMIN）：LINEまたはメールでログイン → 認証アプリ（TOTP）の確認コード ----------
// 初回だけ ADMIN_SETUP_TOKEN（secret）で管理者を登録。確認コードの有効時間は8時間。職員・管理者の操作はすべてMFA済みのセッションに限る
const MFA_SEC = 8 * 3600;
const mfaFresh = (s) => !!(s.mfa_at && Date.now() - Date.parse(s.mfa_at) < MFA_SEC * 1000);
async function staffAuth(env, req, roles) {
  const s = await auth(env, req, roles);
  if ((s.role === 'admin' || s.role === 'staff') && !mfaFresh(s)) throw new HttpError(403, '確認コードを入力してください', 'mfa_required');
  return s;
}
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(bytes) {
  let bits = 0, val = 0, out = '';
  for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
function b32dec(str) {
  let bits = 0, val = 0; const out = [];
  for (const c of str.replace(/=+$/, '')) { const i = B32.indexOf(c); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
async function totpAt(secret, counter) {
  const key = await crypto.subtle.importKey('raw', b32dec(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const msg = new Uint8Array(8); let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c & 255; c = Math.floor(c / 256); }
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, '0');
}
async function totpOk(secret, code) {
  if (!/^\d{6}$/.test(String(code || ''))) return false;
  const t = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) if (safeEqual(await totpAt(secret, t + d), String(code))) return true;
  return false;
}
const anyAdminEnrolled = async (env) => !!(await env.DB.prepare(
  "SELECT 1 FROM admin_totp t JOIN members m ON m.id = t.member_id WHERE t.enrolled_at IS NOT NULL AND m.role = 'admin' AND m.status = 'active' LIMIT 1").first());

route('GET', '/api/admin/state', async (env, req) => {
  const s = await auth(env, req);
  const own = await env.DB.prepare('SELECT enrolled_at FROM admin_totp WHERE member_id = ?').bind(s.id).first();
  const op = s.role === 'admin' || s.role === 'staff';
  return json({ id: s.id, name: s.name, role: s.role, claimed: await anyAdminEnrolled(env), is_admin: s.role === 'admin', is_staff: s.role === 'staff', enrolled: !!(own && own.enrolled_at), mfa: op && mfaFresh(s) });
});

// 認証アプリの登録開始：①管理者がまだ誰もいない → セットアップトークンが必要 ②管理者に指定済みで未登録の人 → そのまま
route('POST', '/api/admin/claim', async (env, req) => {
  const s = await auth(env, req);
  await rateLimit(env, 'admin-claim:' + s.id, 5, 15);
  const b = await body(req);
  const own = await env.DB.prepare('SELECT enrolled_at FROM admin_totp WHERE member_id = ?').bind(s.id).first();
  const op = s.role === 'admin' || s.role === 'staff';
  if (own && own.enrolled_at && op) throw new HttpError(409, '認証アプリは登録済みです', 'already_enrolled');
  if (!op) {
    if (await anyAdminEnrolled(env)) { await audit(env, s.id, 'admin.claim', s.id, { result: 'already_claimed' }); throw new HttpError(403, '管理者はすでに登録済みです。既存の管理者に権限の付与を依頼してください', 'already_claimed'); }
    const t = str(b.setup_token, 200);
    if (!env.ADMIN_SETUP_TOKEN || !t || !safeEqual(t, env.ADMIN_SETUP_TOKEN)) { await audit(env, s.id, 'admin.claim', s.id, { result: 'denied' }); throw new HttpError(403, 'セットアップトークンが違います', 'denied'); }
  }
  const secret = b32enc(crypto.getRandomValues(new Uint8Array(20)));
  await env.DB.prepare('INSERT OR REPLACE INTO admin_totp(member_id, secret_enc, enrolled_at, created_at) VALUES (?,?,NULL,?)').bind(s.id, await seal(env, secret), now()).run();
  await audit(env, s.id, 'admin.claim', s.id, { result: 'pending' });
  const label = encodeURIComponent('GOTOLIFE ADMIN:' + s.id);
  return json({ otpauth: `otpauth://totp/${label}?secret=${secret}&issuer=GOTOLIFE&digits=6&period=30`, secret });
});

route('POST', '/api/admin/mfa', async (env, req) => {
  const s = await auth(env, req);
  await rateLimit(env, 'admin-mfa:' + s.id, 8, 15);
  const b = await body(req);
  const row = await env.DB.prepare('SELECT secret_enc, enrolled_at FROM admin_totp WHERE member_id = ?').bind(s.id).first();
  if (!row) throw new HttpError(403, 'この画面の権限がありません', 'denied');
  const op = s.role === 'admin' || s.role === 'staff';
  if (row.enrolled_at && !op) throw new HttpError(403, 'この画面の権限がありません', 'denied');
  if (!(await totpOk(await open(env, row.secret_enc), str(b.code, 10)))) { await audit(env, s.id, 'admin.mfa', s.id, { result: 'fail' }); throw new HttpError(403, '確認コードが違います', 'mfa_failed'); }
  const t = now();
  const stmts = [env.DB.prepare('UPDATE sessions SET mfa_at = ? WHERE token_hash = ?').bind(t, s.sess_hash)];
  if (!row.enrolled_at) {
    // 管理者がいない状態で登録した場合だけ、ここで管理者に昇格（別の人が先に登録済みなら拒否）
    if (!op && (await anyAdminEnrolled(env))) throw new HttpError(403, '管理者はすでに登録済みです', 'already_claimed');
    stmts.push(env.DB.prepare('UPDATE admin_totp SET enrolled_at = ? WHERE member_id = ?').bind(t, s.id));
    if (!op) stmts.push(env.DB.prepare("UPDATE members SET role = 'admin', updated_at = ? WHERE id = ?").bind(t, s.id));
  }
  await env.DB.batch(stmts);
  await audit(env, s.id, row.enrolled_at ? 'admin.mfa' : 'admin.enroll', s.id);
  return json({ ok: true });
});

route('POST', '/api/admin/lock', async (env, req) => {
  const s = await auth(env, req);
  await env.DB.prepare('UPDATE sessions SET mfa_at = NULL WHERE token_hash = ?').bind(s.sess_hash).run();
  return json({ ok: true });
});

route('GET', '/api/admin/staff', async (env, req) => {
  const s = await staffAuth(env, req, ['admin']);
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.name, m.role, m.created_at, EXISTS(SELECT 1 FROM line_identities l WHERE l.member_id = m.id) AS line_linked,
            (SELECT enrolled_at FROM admin_totp t WHERE t.member_id = m.id) AS mfa_enrolled_at
     FROM members m WHERE m.role IN ('staff','admin') AND m.status = 'active' ORDER BY m.role, m.created_at`
  ).all();
  await audit(env, s.id, 'admin.staff.list');
  return json({ staff: results, me: s.id });
});



// ---------- 家財・残置物の事前意思登録（UNKNOWN. 連携の前段。意思の記録のみで処分権限は発生しない） ----------
const ESTATE = {
  tenure: ['own', 'rent', 'other'],
  triggers: ['self', 'move', 'facility', 'death'],
  methods: ['sell_each', 'sell_all', 'family', 'donate', 'dispose', 'undecided'],
  exclude: ['keepsake', 'photo', 'cash', 'bankbook', 'seal', 'docs', 'will', 'personal', 'third'],
};
const pick = (v, list) => (Array.isArray(v) ? v : []).filter((x) => list.includes(x)).slice(0, list.length);
function estateData(b) {
  const d = {
    tenure: ESTATE.tenure.includes(b.tenure) ? b.tenure : '',
    cohabit: str(b.cohabit, 300), manager: str(b.manager, 300), key_holder: str(b.key_holder, 300), third_party: str(b.third_party, 1000),
    triggers: pick(b.triggers, ESTATE.triggers), methods: pick(b.methods, ESTATE.methods), auction_ok: !!b.auction_ok,
    exclude: pick(b.exclude, ESTATE.exclude), exclude_note: str(b.exclude_note, 2000), keep_items: str(b.keep_items, 2000),
    settle_to: str(b.settle_to, 1000), supporter: str(b.supporter, 300), consult: !!b.consult, note: str(b.note, 2000),
  };
  if (!d.tenure) throw new HttpError(400, '住まいの種類を選んでください');
  if (!d.triggers.length) throw new HttpError(400, 'どんなときに整理を始めたいかを選んでください');
  if (!d.methods.length) throw new HttpError(400, '家財の扱い方を選んでください（未定でもかまいません）');
  return d;
}
async function estateLatest(env, memberId) {
  return env.DB.prepare('SELECT * FROM estate_intents WHERE member_id = ? ORDER BY version DESC LIMIT 1').bind(memberId).first();
}
async function estateAdd(env, memberId, status, data) {
  const last = await estateLatest(env, memberId);
  const version = (last ? last.version : 0) + 1;
  await env.DB.prepare('INSERT INTO estate_intents(id,member_id,version,status,data_enc,created_at) VALUES (?,?,?,?,?,?)')
    .bind(crypto.randomUUID(), memberId, version, status, await seal(env, JSON.stringify(data)), now()).run();
  return version;
}

route('GET', '/api/estate', async (env, req) => {
  const m = await auth(env, req);
  const { results } = await env.DB.prepare('SELECT version, status, created_at FROM estate_intents WHERE member_id = ? ORDER BY version DESC LIMIT 30').bind(m.id).all();
  const last = await estateLatest(env, m.id);
  return json({
    estate: last ? { version: last.version, status: last.status, created_at: last.created_at, data: JSON.parse((await open(env, last.data_enc)) || '{}') } : null,
    history: results,
  });
});

route('PUT', '/api/estate', async (env, req) => {
  const m = await auth(env, req);
  const b = await body(req);
  const v = await estateAdd(env, m.id, 'RECORDED', estateData(b));
  await audit(env, m.id, 'estate.record', m.id, { version: v });
  return json({ ok: true, version: v });
});

// 撤回：内容を残したまま「撤回」の版を追加（以後、この意思は使わない）
route('POST', '/api/estate/revoke', async (env, req) => {
  const m = await auth(env, req);
  const last = await estateLatest(env, m.id);
  if (!last || last.status === 'REVOKED') throw new HttpError(409, '撤回できる登録がありません');
  const v = await estateAdd(env, m.id, 'REVOKED', JSON.parse((await open(env, last.data_enc)) || '{}'));
  await audit(env, m.id, 'estate.revoke', m.id, { version: v });
  return json({ ok: true, version: v });
});

// ---------- 同意の記録（規約・プライバシーの版・言語・日時） ----------
async function recordConsent(env, memberId, version, lang, via) {
  await env.DB.prepare('INSERT INTO consents(member_id, version, lang, via, at) VALUES (?,?,?,?,?)')
    .bind(memberId, version, String(lang || 'ja').slice(0, 8), via, now()).run();
}

// ---------- LINE Messaging API Webhook（受信専用） ----------
// 返信・プッシュ送信はしない。本文・添付・LINEのユーザーIDは保存しない。
// 署名（x-line-signature）を生のボディで検証し、webhookEventId で重複を除く。
// 有効化の条件：secret LINE_MESSAGING_CHANNEL_SECRET を登録し、LINE側で Webhook URL を登録・利用ON。未設定時は 503
route('POST', '/api/line/webhook', async (env, req) => {
  if (!env.LINE_MESSAGING_CHANNEL_SECRET) throw new HttpError(503, 'webhook disabled');
  const raw = await req.arrayBuffer();
  if (raw.byteLength > 256 * 1024) throw new HttpError(413, 'too large');
  const sig = req.headers.get('x-line-signature') || '';
  const key = await crypto.subtle.importKey('raw', enc.encode(env.LINE_MESSAGING_CHANNEL_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expect = b64(await crypto.subtle.sign('HMAC', key, raw));
  if (!sig || !safeEqual(sig, expect)) throw new HttpError(401, 'invalid signature');
  let data;
  try { data = JSON.parse(new TextDecoder().decode(raw)); } catch { throw new HttpError(400, 'invalid json'); }
  if (env.LINE_BOT_USER_ID && data.destination && data.destination !== env.LINE_BOT_USER_ID) throw new HttpError(403, 'wrong destination');
  const events = Array.isArray(data.events) ? data.events.slice(0, 100) : [];
  for (const ev of events) {
    const id = str(ev.webhookEventId, 64);
    if (!id) continue;
    // 種類と時刻だけを記録（重複時は無視）。誰からのイベントかは保存しない
    await env.DB.prepare('INSERT OR IGNORE INTO line_webhook_events(event_id, type, redelivery, event_at, received_at) VALUES (?,?,?,?,?)')
      .bind(id, str(ev.type, 30), ev.deliveryContext && ev.deliveryContext.isRedelivery ? 1 : 0, ev.timestamp ? new Date(Number(ev.timestamp)).toISOString() : null, now()).run();
  }
  return json({ ok: true });
});

// ---------- エントリ ----------
// ---------- LINEログイン（LINE Login v2.1 / PKCE） ----------
// LINEログインは LINE アカウントの認証であり、法的な本人確認・身元保証・後見の権限ではない。
// 必要な値：vars LINE_LOGIN_CHANNEL_ID・CALLBACK_URL ／ secrets LINE_LOGIN_CHANNEL_SECRET・SUB_PEPPER
// 障害時は vars LINE_LOGIN_ENABLED = "off" でLINEログインだけ止める（メールログインと既存セッションは維持）
const lineLoginOn = (env) => env.LINE_LOGIN_ENABLED !== 'off' && !!(env.LINE_LOGIN_CHANNEL_ID && env.LINE_LOGIN_CHANNEL_SECRET && env.SUB_PEPPER);
const STATE_SEC = 600;          // ログイン開始〜戻りの猶予（10分）
const PEND_SEC = 1800;          // LINE認証後〜会員登録完了の猶予（30分）
const RETURN_ROUTES = ['home', 'support', 'cert', 'docs', 'account', 'contracts', 'pets', 'wishes', 'estate', 'id', 'donate', 'admin'];
const UI_LOCALES = { ja: 'ja', en: 'en', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW', ko: 'ko', vi: 'vi', id: 'id', th: 'th' };
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const appUrl = (env) => (env.APP_URL || 'https://life.115en.com').replace(/\/$/, '');
const retLocation = (env, ret) => (ret === 'admin' ? appUrl(env) + '/admin/' : appUrl(env) + '/#/' + (ret === 'home' ? '' : ret));
const callbackUrl = (env, url) => env.CALLBACK_URL || (url.origin + '/auth/line/callback');
async function subHash(env, sub) {
  if (!env.SUB_PEPPER) throw new HttpError(500, 'SUB_PEPPER が未設定です');
  const k = await crypto.subtle.importKey('raw', enc.encode(env.SUB_PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode('line:' + sub)));
}
function backToApp(env, code, ret) {
  const q = new URLSearchParams({ le: code });
  if (ret && ret !== 'home') q.set('next', ret);
  return new Response(null, { status: 302, headers: { Location: appUrl(env) + '/#/join?' + q.toString(), 'Cache-Control': 'no-store' } });
}
async function newState(env, { mode, member_id = null, ret, lang }) {
  if (!env.LINE_LOGIN_CHANNEL_ID) throw new HttpError(503, 'LINEログインは準備中です');
  const state = randToken(24), nonce = randToken(24), verifier = randToken(48);
  const challenge = b64u(await crypto.subtle.digest('SHA-256', enc.encode(verifier)));
  await env.DB.prepare('DELETE FROM auth_states WHERE created_at < ?').bind(new Date(Date.now() - STATE_SEC * 1000).toISOString()).run();
  await env.DB.prepare('INSERT INTO auth_states(state_hash,nonce,verifier,mode,member_id,return_to,created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(await sha256(state), nonce, verifier, mode, member_id, ret, now()).run();
  return { state, nonce, challenge, lang };
}
function authorizeUrl(env, url, st) {
  const q = new URLSearchParams({
    response_type: 'code', client_id: env.LINE_LOGIN_CHANNEL_ID, redirect_uri: callbackUrl(env, url), state: st.state,
    scope: 'openid profile', nonce: st.nonce, code_challenge: st.challenge, code_challenge_method: 'S256', bot_prompt: 'normal',
  });
  if (UI_LOCALES[st.lang]) q.set('ui_locales', UI_LOCALES[st.lang]);
  return 'https://access.line.me/oauth2/v2.1/authorize?' + q.toString();
}

route('GET', '/auth/line/start', async (env, req) => {
  const url = new URL(req.url);
  await rateLimit(env, 'lstart:' + (req.headers.get('CF-Connecting-IP') || 'x'), 30, 10);
  const r = url.searchParams.get('r');
  const ret = RETURN_ROUTES.includes(r) ? r : 'home';
  if (!lineLoginOn(env)) return backToApp(env, 'disabled', ret);
  const st = await newState(env, { mode: 'login', ret, lang: url.searchParams.get('lang') || '' });
  return new Response(null, { status: 302, headers: { Location: authorizeUrl(env, url, st), 'Cache-Control': 'no-store' } });
});

// 既存会員への紐付け：ログイン中に、パスワードで再確認して明示同意したときだけ
route('POST', '/api/auth/line/link-start', async (env, req) => {
  const m = await auth(env, req);
  if (!lineLoginOn(env)) throw new HttpError(503, 'LINEログインは一時停止中です');
  const b = await body(req);
  if (b.agree !== true) throw new HttpError(400, 'LINEとの連携への同意が必要です');
  if (m.pass_hash) {
    await rateLimit(env, 'relogin:' + m.id);
    const { hash } = await hashPassword(String(b.password || ''), m.pass_salt);
    if (!safeEqual(hash, m.pass_hash)) throw new HttpError(401, 'パスワードが違います');
  }
  const linked = await env.DB.prepare('SELECT 1 FROM line_identities WHERE member_id = ?').bind(m.id).first();
  if (linked) throw new HttpError(409, 'すでにLINEと連携しています');
  const url = new URL(req.url);
  const st = await newState(env, { mode: 'link', member_id: m.id, ret: 'account', lang: str(b.lang, 6) });
  return json({ url: authorizeUrl(env, url, st) });
});

route('GET', '/auth/line/callback', async (env, req) => {
  const url = new URL(req.url);
  const state = url.searchParams.get('state') || '', code = url.searchParams.get('code') || '';
  const sh = state ? await sha256(state) : '';
  const st = sh ? await env.DB.prepare('SELECT * FROM auth_states WHERE state_hash = ?').bind(sh).first() : null;
  if (st) await env.DB.prepare('DELETE FROM auth_states WHERE state_hash = ?').bind(sh).run();   // 一回限り
  if (!st || Date.now() - Date.parse(st.created_at) > STATE_SEC * 1000) return backToApp(env, 'expired');
  if (url.searchParams.get('error') || !code) return backToApp(env, 'cancel', st.return_to);
  const tok = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: callbackUrl(env, url), client_id: env.LINE_LOGIN_CHANNEL_ID, client_secret: env.LINE_LOGIN_CHANNEL_SECRET || '', code_verifier: st.verifier }),
  });
  if (!tok.ok) return backToApp(env, 'failed', st.return_to);
  const t = await tok.json();
  // IDトークンは LINE の検証APIで確認し、iss・aud・exp・nonce・sub を照合する
  const vr = await fetch('https://api.line.me/oauth2/v2.1/verify', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ id_token: t.id_token || '', client_id: env.LINE_LOGIN_CHANNEL_ID, nonce: st.nonce }),
  });
  if (!vr.ok) return backToApp(env, 'failed', st.return_to);
  const p = await vr.json();
  if (p.iss !== 'https://access.line.me' || String(p.aud) !== String(env.LINE_LOGIN_CHANNEL_ID) || p.nonce !== st.nonce || !p.sub || p.exp * 1000 < Date.now())
    return backToApp(env, 'failed', st.return_to);
  const subH = await subHash(env, p.sub);
  const link = await env.DB.prepare('SELECT member_id FROM line_identities WHERE sub_hash = ?').bind(subH).first();

  if (st.mode === 'link') {
    if (link && link.member_id !== st.member_id) return backToApp(env, 'conflict', 'account');
    if (!link) {
      await env.DB.prepare('INSERT INTO line_identities(sub_hash,member_id,linked_at) VALUES (?,?,?)').bind(subH, st.member_id, now()).run();
      await audit(env, st.member_id, 'line.link', st.member_id);
    }
    return new Response(null, { status: 302, headers: { Location: appUrl(env) + '/#/account?line=linked', 'Cache-Control': 'no-store' } });
  }

  if (link) {
    const m = await env.DB.prepare('SELECT id, status FROM members WHERE id = ?').bind(link.member_id).first();
    if (!m || m.status !== 'active') return backToApp(env, 'failed', st.return_to);
    await dropCurrentSession(env, req);
    const token = await createSession(env, m.id);
    await audit(env, m.id, 'auth.line_login', m.id);
    return new Response(null, { status: 302, headers: { Location: retLocation(env, st.return_to), 'Set-Cookie': cookieOf(COOKIE, token, SESSION_DAYS * 86400), 'Cache-Control': 'no-store' } });
  }
  // 未登録：LINEの識別子を一時保存し、登録・規約同意の画面へ（名前・画像では既存会員と自動統合しない）
  const pend = randToken(32);
  await env.DB.prepare('DELETE FROM line_pending WHERE expires_at < ?').bind(now()).run();
  await env.DB.prepare('INSERT INTO line_pending(token_hash,sub_hash,display_name,return_to,expires_at) VALUES (?,?,?,?,?)')
    .bind(await sha256(pend), subH, str(p.name, 80), st.return_to, new Date(Date.now() + PEND_SEC * 1000).toISOString()).run();
  const q = new URLSearchParams({ line: 'new' });
  if (st.return_to !== 'home') q.set('next', st.return_to);
  return new Response(null, { status: 302, headers: { Location: appUrl(env) + '/#/join?' + q.toString(), 'Set-Cookie': cookieOf(PEND_COOKIE, pend, PEND_SEC), 'Cache-Control': 'no-store' } });
});

// LINE認証後の新規登録（規約同意が必須。パスワードは不要）
route('GET', '/api/auth/line/pending', async (env, req) => {
  const pend = readCookie(req, PEND_COOKIE);
  if (!pend) return json({ pending: false });
  const row = await env.DB.prepare('SELECT display_name, expires_at FROM line_pending WHERE token_hash = ?').bind(await sha256(pend)).first();
  if (!row || Date.parse(row.expires_at) < Date.now()) return json({ pending: false });
  return json({ pending: true, display_name: row.display_name });
});

route('POST', '/api/auth/line/register', async (env, req) => {
  if (!originAllowed(env, req)) throw new HttpError(403, 'この操作は許可されていません');
  const pend = readCookie(req, PEND_COOKIE);
  const row = pend ? await env.DB.prepare('SELECT * FROM line_pending WHERE token_hash = ?').bind(await sha256(pend)).first() : null;
  if (!row || Date.parse(row.expires_at) < Date.now()) throw new HttpError(401, 'LINEでの認証の期限が切れました。もう一度LINEでログインしてください');
  const b = await body(req);
  const name = str(b.name, 80);
  if (!name) throw new HttpError(400, '氏名を入力してください');
  const nm = needNames(b);
  if (b.consent !== CONSENT_VERSION) throw new HttpError(400, '利用規約・プライバシーポリシーへの同意が必要です');
  let email = str(b.email, 200).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'メールアドレスを確認してください');
  if (email && await env.DB.prepare('SELECT id FROM members WHERE email = ?').bind(email).first())
    throw new HttpError(409, 'このメールアドレスは登録済みです。メールアドレスでログインしてから、アカウント画面でLINEと連携してください');
  const dup = await env.DB.prepare('SELECT 1 FROM line_identities WHERE sub_hash = ?').bind(row.sub_hash).first();
  if (dup) throw new HttpError(409, 'このLINEアカウントは別の会員と連携済みです');
  const id = await nextId(env, 'member', 'GTHL-', 6);
  const t = now();
  if (!email) email = 'line:' + id.toLowerCase();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO members(id,email,pass_hash,pass_salt,name,name_kana,birthdate,phone,lang,consent_version,consent_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, email, '', '', name, nm.kana, str(b.birthdate, 10), str(b.phone, 20), LANG_CODES.includes(b.lang) ? b.lang : 'ja', CONSENT_VERSION, t, t, t),
    env.DB.prepare('INSERT INTO line_identities(sub_hash,member_id,linked_at) VALUES (?,?,?)').bind(row.sub_hash, id, t),
    env.DB.prepare('DELETE FROM line_pending WHERE token_hash = ?').bind(row.token_hash),
  ]);
  await recordConsent(env, id, CONSENT_VERSION, LANG_CODES.includes(b.lang) ? b.lang : 'ja', 'register_line');
  await audit(env, id, 'member.register_line', id);
  await dropCurrentSession(env, req);
  await saveRoman(env, id, nm);
  const token = await createSession(env, id);
  const h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  h.append('Set-Cookie', cookieOf(COOKIE, token, SESSION_DAYS * 86400));
  h.append('Set-Cookie', cookieOf(PEND_COOKIE, '', 0));
  const m = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(id).first();
  return new Response(JSON.stringify({ member: publicMember(m), next: RETURN_ROUTES.includes(row.return_to) ? row.return_to : 'home' }), { status: 201, headers: h });
});

// 連携の解除（LINEしかログイン方法がない会員は、ログインできなくなるため解除しない）
route('DELETE', '/api/me/line', async (env, req) => {
  const m = await auth(env, req);
  if (!m.pass_hash) throw new HttpError(400, 'LINEだけでログインしているため、連携は解除できません。退会はアカウント画面から行えます');
  await env.DB.prepare('DELETE FROM line_identities WHERE member_id = ?').bind(m.id).run();
  await audit(env, m.id, 'line.unlink', m.id);
  return json({ ok: true });
});

route('GET', '/api/status', async (env) => json({ ok: true, line_login: lineLoginOn(env), consent_version: CONSENT_VERSION }));


export default {
  async fetch(req, env) {
    const cors = corsHeaders(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    try {
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (m) {
          const res = await r.fn(env, req, m.groups || {});
          Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
          return res;
        }
      }
      return json({ error: 'not found' }, 404, cors);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e && e.stack ? e.stack : e);
      return json({ error: status === 500 ? 'サーバーエラーが発生しました' : e.message, ...(e.code ? { code: e.code } : {}) }, status, cors);
    }
  },
};
