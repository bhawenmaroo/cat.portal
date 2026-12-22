// Pages that teach: lessons, essays, the CAT guide, the formula sheet and search.
import * as store from './store.js';
import { SECTIONS, TOPICS, TOPIC, TASK } from './syllabus.js';
import { OMET_TOPICS } from './data/omet.js';
import { NOTES } from './data/notes.js';
import { LESSONS_QA } from './data/lessons-qa.js';
import { LESSONS_DILR } from './data/lessons-lr.js';
import { LESSONS_VARC } from './data/lessons-va.js';
import { READS, GENRES } from './data/reads.js';
import { GUIDE } from './data/guide.js';
import { ROUNDS, readOf, quickSpec } from './guide.js';
import { LESSONS_MORE } from './data/lessons-more.js';
import { subShare } from './engine.js';
import { askAbout } from './tutor.js';
import { esc, plural } from './ui.js';
import { taskRow, isDone } from './views.js';

export const LESSONS = { ...LESSONS_VARC, ...LESSONS_DILR, ...LESSONS_QA, ...LESSONS_MORE };
const SECS = ['VARC', 'DILR', 'QA'];
const strip = (s) => String(s).replace(/<[^>]+>/g, ' ');
const missing = (what, back, to) => `<div class="head"><h1>${what} not found</h1><p><a href="${to}">${back}</a></p></div>`;
const example = (n, q, a) => `<div class="card notes"><h2>Example ${n}</h2><p>${q}</p><details><summary>Show the solution</summary><p>${a}</p></details></div>`;

const doneButton = (id) => (isDone(id) ? `<button class="btn ghost" data-act="toggle" data-id="${id}" data-focus="done">Finished ✓ (undo)</button>` : `<button class="btn" data-act="toggle" data-id="${id}" data-focus="done">I have finished this</button>`);
export function lessonView(id, arg) {
  const t = TOPIC[id], i = +arg, l = LESSONS[id]?.[i]; if (!t || !l) return missing('Lesson', 'Back to the syllabus', '#/syllabus');
  const [idea, steps, q1, a1, q2, a2, slip] = l, name = t.subs[i], all = TOPICS.filter((x) => x.sec === t.sec).flatMap((x) => x.subs.map((s, k) => [x.id, k, s])), at = all.findIndex((x) => x[0] === id && x[1] === i), before = all[at - 1], after = all[at + 1];
  const n = t.sec === 'QA' ? 12 : t.sec === 'DILR' ? 10 : 8, whole = t.sec === 'VARC' || t.bank, own = whole ? 0 : subShare(id, i, n);
  const what = whole ? `These questions cover all of ${t.name}, not only this lesson.` : own < n ? `The practice has ${own} questions on this and ${n - own} from the rest of the topic.` : 'All the practice questions are on this.';
  const tasks = ['drill', 'a', 'b'].map((k) => `${id}.${i}.${k}`).filter((x) => TASK[x]).map((x) => taskRow(x, { showTopic: false })).join('');
  return `<div class="head"><p><a href="#/syllabus">Learn</a>, <a href="#/topic/${id}">${t.name}</a>, lesson ${i + 1} of ${t.subs.length}</p><h1>${name}</h1><p class="lead">${idea}</p></div>
  <section class="two"><div class="card notes"><h2>How to do it</h2><ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol></div><div class="card notes slip"><h2>The usual mistake</h2><p>${slip}</p></div>${example(1, q1, a1)}${example(2, q2, a2)}</section>
  <section class="stack"><h2>Now check yourself</h2><div class="row"><button class="btn" data-act="start" data-spec="${quickSpec(t, i)}">Answer ${t.sec === 'DILR' ? 5 : 4} questions</button>${doneButton(`${id}.${i}.learn`)}${askAbout({ title: name, about: name, context: `Topic: ${t.name}. Concept: ${name}. The portal’s lesson: ${idea} Steps: ${steps.join(' ')} Example: ${q1} Solution: ${a1} Usual mistake: ${slip}`, quick: ['Explain it more simply', 'Give me another example', 'When should I use this?'] })}</div></section>
  <section class="stack ${t.sec}"><h2 class="sec-h">Then practise</h2><p class="muted small">${what}</p><ul class="tasks">${tasks}</ul></section>
  <div class="row between">${before ? `<a href="#/topic/${before[0]}/${before[1]}">Previous: ${before[2]}</a>` : '<span></span>'}${after ? `<a href="#/topic/${after[0]}/${after[1]}">Next: ${after[2]}</a>` : ''}</div>`;
}
// The lessons of one topic, for the topic page.
export const lessonList = (t) => `<section class="stack ${t.sec}"><h2 class="sec-h">Lessons<span>${t.subs.length}</span></h2><ol class="lessons">${t.subs.map((s, i) => `<li><a href="#/topic/${t.id}/${i}">${s}</a>${isDone(`${t.id}.${i}.learn`) ? '<span class="status yes">Done</span>' : ''}</li>`).join('')}</ol></section>`;

export function readView(arg) {
  const n = +arg; if (!(Number.isInteger(n) && n >= 1 && n <= 150)) return readList();
  const { essay: [title, paras, point, jobs], index, round } = readOf(n), r = ROUNDS[round], mine = store.get('read:' + n)?.text || '', words = Math.round(paras.join(' ').split(/\s+/).length / 10) * 10;
  return `<div class="head"><p><a href="#/read">All essays</a>, ${GENRES[index % 6]}</p><h1>${title}</h1><p>${words} words, about 2 minutes to read.</p></div>
  <section class="read"><article class="card prose">${paras.map((p) => `<p>${p}</p>`).join('')}</article>
  <div class="stack"><div class="card notes"><h2>${r.name}</h2><ol>${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol><p><b>Finished when</b> ${r.done}</p></div>
  <form class="card stack" data-form="readnote" data-n="${n}"><div class="field"><label for="rn">Write here</label><textarea id="rn" name="text" rows="6" maxlength="3000" placeholder="The author thinks that …">${esc(mine)}</textarea></div><div class="row"><button class="btn small">Save my lines</button><small class="muted" role="status"></small></div></form>
  <details class="card notes"><summary>Model answer</summary><p><b>The point:</b> ${point}</p><ol>${jobs.map((j) => `<li>${j}</li>`).join('')}</ol></details>
  <div class="row">${askAbout({ title, about: title, context: `Essay: ${title}\n\n${paras.join('\n\n')}\n\nModel point: ${point}`, quick: ['Test me on this essay', 'What does the author take for granted?', 'Explain the hardest sentence'] })}</div></div></section>
  <div class="row">${doneButton('read.' + n)}</div>
  <div class="row between">${n > 1 ? `<a href="#/read/${n - 1}">Previous essay</a>` : '<span></span>'}${n < 150 ? `<a href="#/read/${n + 1}">Next essay</a>` : ''}</div>`;
}
const readList = () => `<div class="head"><h1>Essays</h1><p>${READS.length} essays written for this portal, in six subjects. The plan goes through them three times, with a different exercise each time.</p></div><section class="three">${GENRES.map((g, k) => `<div class="card stack"><h2>${g}</h2><ul class="plain">${READS.map((r, i) => [r, i]).filter(([, i]) => i % 6 === k).map(([r, i]) => `<li><a href="#/read/${i + 1}">${r[0]}</a></li>`).join('')}</ul></div>`).join('')}</section>`;

export const guideView = (open) => `<div class="head"><h1>CAT guide</h1><p>The exam, applying, scores, how to prepare, the day itself and what follows.</p></div>${findBox()}
  ${GUIDE.map(([id, title, note, entries]) => `<section class="stack" id="${id}"><h2>${title}</h2>${note ? `<p class="muted">${note}</p>` : ''}<div class="card faq">${entries.map(([q, a], i) => `<details id="${id}-${i}" ${open === `${id}-${i}` ? 'open' : ''}><summary>${q}</summary><div>${a}</div></details>`).join('')}</div></section>`).join('')}`;

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), sup = (n) => [...String(n)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
const prime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d);
export const TABLES = [
  ['Squares', range(11, 30).map((n) => `${n}² = ${n * n}`)], ['Cubes', range(2, 15).map((n) => `${n}³ = ${(n ** 3).toLocaleString('en-IN')}`)],
  ['Powers', [[2, 12], [3, 7], [5, 5], [7, 4]].flatMap(([b, k]) => range(b === 2 ? 4 : 3, k).map((e) => `${b}${sup(e)} = ${(b ** e).toLocaleString('en-IN')}`))],
  ['Fractions as percentages', range(2, 16).map((n) => `1/${n} = ${+(100 / n).toFixed(2)}%`)], ['Primes below 100', range(2, 99).filter(prime).map(String)],
  ['Right triangles', ['3, 4, 5', '5, 12, 13', '8, 15, 17', '7, 24, 25', '20, 21, 29', '9, 40, 41', '12, 35, 37']], ['Factorials', range(3, 8).map((n) => `${n}! = ${range(1, n).reduce((a, b) => a * b, 1).toLocaleString('en-IN')}`)],
];
export const formulasView = () => `<div class="head"><h1>Formula sheet</h1><p>What to remember from every topic, on one page. Cover it, write a topic from memory, then check. It also prints.</p></div>
  <section class="stack"><h2>Numbers to know</h2><div class="card">${TABLES.map(([h, a]) => `<h3>${h}</h3><p class="numbers">${a.map((x) => `<span>${x}</span>`).join('')}</p>`).join('')}</div></section>
  ${['QA', 'DILR', 'VARC'].map((sec) => `<section class="stack ${sec}"><h2 class="sec-h">${SECTIONS[sec].name}</h2><div class="three">${TOPICS.filter((t) => t.sec === sec).map((t) => `<div class="card notes formula"><h3><a href="#/topic/${t.id}">${t.name}</a></h3><ul>${NOTES[t.id].f.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>`).join('')}`;

// ---------- search ----------
const SAME = { ci: 'compound interest', si: 'simple interest', tsd: 'speed distance', gcd: 'hcf', lcm: 'lcm', pnc: 'arrangement', permutation: 'arrangement', permutations: 'arrangement', combination: 'selection', combinations: 'selection', ap: 'arithmetic progression', gp: 'geometric progression', hp: 'harmonic progression', mod: 'modulus', parajumble: 'jumble', parajumbles: 'jumble', tita: 'typed', cutoff: 'cut-offs', cutoffs: 'cut-offs', fees: 'cost', fee: 'cost', maths: 'maths', math: 'maths', rc: 'passage', cloze: 'blanks', eligibility: 'apply', registration: 'register', vocabulary: 'words', vocab: 'words' };
const flat = (s) => strip(s).toLowerCase().replace(/[’']/g, '').replace(/[–—-]/g, ' ');
const stem = (w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(?<!s)s$/, '') : w);
const SKIP = new Set('a an the of to in on is are do does i how what when which who why for and or my it be with me explain meaning about'.split(' '));
let index = null;
function build() {
  const out = [], add = (kind, title, sub, href, text, w) => out.push({ kind, title, sub, href, head: flat(title), near: flat(sub), text: flat(text), show: strip(text).replace(/\s+/g, ' ').trim(), w });
  for (const t of TOPICS) {
    const n = NOTES[t.id]; add('Topic', t.name, `${SECTIONS[t.sec].short}, ${t.module}`, `#/topic/${t.id}`, [...n.k, ...n.f, ...n.t].join(' '), 2);
    t.subs.forEach((s, i) => { const l = LESSONS[t.id][i]; add('Lesson', s, t.name, `#/topic/${t.id}/${i}`, l.flat().join(' '), 3); });
  }
  for (const t of OMET_TOPICS) add('Other exams', t.name, t.module || 'Practice', `#/topic/${t.id}`, (t.subs || []).join(' '), 1);
  for (const [id, title, , entries] of GUIDE) entries.forEach(([q, a], i) => add('Guide', q, title, `#/guide/${id}-${i}`, a, 2));
  READS.forEach((r, i) => add('Essay', r[0], GENRES[i % 6], `#/read/${i + 1}`, r[2], 0));
  add('Page', 'Formula sheet', 'Every formula on one page', '#/formulas', 'formulas squares cubes primes powers fractions to remember', 1);
  return out;
}
export function search(query, max = 25) {
  index ||= build();
  const words = flat(query).split(/[^\p{L}\p{N}²³√]+/u).filter((w) => w && !SKIP.has(w)).flatMap((w) => (SAME[w] ? flat(SAME[w]).split(' ') : [w])).map(stem); if (!words.length) return [];
  const starts = (text, w) => (' ' + text).includes(' ' + w) || text.includes('(' + w), whole = words.join(' '), rank = (x) => { let s = 0, hit = 0; for (const w of words) { const h = starts(x.head, w), n = starts(x.near, w), b = starts(x.text, w); if (h || n || b) hit++; s += h ? 12 : n ? 5 : b ? 2 : 0; } return hit === words.length ? s + x.w + (x.head.includes(whole) ? 10 : 0) + 100 : hit / words.length > 0.5 ? s + x.w : 0; };
  return index.map((x) => [rank(x), x]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, max).map(([, x]) => x);
}
export const findBox = (q = '') => `<form class="find" role="search" data-form="find"><label class="sr" for="find">Search the portal</label><input id="find" name="q" type="search" value="${esc(q)}" maxlength="80" placeholder="Search any concept, formula or doubt" autocomplete="off"><button class="btn">Search</button></form>`;
export function findView(arg = '') {
  let q = arg; try { q = decodeURIComponent(arg); } catch {}
  const hits = q ? search(q) : [], ask = askAbout({ title: q || 'Any doubt', about: q, context: q ? `The student searched the portal for: ${q}` : '', quick: q ? [`Explain: ${q.slice(0, 60)}`, 'How does CAT test this?'] : ['How do I begin?'] });
  return `<div class="head"><h1>Search</h1><p>Every topic, lesson, formula, essay and answer in the CAT guide.</p></div>${findBox(q)}
  ${q ? `<section class="stack"><h2>${hits.length ? plural(hits.length, 'result') : 'Nothing found'} for “${esc(q)}”</h2>${hits.length ? `<ul class="hits">${hits.map((x) => `<li><a href="${x.href}"><b>${x.title}</b><small>${x.kind}: ${x.sub}</small><span>${esc(x.show.slice(0, 130))}${x.show.length > 130 ? '…' : ''}</span></a></li>`).join('')}</ul><p class="muted">Not what you meant?</p>` : '<p>Try one plain word, such as “ratio” or “tangent”, or ask Claude.</p>'}<div class="row">${ask}<a class="btn ghost small" href="#/syllabus">Browse the syllabus</a></div></section>`
    : `<section class="three">${SECS.map((sec) => `<div class="card stack ${sec}"><h2><i class="dot"></i>${SECTIONS[sec].short}</h2><ul class="plain">${TOPICS.filter((t) => t.sec === sec).map((t) => `<li><a href="#/topic/${t.id}">${t.name}</a></li>`).join('')}</ul></div>`).join('')}</section>`}`;
}
export const extras = () => { const by = {}; for (const t of OMET_TOPICS) (by[t.module || 'Practice'] ||= []).push(t); return `<section class="card stack" id="extras"><h2>4. Extras for other exams</h2><p class="muted">Not part of CAT, and not in your plan. SNAP, XAT, NMAT, CMAT, MAT and MAH-CET ask these. They have practice, without lessons.</p>${Object.entries(by).map(([m, ts]) => `<h3>${m}</h3><nav class="years" aria-label="${m}">${ts.map((t) => `<a href="#/topic/${t.id}">${t.name}</a>`).join('')}</nav>`).join('')}</section>`; };
