// The exam hall: choose a paper, read the instructions, begin. Works with or without an account.
import * as store from './store.js';
import { SECTIONS, TASK } from './syllabus.js';
import { PAPERS, PAPER, SOURCES, questionsIn } from './data/papers.js';
import { estimate } from './views.js';
import { unfinished } from './player.js';
import { MODULES, FRESH_MOCKS } from './engine.js';
import { localToday } from './scheduler.js';
import { esc, hours, niceDate, pc, plural } from './ui.js';

export const MOCKS = 200, MINIS = 50, SECTIONALS = { VARC: 20, DILR: 100, QA: 100 };
const SECS = ['VARC', 'DILR', 'QA'];
const name = (s) => s.name || SECTIONS[s.sec].short;
const count = (s) => s.parts.reduce((a, x) => a + x[1], 0);
const FULL = { minutes: 120, right: 3, wrong: 1, sections: [['VARC', 24], ['DILR', 22], ['QA', 22]].map(([sec, n]) => ({ sec, minutes: 40, tita: true, parts: [[sec, n]] })) };

const short = (minutes, parts, each = 0) => ({ minutes, right: 3, wrong: 1, sections: parts.map(([sec, n]) => ({ sec, minutes: each, tita: true, parts: [[sec, n]] })) });
const MINI = short(60, [['VARC', 12], ['DILR', 10], ['QA', 11]], 20), DAILY = short(25, [['VARC', 4], ['DILR', 4], ['QA', 4]]);
const within = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;

// "mock-3", "year-2019", "sectional-QA-4", "mini-2", "module-algebra-5" or "daily-2027-01-22" -> what to run and how to describe it.
export function readExam(arg = '') {
  const [kind, x, y] = String(arg).split('-'), n = +x;
  if (kind === 'mini' && within(n, MINIS)) return { spec: `mini:${n}`, title: `Mini mock ${n}`, p: MINI };
  if (kind === 'module' && Object.hasOwn(MODULES, x) && within(+y, MODULES[x][4])) { const m = MODULES[x]; return { spec: `module:${x}:${+y}`, title: `${m[0]} test ${+y}`, p: short(m[3], [[m[1], m[2]]], m[3]) }; }
  if (kind === 'daily') { const d = String(arg).slice(6); return /^\d{4}-\d\d-\d\d$/.test(d) && d <= localToday() ? { spec: `daily:${d}`, title: `Daily exam, ${niceDate(d)}`, p: DAILY } : null; }
  if (kind === 'mock' && within(n, MOCKS)) return { spec: `mock:${n}`, title: `CAT 2027 mock ${n}`, p: FULL, task: TASK['mock.' + n] ? 'mock.' + n : '' };
  if (kind === 'year' && PAPER[x]) return { spec: `paper:${x}`, title: `CAT ${x} format`, p: PAPER[x], year: n };
  if (kind === 'sectional' && SECS.includes(x) && within(+y, SECTIONALS[x])) return { spec: `sectional:${x}:${+y}`, title: `${SECTIONS[x].short} sectional ${+y}`, p: { ...FULL, minutes: 40, sections: FULL.sections.filter((s) => s.sec === x) } };
  return null;
}
const bests = () => { const b = {}; for (const [id, a] of store.user() ? store.list('attempt:') : []) if (!b[a.spec] || a.score > b[a.spec].score) b[a.spec] = { ...a, id }; return b; };
const away = 'target="_blank" rel="noopener noreferrer"';

// One kind of numbered exam: a button for the next one not yet taken, and the whole list behind it.
function series(best, title, about, count, spec, link) {
  let next = 1; while (next < count && best[spec(next)]) next++;
  const taken = Array.from({ length: count }, (_, i) => best[spec(i + 1)]).filter(Boolean).length;
  return `<div class="card stack"><h3>${title}</h3><p class="muted">${about}</p><div><a class="btn ghost" href="#/exam/${link(next)}">Take number ${next}</a></div><details><summary>All ${count}${taken ? `, ${taken} taken` : ''}</summary><div class="nums">${Array.from({ length: count }, (_, i) => i + 1).map((n) => { const b = best[spec(n)]; return `<a href="#/exam/${link(n)}" class="${b ? 'done' : ''}" aria-label="${title} ${n}${b ? `, best ${b.score} of ${b.max}` : ''}">${n}</a>`; }).join('')}</div></details></div>`;
}
export function lobbyView() {
  const best = bests(), run = store.user() && unfinished(), guest = !store.user() || store.user().guest, mine = guest && store.user() ? store.list('attempt:').map(([id, a]) => ({ id, ...a })).sort((a, b) => b.ts - a.ts) : [];
  let next = 1; while (best[`mock:${next}`] && next < MOCKS) next++;
  return `<div class="head"><h1>Take an exam</h1><p>Pick a paper, read the instructions and begin. The clock, sections and marking work as they do in CAT, and every question is explained at the end.${guest ? ' You do not need an account: your results stay on this device.' : ''}</p></div>
  ${run ? `<div class="note row between"><p><b>${esc(run.test.title)}</b> is unfinished.</p><div class="row"><button class="btn small" data-act="resume">Continue</button><button class="btn ghost small" data-act="discard">Discard</button></div></div>` : ''}
  <section class="card stack"><h2>CAT 2027 mock ${next}</h2><p class="muted">The latest pattern: 68 questions in 2 hours, with 40 minutes each for VARC, DILR and Quant.</p><div class="row"><a class="btn" href="#/exam/mock-${next}">Go to mock ${next}</a><a class="btn ghost" href="#/exam/daily-${localToday()}">Today’s 25-minute exam</a></div><p class="muted">Today’s exam is the same 12 questions for everyone, so you can compare scores with friends.${best['daily:' + localToday()] ? ` Your best today: ${best['daily:' + localToday()].score} of 36.` : ''}</p></section>
  <section class="stack"><h2>All exams</h2><p class="muted">Each number is a fixed paper: take it with a friend and you both see the same questions. Quant and DILR have new numbers and arrangements in every paper. Reading passages and verbal questions are limited, so they repeat after mock ${FRESH_MOCKS}.</p><div class="kinds">
  ${series(best, 'Full mocks', '68 questions, 2 hours, the full CAT pattern.', MOCKS, (n) => `mock:${n}`, (n) => `mock-${n}`)}
  ${series(best, 'Mini mocks', '33 questions, 1 hour, 20 minutes a section.', MINIS, (n) => `mini:${n}`, (n) => `mini-${n}`)}
  ${SECS.map((s) => series(best, `${SECTIONS[s].short} sectionals`, `${s === 'VARC' ? 24 : 22} questions, 40 minutes.`, SECTIONALS[s], (n) => `sectional:${s}:${n}`, (n) => `sectional-${s}-${n}`)).join('')}
  ${Object.entries(MODULES).map(([k, m]) => series(best, `${m[0]} tests`, `${m[2]} questions, ${m[3]} minutes.`, m[4], (n) => `module:${k}:${n}`, (n) => `module-${k}-${n}`)).join('')}</div></section>
  <section class="stack"><h2>20 years of CAT, 2007 to 2026</h2><p class="muted">Each paper copies that year’s format: its sections, number of questions, time and marking. The questions are original, because the real ones belong to the IIMs. Follow the link beside each year to read the actual paper on another site.</p>
  <div class="scroll"><table class="list papers"><thead><tr><th>Year</th><th></th><th>Questions</th><th>Time</th><th>Sections</th><th>Marks</th><th>Your best</th><th>Actual paper</th></tr></thead><tbody>${[...PAPERS].reverse().map((p) => { const b = best[`paper:${p.year}`]; return `<tr><th>${p.year}</th><td><a class="btn ghost small" href="#/exam/year-${p.year}" aria-label="Take the CAT ${p.year} format paper">Take</a></td><td>${questionsIn(p)}</td><td>${hours(p.minutes)}</td><td>${p.sections.map((s) => `${name(s)} ${count(s)}`).join(', ')}</td><td>+${p.right} / −${p.wrong}</td><td>${b ? `<a href="#/result/${b.id}">${b.score} of ${b.max}</a>` : '–'}</td><td><a href="${p.link}" ${away} aria-label="Actual CAT ${p.year} paper, on another site">${new URL(p.link).hostname.replace('www.', '')}</a></td></tr>`; }).join('')}</tbody></table></div></section>
  <section class="stack"><h2>Where to find actual papers</h2><p class="muted">These are other people’s sites. Papers from 2009 to 2016 were put together from what candidates remembered, so expect mistakes in them.</p><div class="sources">${SOURCES.map((s) => `<a class="mock-card" href="${s.url}" ${away}><b>${s.name}</b><span>${s.years}</span><span>${s.what}</span></a>`).join('')}</div></section>
  ${mine.length ? `<section class="stack"><h2>Your results on this device</h2><div class="scroll"><table class="list"><tbody>${mine.map((a) => `<tr><td>${niceDate(a.date)}</td><td>${esc(a.title)}</td><td>${a.score} of ${a.max}${a.kind === 'mock' || a.rated ? `, about ${pc(estimate(a))} percentile` : ''}</td><td><a href="#/result/${a.id}">Review</a></td></tr>`).join('')}</tbody></table></div><p class="muted">Your last 6 exams are kept. <a href="#/signup">Create an account</a> and they move into it.</p><div><button class="btn ghost small" data-act="forget">Remove my results</button></div></section>` : ''}`;
}

export function checkinView(arg) {
  const { spec, title, p, task = '', year } = readExam(arg), many = p.sections.length > 1, timed = !!p.sections[0].minutes, typed = p.sections.some((s) => s.tita), user = store.user();
  return `<div class="head"><p><a href="#/exam">Exams</a></p><h1>${title}</h1><p>${plural(p.sections.reduce((a, s) => a + count(s), 0), 'question')} in ${hours(p.minutes)}. Maximum ${p.sections.reduce((a, s) => a + count(s), 0) * p.right} marks.</p></div>
  <section class="two"><div class="card stack"><h2>Instructions</h2>
  <div class="scroll"><table class="list"><thead><tr><th>Section</th><th>Questions</th><th>Time</th></tr></thead><tbody>${p.sections.map((s) => `<tr><th>${name(s)}</th><td>${count(s)}</td><td>${timed ? hours(s.minutes) : 'Shared'}</td></tr>`).join('')}</tbody></table></div>
  <ol class="rules">
  ${!many ? '<li>The test ends by itself when the clock reaches zero.</li>' : timed ? '<li>Sections come in this order. When a section’s clock reaches zero the next one opens, and you cannot go back.</li>' : `<li>One clock of ${hours(p.minutes)} covers the whole paper. Move between sections whenever you like.</li>`}
  <li>A right answer earns ${p.right} marks. A wrong option costs ${p.wrong}. A skipped question costs nothing.</li>
  ${typed ? '<li>Some questions have no options. Type the answer; a wrong one costs nothing.</li>' : '<li>Every question has options.</li>'}
  <li>The numbered bubbles show what you have answered, skipped and marked for review. Answers marked for review still count.</li>
  <li>A calculator is on the screen. Keep paper and a pen for rough work.</li>
  <li>If the page closes, open it again on this device and choose Continue. The clock keeps running meanwhile.</li></ol>
  ${year ? `<p class="muted">${p.note ? p.note + ' ' : ''}These questions are original, not the ones asked in ${year}. <a href="${p.link}" ${away}>Read the actual ${year} paper</a></p>` : ''}</div>
  <form class="card stack" data-form="checkin" data-spec="${spec}" data-task="${task}"><h2>Candidate</h2>
  <div class="field"><label for="cn">Your name</label><input id="cn" name="name" maxlength="40" required autocomplete="name" value="${esc(user?.name || '')}">${user && !user.guest ? '' : '<small>Shown on the exam screen. It stays on this device.</small>'}</div>
  ${many && timed ? '<label class="choice"><input type="checkbox" name="strict" checked><b>Exact exam rules</b><small>Stay in each section until its time is up. Untick to move on early.</small></label>' : ''}
  <label class="choice"><input type="checkbox" name="full"><b>Fill the screen</b><small>Hides the rest of your browser during the exam.</small></label>
  <label class="choice"><input type="checkbox" name="ready" required><b>I have read the instructions</b></label>
  <p class="err" role="alert"></p><button class="btn">Begin exam</button></form></section>`;
}
