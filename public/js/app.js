import * as store from './store.js';
import * as V from './views.js';
import { boardView, keepDay } from './board.js';
import { lobbyView, checkinView, readExam } from './exam.js';
import * as player from './player.js';
import { lessonView, readView, guideView, formulasView, findView } from './learn.js';
import { moreView } from './dashboard.js';
import { adminView } from './admin.js';
import { tickTimers } from './timers.js';
import { TASK, TOPIC } from './syllabus.js';
import { clean } from './engine.js';
import { ask, esc } from './ui.js';
import { gwpiView, startClock, saveEssay } from './gwpi.js';
import { keepReturn, returnTo, setTutor } from './tutor.js';

const app = document.getElementById('app');
const NAV = [['today', 'Today'], ['plan', 'Calendar'], ['syllabus', 'Learn'], ['exam', 'Tests'], ['mistakes', 'Mistakes'], ['board', 'Progress'], ['more', 'More']];
const SYNC = { saved: 'Saved', saving: 'Saving…', offline: 'Saved on this device, will sync', loggedout: 'Log in again to sync', full: 'Device storage is full' };
let cfg = null, boardFilter = 'all', filter = 'wrong', shownDay = V.today(), drawn = 0;

const theme = () => localStorage.getItem('cat:theme') || '';
const applyTheme = () => { if (theme()) document.documentElement.dataset.theme = theme(); else delete document.documentElement.dataset.theme; };
applyTheme();

async function render(keep = false) {
  if (player.active()) return;
  const [page = '', arg, part] = location.hash.replace(/^#\/?/, '').split('/'), mine = ++drawn;
  // Exams are open to everyone. Every other page needs an account.
  const who = store.user(), open = page === 'exam' || (page === 'result' && who?.guest);
  if ((!who || who.guest) && !open) { const mode = ['signup', 'reset'].includes(page) ? page : 'login'; app.innerHTML = V.authView(mode, cfg); document.title = 'CAT 2027 Portal'; return; }
  const y = scrollY, focus = document.activeElement?.dataset?.focus, now = page || 'today';
  let html;
  try {
    html = await ({ today: () => V.todayView(), board: () => boardView(boardFilter), plan: () => V.planView(arg), syllabus: () => V.syllabusView(), topic: () => (part ? lessonView(arg, part) : V.topicView(arg)), read: () => readView(arg), guide: () => guideView(arg), formulas: () => formulasView(), find: () => findView(arg), more: () => moreView(), tests: () => V.testsView(), result: () => V.resultView(arg, filter), mistakes: () => V.mistakesView(), review: () => V.reviewView(arg), exam: () => (readExam(arg) ? checkinView(arg) : lobbyView()), gwpi: () => gwpiView(arg), settings: () => V.settingsView(theme()), admin: () => adminView() }[now] || (() => '<div class="head"><h1>Page not found</h1><p><a href="#/today">Go to today</a></p></div>'))();
  } catch (e) { console.error(e); html = `<div class="head"><h1>This page could not be opened</h1><p>${esc(e.message)}</p></div>`; }
  if (mine !== drawn || player.active()) return;
  const cur = { topic: 'syllabus', read: 'more', formulas: 'more', guide: 'more', gwpi: 'more', settings: 'more', find: 'more', review: 'more', result: 'exam', tests: 'exam' }[now] || now;
  if (!who || who.guest) app.innerHTML = `<header class="top"><div><a class="brand" href="#/exam"><i></i>CAT 2027 exams</a><span class="grow"></span><a href="#/login" class="small">Log in</a><a href="#/signup" class="small">Create an account</a></div></header><main class="page">${html}</main>`;
  else app.innerHTML = `<header class="top"><div><a class="brand" href="#/today"><i></i>CAT 2027</a><nav class="nav" aria-label="Main">${NAV.map(([k, n]) => `<a href="#/${k}" ${k === cur ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><span class="sync ${store.status()}" id="sync" role="status">${SYNC[store.status()]}</span>${store.user().admin ? `<a href="#/admin" class="small" ${now === 'admin' ? 'aria-current="page"' : ''}>Admin</a>` : ''}<a href="#/find" class="small" ${now === 'find' ? 'aria-current="page"' : ''}>Search</a><button type="button" class="link small" data-ask="general">Ask Claude</button><a href="#/settings" class="small">${esc(store.user().name.split(' ')[0])}</a></div></header><main class="page">${html}</main>`;
  // On a phone the menu scrolls sideways; keep the current page in sight.
  const nav = app.querySelector('.nav'), here = nav?.querySelector('[aria-current]'); if (here) nav.scrollLeft = here.offsetLeft + here.offsetWidth - nav.clientWidth + 12;
  app.querySelector('main.page')?.classList.toggle('enter', !keep);
  if (keep) { scrollTo(0, y); if (focus) app.querySelector(`[data-focus="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true }); } else scrollTo(0, 0);
  if (now === 'guide' && arg && !keep) document.getElementById(arg)?.scrollIntoView({ block: 'center' });
  if (now === 'result') board(mine);
  document.title = `${app.querySelector('h1')?.textContent || 'CAT 2027'} · CAT 2027 Portal`;
}
store.onStatus((s) => { const el = document.getElementById('sync'); if (el) { el.textContent = SYNC[s]; el.className = 'sync ' + s; } });

// Ranks load after the page, so a slow connection never holds up the solutions.
async function board(mine) {
  const el = document.getElementById('board'); if (!el) return;
  await store.flush(); if (store.status() === 'saving') await new Promise((r) => setTimeout(r, 900));
  let html; try { html = V.boardTable(await store.board(el.dataset.spec)); } catch { html = '<p class="muted">Ranks could not be loaded.</p>'; }
  if (mine === drawn) el.innerHTML = html;
}
const afterTest = (id) => { filter = 'wrong'; const h = id ? `#/result/${id}` : '#/mistakes'; if (location.hash === h) render(); else location.hash = h; };
async function startTest(spec, task, prebuilt, opts) {
  // Full mocks go through the exam check-in page.
  if (spec?.startsWith('mock:') && !opts) { location.hash = '#/exam/mock-' + spec.split(':')[1]; return; }
  const old = player.unfinished();
  if (old && !(await ask({ title: 'Replace the unfinished test?', body: `<p>${esc(old.test.title)} has not been finished. Starting a new test discards it.</p>`, yes: 'Start new test', danger: true }))) return;
  player.start(spec, task, afterTest, prebuilt, opts);
}

const acts = {
  toggle: (b) => { V.toggleTask(b.dataset.id, location.hash === '#/board'); render(true); },
  boardfilter: (b) => { boardFilter = b.dataset.f; render(true); },
  start: (b) => startTest(b.dataset.spec, b.dataset.task),
  resume: () => player.resumeRun(afterTest),
  discard: async () => { if (await ask({ title: 'Discard this test?', body: '<p>Your answers in it will be lost.</p>', yes: 'Discard', danger: true })) { player.discard(); render(true); } },
  more: () => { V.addMore(); render(true); },
  tomorrow: () => { V.addTomorrow(); render(); },
  early: async () => { if (await ask({ title: 'Start the plan today?', body: '<p>Day 1 becomes today and the work is spread over more days. You can change this in Settings.</p>', yes: 'Start today' })) { store.set('settings', { ...V.settings(), start: V.today() }); V.replanToday(); render(); } },
  'wat-clock': (b) => startClock(b.dataset.n, +b.dataset.m),
  'essay-del': async (b) => { if (await ask({ title: 'Delete this essay?', body: '<p>This cannot be undone.</p>', yes: 'Delete', danger: true })) { store.set('gwpi:wat.' + b.dataset.id, null); render(true); } },
  'log-del': async (b) => { if (await ask({ title: 'Delete this entry?', body: '<p>This cannot be undone.</p>', yes: 'Delete', danger: true })) { store.set('gwpi:log.' + b.dataset.id, null); render(true); } },
  'admin-del': async (b) => {
    const { id, name, user } = b.dataset;
    if (!(await ask({ title: 'Delete this account?', body: `<p><b>${esc(name)}</b> (${esc(user)}) and all their progress will be permanently deleted. This cannot be undone.</p>`, yes: 'Delete account', danger: true }))) return;
    try { await store.removeUser(id); } catch (e) { await ask({ title: 'Could not delete the account', body: `<p>${esc(e.message)}</p>`, yes: 'Close', no: '' }); }
    render(true);
  },
  'admin-reset': async (b) => {
    const { id, name, user } = b.dataset;
    if (!(await ask({ title: 'Reset this password?', body: `<p><b>${esc(name)}</b> (${esc(user)}) will be signed out, and their old password and recovery code will stop working.</p>`, yes: 'Reset password', danger: true }))) return;
    b.disabled = true;
    try {
      const password = await store.resetUser(id, user);
      await ask({ title: 'Temporary password', body: `<p>Send this to <b>${esc(name)}</b>. It is shown once. Ask them to change it in Settings, which also gives them a new recovery code.</p><p class="code-box">${password}</p>`, yes: 'I have copied it', no: '' });
    } catch (e) { await ask({ title: 'Could not reset the password', body: `<p>${esc(e.message)}</p>`, yes: 'Close', no: '' }); }
    b.disabled = false;
  },
  month: (b) => { V.setMonth(b.dataset.m); render(true); },
  day: (b) => { V.setMonth(b.dataset.d.slice(0, 7)); history.replaceState(null, '', '#/plan/' + b.dataset.d); render(true); },
  filter: (b) => { filter = b.dataset.f; render(true); },
  why: async (b) => {
    const { id, q, w } = b.dataset, d = await store.detail(id), a = store.get('attempt:' + id), prev = d.why?.[q], next = prev === w ? null : w, why = { ...(d.why || {}) }, n = { ...(a.why || {}) };
    if (prev) n[prev] = (n[prev] || 1) - 1; if (next) { n[next] = (n[next] || 0) + 1; why[q] = next; } else delete why[q];
    store.set('detail:' + id, { ...d, why }); store.set('attempt:' + id, { ...a, why: n }); render(true);
  },
  mistakes: async (b) => {
    b.disabled = true; const due = V.dueMistakes().sort((x, y) => (x[1].due < y[1].due ? -1 : 1)).slice(0, 20), items = [];
    for (const [key] of due) { const [id, i, j] = key.split('.'); try { items.push({ ...(await store.detail(id)).sections[i].items[j], err: key }); } catch (e) { if (e.offline) break; store.set('err:' + key, null); } }
    if (!items.length) { await ask({ title: 'Could not load your mistakes', body: '<p>Check your connection and try again.</p>', yes: 'Close', no: '' }); return render(true); }
    startTest(null, null, { id: Date.now().toString(36), spec: 'mistakes', kind: 'mistakes', title: 'Mistake review', sections: [{ sec: items[0].sec, minutes: 0, items }] });
  },
  goto: (b) => { const el = document.getElementById(b.dataset.to); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); },
  jump: async (b) => { filter = 'all'; await render(true); const el = document.getElementById(b.dataset.to); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); },
  save: (b) => { const k = 'saved:' + b.dataset.q; store.set(k, store.get(k) ? null : { topic: b.dataset.topic, ts: Date.now(), note: '' }); render(true); },
  show: async (b) => { b.disabled = true; try { document.getElementById(b.dataset.to).innerHTML = await V.savedQuestion(b.dataset.q); b.remove(); } catch (e) { b.disabled = false; b.textContent = e.offline ? 'Offline. Try again' : 'Could not open it. Try again'; } },
  saved: async (b) => {
    b.disabled = true; const items = [];
    for (const [key] of V.savedList().slice(0, 20)) { const [id, i, j] = key.split('.'); try { items.push((await store.detail(id)).sections[i].items[j]); } catch {} }
    if (!items.length) { await ask({ title: 'Could not load your saved questions', body: '<p>Check your connection and try again.</p>', yes: 'Close', no: '' }); return render(true); }
    startTest(null, null, { id: Date.now().toString(36), spec: 'mistakes', kind: 'mistakes', title: 'Saved questions', sections: [{ sec: items[0].sec, minutes: 0, items }] });
  },
  share: (b) => { store.set('share', b.dataset.v === '1' ? true : null); render(true); },
  forget: async () => { if (await ask({ title: 'Remove your results from this device?', body: '<p>Your scores and answers as a guest will be deleted. This cannot be undone.</p>', yes: 'Remove', danger: true })) { store.forgetGuest(); location.hash = '#/exam'; render(); } },
  theme: (b) => { if (b.dataset.v) localStorage.setItem('cat:theme', b.dataset.v); else localStorage.removeItem('cat:theme'); applyTheme(); render(true); },
  logout: async () => { try { await store.logout(); } catch (e) { document.getElementById('logout-err').textContent = e.message; } },
  export: async (b) => {
    b.disabled = true; const out = { user: store.user().username, exported: new Date().toISOString(), items: Object.fromEntries(store.list('')), tests: {} };
    for (const [id, a] of store.list('attempt:')) if (!['external', 'mistakes'].includes(a.kind)) try { out.tests[id] = await store.detail(id); } catch {}
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })); link.download = 'cat-portal-progress.json'; link.click(); URL.revokeObjectURL(link.href); b.disabled = false;
  },
};
document.addEventListener('click', (e) => {
  if (e.target.closest('#dialog')) return;
  if (player.active()) return player.handle(e);
  const b = e.target.closest('[data-act]'); if (b) acts[b.dataset.act]?.(b);
});
document.addEventListener('toggle', (e) => { if (e.target.dataset?.topic) V.keepOpen(e.target.dataset.topic, e.target.open); if (e.target.dataset?.day) keepDay(e.target.dataset.day, e.target.open); }, true);

const showCode = (code) => ask({ title: 'Save your recovery code', body: `<p>This is the only way back in if you forget your password. It is shown once.</p><p class="code-box">${code}</p>`, yes: 'I have saved it', no: '' });
const home = async (to = returnTo()) => { history.replaceState(null, '', to?.hash || '#/today'); await render(); if (to) scrollTo(0, to.y); };
const forms = {
  checkin: async (f, el) => {
    const { spec, task } = el.dataset;
    if (!store.user()) store.guest(f.name.trim().slice(0, 40) || 'Guest');
    if (f.full) document.documentElement.requestFullscreen?.().catch(() => {});
    await startTest(spec, task, null, { strict: !!f.strict, name: f.name.trim().slice(0, 40) });
  },
  login: async (f) => { const to = returnTo(); try { await store.login(f, !!to && !!store.user()?.guest); } catch (e) { keepReturn(to); throw e; } await home(to); },
  signup: async (f) => { const c = await store.signup(f); await home(); await showCode(c); },
  reset: async (f) => { const c = await store.reset(f); await home(); await showCode(c); },
  password: async (f) => { const c = await store.changePassword(f.old, f.password); await render(true); await showCode(c); },
  remove: async (f) => {
    if (!(await ask({ title: 'Delete your account?', body: '<p>Your account and all your progress will be permanently deleted. This cannot be undone.</p>', yes: 'Delete account', danger: true }))) return;
    await store.deleteAccount(f.password);
  },
  find: (f) => { const q = f.q.trim(), h = '#/find' + (q ? '/' + encodeURIComponent(q) : ''); if (location.hash === h) return render(true); location.hash = h; },
  readnote: (f, el) => { const text = f.text.trim(); store.set('read:' + el.dataset.n, text ? { text, ts: Date.now() } : null); el.querySelector('small').textContent = 'Saved'; },
  chapter: (f) => startTest(`${f.kind}:${f.topic}:${f.n}`),
  external: (f) => { const secs = ['VARC', 'DILR', 'QA'].map((s) => ({ sec: s, score: +f[s] })), score = secs.reduce((a, s) => a + s.score, 0); store.set('attempt:x' + Date.now().toString(36), { kind: 'external', title: f.name.trim(), date: f.date, ts: Date.now(), secs, score, pct: f.pct === '' ? null : +f.pct }); render(true); },
  own: (f) => {
    const o = f.o.split('\n').map((x) => x.trim()).filter(Boolean), text = (s) => esc(s.trim()).replace(/\n/g, '<br>'); let q = { sec: TOPIC[f.topic].sec, topic: f.topic, lvl: 2, q: text(f.q), sol: text(f.sol || 'No explanation was added.'), src: 'Added by you' };
    if (o.length) { const k = 'ABCD'.indexOf(f.a.trim().toUpperCase()); if (o.length !== 4) throw new Error('Give exactly four options, one per line.'); if (k < 0 || f.a.trim().length !== 1) throw new Error('For a question with options, the answer must be A, B, C or D.'); q = { ...q, type: 'mc', o: o.map(esc), a: k }; }
    else { if (clean(f.a) === '' || isNaN(clean(f.a))) throw new Error('A typed answer must be a number.'); q = { ...q, type: 'tita', a: clean(f.a) }; }
    store.set('own:' + Date.now().toString(36), q); render(true);
  },
  note: (f, el) => { const k = 'saved:' + el.dataset.q; store.set(k, { ...store.get(k), note: f.note.trim() }); el.querySelector('small').textContent = 'Saved'; },
  wat: (f, el) => { if (!f.text.trim()) return; saveEssay(el.dataset.n, f.text, V.today()); location.hash = '#/gwpi/wat'; },
  pi: (f, el) => { store.set('gwpi:pi.' + el.dataset.k, f.text.trim() || null); el.querySelector('small').textContent = 'Saved'; },
  gwpilog: (f) => { store.set('gwpi:log.' + Date.now().toString(36), { where: f.where.trim(), date: f.date, text: f.text.trim(), ts: Date.now() }); render(true); },
  review: (f, el) => { store.set('review:' + el.dataset.week, f.text.trim() || null); render(true); },
  settings: (f) => {
    if (f.start >= f.end) throw new Error('The finish date must be after the start date.');
    if ((Date.parse(f.end) - Date.parse(f.start)) / 864e5 > 730) throw new Error('Choose dates within two years of each other.');
    const load = [0, 1, 2, 3, 4, 5, 6].map((i) => +f['load' + i]); if (!load.some(Boolean)) throw new Error('Leave at least one study day in the week.');
    store.set('settings', { start: f.start, end: f.end, exam: f.exam, target: +f.target, carry: f.carry, load }); V.setMonth(null); V.replanToday(); location.hash = '#/today';
  },
};
document.addEventListener('submit', async (e) => {
  const el = e.target.closest('[data-form]'); if (!el) return;
  e.preventDefault();
  const btn = el.querySelector('button:not([type=button])'), err = el.querySelector('.err'), label = btn.textContent;
  if (err) err.textContent = '';
  btn.disabled = true; if (['login', 'signup', 'reset', 'password'].includes(el.dataset.form)) btn.textContent = 'Checking…';
  try { await forms[el.dataset.form](Object.fromEntries(new FormData(el)), el); } catch (x) { if (err) err.textContent = x.message; else console.error(x); }
  btn.disabled = false; btn.textContent = label;
});

addEventListener('hashchange', async () => {
  if (player.active()) { const to = location.hash; if (!(await player.quit())) return; if (location.hash !== to) return; }
  render();
});
// When the date changes while the page is open, bring in the new day's list.
const newDay = () => { if (store.user() && !store.user().guest && !player.active() && V.today() !== shownDay && document.visibilityState === 'visible' && !document.getElementById('dialog').open) { shownDay = V.today(); render(); } };
setInterval(() => { tickTimers(); newDay(); }, 1000); document.addEventListener('visibilitychange', newDay);

const [ok, c] = await Promise.all([store.resume(), store.config().catch(() => null)]);
cfg = c; setTutor(cfg); render();
