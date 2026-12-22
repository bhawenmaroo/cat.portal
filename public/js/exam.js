// The exam hall: choose a paper, read the instructions, begin. Works with or without an account.
import * as store from './store.js';
import { SECTIONS, TASK, TOPIC, TOPICS } from './syllabus.js';
import { PAPERS, PAPER, SOURCES, questionsIn } from './data/papers.js';
import { estimate } from './views.js';
import { unfinished } from './player.js';
import { MODULES, FRESH_MOCKS } from './engine.js';
import { OMETS, SKILLS, FOUNDATION, ADVANCED, LIVE } from './data/omet.js';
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
  const y0 = +String(arg).split('-').at(-1), mid = String(arg).split('-').slice(1, -1).join('-');
  if (kind === 'live' && within(n, LIVE.length) && LIVE[n - 1].from <= localToday()) return { spec: `live:${n}`, title: `Scheduled mock ${n}`, p: FULL };
  if (kind === 'omet' && Object.hasOwn(OMETS, x) && within(+y, OMETS[x].papers + (OMETS[x].extra || 0))) return { spec: `omet:${x}:${+y}`, title: `${OMETS[x].name} mock ${+y}`, p: OMETS[x] };
  if (kind === 'skill' && Object.hasOwn(SKILLS, x) && within(+y, SKILLS[x].papers)) return { spec: `skill:${x}:${+y}`, title: `${SKILLS[x].name} test ${+y}`, p: SKILLS[x] };
  if (kind === 'base' && TOPIC[mid] && FOUNDATION[TOPIC[mid].sec] && within(y0, FOUNDATION[TOPIC[mid].sec][0])) { const t = TOPIC[mid], [, q, m] = FOUNDATION[t.sec]; return { spec: `base:${mid}:${y0}`, title: `${t.name}: foundation test ${y0}`, p: short(m, [[t.sec, q]], m) }; }
  if (kind === 'adv' && Object.hasOwn(ADVANCED, x) && within(+y, ADVANCED[x][2])) { const [title, sec, , q, m] = ADVANCED[x]; return { spec: `adv:${x}:${+y}`, title: `${title}: advanced test ${+y}`, p: short(m, [[sec, q]], m) }; }
  if (kind === 'mock' && within(n, MOCKS)) return { spec: `mock:${n}`, title: `CAT 2027 mock ${n}`, p: FULL, task: TASK['mock.' + n] ? 'mock.' + n : '' };
  if (kind === 'year' && PAPER[x]) return { spec: `paper:${x}`, title: `CAT ${x} format`, p: PAPER[x], year: n };
  if (kind === 'sectional' && SECS.includes(x) && within(+y, SECTIONALS[x])) return { spec: `sectional:${x}:${+y}`, title: `${SECTIONS[x].short} sectional ${+y}`, p: { ...FULL, minutes: 40, sections: FULL.sections.filter((s) => s.sec === x) } };
  return null;
}
const bests = () => { const b = {}; for (const [id, a] of store.user() ? store.list('attempt:') : []) if (!b[a.spec] || a.score > b[a.spec].score) b[a.spec] = { ...a, id }; return b; };
const away = 'target="_blank" rel="noopener noreferrer"';

// One kind of numbered exam: a button for the next one not yet taken, and the whole list behind it.
function series(best, title, about, count, spec, link, first = 1) {
  const all = Array.from({ length: count - first + 1 }, (_, i) => i + first); let next = first; while (next < count && best[spec(next)]) next++;
  const taken = all.filter((n) => best[spec(n)]).length;
  return `<div class="card stack"><h3>${title}</h3><p class="muted">${about}</p><div><a class="btn ghost" href="#/exam/${link(next)}">Take number ${next}</a></div><details><summary>All ${all.length}${taken ? `, ${taken} taken` : ''}</summary><div class="nums">${all.map((n) => { const b = best[spec(n)]; return `<a href="#/exam/${link(n)}" class="${b ? 'done' : ''}" aria-label="${title} ${n}${b ? `, best ${b.score} of ${b.max}` : ''}">${n}</a>`; }).join('')}</div></details></div>`;
}
const examNav = `<nav class="pick" aria-label="On this page">${[['live', 'Scheduled'], ['own', 'Self-paced'], ['sectionals', 'Sectionals'], ['omets', 'OMETs'], ['skills', 'General awareness and skills'], ['years', 'Past formats']].map(([k, n]) => `<button type="button" data-act="goto" data-to="${k}">${n}</button>`).join('')}</nav>`;
// Dated mocks that open for a few days, so a group takes the same paper in the same week.
export const liveState = (m, today, taken) => (taken ? 'Attempted' : today < m.from ? 'Upcoming' : today <= m.to ? 'Open now' : 'Missed');
function scheduled(best) {
  const t = localToday(), row = (m) => { const b = best[`live:${m.n}`], s = liveState(m, t, b); return `<tr><th>Mock ${m.n}</th><td>${niceDate(m.from)} to ${niceDate(m.to)}</td><td><span class="tag ${{ Attempted: 'right', 'Open now': 'skipped', Missed: 'wrong' }[s] || ''}">${s}</span></td><td>${b ? `<a href="#/result/${b.id}">${b.score} of ${b.max}</a>` : ''}</td><td>${s === 'Upcoming' ? '' : `<a class="btn ghost small" href="#/exam/live-${m.n}" aria-label="${b ? 'Retake' : s === 'Missed' ? 'Take late' : 'Take'} scheduled mock ${m.n}">${b ? 'Retake' : s === 'Missed' ? 'Take late' : 'Take'}</a>`}</td></tr>`; };
  const from = Math.max(0, Math.min(LIVE.length - 4, LIVE.findIndex((m) => m.to >= t))), table = (l) => `<div class="scroll"><table class="list"><thead><tr><th>Paper</th><th>Open</th><th>Status</th><th>Score</th><th></th></tr></thead><tbody>${l.map(row).join('')}</tbody></table></div>`;
  return `<section class="stack" id="live" tabindex="-1"><h2>Scheduled mocks</h2><p class="muted">Full CAT mocks with fixed dates, in the style of AIMCATs. Each opens on a Sunday for four days, so you and your friends take the same paper in the same week and compare ranks on the result page. Ranks cover only people on this portal who share their scores.</p><div class="card stack">${table(LIVE.slice(from, from + 4))}<details><summary>All ${LIVE.length} dates</summary>${table(LIVE)}</details></div></section>`;
}
export function lobbyView() {
  const best = bests(), run = store.user() && unfinished(), guest = !store.user() || store.user().guest, mine = guest && store.user() ? store.list('attempt:').map(([id, a]) => ({ id, ...a })).sort((a, b) => b.ts - a.ts) : [];
  let next = 1; while (best[`mock:${next}`] && next < MOCKS) next++;
  return `<div class="head"><h1>Tests</h1><p>Pick a paper, read the instructions and begin. The clock, sections and marking work as they do in CAT, and every question is explained at the end.${guest ? ' You do not need an account: your results stay on this device.' : ''}</p></div>
  ${run ? `<div class="note row between"><p><b>${esc(run.test.title)}</b> is unfinished.</p><div class="row"><button class="btn small" data-act="resume">Continue</button><button class="btn ghost small" data-act="discard">Discard</button></div></div>` : ''}
  <section class="card stack"><h2>CAT 2027 mock ${next}</h2><p class="muted">The latest pattern: 68 questions in 2 hours, with 40 minutes each for VARC, DILR and Quant.</p><div class="row"><a class="btn" href="#/exam/mock-${next}">Go to mock ${next}</a><a class="btn ghost" href="#/exam/daily-${localToday()}">Today’s 25-minute exam</a></div><p class="muted">Today’s exam is the same 12 questions for everyone, so you can compare scores with friends.${best['daily:' + localToday()] ? ` Your best today: ${best['daily:' + localToday()].score} of 36.` : ''}</p></section>
  ${examNav}
  ${scheduled(best)}
  <section class="stack" id="own" tabindex="-1"><h2>Self-paced mocks</h2><p class="muted">Take these whenever you like. Each number is a fixed paper: take it with a friend and you both see the same questions. Quant and DILR have new numbers and arrangements in every paper. Reading passages and verbal questions are limited, so they repeat after mock ${FRESH_MOCKS}.</p><div class="kinds">
  ${series(best, 'Full mocks', '68 questions, 2 hours, the full CAT pattern.', MOCKS, (n) => `mock:${n}`, (n) => `mock-${n}`)}
  ${series(best, 'Mini mocks', '33 questions, 1 hour, 20 minutes a section.', MINIS, (n) => `mini:${n}`, (n) => `mini-${n}`)}</div></section>
  <section class="stack" id="sectionals" tabindex="-1"><h2>Sectional tests</h2><p class="muted">Three levels. Start with one topic at a time, move to a whole module, then take the hardest questions.</p>
  <h3>Foundation: one topic</h3><div class="kinds">${SECS.map((s) => `<div class="card stack"><h3>${SECTIONS[s].name}</h3><p class="muted">${FOUNDATION[s][1]} questions, ${FOUNDATION[s][2]} minutes.</p><details><summary>${TOPICS.filter((t) => t.sec === s).length} topics</summary>${TOPICS.filter((t) => t.sec === s).map((t) => `<div class="t-row"><span>${t.name}</span><span class="nums">${Array.from({ length: FOUNDATION[s][0] }, (_, i) => i + 1).map((n) => `<a href="#/exam/base-${t.id}-${n}" class="${best[`base:${t.id}:${n}`] ? 'done' : ''}" aria-label="${t.name}, foundation test ${n}">${n}</a>`).join('')}</span></div>`).join('')}</details></div>`).join('')}</div>
  <h3>Intermediate: a module or a full section</h3><div class="kinds">
  ${Object.entries(MODULES).map(([k, m]) => series(best, m[0], `${m[2]} questions, ${m[3]} minutes.`, m[4], (n) => `module:${k}:${n}`, (n) => `module-${k}-${n}`)).join('')}
  ${SECS.map((s) => series(best, `Full ${SECTIONS[s].short} section`, `${s === 'VARC' ? 24 : 22} questions, 40 minutes.`, SECTIONALS[s], (n) => `sectional:${s}:${n}`, (n) => `sectional-${s}-${n}`)).join('')}</div>
  <h3>Advanced</h3><p class="muted">Quant uses the hardest patterns here. The other three use the usual sets and passages with less time, because those are not graded by difficulty.</p><div class="kinds">${Object.entries(ADVANCED).map(([k, m]) => series(best, m[0], `${m[3]} questions, ${m[4]} minutes.`, m[2], (n) => `adv:${k}:${n}`, (n) => `adv-${k}-${n}`)).join('')}</div></section>
  <section class="stack" id="omets" tabindex="-1"><h2>Other exams (OMETs)</h2><p class="muted">Full mocks in the format reported for the 2026–27 season. Exams change their patterns, so check the official site before you sit one. Every question here has four options.</p><div class="kinds">${Object.entries(OMETS).map(([k, p]) => series(best, `${p.name} mocks`, `For ${p.for}. ${plural(p.sections.reduce((a, s) => a + count(s), 0), 'question')}, ${hours(p.minutes)}, +${p.right} / ${p.wrong ? '−' + p.wrong : 0}.`, p.papers, (n) => `omet:${k}:${n}`, (n) => `omet-${k}-${n}`)).join('')}</div>
  <h3>Additional OMETs</h3><p class="muted">Extra SNAP and XAT mocks for the last weeks. By then the fixed questions, such as cases and vocabulary, have begun to repeat; sums and reasoning stay new.</p><div class="kinds">${Object.entries(OMETS).filter(([, p]) => p.extra).map(([k, p]) => series(best, `More ${p.name} mocks`, `Numbers ${p.papers + 1} to ${p.papers + p.extra}.`, p.papers + p.extra, (n) => `omet:${k}:${n}`, (n) => `omet-${k}-${n}`, p.papers + 1)).join('')}</div></section>
  <section class="stack" id="skills" tabindex="-1"><h2>General awareness and other OMET skills</h2><p class="muted">Short tests on what these exams ask beyond CAT. General awareness covers settled facts, not this year’s news.</p><div class="kinds">${Object.entries(SKILLS).map(([k, p]) => series(best, p.name, `${p.about} ${count(p.sections[0])} questions, ${p.minutes} minutes.`, p.papers, (n) => `skill:${k}:${n}`, (n) => `skill-${k}-${n}`)).join('')}</div></section>
  <section class="card stack"><h2>Interviews and essays</h2><p class="muted">Group discussion topics, timed writing, interview questions and economic terms, for the round after the exam.${guest ? ' It keeps your notes, so it needs an account.' : ''}</p><div><a class="btn ghost" href="#/gwpi">Open the briefcase</a></div></section>
  <section class="stack" id="years" tabindex="-1"><h2>20 years of CAT, 2007 to 2026</h2><p class="muted">Each paper copies that year’s format: its sections, number of questions, time and marking. The questions are original, because the real ones belong to the IIMs. Follow the link beside each year to read the actual paper on another site.</p>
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
  <li>A right answer earns ${plural(p.right, 'mark')}. ${p.wrong ? `A wrong option costs ${p.wrong}.` : 'A wrong answer costs nothing, so answer every question.'} ${p.skip ? `You may leave ${p.skip[0]} questions blank; each one beyond that costs ${p.skip[1]}.` : 'A skipped question costs nothing.'}</li>
  ${typed ? '<li>Some questions have no options. Type the answer; a wrong one costs nothing.</li>' : '<li>Every question has options.</li>'}
  <li>The numbered bubbles show what you have answered, skipped and marked for review. Answers marked for review still count.</li>
  <li>A calculator is on the screen. Keep paper and a pen for rough work.</li>
  <li>If the page closes, open it again on this device and choose Continue. The clock keeps running meanwhile.</li></ol>
  ${p.about ? `<p class="muted">${p.about}</p>` : ''}${year ? `<p class="muted">${p.note ? p.note + ' ' : ''}These questions are original, not the ones asked in ${year}. <a href="${p.link}" ${away}>Read the actual ${year} paper</a></p>` : ''}</div>
  <form class="card stack" data-form="checkin" data-spec="${spec}" data-task="${task}"><h2>Candidate</h2>
  <div class="field"><label for="cn">Your name</label><input id="cn" name="name" maxlength="40" required autocomplete="name" value="${esc(user?.name || '')}">${user && !user.guest ? '' : '<small>Shown on the exam screen. It stays on this device.</small>'}</div>
  ${many && timed ? '<label class="choice"><input type="checkbox" name="strict" checked><b>Exact exam rules</b><small>Stay in each section until its time is up. Untick to move on early.</small></label>' : ''}
  <label class="choice"><input type="checkbox" name="full"><b>Fill the screen</b><small>Hides the rest of your browser during the exam.</small></label>
  <label class="choice"><input type="checkbox" name="ready" required><b>I have read the instructions</b></label>
  <p class="err" role="alert"></p><button class="btn">Begin exam</button></form></section>`;
}
