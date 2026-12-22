// API for the CAT portal. Static files in /public are served by Cloudflare; only /api/* reaches this Worker.
//
// Passwords: the browser stretches the password (PBKDF2, 600k rounds) and sends only the derived key,
// which is salted and hashed again here. That keeps the slow work off the Worker, whose free plan has a
// small CPU allowance, while a leaked database still costs 600k rounds per password guess.

import { askClaude, readAsk } from './ask.js';
import { ensureSchema } from './schema.js';
import { isAdmin, overview } from './admin.js';

const DAY = 864e5;
const SESSION_DAYS = 60;
const MAX_BODY = 1_500_000;
const MAX_KEYS = 20_000;
const enc = new TextEncoder();

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  });
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
const isLocal = (url) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);

async function body(req) {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new HttpError(415, 'Send JSON.');
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'That is too much data for one save.');
  try {
    const v = JSON.parse(text);
    if (v && typeof v === 'object') return v;
  } catch {}
  throw new HttpError(400, 'Could not read the request.');
}
function credentials(b) {
  const username = String(b.username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,24}$/.test(username)) throw new HttpError(400, 'Usernames are 3–24 letters, numbers, dots, dashes or underscores.');
  if (!/^[0-9a-f]{64}$/.test(b.key || '')) throw new HttpError(400, 'Password data is missing. Reload the page and try again.');
  return { username, key: b.key };
}
async function throttle(db, key, limit, minutes, message = `Too many attempts. Wait ${minutes} minutes and try again.`) {
  const now = Date.now();
  const row = await db.prepare(
    `INSERT INTO throttle (key, count, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN reset_at < ?3 THEN 1 ELSE count + 1 END,
       reset_at = CASE WHEN reset_at < ?3 THEN ?2 ELSE reset_at END
     RETURNING count`).bind(key, now + minutes * 6e4, now).first();
  if (row.count > limit) throw new HttpError(429, message);
}
async function openSession(db, userId, url) {
  const token = random(32);
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha(token), userId, Date.now() + SESSION_DAYS * DAY),
  ]);
  return { 'set-cookie': cookie(token, SESSION_DAYS * 86400, url) };
}
const cookie = (v, age, url) => `cat_session=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;
async function currentUser(req, db) {
  const token = /(?:^|;\s*)cat_session=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1];
  if (!token) throw new HttpError(401, 'Please log in.');
  const tokenHash = await sha(token);
  const user = await db.prepare(
    `SELECT u.*, s.token_hash FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`).bind(tokenHash, Date.now()).first();
  if (!user) throw new HttpError(401, 'Your session has ended. Please log in again.');
  return user;
}
const limitOf = (v, normal) => (/^\d+$/.test(v || '') ? +v : normal);
const publicUser = (env, u) => ({ id: u.id, username: u.username, name: u.display_name, ...(isAdmin(env, u) && { admin: true }) });
const recoveryCode = () => random(10).match(/.{5}/g).join('-');

const routes = {
  'GET /api/config': async ({ env, url }) => json({ needsInvite: !!env.SIGNUP_CODE, signupOpen: !!env.SIGNUP_CODE || isLocal(url), ask: !!env.ANTHROPIC_API_KEY }),

  'POST /api/signup': async ({ req, env, db, url, ip }) => {
    const b = await body(req);
    await throttle(db, `signup:${ip}`, 20, 60);
    // On the public internet sign-up stays shut until the owner sets an invite code.
    if (env.SIGNUP_CODE ? !same(String(b.invite || ''), env.SIGNUP_CODE) : !isLocal(url)) {
      throw new HttpError(403, env.SIGNUP_CODE ? 'That invite code is not right.' : 'Sign-up is closed until the owner sets an invite code.');
    }
    const { username, key } = credentials(b);
    const name = String(b.name || '').trim().slice(0, 40) || username;
    const id = crypto.randomUUID(), salt = random(16), recovery = recoveryCode();
    const made = await db.prepare(
      `INSERT INTO users (id, username, display_name, salt, key_hash, recovery_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO NOTHING`)
      .bind(id, username, name, salt, await sha(salt + key), await sha(salt + recovery), Date.now()).run();
    if (!made.meta.changes) throw new HttpError(409, 'That username is taken.');
    return json({ user: publicUser(env, { id, username, display_name: name }), recovery }, 201, await openSession(db, id, url));
  },

  'POST /api/login': async ({ req, env, db, url, ip }) => {
    const { username, key } = credentials(await body(req));
    await throttle(db, `login:${ip}:${username}`, 10, 15);
    const u = await db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
    if (!u || !same(await sha(u.salt + key), u.key_hash)) throw new HttpError(401, 'Username or password is not right.');
    await db.prepare('DELETE FROM throttle WHERE key = ?').bind(`login:${ip}:${username}`).run();
    return json({ user: publicUser(env, u) }, 200, await openSession(db, u.id, url));
  },

  'POST /api/reset': async ({ req, env, db, url, ip }) => {
    const b = await body(req);
    const { username, key } = credentials(b);
    await throttle(db, `reset:${ip}`, 10, 60);
    const u = await db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
    const code = String(b.recovery || '').trim().toLowerCase();
    if (!u || !same(await sha(u.salt + code), u.recovery_hash)) throw new HttpError(401, 'Username or recovery code is not right.');
    const recovery = await setPassword(db, u.id, key);
    return json({ user: publicUser(env, u), recovery }, 200, await openSession(db, u.id, url));
  },

  'POST /api/password': async ({ req, db, url, ip }) => {
    const u = await currentUser(req, db);
    const b = await body(req);
    await throttle(db, `password:${ip}:${u.id}`, 10, 15);
    if (!/^[0-9a-f]{64}$/.test(b.key || '') || !same(await sha(u.salt + String(b.oldKey || '')), u.key_hash)) throw new HttpError(403, 'Your current password is not right.');
    const recovery = await setPassword(db, u.id, b.key);
    return json({ recovery }, 200, await openSession(db, u.id, url));
  },

  'POST /api/logout': async ({ req, db, url }) => {
    const u = await currentUser(req, db).catch(() => null);
    if (u) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(u.token_hash).run();
    return json({ ok: true }, 200, { 'set-cookie': cookie('', 0, url) });
  },

  // Removes the account and everything saved under it. The password is asked again.
  'POST /api/delete-account': async ({ req, env, db, url }) => {
    const u = await currentUser(req, db), b = await body(req);
    // Deleting it would free the username for someone else to take over the owner's page.
    if (isAdmin(env, u)) throw new HttpError(403, 'The owner account cannot be deleted. Remove ADMIN_USERNAME from the settings first.');
    await throttle(db, `delete:${u.id}`, 10, 15);
    if (!/^[0-9a-f]{64}$/.test(b.key || '') || !same(await sha(u.salt + b.key), u.key_hash)) throw new HttpError(403, 'Your password is not right.');
    await removeAccount(db, u.id);
    return json({ ok: true }, 200, { 'set-cookie': cookie('', 0, url) });
  },

  'GET /api/me': async ({ req, env, db }) => json({ user: publicUser(env, await currentUser(req, db)) }),

  'GET /api/admin': async ({ req, env, db }) => {
    if (!isAdmin(env, await currentUser(req, db))) throw new HttpError(403, 'Only the owner can see this page.');
    return json(await overview(db, env));
  },

  // The owner removing someone else's account, with everything saved under it.
  'POST /api/admin/delete': async ({ req, env, db }) => {
    if (!isAdmin(env, await currentUser(req, db))) throw new HttpError(403, 'Only the owner can do this.');
    const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(String((await body(req)).id || '')).first();
    if (!u) throw new HttpError(404, 'That account no longer exists. Reload the page.');
    if (isAdmin(env, u)) throw new HttpError(403, 'The owner account cannot be deleted.');
    await removeAccount(db, u.id);
    return json({ ok: true });
  },

  // For someone who has lost both password and recovery code. The owner's browser makes a temporary password
  // and sends only its derived key. It signs that person out everywhere and replaces their recovery code.
  'POST /api/admin/reset': async ({ req, env, db }) => {
    if (!isAdmin(env, await currentUser(req, db))) throw new HttpError(403, 'Only the owner can do this.');
    const b = await body(req);
    if (!/^[0-9a-f]{64}$/.test(b.key || '')) throw new HttpError(400, 'Password data is missing. Reload the page and try again.');
    const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(String(b.id || '')).first();
    if (!u) throw new HttpError(404, 'That account no longer exists. Reload the page.');
    if (isAdmin(env, u)) throw new HttpError(403, 'Change your own password in Settings.');
    await setPassword(db, u.id, b.key);
    return json({ ok: true });
  },

  // Every answer costs the owner money, so it takes an account and there are two daily limits.
  'POST /api/ask': async ({ req, env, db }) => {
    const u = await currentUser(req, db);
    if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, 'Ask Claude is not switched on yet.');
    const messages = readAsk(await body(req));
    if (typeof messages === 'string') throw new HttpError(400, messages);
    const mine = limitOf(env.ASK_PER_DAY, 30), all = limitOf(env.ASK_TOTAL_PER_DAY, 200);
    await throttle(db, `ask:${u.id}`, mine, 1440, `You have asked ${mine} questions in the past day, which is the limit. Try again tomorrow.`);
    await throttle(db, 'ask:all', all, 1440, 'Everyone’s questions for today have been used up. Try again tomorrow.');
    return askClaude(env, messages);
  },

  // Ranks on one paper. Only people who chose to share are listed, and only they can look.
  'GET /api/board': async ({ req, db, url }) => {
    const u = await currentUser(req, db), spec = url.searchParams.get('spec') || '';
    if (!/^(mock|mini|module|sectional|daily|paper|live|base|adv|omet|skill):[A-Za-z0-9:-]{1,30}$/.test(spec)) throw new HttpError(400, 'Ranks are only kept for numbered papers.');
    const { results } = await db.prepare(
      `SELECT u.id, u.display_name AS name, i.value FROM users u
       CROSS JOIN items s ON s.user_id = u.id AND s.key = 'share' AND s.value = 'true'
       CROSS JOIN items i ON i.user_id = u.id AND i.key >= 'attempt:' AND i.key < 'attempt;' AND i.value IS NOT NULL
       WHERE json_extract(i.value, '$.spec') = ?`).bind(spec).all();
    const first = new Map(), num = (x) => (Number.isFinite(x) ? x : 0);
    for (const r of results) {
      const a = JSON.parse(r.value), row = { name: r.name, me: r.id === u.id, score: num(a.score), right: num(a.right), wrong: num(a.wrong), time: num(a.time), ts: num(a.ts) };
      if (!first.has(r.id) || row.ts < first.get(r.id).ts) first.set(r.id, row);
    }
    if (!(await db.prepare("SELECT 1 FROM items WHERE user_id = ? AND key = 'share' AND value = 'true'").bind(u.id).first())) throw new HttpError(403, 'Share your own scores to see ranks.');
    const rows = [...first.values()].sort((x, y) => y.score - x.score || x.time - y.time);
    return json({ rows: rows.map(({ ts, ...r }) => ({ ...r, rank: 1 + rows.filter((x) => x.score > r.score).length })).filter((r, i) => i < 50 || r.me) });
  },

  // Everything except the bulky per-question test records, which load one at a time.
  'GET /api/items': async ({ req, db, url }) => {
    const u = await currentUser(req, db);
    const key = url.searchParams.get('key');
    const q = key
      ? db.prepare('SELECT key, value, updated_at FROM items WHERE user_id = ? AND key = ? AND value IS NOT NULL').bind(u.id, key)
      : db.prepare(`SELECT key, value, updated_at FROM items WHERE user_id = ? AND key NOT LIKE 'detail:%' AND value IS NOT NULL`).bind(u.id);
    const { results } = await q.all();
    return json({ items: results.map((r) => ({ k: r.key, v: r.value, t: r.updated_at })) });
  },

  'PUT /api/items': async ({ req, db }) => {
    const u = await currentUser(req, db);
    const b = await body(req);
    const now = Date.now();
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 200) throw new HttpError(400, 'Nothing valid to save.');
    const rows = b.items.map((i) => {
      if (!/^[a-z]+(:[A-Za-z0-9_.:-]{1,90})?$/.test(i?.k || '') || !(i.v === null || typeof i.v === 'string') || !Number.isFinite(i.t)) throw new HttpError(400, 'One of the saved entries is not valid.');
      return { k: i.k, v: i.v, t: Math.min(i.t, now) };
    });
    const { n } = await db.prepare('SELECT COUNT(*) AS n FROM items WHERE user_id = ?').bind(u.id).first();
    if (n + rows.length > MAX_KEYS) throw new HttpError(413, 'This account has reached its storage limit.');
    // One statement for the whole batch: the newest change to each key wins.
    await db.prepare(
      `INSERT INTO items (user_id, key, value, updated_at)
       SELECT ?1, json_extract(value, '$.k'), json_extract(value, '$.v'), json_extract(value, '$.t') FROM json_each(?2) WHERE true
       ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
       WHERE excluded.updated_at >= items.updated_at`).bind(u.id, JSON.stringify(rows)).run();
    return json({ ok: true });
  },
};

const removeAccount = (db, id) =>
  db.batch(['DELETE FROM items WHERE user_id = ?', 'DELETE FROM sessions WHERE user_id = ?', 'DELETE FROM users WHERE id = ?'].map((q) => db.prepare(q).bind(id)));

async function setPassword(db, userId, key) {
  const salt = random(16), recovery = recoveryCode();
  await db.batch([
    db.prepare('UPDATE users SET salt = ?, key_hash = ?, recovery_hash = ? WHERE id = ?').bind(salt, await sha(salt + key), await sha(salt + recovery), userId),
    db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
  ]);
  return recovery;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      const origin = req.headers.get('origin');
      if (req.method !== 'GET' && origin) {
        const requestOrigin = new URL(origin).origin;
        const allowedOrigins = [url.origin, env.REPLIT_ALLOWED_ORIGIN].filter(Boolean);
        if (!allowedOrigins.includes(requestOrigin)) throw new HttpError(403, 'Request blocked.');
      }
      const handler = routes[`${req.method} ${url.pathname}`];
      if (!handler) throw new HttpError(404, 'Not found.');
      await ensureSchema(env.DB);
      return await handler({ req, env, db: env.DB, url, ip: req.headers.get('cf-connecting-ip') || 'local' });
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong on the server. Your changes are kept on this device.' }, 500);
    }
  },
};
