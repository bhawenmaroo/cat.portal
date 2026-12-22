// The test screen: section clocks, question palette, mark for review, calculator, keypad.
import * as store from './store.js';
import { buildTest, score, isRight, marks } from './engine.js';
import { SECTIONS, TOPIC } from './syllabus.js';
import { ask, clock, esc } from './ui.js';
import { askAboutQuestion } from './tutor.js';

let run = null, ticker = null, shownAt = 0, onDone = null, calcOpen = false;
const root = () => document.getElementById('app');
const save = () => store.local.set('run', run);
export const unfinished = () => store.local.get('run', null);
export const discard = () => store.local.del('run');

// opts: { strict } keeps people in a timed section until its clock runs out, as in the real exam; { name } is shown on screen.
export function start(spec, taskId, done, prebuilt = null, opts = {}) {
  const own = store.list('own:').map(([, q]) => q), test = prebuilt || buildTest(spec, own);
  run = { test, taskId: taskId || null, s: 0, i: 0, answers: test.sections.map(() => ({})), marked: test.sections.map(() => ({})), seen: test.sections.map(() => ({})), times: test.sections.map(() => ({})), checked: {}, startedAt: Date.now(), endsAt: null, strict: !!opts.strict, name: opts.name || '', at: {} };
  beginSection(); if (free()) run.endsAt = Date.now() + test.minutes * 6e4; onDone = done; mount();
}
export function resumeRun(done) { run = unfinished(); if (!run) return; onDone = done; mount(); }

const sec = () => run.test.sections[run.s], item = () => sec().items[run.i], free = () => !!run.test.free, untimed = () => !sec().minutes && !free();
const nameOf = (s) => s.name || SECTIONS[s.sec]?.short || 'Mixed', lastSection = () => run.s === run.test.sections.length - 1;
function beginSection() { run.i = 0; run.endsAt = sec().minutes ? Date.now() + sec().minutes * 6e4 : null; }
function mount() { shownAt = Date.now(); run.seen[run.s][run.i] = 1; save(); document.body.classList.add('testing'); draw(); clearInterval(ticker); ticker = setInterval(tick, 500); }
function tick() {
  if (!run) return;
  if (run.endsAt && Date.now() >= run.endsAt) return nextSection(true);
  const c = document.getElementById('clock'); if (!c) return;
  const left = run.endsAt ? (run.endsAt - Date.now()) / 1000 : (Date.now() - run.startedAt) / 1000;
  c.textContent = clock(left); c.classList.toggle('low', !!run.endsAt && left < 300);
}
function spend() { const now = Date.now(); run.times[run.s][run.i] = (run.times[run.s][run.i] || 0) + Math.min(now - shownAt, run.endsAt ? Math.max(0, run.endsAt - shownAt) : 9e5) / 1000; shownAt = now; }
function go(i) { spend(); run.i = Math.max(0, Math.min(sec().items.length - 1, i)); run.seen[run.s][run.i] = 1; save(); draw(); }
// Papers with a single clock let you move between sections.
function jump(s) { if (!free() || s === run.s || !run.test.sections[s]) return; spend(); run.at[run.s] = run.i; run.s = s; run.i = run.at[s] || 0; run.seen[s][run.i] = 1; save(); draw(); }
const answered = (s, i) => { const a = run.answers[s][i]; return a !== undefined && a !== ''; };
const stateOf = (i) => (run.marked[run.s][i] ? (answered(run.s, i) ? 'both' : 'marked') : answered(run.s, i) ? 'done' : run.seen[run.s][i] ? 'seen' : 'new');
const STATES = { done: 'Answered', seen: 'Not answered', marked: 'Marked for review', both: 'Answered and marked', new: 'Not visited' };

function draw() {
  const q = item(), a = run.answers[run.s][run.i], open = run.checked[`${run.s}.${run.i}`], items = sec().items, tally = {};
  items.forEach((_, i) => (tally[stateOf(i)] = (tally[stateOf(i)] || 0) + 1));
  const lastSec = lastSection(), [plus, minus] = run.test.mark || [3, 1], held = run.strict && !free() && !untimed() && !lastSec, ok = open ? isRight(q, a) : null;
  root().innerHTML = `
  <header class="t-top"><strong>${esc(run.test.title)}${run.name ? `<span class="t-who">${esc(run.name)}</span>` : ''}</strong>
    <ol class="t-secs">${run.test.sections.map((s, k) => (free() ? `<li class="${k === run.s ? 'on' : ''}"><button data-t="sec" data-k="${k}" ${k === run.s ? 'aria-current="true"' : ''}>${nameOf(s)}</button></li>` : `<li class="${k === run.s ? 'on' : k < run.s ? 'past' : ''}">${nameOf(s)}</li>`)).join('')}</ol>
    <button class="btn ghost small" data-t="calc" aria-expanded="${calcOpen}">Calculator</button>
    <div class="t-clock"><span>${untimed() ? 'Time spent' : 'Time left'}</span><b id="clock">--:--</b></div></header>
  <main class="t-body ${q.ctx ? 'split' : ''}">
    ${q.ctx ? `<section class="t-ctx ${q.prose ? 'prose' : ''}" tabindex="0" aria-label="Passage or data"><h2>${esc(q.title || '')}</h2>${q.ctx}</section>` : ''}
    <section class="t-q"><p class="t-n">Question ${run.i + 1} of ${items.length} <span>${q.type === 'mc' ? `+${plus} / ${minus ? '−' + minus : 0}` : `Type the answer: +${plus} / 0`}</span></p>
      <div class="t-text">${q.q}</div>
      ${q.type === 'mc' ? `<div class="opts" role="radiogroup" aria-label="Options">${q.o.map((o, k) => `<button role="radio" aria-checked="${+a === k && a !== undefined && a !== ''}" class="opt ${open ? (k === q.a ? 'right' : +a === k ? 'wrong' : '') : ''}" data-t="pick" data-k="${k}" ${open ? 'disabled' : ''}><i class="bub">${'ABCD'[k]}</i><span>${o}</span></button>`).join('')}</div>`
        : `<div class="tita"><label for="tita">Your answer</label><input id="tita" inputmode="text" autocomplete="off" value="${esc(a ?? '')}" ${open ? 'disabled' : ''}>${open ? '' : `<div class="pad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '.'].map((k) => `<button data-t="pad" data-k="${k}">${k}</button>`).join('')}<button data-t="back" class="wide">Delete</button></div>`}</div>`}
      ${open ? `<div class="sol ${ok ? 'good' : 'bad'}"><b>${ok === null ? 'Not answered.' : ok ? 'Right.' : 'Not right.'} Answer: ${q.type === 'mc' ? 'ABCD'[q.a] : esc(q.a)}</b><p>${q.sol}</p><p class="ask-row">${askAboutQuestion(q, a)}</p></div>` : ''}
      ${untimed() && !open ? `<p class="ask-row">${askAboutQuestion(q, a, true)}</p>` : ''}
      ${q.src ? `<p class="src">${esc(q.src)}</p>` : ''}
    </section>
    <aside class="t-pal" aria-label="Question palette"><div class="pal">${items.map((_, i) => `<button class="p ${stateOf(i)} ${i === run.i ? 'cur' : ''}" data-t="go" data-k="${i}" aria-label="Question ${i + 1}, ${STATES[stateOf(i)]}">${i + 1}</button>`).join('')}</div>
      <ul class="key">${Object.entries(STATES).map(([k, v]) => `<li><i class="p ${k}"></i>${v} <b>${tally[k] || 0}</b></li>`).join('')}</ul></aside>
  </main>
  <footer class="t-foot"><button class="btn ghost" data-t="mark">${run.marked[run.s][run.i] ? 'Unmark' : 'Mark for review'}</button><button class="btn ghost" data-t="clear" ${open ? 'disabled' : ''}>Clear</button>
    <span class="grow"></span>${run.i ? '<button class="btn ghost" data-t="prev">Previous</button>' : ''}
    ${untimed() && !open ? '<button class="btn ghost" data-t="check">Check answer</button>' : ''}
    ${run.i < items.length - 1 ? '<button class="btn" data-t="next">Save and next</button>' : ''}
    ${free() && !lastSec && run.i === items.length - 1 ? `<button class="btn" data-t="sec" data-k="${run.s + 1}">Next section</button>` : ''}
    ${held ? `<span class="small muted">${nameOf(run.test.sections[run.s + 1])} opens when the clock runs out</span>` : `<button class="btn ${run.i < items.length - 1 || (free() && !lastSec) ? 'ghost' : ''}" data-t="submit">${lastSec || free() ? 'Finish' : 'End section'}</button>`}</footer>
  ${calcOpen ? calcHTML() : ''}`;
  tick();
}

async function nextSection(auto = false) {
  spend();
  if (!free() && !lastSection()) { run.s++; beginSection(); shownAt = Date.now(); run.seen[run.s][0] = 1; save(); return draw(); }
  finish();
}
async function submit() {
  const parts = free() ? run.test.sections.map((_, k) => k) : [run.s], n = parts.reduce((a, k) => a + run.test.sections[k].items.length, 0), d = parts.reduce((a, k) => a + run.test.sections[k].items.filter((_, i) => answered(k, i)).length, 0), last = lastSection() || free(), r = run, s = run.s;
  if (await ask({ title: last ? 'Finish this test?' : 'End this section?', body: `<p>You have answered ${d} of ${n} questions here.${last ? '' : ' You cannot come back to this section.'}</p>`, yes: last ? 'Finish test' : 'End section', no: 'Keep going' }) && run === r && run.s === s) nextSection();
}
export async function quit() {
  if (!(await ask({ title: 'Leave this test?', body: '<p>Your answers stay on this device, and you can continue from the Tests page. A running clock does not stop.</p>', yes: 'Leave', no: 'Stay' })) || !run) return false;
  spend(); save(); close(); return true;
}
function close() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); clearInterval(ticker); run = null; document.body.classList.remove('testing'); }

function finish() {
  const { test, answers, times, taskId, marked } = run, res = score(test, answers), topics = {}, day = localDay();
  let t = 0;
  test.sections.forEach((s, i) => s.items.forEach((q, j) => { const r = isRight(q, answers[i][j]), x = (topics[q.topic] ||= [0, 0, 0]); x[r === null ? 2 : r ? 0 : 1]++; t += times[i][j] || 0; }));
  if (test.kind === 'mistakes') {
    test.sections[0].items.forEach((q, j) => { const r = isRight(q, answers[0][j]), e = store.get('err:' + q.err); if (e && r !== null) store.set('err:' + q.err, r && e.box >= 4 ? null : { ...e, box: r ? e.box + 1 : 0, due: addDay(day, r ? [3, 7, 21, 45][e.box] : 1) }); });
  } else {
    store.set('detail:' + test.id, { sections: test.sections, answers, times, marked, why: {}, ...(test.mark ? { mark: test.mark } : {}) });
    test.sections.forEach((s, i) => s.items.forEach((q, j) => { if (isRight(q, answers[i][j]) === false) store.set(`err:${test.id}.${i}.${j}`, { topic: q.topic, box: 0, due: addDay(day, 1) }); }));
  }
  store.set('attempt:' + test.id, { spec: test.spec, kind: test.kind, title: test.title, date: day, ts: Date.now(), time: Math.round(t), topics, ...(test.kind === 'paper' ? { rated: test.rated } : {}), ...res });
  if (taskId && !store.get('task:' + taskId)) store.set('task:' + taskId, day);
  discard(); const id = test.id, kind = test.kind, cb = onDone; close(); cb(kind === 'mistakes' ? null : id, res);
}
const localDay = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
const addDay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// ---------- calculator: works left to right like the one in the exam ----------
let calc = { shown: '0', acc: null, op: null, fresh: true };
const calcHTML = () => `<div class="calc" role="group" aria-label="Calculator"><output>${calc.shown}</output>${['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+', '√', 'C'].map((k) => `<button data-t="ck" data-k="${k}" class="${'÷×−+=√C'.includes(k) ? 'op' : ''}">${k}</button>`).join('')}</div>`;
function press(k) {
  const v = parseFloat(calc.shown), f = { '÷': (a, b) => a / b, '×': (a, b) => a * b, '−': (a, b) => a - b, '+': (a, b) => a + b }, show = (x) => (Number.isFinite(x) ? String(+x.toPrecision(10)) : 'Error');
  if (/[0-9.]/.test(k)) { if (calc.fresh) { calc.shown = k === '.' ? '0.' : k; calc.fresh = false; } else if (!(k === '.' && calc.shown.includes('.')) && calc.shown.length < 14) calc.shown = calc.shown === '0' && k !== '.' ? k : calc.shown + k; }
  else if (k === 'C') calc = { shown: '0', acc: null, op: null, fresh: true };
  else if (k === '√') { calc.shown = show(Math.sqrt(v)); calc.fresh = true; }
  else { if (calc.op && !calc.fresh) calc.shown = show(f[calc.op](calc.acc, v)); calc.acc = parseFloat(calc.shown); calc.op = k === '=' ? null : k; calc.fresh = true; }
}

const setAnswer = (v) => { if (v === '' || v === undefined) delete run.answers[run.s][run.i]; else run.answers[run.s][run.i] = v; save(); };
export function handle(e) {
  if (!run) return false;
  const b = e.target.closest('[data-t]'); if (!b) return true;
  const k = b.dataset.k, act = b.dataset.t, inp = document.getElementById('tita');
  ({
    pick: () => { setAnswer(+k); draw(); root().querySelector(`.opt[data-k="${k}"]`)?.focus(); }, go: () => go(+k), sec: () => jump(+k), next: () => go(run.i + 1), prev: () => go(run.i - 1),
    mark: () => { run.marked[run.s][run.i] = run.marked[run.s][run.i] ? 0 : 1; save(); draw(); }, clear: () => { setAnswer(''); draw(); },
    check: () => { run.checked[`${run.s}.${run.i}`] = 1; save(); draw(); }, submit,
    pad: () => { inp.value += k; setAnswer(inp.value); }, back: () => { inp.value = inp.value.slice(0, -1); setAnswer(inp.value); },
    calc: () => { calcOpen = !calcOpen; draw(); }, ck: () => { press(k); root().querySelector('.calc output').textContent = calc.shown; },
  })[act]?.();
  return true;
}
document.addEventListener('input', (e) => { if (run && e.target.id === 'tita') setAnswer(e.target.value.trim()); });
document.addEventListener('keydown', (e) => {
  if (!run || document.getElementById('dialog').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.id === 'tita', q = item(), open = run.checked[`${run.s}.${run.i}`];
  if (e.key === 'Enter' && typing) { e.preventDefault(); if (run.i < sec().items.length - 1) go(run.i + 1); }
  else if (typing) return;
  else if (/^[a-d]$/i.test(e.key) && q.type === 'mc' && !open) { setAnswer('abcd'.indexOf(e.key.toLowerCase())); draw(); }
  else if (e.key === 'ArrowRight') go(run.i + 1); else if (e.key === 'ArrowLeft') go(run.i - 1);
});
addEventListener('beforeunload', () => { if (run) { spend(); save(); } });
export const active = () => !!run;
