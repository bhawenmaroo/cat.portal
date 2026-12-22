// Builds tests, marks them and estimates percentiles.
import { rng } from './rng.js';
import { TOPIC, TOPICS } from './syllabus.js';
import { QUANT } from './data/quant.js';
import { DILR, makeSet } from './data/dilr.js';
import { RC1 } from './data/rc1.js';
import { RC2 } from './data/rc2.js';
import * as VA1 from './data/va.js';
import * as VA2 from './data/va2.js';
import { OPEN } from './data/open.js';
import { RC3 } from './data/rc3.js';
import { RC4 } from './data/rc4.js';
import { RC5 } from './data/rc5.js';
import * as VA3 from './data/va3.js';
import { CLOZE, JUMBLES4 } from './data/cloze.js';
import { SUBS } from './data/subs.js';
import { PAPERS, PAPER } from './data/papers.js';
import { OMETS, SKILLS, FOUNDATION, ADVANCED } from './data/omet.js';
import { truthPuzzle } from './data/truth.js';
import { REASON } from './data/reason.js';
import { GK, IE } from './data/gk.js';
import { WORDS, GRAMMAR, PAIRS, CRIT, ETHICS, CASES } from './data/omet-verbal.js';

const pairs = RC1.flatMap((p, i) => [p, RC2[i]]);
export const RC = [...pairs.slice(0, 16), ...RC4, ...pairs.slice(16)];
export const MOCK_RC = 24;                // passages kept for mocks 1-6
export const FRESH_MOCKS = MOCK_RC / 4;
// Verbal ability in CAT 2026, and so in the mocks: two summaries, three para jumbles, three cloze paragraphs.
const VA_NOW = { 'va-summary': 2, 'va-jumble': 3, 'va-cloze': 3 }, VA_BEFORE = ['va-jumble', 'va-odd', 'va-summary', 'va-place'];
const PRACTICE_RC = [...RC.slice(MOCK_RC), ...RC3, ...RC5];
// Kept items come first: 8 from the first bank, then 4 from the second.
const bank = (a, b) => [...a.slice(0, 8), ...b.slice(0, 4), ...a.slice(8), ...b.slice(4)];
const JUMBLES = bank(VA1.JUMBLES, [...VA2.JUMBLES2, ...VA3.JUMBLES3, ...JUMBLES4]), ODD = bank(VA1.ODD, [...VA2.ODD2, ...VA3.ODD3]), SUMMARIES = bank(VA1.SUMMARIES, [...VA2.SUMMARIES2, ...VA3.SUMMARIES3]);
const PLACES = bank(VA1.PLACES, VA2.PLACES2.flatMap((p, i) => [p, VA2.ENDINGS[i]]).concat(VA3.PLACES3));

// Turn { a, w, f } into a finished question: four shuffled options, or a typed answer.
function finish(R, base, g) {
  const q = { ...base, q: g.q, sol: g.sol };
  if (!g.w) return { ...q, type: 'tita', a: String(g.a) };
  const f = g.f || String, right = f(g.a), opts = [right];
  for (const x of g.w.map(f)) if (opts.length < 4 && !opts.includes(x) && !/NaN|undefined|Infinity/.test(x)) opts.push(x);
  for (let k = 1; opts.length < 4 && typeof g.a === 'number' && k < 9; k++) { const x = f(g.a + k * (Math.abs(g.a) >= 40 ? 10 : 1)); if (!opts.includes(x)) opts.push(x); }
  // Still short: nudge the last number in the answer (3/7 -> 3/8), which keeps the options alike in form.
  for (let k = 1; opts.length < 4 && k < 12; k++) { const x = right.replace(/(\d+)(?=\D*$)/, (d) => +d + k); if (!opts.includes(x)) opts.push(x); }
  const o = R.shuffle(opts);
  // Explanations name an option as {1}-{4}, its place in the data; show the letter it has on screen.
  const sol = g.sol.replace(/\{([1-4])\}/g, (_, k) => 'ABCD'[o.indexOf(opts[k - 1])]);
  return { ...q, sol, type: 'mc', o, a: o.indexOf(right) };
}
// Options with as many digits as the answer, when there are enough of them.
const sameSize = (list, right) => { const s = list.filter((x) => String(x).length === right.length); return s.length >= 3 ? s : list; };
// Rewrite a typed-answer question with four options, for papers that had few or no typed answers.
function withOptions(R, q) {
  if (q.type === 'mc') return q;
  let right = String(q.a), wrong, text = q.q;
  if (q.topic === 'va-cloze') {
    text = text.replace(CLOZE_ASK, 'Which set of words fits blanks 1 to 4? Each digit is the number of a word.');
    const all = new Set(); while (all.size < 3) { const d = [...right], i = R.int(0, 3); d[i] = String((+d[i] % 4) + 1); if (R.int(0, 1)) { const j = (i + R.int(1, 3)) % 4; d[j] = String(((+d[j] + 1) % 4) + 1); } if (d.join('') !== right) all.add(d.join('')); } wrong = [...all];
  } else if (q.topic === 'va-jumble') {
    text = text.replace('Type the correct order, for example 2413.', 'Choose the correct order.');
    const all = new Set(); while (all.size < 3) { const x = R.shuffle([1, 2, 3, 4]).join(''); if (x !== right) all.add(x); } wrong = [...all];
  } else if (q.topic === 'va-odd') {
    text = text.replace('Type the number of the one that does not belong.', 'Which one does not belong?');
    wrong = R.sample(['1', '2', '3', '4', '5'].filter((x) => x !== right), 3); const name = (x) => 'Sentence ' + x; wrong = wrong.map(name); right = name(right);
  } else {
    const a = +q.a, zeros = /0*$/.exec(right)[0].length, step = a === 0 ? 1 : Math.max(10 ** zeros === Math.abs(a) ? Math.abs(a) / 10 : 10 ** zeros, 10 ** (String(Math.abs(a)).length - 2), 1) | 0 || 1;
    const by = +(/remainder[^]*divided by (\d+)/.exec(q.q)?.[1] || 0), near = [-3, -2, -1, 1, 2, 3, 4].map((k) => a + k * step);
    wrong = R.sample(by > 3 && a < by ? near.map((x) => ((x % by) + by) % by).filter((x, i, all) => x !== a && all.indexOf(x) === i) : sameSize(near.filter((x) => a < 0 || x > 0), right), 3).map(String);
  }
  const o = R.shuffle([right, ...wrong]);
  return { ...q, q: text, type: 'mc', o, a: o.indexOf(right) };
}
// Keep at most `max` typed answers; the rest get options.
function capTyped(R, items, max) {
  const typed = R.shuffle(items.map((q, i) => (q.type === 'mc' ? -1 : i)).filter((i) => i >= 0)), change = new Set(typed.slice(max));
  return items.map((q, i) => (change.has(i) ? withOptions(R, q) : q));
}
const quantQ = (R, topic, i) => { const G = QUANT[topic], k = i % G.length; return finish(R, { sec: 'QA', topic, lvl: G[k][0] }, G[k][1](R)); };
const openQ = (R, [topic, q, opts, sol]) => { const o = R.shuffle([opts[0], ...R.sample([...new Set(opts.slice(1))].filter((x) => x !== opts[0]), 3)]); return { sec: 'QA', topic, lvl: 1, type: 'mc', q, o, a: o.indexOf(opts[0]), sol, src: 'Open question, AQuA-RAT (Apache 2.0)' }; };

function dilrSet(R, topic, n = 5, which = null) {
  const s = makeSet(R, topic, which), gid = `${topic}-${R.int(1, 1e9)}`;
  return s.qs.slice(0, n).map((g) => finish(R, { sec: 'DILR', topic, lvl: 2, gid, title: s.title, ctx: s.html }, g));
}
function rcSet(R, p, only = null) {
  const ctx = p.text.split(/\n\n+/).map((t) => `<p>${t}</p>`).join(''), gid = `rc-${p.id}`;
  return p.qs.filter((q) => !only || q[0] === only).map(([topic, q, o, sol]) => finish(R, { sec: 'VARC', topic, lvl: 2, gid, title: p.title, ctx, prose: true }, { q, a: o[0], w: o.slice(1), sol }));
}
const CLOZE_ASK = 'Type the four numbers in order, for example 2413.';
function vaQ(R, kind, i) {
  if (kind === 'va-cloze') {
    const [text, words, sol] = CLOZE[i % CLOZE.length], o = words.map((w) => R.shuffle(w));
    return { sec: 'VARC', topic: kind, lvl: 2, type: 'tita', a: o.map((w, k) => w.indexOf(words[k][0]) + 1).join(''), sol: `The words are ${words.map((w) => `<b>${w[0]}</b>`).join(', ')}. ${sol}`, q: `Choose the best word for each numbered blank. ${CLOZE_ASK}<blockquote>${text.replace(/\((\d)\)/g, '<b>(____$1____)</b>')}</blockquote><table class="data cloze"><tbody>${o.map((w, k) => `<tr><th>Blank ${k + 1}</th>${w.map((x, n) => `<td>${n + 1}. ${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` };
  }
  if (kind === 'va-jumble') {
    const [s, sol] = JUMBLES[i % JUMBLES.length]; let order = R.shuffle([0, 1, 2, 3]);
    if (order.join('') === '0123') order = [2, 0, 3, 1];
    return { sec: 'VARC', topic: kind, lvl: 2, type: 'tita', a: [0, 1, 2, 3].map((x) => order.indexOf(x) + 1).join(''), sol, q: `The four sentences below, properly arranged, form a paragraph. Type the correct order, for example 2413.${ol(order.map((x) => s[x]))}` };
  }
  if (kind === 'va-odd') {
    const [s, odd, sol] = ODD[i % ODD.length], all = R.shuffle([...s, odd]);
    return { sec: 'VARC', topic: kind, lvl: 2, type: 'tita', a: String(all.indexOf(odd) + 1), sol, q: `Four of these five sentences form a paragraph. Type the number of the one that does not belong.${ol(all)}` };
  }
  if (kind === 'va-summary') {
    const [text, o, sol] = SUMMARIES[i % SUMMARIES.length];
    return finish(R, { sec: 'VARC', topic: kind, lvl: 2 }, { q: `Choose the option that best captures the essence of the passage.<blockquote>${text}</blockquote>`, a: o[0], w: o.slice(1), sol });
  }
  if (PLACES[i % PLACES.length].length === 3) {
    const [text, o, sol] = PLACES[i % PLACES.length];
    return finish(R, { sec: 'VARC', topic: kind, lvl: 2 }, { q: `The last sentence of this paragraph has been left out. Which option completes it best?<blockquote>${text}</blockquote>`, a: o[0], w: o.slice(1), sol });
  }
  const [s, x, gap, sol] = PLACES[i % PLACES.length], body = s.map((t, k) => `${t} <b>(${k + 1})</b>`).join(' ');
  return { sec: 'VARC', topic: kind, lvl: 2, type: 'mc', o: [1, 2, 3, 4].map((k) => `Blank (${k})`), a: gap - 1, sol, q: `Where does the sentence below best fit in the paragraph?<blockquote><b>Sentence:</b> ${x}</blockquote><blockquote>${body}</blockquote>` };
}
const ol = (a) => `<ol class="sentences">${a.map((s) => `<li>${s}</li>`).join('')}</ol>`;
const VA_SIZE = { 'va-cloze': CLOZE.length, 'va-jumble': JUMBLES.length, 'va-odd': ODD.length, 'va-summary': SUMMARIES.length, 'va-place': PLACES.length };
// Items kept for mocks 1-6 come first in each bank. Everything after them is for practice.
const kept = (k) => (VA_NOW[k] || 0) * FRESH_MOCKS;
const free = (k) => [...Array(VA_SIZE[k]).keys()].slice(kept(k));

// `own` are questions the user imported.
// Questions on one concept first, at most four of each pattern, then a mix from the same topic.
export const SUB_EACH = 4;
export const subShare = (topic, i, n) => { const s = SUBS[topic]?.[i]; return !s ? n : TOPIC[topic].sec === 'DILR' ? n : Math.min(n, s.length * SUB_EACH); };
function subQuestions(topic, i, n, seed, own) {
  const only = SUBS[topic]?.[i], R = rng(seed), sec = TOPIC[topic].sec; if (!only) return topicQuestions(topic, n, seed, own);
  const out = [], seen = new Set(), add = (q) => { if (!seen.has(q.q)) { seen.add(q.q); out.push(q); } };
  if (sec === 'DILR') { for (let k = 0; out.length < n && k < 40; k++) dilrSet(R, topic, 5, only[k % only.length]).forEach((q) => out.push(q)); return out; }
  const own4 = subShare(topic, i, n), easy = [...only].sort((a, b) => QUANT[topic][a][0] - QUANT[topic][b][0]);
  for (let k = 0; out.length < own4 && k < n * 12; k++) add(quantQ(R, topic, easy[k % easy.length]));
  const rest = R.shuffle(QUANT[topic].map((_, k) => k).filter((k) => !only.includes(k)));
  for (let k = 0; out.length < n && k < n * 12; k++) add(quantQ(R, topic, rest[k % rest.length]));
  return out;
}
export function topicQuestions(topic, n, seed, own = [], hard = false) {
  const R = rng(seed), { sec, bank: from } = TOPIC[topic]; if (sec === 'OMET') return ometTopic(R, topic, n);
  const mine = R.shuffle(own.filter((q) => q.topic === topic));
  if (from) {
    const made = from === 'truth' ? distinct(n, () => finish(R, { sec, topic, lvl: 2 }, truthPuzzle(R))) : ometTopic(R, from, n);
    return [...mine.slice(0, Math.ceil(n / 3)), ...made.map((q) => ({ ...q, sec, topic }))].slice(0, n);
  }
  let out = [];
  if (sec === 'QA') {
    const G = QUANT[topic], idx = R.shuffle(G.map((_, i) => i)).sort((a, b) => (hard ? G[b][0] - G[a][0] : G[a][0] - G[b][0]));
    const warm = hard ? [] : R.sample(OPEN.filter((q) => q[0] === topic), Math.min(2, Math.floor(n / 5)));
    out = [...mine.slice(0, Math.ceil(n / 3)), ...warm.map((q) => openQ(R, q))];
    const seen = new Set();
    for (let i = 0; out.length < n && i < n * 8; i++) { const q = quantQ(R, topic, idx[i % idx.length]); if (!seen.has(q.q)) { seen.add(q.q); out.push(q); } }
  } else if (sec === 'DILR') {
    const shift = R.int(0, 9);
    out = mine.slice(0, Math.ceil(n / 3));
    for (let i = 0; out.length < n; i++) out.push(...dilrSet(R, topic, 5, i + shift));
  } else if (topic.startsWith('rc-')) {
    out = mine.slice(0, Math.ceil(n / 3));
    // Practise the skill inside whole passages, choosing the passages richest in it.
    const pool = R.shuffle(PRACTICE_RC).sort((a, b) => b.qs.filter((q) => q[0] === topic).length - a.qs.filter((q) => q[0] === topic).length);
    for (const p of pool) if (out.length < n) out.push(...rcSet(R, p));
  } else {
    out = mine.slice(0, Math.ceil(n / 3));
    const all = R.shuffle(free(topic));
    for (const i of all) if (out.length < n) out.push(vaQ(R, topic, i));
  }
  return out;
}

const QA_MIX = [['Arithmetic', 8], ['Algebra', 7], ['Geometry', 3], ['Number system', 2], ['Modern maths', 2]];
function quantSection(R, n = 22) {
  const out = [];
  for (const [module, share] of QA_MIX) {
    const k = Math.ceil((share * Math.max(22, n)) / 22);
    const pool = R.shuffle(TOPICS.filter((t) => t.sec === 'QA' && t.module === module).flatMap((t) => Array(t.weight).fill(t.id)));
    const picked = [...new Set(pool)].slice(0, k);
    while (picked.length < k) picked.push(R.pick(pool));
    for (const id of picked) {
      const hard = QUANT[id].map((g, i) => [g[0], i]).filter(([l]) => l >= 2).map(([, i]) => i);
      let q; do q = quantQ(R, id, R.pick(hard)); while (out.some((x) => x.q === q.q));
      out.push(q);
    }
  }
  return R.shuffle(out).slice(0, n);
}
function dilrSection(R) {
  const di = R.sample(['di-table', 'di-chart', 'di-pie', 'di-quant'], 2), lr = R.sample(Object.keys(DILR).filter((t) => t.startsWith('lr-')), 3);
  return R.shuffle([...di, ...lr]).flatMap((t, i) => dilrSet(R, t, i < 2 ? 5 : 4));
}
function varcSection(R, n) {
  // Mocks 1-6 have passages found nowhere else in the portal; later mocks draw on the whole bank.
  // Sectionals (n = 0) use only the practice pool, so they never give a mock away.
  const fresh = n >= 1 && n <= FRESH_MOCKS, rc = fresh ? RC.slice((n - 1) * 4, n * 4) : R.sample(n ? [...RC, ...RC3, ...RC5] : PRACTICE_RC, 4);
  const va = Object.entries(VA_NOW).flatMap(([k, c]) => (fresh ? Array.from({ length: c }, (_, i) => c * (n - 1) + i) : R.sample(n ? [...Array(VA_SIZE[k]).keys()] : free(k), c)).map((i) => vaQ(R, k, i)));
  return [...rc.flatMap((p) => rcSet(R, p)), ...R.shuffle(va)];
}
// ---------- shorter exams ----------
// [name, section, questions, minutes, how many numbered papers]
export const MODULES = {
  arithmetic: ['Arithmetic', 'QA', 20, 40, 40], algebra: ['Algebra', 'QA', 20, 40, 40], number: ['Number system', 'QA', 20, 40, 40], geometry: ['Geometry', 'QA', 20, 40, 40], modern: ['Modern maths', 'QA', 15, 30, 40],
  di: ['Data interpretation', 'DILR', 20, 40, 40], lr: ['Logical reasoning', 'DILR', 20, 40, 40], reading: ['Reading comprehension', 'VARC', 16, 35, 10], verbal: ['Verbal ability', 'VARC', 16, 25, 10],
};
const verbal = (R, each) => R.shuffle(['va-cloze', 'va-jumble', 'va-summary', 'va-place'].flatMap((k) => R.sample(free(k), each).map((i) => vaQ(R, k, i))));
function moduleQuestions(R, key) {
  const [name, sec, n] = MODULES[key];
  if (key === 'reading') return R.sample(PRACTICE_RC, n / 4).flatMap((p) => rcSet(R, p));
  if (key === 'verbal') return verbal(R, n / 4);
  if (sec === 'DILR') return R.sample(Object.keys(DILR).filter((t) => t.startsWith(key + '-')), n / 5).flatMap((t) => dilrSet(R, t));
  // Every question comes from a different pattern, harder ones first in the draw.
  const all = R.shuffle(TOPICS.filter((t) => t.sec === 'QA' && t.module === name).flatMap((t) => QUANT[t.id].map((g, i) => [t.id, i, g[0]]))).sort((a, b) => (b[2] > 1) - (a[2] > 1));
  return capTyped(R, R.shuffle(all.slice(0, n)).map(([t, i]) => quantQ(R, t, i)), 8);
}
function miniSections(R) {
  const sets = R.shuffle([R.pick(['di-table', 'di-chart', 'di-pie', 'di-quant']), R.pick(Object.keys(DILR).filter((t) => t.startsWith('lr-')))]);
  return [['VARC', [...R.sample(PRACTICE_RC, 2).flatMap((p) => rcSet(R, p)), ...verbal(R, 1)]], ['DILR', capTyped(R, sets.flatMap((t) => dilrSet(R, t)), 5)], ['QA', capTyped(R, quantSection(R, 11), 4)]].map(([sec, items]) => ({ sec, minutes: 20, items }));
}
export function sectionQuestions(sec, n, seed, forMock = false) {
  const R = rng(seed);
  if (sec === 'QA') return capTyped(R, quantSection(R), 8);
  if (sec === 'DILR') return capTyped(R, dilrSection(R), 11);
  return varcSection(R, forMock ? n : 0);
}

// ---------- papers in the format of a past year ----------
const YEAR_RC = [...RC3, ...RC.slice(MOCK_RC)];   // neighbouring years never share a passage
const passagesFor = (n) => (n >= 40 ? 5 : n >= 30 ? 6 : n >= 24 ? 4 : 3);
function yearPart(R, kind, n, year) {
  if (kind === 'QA') return quantSection(R, n);
  if (kind === 'VARC') {
    const before = PAPERS.filter((p) => p.year < year).reduce((a, p) => a + passagesFor(p.sections.flatMap((s) => s.parts).find((x) => x[0] === 'VARC')[1]), 0);
    const k = passagesFor(n), rc = Array.from({ length: k }, (_, i) => rcSet(R, YEAR_RC[(before + i) % YEAR_RC.length])).flat(), kinds = year === 2026 ? ['va-jumble', 'va-cloze', 'va-summary', 'va-jumble', 'va-cloze', 'va-summary', 'va-jumble', 'va-cloze'] : VA_BEFORE;
    const pool = Object.fromEntries(kinds.map((x) => [x, R.shuffle(free(x))]));
    return [...rc, ...R.shuffle(Array.from({ length: n - rc.length }, (_, i) => { const x = kinds[i % kinds.length]; return vaQ(R, x, pool[x].pop()); }))];
  }
  const all = Object.keys(DILR), di = R.shuffle(all.filter((t) => t.startsWith('di-'))), lr = R.shuffle(all.filter((t) => t.startsWith('lr-')));
  const fives = n % 5 === 0 ? n / 5 : n % 4, sets = fives + (n - 5 * fives) / 4, half = Math.min(4, Math.floor(sets / 2));
  const topics = kind === 'DI' ? di.slice(0, sets) : kind === 'LR' ? lr.slice(0, sets) : R.shuffle([...di.slice(0, half), ...lr.slice(0, sets - half)]);
  return topics.flatMap((t, i) => dilrSet(R, t, i < fives ? 5 : 4));
}
function yearPaper(p, id, spec) {
  const sections = p.sections.map((s, i) => {
    const R = rng(`paper-${p.year}-${i}`), items = s.parts.flatMap(([kind, n]) => yearPart(R, kind, n, p.year));
    return { sec: s.sec, ...(s.name ? { name: s.name } : {}), minutes: s.minutes, items: capTyped(R, items, s.tita ? (s.sec === 'VARC' ? 8 : Math.round(items.length * (s.sec === 'QA' ? 0.36 : 0.5))) : 0) };
  });
  return { id, spec, kind: 'paper', title: `CAT ${p.year} format`, sections, mark: [p.right, p.wrong], rated: !!p.rated, ...(sections[0].minutes ? {} : { free: true, minutes: p.minutes }) };
}

// ---------- exams other than CAT ----------
const OQ = (R, topic, q, a, w, sol) => finish(R, { sec: 'OMET', topic, lvl: 2 }, { q, a, w, sol });
// Fixed questions are dealt out in one order, so papers in a series repeat nothing until the bank runs out.
const deal = (order, no, n) => Array.from({ length: Math.min(n, order.length) }, (_, i) => order[((no - 1) * n + i) % order.length]);
const fixed = (bank, key) => rng('deal-' + key).shuffle([...bank.keys()]).map((i) => bank[i]);
// General awareness keeps the same balance of subjects all the way through.
const gkOrder = (key, groups) => groups.flatMap((g) => { const a = fixed(GK.filter((x) => x[0] === g), key + g); return a.map((x, i) => [(i + 0.5) / a.length, x]); }).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// Words close enough in sense that one could pass as an answer for another.
const ALIKE = ['abate mitigate ameliorate', 'concise laconic reticent diffident brevity', 'affable amicable gregarious benevolent magnanimous conciliatory commend extol', 'assiduous diligent meticulous fastidious zealous fervent ebullient alacrity tenacious vehement', 'astute sagacious prudent pragmatic circumspect erudite adept deft', 'audacious intrepid brazen impetuous insolent haughty', 'castigate deride disparage malign', 'ambiguous nebulous equivocal enigmatic abstruse esoteric tentative', 'capricious fickle volatile sporadic precarious', 'clandestine furtive', 'copious prolific lavish extravagant prodigal opulent ostentatious', 'dearth paucity', 'docile placid', 'recalcitrant obdurate tenacious', 'indolent lethargic dormant desultory', 'morose pensive', 'elated jubilant ebullient', 'garrulous verbose eloquent', 'exonerate vindicate', 'cogent lucid eloquent palpable conspicuous flagrant', 'trivial frivolous', 'banal hackneyed insipid', 'cursory desultory inadvertent', 'immaculate impeccable', 'austere concise', 'innocuous placid', 'impartial', 'incessant tenacious', 'arduous abstruse'].map((x) => x.split(' '));
const alike = (a, b) => ALIKE.some((g) => g.includes(a) && g.includes(b));
const wordQ = (R, [i, side]) => {
  const [w, mean, opp] = WORDS[i], others = R.shuffle(WORDS.filter((x) => x[0] !== w && !alike(x[0], w)));
  return OQ(R, 'ol-vocab', `Choose the option ${side ? 'opposite in meaning' : 'closest in meaning'} to <b>${w.toUpperCase()}</b>.`, side ? opp : mean, others.slice(0, 3).map((x) => x[side ? 2 : 1]), `“${w[0].toUpperCase() + w.slice(1)}” means ${mean}. Its opposite is ${opp}.`);
};
const pairQ = (R, [g, i]) => { const [why, list] = PAIRS[g], [x, y] = [list[i], R.pick(list.filter((_, k) => k !== i))]; return OQ(R, 'ol-analogy', `${y[0]} is to ${y[1]} as ${x[0]} is to:`, x[1], R.sample(list.filter((p) => p !== x && p !== y).map((p) => p[1]), 3), `Each pair ${why}. For ${x[0].toLowerCase()}, that is ${x[1].toLowerCase()}.`); };
const reasonQ = (R, topic, i) => { const G = REASON[topic], g = G[i % G.length](R); return finish(R, { sec: 'OMET', topic, lvl: 2 }, { q: g.q, a: String(g.a), w: g.w.map(String), sol: g.sol }); };
const SINGLES = Object.keys(REASON).filter((k) => !['or-figure', 'or-enough'].includes(k));
// Draw until there are n different questions.
const distinct = (n, make) => { const out = [], seen = new Set(); for (let i = 0; out.length < n && i < n * 30; i++) { const q = make(i); if (!seen.has(q.q)) { seen.add(q.q); out.push(q); } } return out; };
const rcOrder = (key) => fixed(PRACTICE_RC, 'rc-' + key);
const FIXED = {
  gk: (R, x) => OQ(R, 'gk-' + x[0], x[1], x[2], x[3], x[4]), startup: (R, x) => OQ(R, 'ob-startup', x[0], x[1], x[2], x[3]), grammar: (R, x) => OQ(R, 'ol-grammar', /____/.test(x[0]) ? `Fill in the blank.<br>${x[0]}` : x[0], x[1], x[2], x[3]),
  critical: (R, x) => OQ(R, 'or-critical', `<blockquote>${x[0]}</blockquote>${x[1]}`, x[2], x[3], x[4]), ethics: (R, x) => OQ(R, 'ob-ethics', `${x[0]}<br>What is the best thing to do?`, x[1], x[2], x[3]),
};
const caseQs = (R, [title, text, qs]) => qs.map(([q, a, w, sol]) => finish(R, { sec: 'OMET', topic: 'ob-decision', lvl: 2, gid: 'case-' + title, title, ctx: `<p>${text}</p>`, prose: true }, { q, a, w, sol }));
function ometPart(R, kind, n, key, no) {
  const from = (bank, make, k = n, name = kind) => deal(fixed(bank, key + name), no, k).map((x) => make(R, x));
  switch (kind) {
    case 'gk': return deal(gkOrder(key, ['biz', 'india', 'world', 'sci']), no, n).map((x) => FIXED.gk(R, x));
    case 'business': { const k = Math.round(n * 0.6); return [...deal(gkOrder(key, ['biz']), no, k).map((x) => FIXED.gk(R, x)), ...from(IE, FIXED.startup, n - k)]; }
    case 'startup': return from(IE, FIXED.startup);
    case 'critical': return from(CRIT, FIXED.critical);
    case 'ethics': return from(ETHICS, FIXED.ethics);
    case 'cases': return deal(fixed(CASES, key), no, n / 3).flatMap((c) => caseQs(R, c));
    case 'english': { const v = Math.ceil(n * 0.45), g = Math.ceil(n * 0.35); return [...from(WORDS.flatMap((_, i) => [[i, 0], [i, 1]]), wordQ, v, 'w'), ...from(GRAMMAR, FIXED.grammar, g, 'g'), ...from(PAIRS.flatMap((p, k) => p[1].map((_, i) => [k, i])), pairQ, n - v - g, 'p')]; }
    case 'rc': return deal(rcOrder(key), no, n / 4).flatMap((p) => rcSet(R, p));
    case 'va': return VA_BEFORE.flatMap((k) => deal(rng(key + k).shuffle(free(k)), no, n / 4).map((i) => vaQ(R, k, i)));
    case 'reason': { const order = R.shuffle(SINGLES); return R.shuffle(distinct(n, (i) => reasonQ(R, order[i % order.length], R.int(0, 9)))); }
    case 'figure': return distinct(n, (i) => reasonQ(R, 'or-figure', [0, 1, 3, 2, 0, 1, 3, 0, 1, 3][i % 10]));
    case 'enough': return distinct(n, () => reasonQ(R, 'or-enough', 0));
    case 'quant': return quantSection(R, n);
    // These papers ask shorter sums than CAT, so the hardest patterns stay out.
    case 'quick': { const all = R.shuffle(TOPICS.filter((t) => t.sec === 'QA').flatMap((t) => QUANT[t.id].map((g, i) => [t.id, i, g[0]]))).filter((x) => x[2] < 3).sort((a, b) => a[2] - b[2] || 0); return R.shuffle(distinct(n, (i) => quantQ(R, all[i % all.length][0], all[i % all.length][1]))); }
    case 'di': return yearPart(R, 'DI', n, 0);
    case 'lr': return yearPart(R, 'LR', n, 0);
  }
}
function ometPaper(p, key, no, id, spec, kind, title) {
  const sections = p.sections.map((s, i) => { const R = rng(`${kind}-${key}-${no}-${i}`); return { sec: s.sec, name: s.name, minutes: s.minutes, items: capTyped(R, s.parts.flatMap(([k, n]) => ometPart(R, k, n, key, no)), 0) }; });
  return { id, spec, kind, title, sections, mark: [p.right, p.wrong], ...(p.skip ? { skip: p.skip } : {}), ...(sections[0].minutes ? {} : { free: true, minutes: p.minutes }) };
}
// Practice in one topic that only these exams ask.
function ometTopic(R, topic, n) {
  const all = (bank, make) => R.sample(bank, Math.min(n, bank.length)).map((x) => make(R, x));
  if (REASON[topic]) return distinct(n, () => reasonQ(R, topic, R.int(0, 9)));
  if (topic.startsWith('gk-')) return all(GK.filter((x) => 'gk-' + x[0] === topic), FIXED.gk);
  if (topic === 'ol-vocab') return all([...WORDS.keys()], (R, i) => wordQ(R, [i, R.int(0, 1)]));
  if (topic === 'ol-analogy') return all(PAIRS.flatMap((p, k) => p[1].map((_, i) => [k, i])), pairQ);
  if (topic === 'ob-decision') return R.sample(CASES, Math.ceil(n / 3)).flatMap((c) => caseQs(R, c));
  return all(...{ 'ol-grammar': [GRAMMAR, FIXED.grammar], 'or-critical': [CRIT, FIXED.critical], 'ob-startup': [IE, FIXED.startup], 'ob-ethics': [ETHICS, FIXED.ethics] }[topic]);
}
function advanced(R, area) {
  if (area === 'VARC') return R.sample(PRACTICE_RC, 4).flatMap((p) => rcSet(R, p));
  if (area !== 'QA') return yearPart(R, area, 20, 0);
  const all = R.shuffle(TOPICS.filter((t) => t.sec === 'QA').flatMap((t) => QUANT[t.id].map((g, i) => [t.id, i, g[0]]))).sort((a, b) => b[2] - a[2]);
  return capTyped(R, R.shuffle(distinct(22, (i) => quantQ(R, all[i][0], all[i][1]))), 8);
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// spec: "practice:percent:12", "test:percent:12", "drill:…", "mix:QA:15", "sectional:QA:3", "mock:2"
export function buildTest(spec, own = [], seed = uid()) {
  const [kind, x, y] = spec.split(':'), id = uid(), one = (title, minutes, items, sec) => ({ id, spec, kind, title, sections: [{ sec, minutes, items }] });
  if (kind === 'mock') {
    const n = +x;
    return { id, spec, kind, title: `Full mock ${n}`, sections: ['VARC', 'DILR', 'QA'].map((sec) => ({ sec, minutes: 40, items: sectionQuestions(sec, n, `mock-${n}-${sec}`, true) })) };
  }
  if (kind === 'live') return { id, spec, kind, title: `Scheduled mock ${x}`, sections: ['VARC', 'DILR', 'QA'].map((sec) => ({ sec, minutes: 40, items: sectionQuestions(sec, 100 + +x, `live-${x}-${sec}`, true) })) };
  if (kind === 'omet') return ometPaper(OMETS[x], x, +y, id, spec, kind, `${OMETS[x].name} mock ${y}`);
  if (kind === 'skill') return ometPaper(SKILLS[x], x, +y, id, spec, kind, `${SKILLS[x].name} test ${y}`);
  if (kind === 'base') { const t = TOPIC[x], [, n, minutes] = FOUNDATION[t.sec], R = rng(`base-${x}-${y}-cap`); return one(`${t.name}: foundation test ${y}`, minutes, capTyped(R, topicQuestions(x, n, `base-${x}-${y}`).slice(0, n), 3), t.sec); }
  if (kind === 'adv') { const m = ADVANCED[x]; return one(`${m[0]}: advanced test ${y}`, m[4], advanced(rng(`adv-${x}-${y}`), x), m[1]); }
  if (kind === 'paper') return yearPaper(PAPER[x], id, spec);
  if (kind === 'mini') return { id, spec, kind, title: `Mini mock ${x}`, sections: miniSections(rng(`mini-${x}`)) };
  if (kind === 'module') { const m = MODULES[x]; return one(`${m[0]} test ${y}`, m[3], moduleQuestions(rng(`module-${x}-${y}`), x), m[1]); }
  if (kind === 'daily') {
    // The same paper for everybody on a given date.
    const R = rng(`daily-${x}`), sections = [['VARC', verbal(R, 1)], ['DILR', dilrSet(R, R.pick(Object.keys(DILR)), 4)], ['QA', capTyped(R, quantSection(R, 4), 2)]].map(([sec, items]) => ({ sec, minutes: 0, items }));
    return { id, spec, kind, title: `Daily exam, ${+x.slice(8)} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[x.slice(5, 7) - 1]}`, sections, free: true, minutes: 25 };
  }
  if (kind === 'sectional') return one(`${{ QA: 'Quant', DILR: 'DILR', VARC: 'VARC' }[x]} sectional${y ? ' ' + y : ''}`, 40, sectionQuestions(x, +y || 1, y ? `sectional-${x}-${y}` : `${seed}`), x);
  if (kind === 'mix') {
    const R = rng(seed), n = +y;
    if (x === 'QA') return one('Mixed quant drill', Math.round(n * 1.9), quantSection(R).slice(0, n), x);
    if (x === 'DILR') return one('Set selection drill', 40, R.sample(Object.keys(DILR), Math.round(n / 5)).flatMap((t) => dilrSet(R, t)), x);
    return one('Timed reading set', 20, R.sample(PRACTICE_RC, Math.round(n / 4)).flatMap((p) => rcSet(R, p)), x);
  }
  if (kind === 'sub') { const [tid, i] = x.split('.'), t = TOPIC[tid], items = subQuestions(tid, +i, +y || 10, seed, own); return one(t.subs[i], 0, items, t.sec); }
  const t = TOPIC[x], items = topicQuestions(x, +y || 10, seed, own, kind === 'drill'), per = { QA: 2, DILR: 2, VARC: 1.8, OMET: 1 }[t.sec];
  return one(`${t.name}: ${{ test: 'chapter test', drill: 'CAT-level drill', practice: 'practice' }[kind]}`, kind === 'practice' ? 0 : Math.ceil(items.length * per), items, t.sec);
}

export const clean = (s) => String(s ?? '').trim().replace(/[−–]/g, '-').replace(/[,\s₹]/g, '');
export function isRight(q, ans) {
  if (ans === undefined || ans === null || ans === '') return null;
  if (q.type === 'mc') return +ans === q.a;
  const x = clean(ans), y = clean(q.a);
  return x === y || (x !== '' && !isNaN(x) && !isNaN(y) && Math.abs(+x - +y) < 1e-6);
}
// By default +3 right, −1 wrong option, no penalty for a wrong typed answer. Older papers carry their own scheme.
export const marks = (q, ans, [plus, minus] = [3, 1]) => { const r = isRight(q, ans); return r === null ? 0 : r ? plus : q.type === 'mc' ? -minus : 0; };

export function score(test, answers) {
  const secs = test.sections.map((s, i) => {
    const r = { sec: s.sec, ...(s.name ? { name: s.name } : {}), total: s.items.length, right: 0, wrong: 0, skipped: 0, score: 0 };
    s.items.forEach((q, j) => { const a = answers[i]?.[j], ok = isRight(q, a); r[ok === null ? 'skipped' : ok ? 'right' : 'wrong']++; r.score += marks(q, a, test.mark); });
    return r;
  });
  const sum = (k) => secs.reduce((a, s) => a + s[k], 0), tidy = (x) => Math.round(x * 100) / 100;
  // XAT also takes a little off for each question left blank beyond a limit.
  const penalty = test.skip ? tidy(Math.max(0, sum('skipped') - test.skip[0]) * test.skip[1]) : 0;
  return { secs, ...(penalty ? { penalty } : {}), score: tidy(sum('score') - penalty), right: sum('right'), wrong: sum('wrong'), skipped: sum('skipped'), total: sum('total'), max: sum('total') * (test.mark?.[0] || 3) };
}

// Rough score-to-percentile points, averaged from public estimates for recent papers. Real cut-offs move by slot and year.
const CURVE = {
  ALL: [[0, 5], [20, 40], [35, 65], [45, 78], [55, 87], [63, 91], [72, 95], [82, 97.5], [92, 99], [105, 99.6], [120, 99.9], [150, 99.99]],
  VARC: [[0, 10], [10, 45], [18, 68], [25, 82], [31, 91], [36, 95.5], [42, 99], [50, 99.8], [60, 99.98]],
  DILR: [[0, 15], [6, 45], [12, 68], [18, 84], [23, 92], [27, 96], [33, 99], [41, 99.8], [52, 99.98]],
  QA: [[0, 15], [6, 48], [11, 68], [16, 82], [21, 91], [25, 95.5], [31, 99], [42, 99.8], [54, 99.98]],
};
export function percentile(marks, sec = 'ALL') {
  const c = CURVE[sec];
  if (marks <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (marks <= c[i][0]) { const [a, p] = c[i - 1], [b, q] = c[i]; return p + ((q - p) * (marks - a)) / (b - a); }
  return c[c.length - 1][1];
}
export const SECTION_TARGET = { VARC: 42, DILR: 33, QA: 31 };
