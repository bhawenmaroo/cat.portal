// Page content. Each view returns HTML; app.js handles clicks.
import * as store from './store.js';
import { hero, shortcuts, examHall } from './dashboard.js';
import { SECTIONS, TOPICS, TOPIC, TASKS, TASK, ALL, TESTS } from './syllabus.js';
import { DEFAULTS, baseline, schedule, dueToday, upcoming, missed, addDays, daysBetween, weekday, localToday } from './scheduler.js';
import { NOTES } from './data/notes.js';
import { percentile, isRight, marks, SECTION_TARGET, FRESH_MOCKS } from './engine.js';
import { esc, plural, hours, niceDate, pc, clock, lineChart, dayProgress } from './ui.js';
import { unfinished } from './player.js';
import { askAboutQuestion, askAboutTopic } from './tutor.js';
import { guideFor } from './guide.js';
import { lessonList, findBox, extras } from './learn.js';
import { timersView } from './timers.js';

const SECS = ['VARC', 'DILR', 'QA'];
const openTopics = new Set();
export const today = () => localToday();
export const settings = () => ({ ...DEFAULTS, ...store.get('settings', {}) });
export const isDone = (id) => !!store.get('task:' + id);
const minutes = (ids) => ids.reduce((a, id) => a + (TASK[id]?.min || 0), 0);
const sum = (a) => a.reduce((x, y) => x + y, 0);

let base = { key: '', plan: null };
export function basePlan() { const s = settings(), key = JSON.stringify([s.start, s.end, s.load]); if (base.key !== key) base = { key, plan: baseline(s) }; return base.plan; }

// Before the plan starts, the first two days' open tasks are offered as a head start.
const dueNow = (t, s) => (t < s.start ? [...schedule(isDone, s.start, s).values()].slice(0, 2).flat() : dueToday(isDone, t, s, basePlan()));
// Today's list is fixed when the day is first opened, so ticking things off never pulls in more work.
export function todayIds() {
  const t = today(), saved = store.get('day:' + t);
  if (saved) return saved.ids.filter((id) => TASK[id]);
  const ids = dueNow(t, settings());
  store.set('day:' + t, { ids });
  return ids;
}
export function replanToday() {
  const t = today();
  const kept = (store.get('day:' + t)?.ids || []).filter((id) => store.get('task:' + id) === t);
  store.set('day:' + t, { ids: [...new Set([...kept, ...dueNow(t, settings())])] });
}
export const comingUp = () => upcoming(isDone, today(), today() < settings().start ? [] : todayIds(), settings(), basePlan());
// A day's list is what was planned for it plus anything else finished that day.
export const dayList = (d, by = doneOn()) => [...new Set([...(d === today() ? todayIds() : (store.get('day:' + d)?.ids || []).filter((id) => TASK[id])), ...(by.get(d) || [])])];
export const doneBy = (id, d) => { const x = store.get('task:' + id); return !!x && x <= d; };
// `keep` leaves an unticked task listed under the day it was done, so it can be ticked again.
export function toggleTask(id, keep) {
  const was = store.get('task:' + id);
  if (!was) { todayIds(); store.set('task:' + id, today()); return; }
  const ids = store.get('day:' + was)?.ids || [];
  if ((keep || was < today()) && !ids.includes(id)) store.set('day:' + was, { ids: [...ids, id] });
  store.set('task:' + id, null);
}
// Work brought forward from a later day. Each task is marked with the day it was brought forward.
function bringForward(extra) {
  const t = today();
  for (const id of extra) store.set('ahead:' + id, t);
  store.set('day:' + t, { ids: [...new Set([...todayIds(), ...extra])] });
}
export function addMore() {
  const next = [...comingUp().values()].flat(), extra = [];
  for (const sec of SECS) { const id = next.find((x) => TASK[x].sec === sec); if (id) extra.push(id); }
  bringForward(extra);
}
// The next day's list: offered once everything for today is ticked.
export function tomorrowIds() {
  const have = new Set(todayIds());
  for (const ids of comingUp().values()) { const fresh = ids.filter((id) => !have.has(id) && !isDone(id)); if (fresh.length) return fresh; }
  return [];
}
export const addTomorrow = () => bringForward(tomorrowIds());
// Finished on the very day it was brought forward.
export const doneAhead = () => store.list('ahead:').filter(([id, d]) => store.get('task:' + id) === d).length;
// A day's own plan. Extra work brought forward and not finished is not counted as missed.
const planned = (d) => store.get('day:' + d)?.ids.filter((id) => store.get('ahead:' + id) !== d || doneBy(id, d));

export const doneOn = () => { const m = new Map(); for (const [id, d] of store.list('task:')) if (TASK[id]) m.set(d, [...(m.get(d) || []), id]); return m; };
function dayStates() {
  const by = doneOn(), t = today(), s = settings(), plan = basePlan(), out = [];
  for (const [d, ids] of plan) {
    const snap = planned(d), did = by.get(d) || [], mock = ids.some((id) => TASK[id].kind === 'mock');
    let st = 'future';
    if (d <= t) { const doneAll = snap?.length && snap.every((id) => { const x = store.get('task:' + id); return x && x <= d; }); st = doneAll ? 'full' : did.length ? 'part' : d === t ? 'future' : 'missed'; }
    out.push({ d, st, mock, did, ids: snap || ids });
  }
  return out;
}
export function streak() { const days = new Set([...doneOn().keys(), ...store.list('attempt:').map(([, a]) => a.date)]); let d = today(), n = 0; if (!days.has(d)) d = addDays(d, -1); while (days.has(d)) { n++; d = addDays(d, -1); } return n; }

// The steps of a task, folded away until asked for.
const howTo = (g, id) => `<details class="how" data-topic="how-${id}" ${openTopics.has('how-' + id) ? 'open' : ''}><summary>How to do it</summary>${stepsOf(g)}</details>`;
const stepsOf = (g) => `<ol>${g.steps.map((s) => `<li>${s}</li>`).join('')}</ol><p><b>Finished when</b> ${g.done}</p>`;
const goTo = (t, g, cls = 'ghost small') => (t.go.startsWith('#') ? `<a class="btn ${cls}" href="${t.go}">${g.button}</a>` : `<button class="btn ${cls}" data-act="start" data-spec="${t.go}" data-task="${t.id}">${g.button}</button>`);
// One task at a time: the next one, with its steps already open.
const nextTask = (id, at, of) => { const t = TASK[id], g = guideFor(t); return `<section class="card next ${t.sec}"><p class="tag-line"><i class="dot"></i>Do this now: task ${at} of ${of}</p><h2>${t.title}</h2><p class="muted">${[t.topic && TOPIC[t.topic].name, `About ${hours(t.min)}`, g.aim].filter(Boolean).join(' · ')}</p>${stepsOf(g)}<div class="row">${goTo(t, g, '')}<button class="btn ghost" data-act="toggle" data-id="${id}">I have finished this</button></div>${t.go.startsWith('#') ? '' : '<p class="muted small">When you submit the questions, this task is ticked for you.</p>'}</section>`; };
export const taskRow = (id, { check = true, showTopic = true, note = '', how = true, link = true } = {}) => {
  const t = TASK[id], g = guideFor(t), done = isDone(id), top = t.topic && TOPIC[t.topic], go = goTo(t, g);
  return `<li class="task ${done ? 'done' : ''}">${check ? `<button class="fill" role="checkbox" aria-checked="${done}" aria-label="${esc(t.title)}${top ? ', ' + esc(top.name) : ''}" data-act="toggle" data-id="${id}" data-focus="${id}"></button>` : '<span></span>'}<span class="t">${t.title}<span class="m">${[showTopic && top && !t.title.includes(top.name) && top.name, hours(t.min), !done && g.aim].filter(Boolean).join(' · ')}${note}</span>${how && !done ? howTo(g, id) : ''}</span>${done || !link ? '' : go}</li>`;
};

function sheet() {
  const months = {};
  for (const x of dayStates()) (months[x.d.slice(0, 7)] ||= []).push(x);
  const word = { full: 'All done', part: 'Partly done', missed: 'Missed', future: 'Planned' }, now = today();
  return `<div class="sheet">${Object.entries(months).map(([m, days]) => `<div><h3>${niceDate(m + '-01', { month: 'long' })}</h3>${days.map((x, i) => `<a href="#/plan/${x.d}" class="day ${x.st} ${x.mock ? 'mock' : ''} ${x.d === now ? 'now' : ''}" ${i ? '' : `style="grid-column-start:${((weekday(x.d) + 6) % 7) + 1}"`} aria-label="${niceDate(x.d)}: ${word[x.st]}${x.mock ? ', full mock' : ''}" data-tip="${niceDate(x.d, { weekday: 'long', day: 'numeric', month: 'long' })}|${word[x.st]}, ${hours(minutes(x.ids))}${x.mock ? '|Full mock day' : ''}"></a>`).join('')}</div>`).join('')}</div>
  <p class="sheet-key"><span><i class="day full"></i>All done</span><span><i class="day part"></i>Partly done</span><span><i class="day missed"></i>Missed</span><span><i class="day"></i>Ahead</span><span><i class="day mock"></i>Full mock day</span></p>`;
}
function paceTable() {
  const s = settings(), t = today(), left = Math.max(1, daysBetween(t < s.start ? s.start : t, s.end) + 1);
  const rows = SECS.map((sec) => { const all = TASKS.filter((x) => x.sec === sec), rem = all.filter((x) => !isDone(x.id)), m = sum(rem.map((x) => x.min)); return { sec, rem: rem.length, all: all.length, m }; });
  const tr = TESTS.filter((x) => !isDone(x.id)); rows.push({ sec: 'TEST', rem: tr.length, all: TESTS.length, m: sum(tr.map((x) => x.min)) });
  const M = sum(rows.map((r) => r.m));
  return `<div class="scroll"><table class="pace"><thead><tr><th>Still to cover</th><th>Tasks left</th><th>Hours left</th><th>Needed per day</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r.sec}"><th><i class="dot"></i>${r.sec === 'TEST' ? 'Tests' : SECTIONS[r.sec].short}</th><td>${r.rem} of ${r.all}</td><td>${Math.round(r.m / 60)}</td><td>${hours(r.m / left)}</td></tr>`).join('')}<tr><th>All</th><td>${sum(rows.map((r) => r.rem))} of ${ALL.length}</td><td>${Math.round(M / 60)}</td><td><b>${hours(M / left)}</b></td></tr></tbody></table></div>`;
}

export function todayView() {
  const t = today(), s = settings(), total = daysBetween(s.start, s.end) + 1, ids = todayIds(), run = unfinished();
  const before = t < s.start, wait = daysBetween(t, s.start), list = dayList(t), left = ids.filter((id) => !isDone(id)), exam = daysBetween(t, s.exam);
  const slipped = before ? [] : missed(isDone, t, planned, s);
  const title = before ? `Your plan starts in ${plural(wait, 'day')}` : t > s.end ? 'The plan has ended' : `Day ${daysBetween(s.start, t) + 1} of ${total}`;
  const lead = before ? `The first day is ${niceDate(s.start, { day: 'numeric', month: 'long' })}. You can tick off the first tasks now as a head start, or start the plan today.` : t > s.end ? 'Anything still open is listed below.' : ids.length === 0 ? 'Nothing is planned today. Rest, or ask for more tasks.' : left.length ? `${plural(left.length, 'task')} left today, about ${hours(minutes(left))}. CAT is ${plural(exam, 'day')} away.` : 'Everything for today is done.';
  const tomorrow = ids.every(isDone) ? tomorrowIds() : [];
  const order = ['TEST', ...SECS], groups = order.map((sec) => [sec, list.filter((id) => TASK[id].sec === sec)]).filter(([, x]) => x.length);
  const queue = groups.flatMap(([, x]) => x), nextId = queue.find((id) => !isDone(id)), fresh = !store.list('task:').length;
  return `${hero({ name: store.user().name, title, lead, done: list.filter(isDone).length, total: list.length, stats: [[Math.max(0, exam), 'days to CAT'], [streak(), 'day streak'], [ALL.filter((x) => isDone(x.id)).length, 'tasks finished'], [doneAhead(), 'done ahead']] })}
  ${timersView({ settings: s, today: t })}
  ${fresh ? '<section class="card stack"><h2>New here? It works like this</h2><ol class="three-steps"><li><b>Do the task.</b> Press its button and follow the steps.</li><li><b>Tick it.</b> Press the circle when you have finished.</li><li><b>Come back tomorrow.</b> New tasks are waiting. Missed ones are moved for you.</li></ol></section>' : ''}
  ${nextId ? nextTask(nextId, queue.indexOf(nextId) + 1, queue.length) : ''}
  ${tomorrow.length ? `<section class="card stack"><h2>Today’s tasks are over</h2><p class="muted">Ready for more? Bring forward ${plural(tomorrow.length, 'task')}, about ${hours(minutes(tomorrow))}, and finish early. What you finish today counts as done ahead.</p><div class="row"><button class="btn" data-act="tomorrow">Give me tomorrow’s tasks</button></div></section>` : ''}
  ${run ? `<div class="note row between"><p><b>${esc(run.test.title)}</b> is unfinished.</p><div class="row"><button class="btn small" data-act="resume">Continue</button><button class="btn ghost small" data-act="discard">Discard</button></div></div>` : ''}
  ${slipped.length ? `<div class="note"><p>${plural(slipped.length, 'task')} from earlier days ${slipped.length === 1 ? 'is' : 'are'} still open. ${s.carry === 'stack' ? 'They have been added to today.' : `They have been spread over the ${plural(Math.max(1, daysBetween(t, s.end) + 1), 'day')} that remain.`}</p></div>` : ''}
  ${before ? '<div class="row"><button class="btn" data-act="early">Start the plan today</button><a class="btn ghost" href="#/tests">Take a test</a></div>' : ''}
  <section class="stack"><h2>${before ? 'Your first tasks' : 'All of today’s tasks'}</h2><div class="three today">${groups.map(([sec, x]) => `<div class="stack ${sec}"><h2 class="sec-h">${sec === 'TEST' ? 'Tests' : SECTIONS[sec].easy}<span>${hours(minutes(x))}</span></h2><ul class="tasks">${x.map((id) => taskRow(id)).join('')}</ul></div>`).join('')}</div></section>
  <div class="row">${before || tomorrow.length ? '' : '<button class="btn ghost" data-act="more">Give me more tasks</button>'}</div>
  <section class="stack"><h2>Need help with something?</h2>${findBox()}${shortcuts()}</section>
  ${examHall()}
  <details class="card fold" data-topic="road" ${openTopics.has('road') ? 'open' : ''}><summary>See the whole plan and what is left</summary><div class="stack">${sheet()}${paceTable()}</div></details>`;
}

let month = null;
export const setMonth = (m) => (month = m);
export function planView(day) {
  const s = settings(), t = today(), next = comingUp(), fixed = todayIds(), by = doneOn();
  const pick = day || (t < s.start ? s.start : t > s.end ? s.end : t), M = month || pick.slice(0, 7), months = [...new Set([...basePlan().keys()].map((d) => d.slice(0, 7)))];
  const idsOf = (d) => (d === t ? fixed : d > t ? next.get(d) || [] : [...new Set([...(store.get('day:' + d)?.ids || []), ...(by.get(d) || [])])]);
  const days = [...basePlan().keys()].filter((d) => d.startsWith(M)), pad = days.length ? (weekday(days[0]) + 6) % 7 : 0, sel = idsOf(pick);
  return `<div class="head"><h1>Calendar</h1><p>Tap a day to see its tasks. If you miss a day, its tasks move to later days.</p></div>
  <div class="pick" role="group" aria-label="Month">${months.map((m) => `<button data-act="month" data-m="${m}" aria-pressed="${m === M}">${niceDate(m + '-01', { month: 'short' })}</button>`).join('')}</div>
  <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<b>${d}</b>`).join('')}${days.map((d, i) => { const ids = idsOf(d), m = minutes(ids), mk = ids.find((id) => TASK[id].kind === 'mock') || ids.find((id) => TASK[id].kind === 'sectional'), dn = ids.filter(isDone).length; return `<button class="cell ${d === t ? 'now' : ''}" ${i ? '' : `style="grid-column-start:${pad + 1}"`} data-act="day" data-d="${d}" data-focus="${d}" aria-pressed="${d === pick}"><span class="d">${+d.slice(8)}</span><span class="w">${d < t ? (ids.length ? `${dn}/${ids.length} done` : store.get(`day:${d}`) ? "Rest" : "Not opened") : hours(m)}</span>${mk ? `<span class="mk">${TASK[mk].kind === 'mock' ? 'Mock ' + mk.split('.')[1] : 'Sectional'}</span>` : ''}<span class="seg">${[...SECS, 'TEST'].map((x) => { const v = minutes(ids.filter((id) => TASK[id].sec === x)); return v ? `<i class="${x}" style="flex:${v}"></i>` : ''; }).join('')}</span></button>`; }).join('')}</div>
  <div class="legend">${SECS.map((x) => `<span class="${x}"><i style="background:var(--sc)"></i>${SECTIONS[x].short}</span>`).join('')}<span class="TEST"><i style="background:var(--sc)"></i>Tests</span></div>
  <section class="stack"><h2>${niceDate(pick, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><div class="card">${sel.length ? `<p class="muted">${plural(sel.length, 'task')}, ${hours(minutes(sel))}</p><ul class="tasks">${sel.map((id) => taskRow(id)).join('')}</ul>` : `<p class="muted">${pick < t ? 'Nothing was recorded on this day.' : 'Nothing is planned.'}</p>`}</div></section>`;
}

export const keepOpen = (id, on) => (on ? openTopics.add(id) : openTopics.delete(id));
export function syllabusView() {
  const s = settings(), t = today(), left = Math.max(1, daysBetween(t < s.start ? s.start : t, s.end) + 1);
  const frac = (ts) => { const all = sum(ts.map((x) => x.min)); return all ? (100 * sum(ts.filter((x) => isDone(x.id)).map((x) => x.min))) / all : 0; };
  return `<div class="head"><h1>Learn</h1><p>The full CAT syllabus: ${TOPICS.length} chapters and ${sum(TOPICS.map((x) => x.subs.length))} short lessons. Pick a chapter.</p></div>
  ${findBox()}<div class="row"><a class="btn ghost" href="#/formulas">Formula sheet</a><a class="btn ghost" href="#/guide">CAT guide</a><a class="btn ghost" href="#/read">Essays</a></div>
  ${SECS.map((sec) => {
    const all = TASKS.filter((x) => x.sec === sec), rem = all.filter((x) => !isDone(x.id)), mods = [...new Set(TOPICS.filter((x) => x.sec === sec).map((x) => x.module))], loose = all.filter((x) => !x.topic), f = frac(all);
    const topicBlock = (id, code, name, ts, extra = '') => `<details class="topic" data-topic="${id}" ${openTopics.has(id) ? 'open' : ''}><summary class="top-row"><span class="code">${code}</span><span>${name}</span><span class="bar"><i style="width:${frac(ts)}%"></i></span><span class="pct">${Math.round(frac(ts))}%</span></summary>${extra}<ul class="tasks">${ts.map((x) => taskRow(x.id, { showTopic: false, how: false })).join('')}</ul></details>`;
    return `<section class="card stack ${sec}"><div class="row between"><h2><i class="dot"></i>${SECTIONS[sec].n}. ${SECTIONS[sec].easy} <small class="muted">${SECTIONS[sec].name}</small></h2><span class="muted num">${Math.round(f)}% done</span></div><div class="bar"><i style="width:${f}%"></i></div><p class="muted small">About ${hours(sum(rem.map((x) => x.min)) / left)} a day to finish in time.</p>
    <div>${mods.map((m) => `<h3 class="mod-h">${m}</h3><ul class="chapters">${TOPICS.filter((x) => x.sec === sec && x.module === m).map((x) => { const p = Math.round(frac(TASKS.filter((y) => y.topic === x.id))); return `<li><a href="#/topic/${x.id}"><b>${x.name}</b><small>${plural(x.subs.length, 'lesson')}${p ? ` · ${p}% done` : ''}</small><span class="bar"><i style="width:${p}%"></i></span></a></li>`; }).join('')}</ul>`).join('')}
    ${loose.length ? `<details class="mod" data-topic="${sec}x" ${openTopics.has(sec + 'x') ? 'open' : ''}><summary>${sec === 'VARC' ? 'Daily essays and mixed practice' : 'Mixed practice'}</summary>${topicBlock(sec + 'loose', `${SECTIONS[sec].n}.${mods.length + 1}.1`, sec === 'VARC' ? 'Daily reading and timed sets' : 'Drills across topics', loose)}</details>` : ''}</div></section>`;
  }).join('')}${extras()}`;
}

function topicStats() {
  const m = {};
  for (const [, a] of store.list('attempt:')) for (const [t, [r, w, s]] of Object.entries(a.topics || {})) { const x = (m[t] ||= [0, 0, 0]); x[0] += r; x[1] += w; x[2] += s; }
  return m;
}
// Topics that only the other exams ask have practice, but no notes or plan tasks.
function otherTopic(t) {
  const st = topicStats()[t.id], tried = st ? st[0] + st[1] : 0;
  return `<div class="head"><p><a href="#/exam">Exams</a>, ${t.module}</p><h1>${t.name}</h1><p>${tried ? `You have answered ${plural(tried, 'question')} here and got ${Math.round((100 * st[0]) / tried)}% right.` : 'You have not answered any questions here yet.'} This topic is not part of CAT. It comes up in exams such as SNAP, XAT, NMAT, CMAT, MAT or MAH-CET.</p></div><div class="row"><button class="btn" data-act="start" data-spec="practice:${t.id}:12">Practise with solutions</button><button class="btn ghost" data-act="start" data-spec="test:${t.id}:12">Timed test</button>${askAboutTopic(t)}</div>`;
}
const BASICS = 'Recent CAT papers have not asked this as a separate question. It builds the basics that other questions need.';
const RECENT = { 'vr-grammar': BASICS, 'vr-vocab': BASICS, 'vr-pairs': BASICS, ...Object.fromEntries(TOPICS.filter((t) => t.bank && t.sec === 'DILR').map((t) => [t.id, BASICS])), 'va-cloze': 'New in CAT 2026.', 'va-odd': 'Not reported in CAT 2026, but it was asked up to 2025.', 'va-place': 'Not reported in CAT 2026, but it was asked in 2025.' };
export function topicView(id) {
  const t = TOPIC[id], n = NOTES[id]; if (t?.sec === 'OMET') return otherTopic(t); if (!t) return '<div class="head"><h1>Topic not found</h1><p><a href="#/syllabus">Back to the syllabus</a></p></div>';
  const st = topicStats()[id], tried = st ? st[0] + st[1] : 0, q = t.sec === 'QA' ? 12 : t.sec === 'DILR' ? 10 : 8, peers = TOPICS.filter((x) => x.sec === t.sec), i = peers.indexOf(t);
  const block = (h, a, c = '') => `<div class="card notes ${c}"><h2>${h}</h2><ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
  return `<div class="head"><p><a href="#/syllabus">Learn</a>, ${t.module}</p><h1>${t.name}</h1><p>${tried ? `You have answered ${plural(tried, 'question')} here and got ${Math.round((100 * st[0]) / tried)}% right.` : 'You have not answered any questions here yet.'} Weight in recent papers: ${['', 'light', 'medium', 'heavy'][t.weight]}.${RECENT[id] ? ' ' + RECENT[id] : ''}</p></div>
  <div class="row"><button class="btn" data-act="start" data-spec="practice:${id}:${q}">Practise with solutions</button><button class="btn ghost" data-act="start" data-spec="test:${id}:${q}">Timed chapter test</button>${t.sec === 'QA' ? `<button class="btn ghost" data-act="start" data-spec="drill:${id}:${q}">CAT-level drill</button>` : ''}${askAboutTopic(t)}</div>
  ${lessonList(t)}
  <section class="two">${block('Key ideas', n.k)}${block('Remember', n.f, 'formula')}${block('Traps', n.t)}<div class="card notes"><h2>Worked example</h2><p style="margin-top:10px">${n.e[0]}</p><details><summary>Show the solution</summary><p style="margin-top:8px">${n.e[1]}</p></details></div></section>
  <section class="stack ${t.sec}"><h2 class="sec-h">Tasks in this topic</h2><ul class="tasks">${TASKS.filter((x) => x.topic === id).map((x) => taskRow(x.id, { showTopic: false })).join('')}</ul></section>
  <div class="row between">${i ? `<a href="#/topic/${peers[i - 1].id}">Previous: ${peers[i - 1].name}</a>` : '<span></span>'}${i < peers.length - 1 ? `<a href="#/topic/${peers[i + 1].id}">Next: ${peers[i + 1].name}</a>` : ''}</div>`;
}

const attempts = () => store.list('attempt:').map(([id, a]) => ({ id, ...a })).sort((a, b) => b.ts - a.ts);
const curveOf = (a) => (['mock', 'paper', 'live'].includes(a.kind) ? 'ALL' : a.secs?.[0]?.sec);
export const estimate = (a) => (a.kind === 'external' ? a.pct ?? percentile(a.score) : percentile(a.score, curveOf(a)));
const KINDS = { mock: 'Mock', paper: 'Year format', external: 'Outside mock', sectional: 'Sectional', test: 'Chapter test', drill: 'Drill', practice: 'Practice', sub: 'One concept', mix: 'Mixed set', mistakes: 'Mistake review', mini: 'Mini mock', module: 'Module test', daily: 'Daily exam', live: 'Scheduled mock', base: 'Foundation', adv: 'Advanced', omet: 'Other exam', skill: 'Skill test' };
export function testsView(sel = {}) {
  const all = attempts(), best = {}; for (const a of all) if (a.kind === 'mock') { const n = a.spec.split(':')[1]; if (!best[n] || a.score > best[n].score) best[n] = a; }
  const run = unfinished(), own = store.list('own:').length, shown = Math.max(25, ...Object.keys(best).map((n) => +n + 5)), list = Math.min(200, Math.ceil(shown / 5) * 5);
  return `<div class="head"><h1>Tests</h1><p>Scoring follows CAT: +3 for a right answer, −1 for a wrong option, nothing off for a wrong typed answer.</p></div>
  ${run ? `<div class="note row between"><p><b>${esc(run.test.title)}</b> is unfinished.</p><div class="row"><button class="btn small" data-act="resume">Continue</button><button class="btn ghost small" data-act="discard">Discard</button></div></div>` : ''}
  <section class="stack"><h2>Full mocks</h2><p class="muted">68 questions, 3 sections of 40 minutes, no going back. Quant and DILR are new in every mock. Mocks 1 to ${FRESH_MOCKS} have reading passages found nowhere else here; later mocks reuse passages. <a href="#/exam">All 200 mocks, mini mocks and module tests</a> are on the Tests page.</p><div class="mocks">${Array.from({ length: list }, (_, i) => i + 1).map((n) => `<button class="mock-card" data-act="start" data-spec="mock:${n}" data-task="${TASK['mock.' + n] ? 'mock.' + n : ''}"><b>Mock ${n}</b><span>${best[n] ? `${best[n].score} marks, about ${pc(estimate(best[n]))} %ile` : 'Not taken'}</span></button>`).join('')}</div></section>
  <section class="two"><div class="card stack"><h2>Sectional test</h2><p class="muted">One section, 40 minutes, CAT pattern. A new paper each time.</p><div class="row">${SECS.map((s) => `<button class="btn ghost" data-act="start" data-spec="sectional:${s}">${SECTIONS[s].short}</button>`).join('')}</div></div>
  <form class="card stack" data-form="chapter"><h2>Chapter test</h2><div class="field"><label for="ct">Chapter</label><select id="ct" name="topic">${SECS.map((s) => `<optgroup label="${SECTIONS[s].short}">${TOPICS.filter((t) => t.sec === s).map((t) => `<option value="${t.id}">${t.code} ${t.name}</option>`).join('')}</optgroup>`).join('')}</select></div><div class="row"><div class="field grow"><label for="cn">Questions</label><select id="cn" name="n"><option>5</option><option selected>10</option><option>15</option><option>20</option><option>30</option></select></div><div class="field grow"><label for="ck">Mode</label><select id="ck" name="kind"><option value="test">Timed test</option><option value="practice">Untimed, with solutions</option><option value="drill">Timed, harder first</option></select></div></div><button class="btn">Start chapter test</button></form></section>
  <section class="two"><div class="card stack"><h2>Past papers and outside mocks</h2><p>Real CAT papers belong to the IIMs, so they are not copied here. The <a href="#/exam">Tests page</a> has a paper in every year’s format, and links to the actual papers. Log a score here and it joins your progress charts.</p>
  <form class="stack" data-form="external"><div class="field"><label for="xn">Test name</label><input id="xn" name="name" required maxlength="60" placeholder="AIMCAT 2801"></div><div class="row">${SECS.map((s) => `<div class="field grow" style="flex-basis:80px"><label for="x${s}">${SECTIONS[s].short} marks</label><input id="x${s}" name="${s}" type="number" min="-24" max="80" required></div>`).join('')}</div><div class="row"><div class="field grow"><label for="xp">Percentile, if given</label><input id="xp" name="pct" type="number" step="0.01" min="0" max="100"></div><div class="field grow"><label for="xd">Date</label><input id="xd" name="date" type="date" value="${today()}" max="${today()}" required></div></div><button class="btn ghost">Log score</button></form></div>
  <form class="card stack" data-form="own"><h2>Add your own questions</h2><p>Paste questions from books or papers you have. They are private to your account and are mixed into chapter tests. You have ${plural(own, 'question')} of your own.</p><div class="field"><label for="ot">Chapter</label><select id="ot" name="topic">${TOPICS.map((t) => `<option value="${t.id}">${t.code} ${t.name}</option>`).join('')}</select></div><div class="field"><label for="oq">Question</label><textarea id="oq" name="q" required maxlength="6000"></textarea></div><div class="field"><label for="oo">Options, one per line</label><textarea id="oo" name="o" maxlength="3000"></textarea><small>Leave empty for a typed answer. Otherwise give four.</small></div><div class="field"><label for="oa">Answer</label><input id="oa" name="a" required maxlength="40"><small>A, B, C or D, or the number to type.</small></div><div class="field"><label for="os">Explanation (optional)</label><textarea id="os" name="sol" maxlength="4000"></textarea></div><p class="err" role="alert"></p><button class="btn ghost">Save question</button></form></section>
  <section class="stack"><h2>Your tests</h2>${all.length ? `<div class="scroll"><table class="list"><thead><tr><th>Date</th><th>Test</th><th>Type</th><th>Score</th><th>Right / wrong</th><th></th></tr></thead><tbody>${all.slice(0, 60).map((a) => `<tr><td>${niceDate(a.date)}</td><td>${esc(a.title)}</td><td>${KINDS[a.kind]}</td><td>${a.score}${a.max ? ` of ${a.max}` : ''}</td><td>${a.right != null ? `${a.right} / ${a.wrong}` : '–'}</td><td>${['external', 'mistakes'].includes(a.kind) ? '' : `<a href="#/result/${a.id}">Review</a>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Tests you finish will be listed here, with full solutions.</p>'}</section>`;
}

const contextOf = (r, newSet) => `${newSet ? `<details class="card" style="margin-bottom:16px"><summary>${r.q.prose ? 'Passage' : 'Data'}: ${esc(r.q.title)}</summary><div class="${r.q.prose ? 't-ctx prose' : ''}" style="border:0;margin-top:10px">${r.q.ctx}</div></details>` : ''}`;
const solved = (r) => `<div class="t-text">${r.q.q}</div>${r.q.type === 'mc' ? `<div class="opts">${r.q.o.map((o, k) => `<div class="opt ${k === r.q.a ? 'right' : r.ans !== undefined && +r.ans === k ? 'wrong' : ''}"><i class="bub">${'ABCD'[k]}</i><span>${o}</span></div>`).join('')}</div>` : `<p>Your answer: <b>${r.ans === undefined ? 'none' : esc(r.ans)}</b>. Right answer: <b>${esc(r.q.a)}</b>.</p>`}<div class="sol" style="background:var(--omr-soft)">${r.q.sol}<p class="ask-row">${askAboutQuestion(r.q, r.ans)}</p></div>`;
const WHY = { concept: 'Did not know how', silly: 'Careless slip', misread: 'Misread it', guess: 'Guessed', time: 'Rushed' };
// Papers that are the same for everyone, so scores can be compared.
const ranked = (a) => !store.user().guest && /^((mock|mini|live):\d+|(module|omet|skill):[a-z]+:\d+|base:[a-z-]+:\d+|adv:[A-Z]+:\d+|sectional:[A-Z]+:\d+|daily:[\d-]+|paper:\d+)$/.test(a.spec || '');
export const boardTable = (rows) => (rows.length ? `<div class="scroll"><table class="list"><thead><tr><th>Rank</th><th>Name</th><th>First score</th><th>Right / wrong</th><th>Time</th></tr></thead><tbody>${rows.map((r) => `<tr${r.me ? ' class="me"' : ''}><td>${r.rank}</td><td>${esc(r.name)}${r.me ? ' (you)' : ''}</td><td>${r.score}</td><td>${r.right} / ${r.wrong}</td><td>${hours(r.time / 60)}</td></tr>`).join('')}</tbody></table></div>${rows.length === 1 ? '<p class="muted">Nobody else who shares scores has taken this paper yet.</p>' : ''}` : '<p class="muted">No shared scores on this paper yet.</p>');
// What the score hides: which questions, which topics, and where the minutes went.
function analysis(id, a, rows) {
  const many = new Set(rows.map((r) => r.i)).size, by = {}, spent = {}, name = (i) => a.secs[i].name || SECTIONS[a.secs[i].sec]?.short || 'Section';
  for (const r of rows) {
    const t = (by[r.q.topic] ||= { right: 0, wrong: 0, skipped: 0, t: 0, n: 0, m: 0 }); t[r.st]++; t.t += r.t; t.n++; t.m += r.st === 'right' ? 1 : 0;
    (spent[r.i] ||= { right: 0, wrong: 0, skipped: 0 })[r.st] += r.t;
  }
  const topics = Object.entries(by).sort((x, y) => x[1].right / x[1].n - y[1].right / y[1].n || y[1].n - x[1].n), word = { right: 'right', wrong: 'wrong', skipped: 'skipped' };
  return `<section class="stack"><h2>Question map</h2><div class="card stack"><p class="muted" style="margin:0">Choose a number to open its solution.</p>${Object.keys(spent).map((i) => `<div>${many > 1 ? `<h3>${name(i)}</h3>` : ''}<div class="qmap">${rows.filter((r) => r.i === +i).map((r) => `<button type="button" class="${r.st}" data-act="jump" data-to="q-${r.i}-${r.j}" aria-label="Question ${r.j + 1}, ${word[r.st]}, ${clock(r.t)}" title="${TOPIC[r.q.topic].name}, ${clock(r.t)}">${r.j + 1}</button>`).join('')}</div></div>`).join('')}
  <p class="row small muted qmap-key"><span><i class="right"></i>Right</span><span><i class="wrong"></i>Wrong</span><span><i class="skipped"></i>Skipped</span></p></div></section>
  <section class="two"><div class="card stack"><h2>Topic by topic</h2><div class="scroll"><table class="list"><thead><tr><th>Topic</th><th>Right</th><th>Wrong</th><th>Skipped</th><th>Average time</th></tr></thead><tbody>${topics.map(([t, x]) => `<tr><th><a href="#/topic/${t}">${TOPIC[t].name}</a></th><td>${x.right}</td><td>${x.wrong}</td><td>${x.skipped}</td><td>${clock(x.t / x.n)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card stack"><h2>Where the time went</h2><div class="scroll"><table class="list"><thead><tr><th>Section</th><th>On right answers</th><th>On wrong</th><th>On skipped</th></tr></thead><tbody>${Object.entries(spent).map(([i, x]) => `<tr><th>${name(i)}</th><td>${clock(x.right)}</td><td>${clock(x.wrong)}</td><td>${clock(x.skipped)}</td></tr>`).join('')}</tbody></table></div><p class="muted" style="margin:0">Minutes on skipped questions are the easiest to win back: decide sooner.</p></div></section>`;
}
export async function resultView(id, filter = 'wrong') {
  const a = store.get('attempt:' + id); if (!a) return '<div class="head"><h1>Test not found</h1><p><a href="#/tests">Back to tests</a></p></div>';
  const d = await store.detail(id), rated = ['mock', 'sectional', 'live'].includes(a.kind) || !!a.rated, rows = [];
  d.sections.forEach((s, i) => s.items.forEach((q, j) => { const ans = d.answers[i][j], r = isRight(q, ans); rows.push({ q, i, j, ans, r, t: d.times[i][j] || 0, st: r === null ? 'skipped' : r ? 'right' : 'wrong' }); }));
  const slow = rows.filter((r) => r.st !== 'right' && r.t > 180), lost = sum(rows.map((r) => (r.r === false && r.q.type === 'mc' ? (d.mark?.[1] ?? 1) : 0))), show = rows.filter((r) => filter === 'all' || r.st === filter), counts = { wrong: a.wrong, skipped: a.skipped, right: a.right, all: a.total };
  let gid = null;
  return `<div class="head"><p><a href="${store.user().guest ? '#/exam">Exams' : '#/tests">Tests'}</a>, ${niceDate(a.date)}</p><h1>${esc(a.title)}: ${a.score} of ${a.max}</h1><p>${rated ? `That is roughly the ${pc(estimate(a))} percentile, going by public estimates for recent papers. ` : ''}${a.right + a.wrong ? `Accuracy ${Math.round((100 * a.right) / (a.right + a.wrong))}%.` : 'No questions answered.'} Time on questions: ${hours(a.time / 60)}.</p></div>
  <section class="card"><div class="scroll"><table class="list"><thead><tr><th>Section</th><th>Score</th><th>Right</th><th>Wrong</th><th>Skipped</th>${rated ? '<th>Estimated percentile</th><th>99 percentile needs about</th>' : ''}</tr></thead><tbody>${a.secs.map((s) => `<tr><th>${s.name || SECTIONS[s.sec].short}</th><td>${s.score}</td><td>${s.right}</td><td>${s.wrong}</td><td>${s.skipped}</td>${rated ? `<td>${pc(percentile(s.score, s.sec))}</td><td>${SECTION_TARGET[s.sec]}</td>` : ''}</tr>`).join('')}</tbody></table></div>
  ${lost ? `<p style="margin:14px 0 0">Wrong options cost you ${lost === 1 ? '1 mark' : `${lost} marks`} in penalties.</p>` : ''}${a.penalty ? `<p style="margin:8px 0 0">Leaving more than 12 questions blank cost ${a.penalty} marks.</p>` : ''}${slow.length ? `<p style="margin:8px 0 0">${plural(slow.length, 'question')} took over 3 minutes and earned nothing. Those are the ones to leave sooner.</p>` : ''}</section>
  ${analysis(id, a, rows)}
  ${ranked(a) ? `<section class="stack"><h2>Ranks on this paper</h2>${store.get('share') ? '<div class="card stack"><div id="board" data-spec="' + esc(a.spec) + '"><p class="muted">Loading ranks…</p></div><div><button class="btn ghost small" data-act="share" data-v="0">Stop sharing my scores</button></div></div>' : '<div class="card stack"><p style="margin:0">Compare with others here who took this same paper. Everyone in the ranks shares their name and scores with the rest. You can stop at any time.</p><div><button class="btn ghost" data-act="share" data-v="1">Share my scores and show ranks</button></div></div>'}</section>` : ''}
  <section class="stack"><div class="row between"><h2>Solutions</h2><div class="pick" role="group" aria-label="Show">${['wrong', 'skipped', 'right', 'all'].map((f) => `<button data-act="filter" data-id="${id}" data-f="${f}" aria-pressed="${f === filter}">${f[0].toUpperCase() + f.slice(1)} ${counts[f]}</button>`).join('')}</div></div>
  <div>${show.length ? show.map((r) => { const newSet = r.q.gid && r.q.gid !== gid; gid = r.q.gid; const key = `${r.i}.${r.j}`; return `<article class="qa-item" id="q-${r.i}-${r.j}" tabindex="-1">${contextOf(r, newSet)}<p class="row small"><span class="tag ${r.st}">${{ right: 'Right', wrong: 'Wrong', skipped: 'Skipped' }[r.st]}</span><span class="muted">Question ${r.j + 1}, ${a.secs[r.i].name || SECTIONS[r.q.sec]?.short || TOPIC[r.q.topic].module}, <a href="#/topic/${r.q.topic}">${TOPIC[r.q.topic].name}</a>, ${clock(r.t)}</span>${store.user().guest ? '' : `<span class="grow"></span><button type="button" class="btn ghost small" data-act="save" data-q="${id}.${key}" data-topic="${r.q.topic}" data-focus="s${key}" aria-pressed="${!!store.get(`saved:${id}.${key}`)}">${store.get(`saved:${id}.${key}`) ? 'Saved' : 'Save'}</button>`}</p>${solved(r)}${r.st === 'wrong' ? `<div class="row small" style="margin-top:12px"><span class="muted">What went wrong?</span><div class="pick">${Object.entries(WHY).map(([k, v]) => `<button data-act="why" data-id="${id}" data-q="${key}" data-w="${k}" data-focus="w${key}${k}" aria-pressed="${(d.why || {})[key] === k}">${v}</button>`).join('')}</div></div>` : ''}</article>`; }).join('') : `<p class="muted">${filter === 'wrong' ? 'Nothing wrong in this test.' : 'None in this group.'}</p>`}</div></section>`;
}

export const savedList = () => store.list('saved:').sort((x, y) => y[1].ts - x[1].ts);
export async function savedQuestion(key) {
  const [id, i, j] = key.split('.'), d = await store.detail(id), q = d.sections[i].items[j], r = { q, ans: d.answers[i][j] };
  return contextOf(r, !!q.ctx) + solved(r);
}
const savedSection = () => {
  const all = savedList(); if (!all.length) return '<section class="stack"><h2>Saved questions</h2><p class="muted">Press Save beside any question in a test review. It is kept here with your own note.</p></section>';
  return `<section class="stack"><div class="row between"><h2>Saved questions</h2><button class="btn ghost" data-act="saved">Practise ${all.length > 20 ? 'the latest 20' : all.length === 1 ? 'it' : `all ${all.length}`}</button></div>${all.slice(0, 50).map(([k, x], n) => `<div class="card stack"><div class="row between"><b>${TOPIC[x.topic]?.name || 'Question'}</b><div class="row"><button class="btn ghost small" data-act="show" data-q="${k}" data-to="sv${n}">Show question</button><button class="btn ghost small" data-act="save" data-q="${k}" data-topic="${x.topic}">Remove</button></div></div><div id="sv${n}"></div><form class="row note-row" data-form="note" data-q="${k}"><input name="note" maxlength="300" aria-label="Your note" placeholder="Your note: the trick, or what to remember" value="${esc(x.note || '')}"><button class="btn ghost small">Save note</button><small class="muted" role="status"></small></form></div>`).join('')}${all.length > 50 ? '<p class="muted">The latest 50 are shown.</p>' : ''}</section>`;
};
export const dueMistakes = () => store.list('err:').filter(([, e]) => e.due <= today());
export function mistakesView() {
  const all = store.list('err:'), due = dueMistakes(), by = {};
  for (const [, e] of all) by[e.topic] = (by[e.topic] || 0) + 1;
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]), max = top[0]?.[1] || 1, box = [0, 0, 0, 0, 0]; for (const [, e] of all) box[Math.min(4, e.box)]++;
  return `<div class="head"><h1>Mistakes and saved questions</h1><p>Questions you got wrong come back here a few days later. Get one right five times and it is gone for good.</p></div>
  ${all.length ? `<div class="card row between"><div><h2>${due.length ? `${plural(due.length, 'question')} due now` : 'Nothing is due today'}</h2><p class="muted" style="margin:4px 0 0">${plural(all.length, 'question')} on the list, ${box[0]} not yet repeated correctly.</p></div>${due.length ? `<button class="btn" data-act="mistakes">Redo ${Math.min(20, due.length)} now</button>` : ''}</div>
  <section class="stack"><h2>Where they come from</h2><div class="card">${top.slice(0, 15).map(([t, n]) => `<div class="hbar ${TOPIC[t].sec}"><a href="#/topic/${t}">${TOPIC[t].name}</a><span class="bar"><i style="width:${(100 * n) / max}%"></i></span><span>${n}</span></div>`).join('')}</div></section>` : '<div class="card"><p style="margin:0">No mistakes yet. Take a <a href="#/tests">chapter test</a> and any wrong answers will be kept here.</p></div>'}
  ${savedSection()}`;
}

const monday = (d) => addDays(d, -((weekday(d) + 6) % 7));
export async function reviewView(week) {
  const s = settings(), t = today(), plan = basePlan(), by = doneOn(), total = sum(ALL.map((x) => x.min)), doneMin = sum(ALL.filter((x) => isDone(x.id)).map((x) => x.min));
  const days = [...plan.keys()], upto = days.filter((d) => d <= t), early = sum([...by].filter(([d]) => d < s.start).map(([, ids]) => minutes(ids)));
  let e = 0, a = early; const exp = [], act = [];
  for (const d of upto) { e += minutes(plan.get(d)); a += minutes(by.get(d) || []); exp.push((100 * e) / total); act.push((100 * a) / total); }
  const expected = exp.length > 1 ? exp[exp.length - 2] : 0, actual = (100 * doneMin) / total;
  const mocks = attempts().filter((x) => ['mock', 'external', 'live'].includes(x.kind)).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.ts - y.ts)), last3 = mocks.slice(-3), ready = last3.length ? percentile(sum(last3.map((m) => m.score)) / last3.length) : null;
  const stats = Object.entries(topicStats()).map(([id, [r, w]]) => ({ id, n: r + w, p: r + w ? (100 * r) / (r + w) : 0 })).filter((x) => x.n >= 5).sort((x, y) => x.p - y.p);
  const cur = monday(t), weeks = []; for (let w = cur, i = 0; i < 12 && w >= monday(s.start < t ? s.start : t); w = addDays(w, -7), i++) weeks.push(w);
  const W = week || cur, wk = (w) => { const ds = Array.from({ length: 7 }, (_, i) => addDays(w, i)), at = attempts().filter((x) => ds.includes(x.date)), r = sum(at.map((x) => x.right || 0)), x = sum(at.map((y) => y.wrong || 0)); return { plan: sum(ds.map((d) => minutes(plan.get(d) || []))), done: sum(ds.map((d) => minutes(by.get(d) || []))), q: r + x, acc: r + x ? (100 * r) / (r + x) : null, tests: at.filter((y) => ['mock', 'external', 'sectional', 'live'].includes(y.kind)).length }; };
  const why = {}; for (const x of attempts()) for (const [k, n] of Object.entries(x.why || {})) why[k] = (why[k] || 0) + n; const whyTop = Object.entries(why).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
  const gap = actual - expected;
  return `<div class="head"><h1>Scores and weak topics</h1><p>${t < s.start ? `Your plan starts on ${niceDate(s.start, { day: 'numeric', month: 'long' })}. Weekly figures begin then.` : gap >= -1 ? 'You are on or ahead of the original plan.' : `You are ${Math.abs(gap).toFixed(1)} points behind the original plan, about ${hours((Math.abs(gap) / 100) * total)} of work.`}</p></div>
  <section class="tiles"><div class="tile"><b>${actual.toFixed(1)}%</b><span>of the plan done, against ${expected.toFixed(1)}% expected</span></div><div class="tile"><b>${plural(streak(), 'day')}</b><span>current study streak</span></div><div class="tile"><b>${plural(doneAhead(), 'task')}</b><span>done ahead of schedule</span></div><div class="tile"><b>${sum(attempts().map((x) => (x.right || 0) + (x.wrong || 0))).toLocaleString('en-IN')}</b><span>questions answered</span></div><div class="tile"><b>${ready == null ? '–' : pc(ready)}</b><span>${ready == null ? 'estimated percentile, after your first mock' : `estimated percentile, last ${plural(last3.length, 'mock')}`}</span></div></section>
  <section class="two"><div class="card stack"><h2>Plan covered, in percent</h2>${upto.length ? lineChart({ labels: upto.map((d) => niceDate(d)), series: [{ name: 'Original plan', color: 'var(--c2)', values: exp }, { name: 'You', color: 'var(--c1)', values: act }], unit: '%', label: 'Share of the plan covered over time, compared with the original plan' }) : '<p class="muted">This chart begins on the first day of your plan.</p>'}</div>
  <div class="card stack"><h2>Mock scores</h2>${mocks.length ? lineChart({ labels: mocks.map((m) => niceDate(m.date)), series: [{ name: 'Score', color: 'var(--c1)', values: mocks.map((m) => m.score) }], ref: { value: s.target, label: `Target ${s.target}` }, label: 'Total score in each full mock with the target line' }) : `<p class="muted">Take a full mock, or log an outside one on the Tests page. Your target is ${s.target} marks, which is about the ${pc(percentile(s.target))} percentile.</p>`}</div></section>
  <section class="stack"><h2>Week by week</h2><div class="card scroll"><table class="list"><thead><tr><th>Week from</th><th>Planned</th><th>Done</th><th>Questions</th><th>Accuracy</th><th>Mocks and sectionals</th><th></th></tr></thead><tbody>${weeks.map((w) => { const x = wk(w); return `<tr><th>${niceDate(w)}</th><td>${x.plan ? hours(x.plan) : '–'}</td><td>${x.done ? hours(x.done) : '–'}</td><td>${x.q}</td><td>${x.acc == null ? '–' : Math.round(x.acc) + '%'}</td><td>${x.tests}</td><td><a href="#/review/${w}">${store.get('review:' + w) ? 'Read notes' : 'Add notes'}</a></td></tr>`; }).join('')}</tbody></table></div></section>
  <section class="two"><form class="card stack" data-form="review" data-week="${W}"><h2>Notes for the week of ${niceDate(W, { day: 'numeric', month: 'long' })}</h2><div class="field"><label for="rv">What worked, what slipped, and one thing to change next week</label><textarea id="rv" name="text" maxlength="4000">${esc(store.get('review:' + W, ''))}</textarea></div><button class="btn ghost">Save notes</button></form>
  <div class="card stack"><h2>Why you lose marks</h2>${whyTop.length ? whyTop.map(([k, n]) => `<div class="hbar"><span>${WHY[k]}</span><span class="bar"><i style="width:${(100 * n) / whyTop[0][1]}%"></i></span><span>${n}</span></div>`).join('') : '<p class="muted">In any test review, say what went wrong with each miss. The pattern will show up here.</p>'}</div></section>
  <section class="stack"><h2>Weakest topics first</h2><div class="card">${stats.length ? stats.slice(0, 12).map((x) => `<div class="hbar ${TOPIC[x.id].sec}"><a href="#/topic/${x.id}">${TOPIC[x.id].name}</a><span class="bar"><i style="width:${x.p}%"></i></span><span>${Math.round(x.p)}% of ${x.n}</span></div>`).join('') : '<p class="muted" style="margin:0">A topic is listed once you have answered at least 5 questions in it.</p>'}</div></section>`;
}

export function settingsView(theme) {
  const s = settings(), D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return `<div class="head"><h1>Profile and settings</h1><p>Signed in as ${esc(store.user().name)} (${esc(store.user().username)}).</p></div>
  <section class="two"><form class="card stack" data-form="settings"><h2>Study plan</h2><div class="row"><div class="field grow"><label for="s1">Start</label><input id="s1" name="start" type="date" value="${s.start}" required></div><div class="field grow"><label for="s2">Finish by</label><input id="s2" name="end" type="date" value="${s.end}" required></div></div><div class="row" style="align-items:flex-start"><div class="field grow"><label for="s3">CAT date</label><input id="s3" name="exam" type="date" value="${s.exam}" required><small>28 November 2027 is a guess. Change it when the date is announced.</small></div><div class="field grow"><label for="s4">Target marks</label><input id="s4" name="target" type="number" min="30" max="200" value="${s.target}" required></div></div>
  <fieldset style="border:0;padding:0;margin:0" class="stack"><legend style="padding:0;font-weight:550;font-size:.92rem;margin-bottom:8px">When I miss a day</legend><label class="choice"><input type="radio" name="carry" value="spread" ${s.carry === 'spread' ? 'checked' : ''}><b>Spread it out</b><small>Missed work is divided over all the days left. Each day grows a little.</small></label><label class="choice"><input type="radio" name="carry" value="stack" ${s.carry === 'stack' ? 'checked' : ''}><b>Add it to the next day</b><small>Everything missed waits for you tomorrow.</small></label></fieldset>
  <fieldset style="border:0;padding:0;margin:0"><legend style="padding:0;font-weight:550;font-size:.92rem;margin-bottom:8px">How much study on each day</legend><div class="row">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<div class="field" style="width:118px"><label for="l${i}">${D[i]}</label><select id="l${i}" name="load${i}">${[[0, 'Rest'], [0.5, 'Light'], [1, 'Normal'], [1.4, 'Longer'], [2, 'Double']].map(([v, n]) => `<option value="${v}" ${s.load[i] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`).join('')}</div></fieldset><p class="err" role="alert"></p><button class="btn">Save plan</button></form>
  <div class="stack"><div class="card stack"><h2>Appearance</h2><div class="pick" role="group" aria-label="Theme">${[['', 'Match device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, n]) => `<button data-act="theme" data-v="${v}" aria-pressed="${(theme || '') === v}">${n}</button>`).join('')}</div></div>
  <form class="card stack" data-form="password"><h2>Change password</h2><input type="text" name="username" autocomplete="username" value="${esc(store.user().username)}" hidden><div class="field"><label for="p0">Current password</label><input id="p0" name="old" type="password" autocomplete="current-password" required></div><div class="field"><label for="p1">New password</label><input id="p1" name="password" type="password" autocomplete="new-password" minlength="8" required></div><p class="err" role="alert"></p><button class="btn ghost">Change password</button></form>
  <div class="card stack"><h2>Ranks</h2><p class="muted">${store.get('share') ? 'Your name and scores are shown to others who share theirs.' : 'Your scores are private. Share them to see ranks on each paper.'}</p><div><button class="btn ghost" data-act="share" data-v="${store.get('share') ? 0 : 1}">${store.get('share') ? 'Stop sharing my scores' : 'Share my scores'}</button></div></div>
  <div class="card stack"><h2>Your data</h2><p class="muted">Download everything saved in your account as one file.</p><div class="row"><button class="btn ghost" data-act="export">Download my data</button><button class="btn ghost" data-act="logout">Log out</button></div><p class="err" id="logout-err" role="alert"></p></div>
  <form class="card stack danger-zone" data-form="remove"><h2>Delete account</h2><p class="muted">Permanently removes your account, ticked tasks, test results and notes. This cannot be undone. Download your data first if you want a copy.</p><input type="text" name="username" autocomplete="username" value="${esc(store.user().username)}" hidden><div class="field"><label for="del">Your password</label><input id="del" name="password" type="password" autocomplete="current-password" required></div><p class="err" role="alert"></p><button class="btn danger">Delete my account</button></form></div></section>`;
}

export function authView(mode, cfg) {
  const T = { login: ['Log in', 'Log in'], signup: ['Create your account', 'Create account'], reset: ['Set a new password', 'Set new password'] }[mode];
  const field = (id, label, type, extra = '', hint = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" ${extra}>${hint ? `<small>${hint}</small>` : ''}</div>`;
  return `<div class="auth"><div><div><h1>CAT 2027, one bubble at a time</h1><p class="muted" style="margin-top:12px">A daily plan from 22 January to 10 November, with chapter tests, sectionals and full mocks. Miss a day and the plan rearranges itself.</p><p style="margin-top:18px"><a class="btn ghost" href="#/exam">Take an exam without an account</a></p><div class="bubbles" aria-hidden="true">${Array.from({ length: 60 }, (_, i) => `<i class="${i < 23 ? 'on' : ''}"></i>`).join('')}</div></div>
  <form class="card stack" data-form="${mode}"><h2>${T[0]}</h2>${mode === 'signup' && cfg && !cfg.signupOpen ? '<p class="err">Sign-up is closed until the owner sets an invite code.</p>' : ''}${mode === 'signup' ? '<p class="muted small">The person who runs this portal can see your progress and test scores.</p>' : ''}${mode === 'signup' ? field('name', 'Your name', 'text', 'autocomplete="name" maxlength="40" required') : ''}${field('username', 'Username', 'text', 'autocomplete="username" autocapitalize="none" pattern="[A-Za-z0-9_.\\-]{3,24}" title="3 to 24 letters, numbers, dots, dashes or underscores" required')}${mode === 'reset' ? field('recovery', 'Recovery code', 'text', 'autocomplete="off" required', 'You were given this when you signed up.') : ''}${field('password', mode === 'reset' ? 'New password' : 'Password', 'password', `autocomplete="${mode === 'login' ? 'current' : 'new'}-password" ${mode === 'login' ? '' : 'minlength="8"'} required`, mode === 'login' ? '' : 'At least 8 characters.')}${mode === 'signup' && cfg?.needsInvite ? field('invite', 'Invite code', 'text', 'autocomplete="off" required', 'Ask the person who runs this portal.') : ''}<p class="err" role="alert"></p><button class="btn">${T[1]}</button><p class="small" style="margin:0">${mode === 'login' ? '<a href="#/signup">Create an account</a> or <a href="#/reset">use a recovery code</a>' : '<a href="#/login">Back to log in</a>'}</p></form></div></div>`;
}
