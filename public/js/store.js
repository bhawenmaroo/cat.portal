// Accounts and saved progress. Every change is written to this device first, then sent to the server.
const state = { user: null, items: new Map(), queue: new Map(), status: 'saved', details: new Map() };
const listeners = new Set();
export const onStatus = (f) => listeners.add(f);
const setStatus = (s) => { state.status = s; listeners.forEach((f) => f(s)); };
export const status = () => state.status;
export const user = () => state.user;

async function api(method, path, body) {
  let res;
  try {
    res = await fetch('/api/' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch { throw Object.assign(new Error('Cannot reach the server. Check your connection and try again.'), { offline: true }); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'The server could not do that. Try again.'), { status: res.status });
  return data;
}

// Stretch the password here so that the server never sees it.
async function derive(username, password) {
  if (!crypto.subtle) throw new Error('Open the portal on https or localhost; this browser blocks secure login elsewhere.');
  const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('cat-portal:' + username.trim().toLowerCase()), iterations: 600000 }, k, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const config = () => api('GET', 'config');
export const overview = () => api('GET', 'admin');
export const removeUser = (id) => api('POST', 'admin/delete', { id });
export async function resetUser(id, username) {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789', password = [...crypto.getRandomValues(new Uint8Array(12))].map((n) => letters[n % letters.length]).join('');
  await api('POST', 'admin/reset', { id, key: await derive(username, password) });
  return password;
}
export const board = async (spec) => (await api('GET', 'board?spec=' + encodeURIComponent(spec))).rows;
export async function signup({ username, password, name, invite }) { const r = await api('POST', 'signup', { username, name, invite, key: await derive(username, password) }), before = guestRecords(); await open(r.user); for (const [k, v] of before) set(k, v); forgetGuest(); return r.recovery; }
// `bring` moves a guest's results in, for someone who logs in from one of their own results.
export async function login({ username, password }, bring = false) { const r = await api('POST', 'login', { username, key: await derive(username, password) }), before = bring ? guestRecords() : []; await open(r.user); if (bring) { for (const [k, v] of before) set(k, v); forgetGuest(); } }
export async function reset({ username, password, recovery }) { const r = await api('POST', 'reset', { username, recovery, key: await derive(username, password) }); await open(r.user); return r.recovery; }
export async function changePassword(oldPassword, password) { const u = state.user.username; return (await api('POST', 'password', { oldKey: await derive(u, oldPassword), key: await derive(u, password) })).recovery; }
export async function logout() { await flush(); if (state.queue.size) throw new Error('Some progress has not reached the server yet. Reconnect before logging out.'); await api('POST', 'logout', {}); const id = state.user.id; for (const k of Object.keys(localStorage)) if (k.startsWith(`cat:${id}:`)) localStorage.removeItem(k); localStorage.removeItem('cat:user'); location.hash = ''; location.reload(); }

export async function deleteAccount(password) {
  const { id, username } = state.user;
  await api('POST', 'delete-account', { key: await derive(username, password) });
  clearTimeout(timer); clearTimeout(cacheTimer); state.queue.clear(); state.user = null;
  for (const k of Object.keys(localStorage)) if (k.startsWith(`cat:${id}:`)) localStorage.removeItem(k);
  localStorage.removeItem('cat:user'); location.hash = ''; location.reload();
}

const key = (k) => `cat:${state.user.id}:${k}`;
const readLocal = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const local = { get: (k, d) => readLocal(key(k), d), set: (k, v) => writeLocal(key(k), v), del: (k) => localStorage.removeItem(key(k)) };

async function open(u) {
  state.user = u; state.details = new Map(); writeLocal('cat:user', u);
  state.queue = new Map(local.get('queue', []));
  const { items } = await api('GET', 'items');
  state.items = new Map(items.map((i) => [i.k, JSON.parse(i.v)]));
  for (const [k, q] of state.queue) apply(k, q.v);
  cache(); flush();
}
function apply(k, v) { const m = k.startsWith('detail:') ? state.details : state.items; if (v === null) m.delete(k); else m.set(k, v); }
// ---------- guests: anyone may sit an exam; their results stay on this device ----------
const GUEST = 'cat:guest', GUEST_TESTS = 6;
export function guest(name) { const u = { id: 'guest', guest: true, username: 'guest', name }; writeLocal(GUEST, u); openGuest(u); }
function openGuest(u) { state.user = u; state.queue = new Map(); state.details = new Map(); state.items = new Map(local.get('items', [])); }
export function forgetGuest() { for (const k of Object.keys(localStorage)) if (k === GUEST || k.startsWith(GUEST + ':')) localStorage.removeItem(k); if (state.user?.guest) state.user = null; }
// Everything a guest did, ready to move into the account they create.
function guestRecords() {
  const out = readLocal(GUEST + ':items', []);
  for (const [k] of [...out]) if (k.startsWith('attempt:')) { const d = readLocal(`${GUEST}:detail:${k.slice(8)}`, null); if (d) out.push(['detail:' + k.slice(8), d]); }
  return out;
}
function saveGuest(k, v) {
  apply(k, v);
  if (k.startsWith('detail:')) {
    const old = list('attempt:').sort((a, b) => b[1].ts - a[1].ts).slice(GUEST_TESTS - 1).map(([id]) => id);
    for (const id of old) { state.items.delete('attempt:' + id); local.del('detail:' + id); for (const [e] of list('err:' + id + '.')) state.items.delete(`err:${id}.${e}`); }
    if (v === null) local.del(k); else if (!local.set(k, v)) setStatus('full');
  }
  if (!local.set('items', [...state.items])) setStatus('full');
}
let cacheTimer;
const cache = () => { clearTimeout(cacheTimer); cacheTimer = setTimeout(() => local.set('items', [...state.items]), 300); };

// Returns true when someone is logged in. Falls back to this device's copy when offline.
export async function resume() {
  try { const { user } = await api('GET', 'me'); await open(user); return true; }
  catch (e) {
    const u = readLocal('cat:user', null), g = readLocal(GUEST, null);
    if ((!e.offline || !u) && g) { openGuest(g); return true; }
    if (!e.offline || !u) return false;
    state.user = u; state.queue = new Map(local.get('queue', [])); state.items = new Map(local.get('items', []));
    for (const [k, q] of state.queue) apply(k, q.v);
    setStatus('offline'); return true;
  }
}

export const get = (k, d = null) => state.items.get(k) ?? d;
export const list = (prefix) => [...state.items].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]);
let last = 0, timer, busy = false;
export function set(k, v) {
  if (state.user?.guest) return saveGuest(k, v);
  last = Math.max(Date.now(), last + 1);
  apply(k, v); state.queue.set(k, { v, t: last });
  if (!local.set('queue', [...state.queue])) setStatus('full'); else setStatus('saving');
  cache(); clearTimeout(timer); timer = setTimeout(flush, 500);
}
export async function flush() {
  clearTimeout(timer);
  if (busy || !state.user || state.user.guest) return;
  if (!state.queue.size) return setStatus('saved');
  busy = true;
  const batch = []; let size = 0;
  for (const [k, q] of state.queue) { const v = q.v === null ? null : JSON.stringify(q.v), n = (v?.length || 0) * 1.1 + 120; if (batch.length && (size + n > 9e5 || batch.length >= 150)) break; batch.push({ k, v, t: q.t }); size += n; }
  try {
    await api('PUT', 'items', { items: batch });
    for (const b of batch) if (state.queue.get(b.k)?.t === b.t) state.queue.delete(b.k);
    local.set('queue', [...state.queue]); busy = false;
    if (state.queue.size) return flush();
    setStatus('saved');
  } catch (e) { busy = false; setStatus(e.status === 401 ? 'loggedout' : 'offline'); if (e.status !== 401) timer = setTimeout(flush, 15000); }
}
export async function detail(id) {
  const k = 'detail:' + id;
  if (!state.details.has(k) && state.user?.guest) { const d = local.get(k, null); if (!d) throw new Error('This test record could not be found.'); state.details.set(k, d); }
  if (!state.details.has(k)) { const { items } = await api('GET', 'items?key=' + encodeURIComponent(k)); if (!items[0]) throw new Error('This test record could not be found.'); state.details.set(k, JSON.parse(items[0].v)); }
  return state.details.get(k);
}
addEventListener('online', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
