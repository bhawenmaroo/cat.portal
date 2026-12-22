// The Interviews and essays: group discussion, writing and interview, for after the exam.
import * as store from './store.js';
import { STAGES, SCHOOLS, SOURCES, GD, GD_MORE, WAT, PI, TERMS, READING } from './data/gwpi.js';
import { askAbout } from './tutor.js';
import { esc, niceDate, plural } from './ui.js';

const PAGES = [['', 'How it works'], ['gd', 'Group discussion'], ['wat', 'Writing'], ['pi', 'Interview'], ['terms', 'Economic terms'], ['reading', 'Reading'], ['log', 'My experiences']];
const away = 'target="_blank" rel="noopener noreferrer"', ul = (a) => `<ul class="plain">${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const shell = (on, title, text, body) => `<div class="head"><h1>${title}</h1><p>${text}</p></div><nav class="pick" aria-label="Interviews and essays">${PAGES.map(([k, n]) => `<a href="#/gwpi${k && '/' + k}" ${k === on ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>${body}`;
const words = (s) => (s.trim().match(/\S+/g) || []).length;
export const essays = () => store.list('gwpi:wat.').sort((a, b) => b[1].ts - a[1].ts);
let clockEnd = 0, clockFor = '', timer = null;

const views = {
  '': () => shell('', 'Interviews and essays', 'Group discussion, writing and personal interview: the round after CAT and the other exams.', `
  <section class="kinds">${STAGES.map(([n, what, good, bad]) => `<div class="card stack"><h2>${n}</h2><p>${what}</p><h3>What works</h3>${ul(good)}<h3>What costs you</h3>${ul(bad)}</div>`).join('')}</section>
  <section class="stack"><h2>What some IIMs use</h2><p class="muted">Many IIMs have dropped the group discussion for a written test and an interview. Other B-schools may still hold one. Rules change each year, so read the admission policy on the school’s own site.</p>
  <div class="card scroll"><table class="list"><thead><tr><th>School</th><th>Stages</th><th>Worth knowing</th></tr></thead><tbody>${SCHOOLS.map(([n, s, w, u]) => `<tr><th><a href="${u}" ${away}>${n}</a></th><td>${s}</td><td>${w}</td></tr>`).join('')}</tbody></table></div><p class="muted">Drawn from ${SOURCES.map(([n, u]) => `<a href="${u}" ${away}>${n}</a>`).join(' and ')}, read in December 2026.</p></section>`),
  gd: () => shell('gd', 'Group discussion', 'Take a topic, give yourself two minutes to plan, then speak for one. With friends, let one person watch and count who built on whom.', `
  <section class="stack">${GD.map(([t, a, b]) => `<details class="card"><summary><b>${t}</b></summary><div class="two" style="margin-top:12px"><div><h3>One side</h3>${ul(a)}</div><div><h3>The other</h3>${ul(b)}</div></div><p class="ask-row">${askAbout({ title: 'Group discussion', about: t, context: `Group discussion topic: ${t}\nPoints on one side: ${a.join('; ')}\nPoints on the other: ${b.join('; ')}`, quick: ['Give me three more points', 'How should I open?', 'Argue against me'] })}</p></details>`).join('')}</section>
  <section class="stack"><h2>More topics</h2><p class="muted">Some are abstract on purpose. Decide what the words could stand for, then pick one meaning and stay with it.</p><div class="card">${ul(GD_MORE)}</div></section>`),
  wat: (n) => (WAT[n - 1] ? essay(+n) : shell('wat', 'Writing', 'Pick a prompt and write against the clock. Your essays are saved to your account.', `
  <section class="stack"><h2>Prompts</h2><div class="card"><ol class="rules">${WAT.map(([t, m], i) => `<li><a href="#/gwpi/wat-${i + 1}">${t}</a> <span class="muted">${m} minutes</span></li>`).join('')}</ol></div></section>
  <section class="stack"><h2>Your essays</h2>${essays().length ? essays().map(([id, e]) => `<details class="card"><summary><b>${esc(WAT[e.n - 1]?.[0] || 'Essay')}</b> <span class="muted">${niceDate(e.date)}, ${plural(words(e.text), 'word')}</span></summary><p style="white-space:pre-wrap;margin-top:12px">${esc(e.text)}</p><p class="ask-row">${feedback(e)}<button type="button" class="btn ghost small" data-act="essay-del" data-id="${id}">Delete</button></p></details>`).join('') : '<p class="muted">Essays that you save will be listed here.</p>'}</section>`)),
  pi: () => { const a = store.list('gwpi:pi.').filter(([, v]) => v).length; return shell('pi', 'Interview', `Write a few notes for each question, then practise aloud without them. ${a ? `You have notes on ${a} of ${PI.reduce((s, g) => s + g[1].length, 0)} questions.` : 'Your notes are private to your account.'}`, PI.map(([g, qs], i) => `<section class="stack"><h2>${g}</h2>${qs.map(([q, hint], j) => { const k = `${i}-${j}`, v = store.get('gwpi:pi.' + k, ''); return `<details class="card"><summary><b>${q}</b>${v ? ' <span class="tag right">Notes</span>' : ''}</summary><p class="muted" style="margin:10px 0">What they look for: ${hint}</p><form class="stack" data-form="pi" data-k="${k}"><div class="field"><label for="pi${k}">Your notes</label><textarea id="pi${k}" name="text" maxlength="3000">${esc(v)}</textarea></div><div class="row"><button class="btn ghost small">Save notes</button><small role="status"></small>${askAbout({ title: 'Interview practice', about: q, context: `Interview question for a business school: ${q}\nWhat the panel looks for: ${hint}${v ? `\nThe student’s notes: ${v}` : ''}`, quick: v ? ['How can I improve my notes?', 'What would they ask next?'] : ['How do I approach this?', 'What would they ask next?'] })}</div></form></details>`; }).join('')}</section>`).join('')); },
  terms: () => shell('terms', 'Economic terms', 'Forty terms that come up in discussions and interviews.', `<div class="field"><label for="term">Find a term</label><input id="term" type="search" data-find="terms" autocomplete="off"></div><dl class="card terms" id="terms">${TERMS.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`),
  reading: () => shell('reading', 'Reading', 'Read one thing a day, and write down the claim, the evidence and what is missing. These are other people’s sites.', `<div class="sources">${READING.map(([n, w, u]) => `<a class="mock-card" href="${u}" ${away}><b>${n}</b><span>${w}</span></a>`).join('')}</div>`),
  log: () => { const all = store.list('gwpi:log.').sort((a, b) => b[1].ts - a[1].ts); return shell('log', 'My experiences', 'After each discussion, essay or interview, real or mock, write it down the same day. Only you can see this.', `<form class="card stack" data-form="gwpilog"><div class="row"><div class="field grow"><label for="lw">Where</label><input id="lw" name="where" maxlength="80" required></div><div class="field grow"><label for="ld">Date</label><input id="ld" name="date" type="date" required></div></div><div class="field"><label for="lt">What was asked, how it went, and what to do differently</label><textarea id="lt" name="text" maxlength="6000" required></textarea></div><div><button class="btn">Save</button></div></form>${all.map(([id, e]) => `<article class="card"><p class="row between"><b>${esc(e.where)}</b><span class="muted">${niceDate(e.date)}</span></p><p style="white-space:pre-wrap">${esc(e.text)}</p><button type="button" class="btn ghost small" data-act="log-del" data-id="${id}">Delete</button></article>`).join('')}`); },
};
const feedback = (e) => askAbout({ title: 'Your essay', about: WAT[e.n - 1]?.[0] || 'Essay', context: `The student wrote this essay as practice for a business school’s written ability test (${WAT[e.n - 1]?.[1] || 20} minutes).\nPrompt: ${WAT[e.n - 1]?.[0]}\n\nEssay:\n${e.text}`, quick: ['How can I improve this?', 'Is my argument sound?', 'Mark it out of 10'] }, 'Ask Claude for feedback');
function essay(n) {
  const [prompt, m] = WAT[n - 1], draft = store.local.get('draft:' + n, '');
  return shell('wat', `Writing prompt ${n}`, prompt, `<form class="card stack" data-form="wat" data-n="${n}"><div class="row between"><div class="row"><button type="button" class="btn ghost" data-act="wat-clock" data-n="${n}" data-m="${m}">Start ${m} minutes</button><b id="wat-clock" role="timer"></b></div><span class="muted" id="wat-count">${plural(words(draft), 'word')}</span></div><div class="field"><label for="wt">Your essay</label><textarea id="wt" name="text" maxlength="9000" data-draft="${n}" style="min-height:340px" required>${esc(draft)}</textarea><small>Kept on this device as you type.</small></div><div class="row"><button class="btn">Save essay</button><a href="#/gwpi/wat">All prompts</a></div></form>`);
}
export function gwpiView(arg = '') { const [page, n] = arg.split('-'); return (Object.hasOwn(views, page) ? views[page] : views[''])(n); }

// ---------- the parts that react ----------
function show() {
  const el = document.getElementById('wat-clock'); if (!el || !location.hash.endsWith('wat-' + clockFor)) return;
  const left = Math.max(0, Math.round((clockEnd - Date.now()) / 1000));
  el.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : 'Time is up. Finish your sentence and save.';
  if (!left) clearInterval(timer);
}
export const startClock = (n, m) => { clockEnd = Date.now() + m * 6e4; clockFor = n; clearInterval(timer); timer = setInterval(show, 500); show(); };
document.addEventListener('input', (e) => {
  const { draft, find } = e.target.dataset;
  if (draft) { store.local.set('draft:' + draft, e.target.value); document.getElementById('wat-count').textContent = plural(words(e.target.value), 'word'); }
  if (find) { const q = e.target.value.trim().toLowerCase(); for (const d of document.getElementById(find).children) d.hidden = !d.textContent.toLowerCase().includes(q); }
});
export const saveEssay = (n, text, date) => { store.set('gwpi:wat.' + Date.now().toString(36), { n: +n, text: text.trim(), date, ts: Date.now() }); store.local.del('draft:' + n); clearInterval(timer); };
