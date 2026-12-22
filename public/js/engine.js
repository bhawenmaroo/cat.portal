// Builds tests, marks them and estimates percentiles.
import { rng } from './rng.js';
import { TOPIC, TOPICS } from './syllabus.js';
import { QUANT } from './data/quant.js';
import { DILR, makeSet } from './data/dilr.js';
import { RC1 } from './data/rc1.js';
import { RC2 } from './data/rc2.js';
import { JUMBLES, ODD, SUMMARIES, PLACES } from './data/va.js';
import { OPEN } from './data/open.js';

export const RC = RC1.flatMap((p, i) => [p, RC2[i]]);
export const MOCK_RC = 16;                // passages kept for mocks 1-4; the rest are for practice
export const FRESH_MOCKS = MOCK_RC / 4;
const VA_MOCK = 8;                        // of each verbal type, two per mock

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
  return { ...q, type: 'mc', o, a: o.indexOf(right) };
}
const quantQ = (R, topic, i) => { const G = QUANT[topic], k = i % G.length; return finish(R, { sec: 'QA', topic, lvl: G[k][0] }, G[k][1](R)); };
const openQ = (R, [topic, q, opts, sol]) => { const o = R.shuffle([opts[0], ...R.sample(opts.slice(1), 3)]); return { sec: 'QA', topic, lvl: 1, type: 'mc', q, o, a: o.indexOf(opts[0]), sol, src: 'Open question, AQuA-RAT (Apache 2.0)' }; };

function dilrSet(R, topic, n = 5, which = null) {
  const s = makeSet(R, topic, which), gid = `${topic}-${R.int(1, 1e9)}`;
  return s.qs.slice(0, n).map((g) => finish(R, { sec: 'DILR', topic, lvl: 2, gid, title: s.title, ctx: s.html }, g));
}
function rcSet(R, p, only = null) {
  const ctx = p.text.split(/\n\n+/).map((t) => `<p>${t}</p>`).join(''), gid = `rc-${p.id}`;
  return p.qs.filter((q) => !only || q[0] === only).map(([topic, q, o, sol]) => finish(R, { sec: 'VARC', topic, lvl: 2, gid, title: p.title, ctx, prose: true }, { q, a: o[0], w: o.slice(1), sol }));
}
function vaQ(R, kind, i) {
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
  const [s, x, gap, sol] = PLACES[i % PLACES.length], body = s.map((t, k) => `${t} <b>(${k + 1})</b>`).join(' ');
  return { sec: 'VARC', topic: kind, lvl: 2, type: 'mc', o: [1, 2, 3, 4].map((k) => `Blank (${k})`), a: gap - 1, sol, q: `Where does the sentence below best fit in the paragraph?<blockquote><b>Sentence:</b> ${x}</blockquote><blockquote>${body}</blockquote>` };
}
const ol = (a) => `<ol class="sentences">${a.map((s) => `<li>${s}</li>`).join('')}</ol>`;
const VA_SIZE = { 'va-jumble': JUMBLES.length, 'va-odd': ODD.length, 'va-summary': SUMMARIES.length, 'va-place': PLACES.length };

// `own` are questions the user imported.
export function topicQuestions(topic, n, seed, own = [], hard = false) {
  const R = rng(seed), sec = TOPIC[topic].sec, mine = R.shuffle(own.filter((q) => q.topic === topic));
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
    const pool = R.shuffle(RC.slice(MOCK_RC)).sort((a, b) => b.qs.filter((q) => q[0] === topic).length - a.qs.filter((q) => q[0] === topic).length);
    for (const p of pool) if (out.length < n) out.push(...rcSet(R, p));
  } else {
    out = mine.slice(0, Math.ceil(n / 3));
    const all = R.shuffle([...Array(VA_SIZE[topic]).keys()].slice(VA_MOCK));
    for (const i of all) if (out.length < n) out.push(vaQ(R, topic, i));
  }
  return out;
}

const QA_MIX = [['Arithmetic', 8], ['Algebra', 7], ['Geometry', 3], ['Number system', 2], ['Modern maths', 2]];
function quantSection(R, n = 22) {
  const out = [];
  for (const [module, k] of QA_MIX) {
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
  // Mocks 1-4 have passages found nowhere else in the portal; later mocks draw on the whole bank.
  // Sectionals (n = 0) use only the practice pool, so they never give a mock away.
  const fresh = n >= 1 && n <= FRESH_MOCKS, rc = fresh ? RC.slice((n - 1) * 4, n * 4) : R.sample(n ? RC : RC.slice(MOCK_RC), 4);
  const va = Object.keys(VA_SIZE).flatMap((k) => (fresh ? [2 * n - 2, 2 * n - 1] : R.sample([...Array(VA_SIZE[k]).keys()].slice(n ? 0 : VA_MOCK), 2)).map((i) => vaQ(R, k, i)));
  return [...rc.flatMap((p) => rcSet(R, p)), ...R.shuffle(va)];
}
export function sectionQuestions(sec, n, seed, forMock = false) {
  const R = rng(seed);
  if (sec === 'QA') return quantSection(R);
  if (sec === 'DILR') return dilrSection(R);
  return varcSection(R, forMock ? n : 0);
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// spec: "practice:percent:12", "test:percent:12", "drill:…", "mix:QA:15", "sectional:QA:3", "mock:2"
export function buildTest(spec, own = [], seed = uid()) {
  const [kind, x, y] = spec.split(':'), id = uid(), one = (title, minutes, items, sec) => ({ id, spec, kind, title, sections: [{ sec, minutes, items }] });
  if (kind === 'mock') {
    const n = +x;
    return { id, spec, kind, title: `Full mock ${n}`, sections: ['VARC', 'DILR', 'QA'].map((sec) => ({ sec, minutes: 40, items: sectionQuestions(sec, n, `mock-${n}-${sec}`, true) })) };
  }
  if (kind === 'sectional') return one(`${{ QA: 'Quant', DILR: 'DILR', VARC: 'VARC' }[x]} sectional${y ? ' ' + y : ''}`, 40, sectionQuestions(x, +y || 1, `${seed}`), x);
  if (kind === 'mix') {
    const R = rng(seed), n = +y;
    if (x === 'QA') return one('Mixed quant drill', Math.round(n * 1.9), quantSection(R).slice(0, n), x);
    if (x === 'DILR') return one('Set selection drill', 40, R.sample(Object.keys(DILR), Math.round(n / 5)).flatMap((t) => dilrSet(R, t)), x);
    return one('Timed reading set', 20, R.sample(RC.slice(MOCK_RC), Math.round(n / 4)).flatMap((p) => rcSet(R, p)), x);
  }
  const t = TOPIC[x], items = topicQuestions(x, +y || 10, seed, own, kind === 'drill'), per = { QA: 2, DILR: 2, VARC: 1.8 }[t.sec];
  return one(`${t.name}: ${{ test: 'chapter test', drill: 'CAT-level drill', practice: 'practice' }[kind]}`, kind === 'practice' ? 0 : Math.ceil(items.length * per), items, t.sec);
}

export const clean = (s) => String(s ?? '').trim().replace(/[−–]/g, '-').replace(/[,\s₹]/g, '');
export function isRight(q, ans) {
  if (ans === undefined || ans === null || ans === '') return null;
  if (q.type === 'mc') return +ans === q.a;
  const x = clean(ans), y = clean(q.a);
  return x === y || (x !== '' && !isNaN(x) && !isNaN(y) && Math.abs(+x - +y) < 1e-6);
}
// +3 right, −1 wrong option, no penalty for a wrong typed answer.
export const marks = (q, ans) => { const r = isRight(q, ans); return r === null ? 0 : r ? 3 : q.type === 'mc' ? -1 : 0; };

export function score(test, answers) {
  const secs = test.sections.map((s, i) => {
    const r = { sec: s.sec, total: s.items.length, right: 0, wrong: 0, skipped: 0, score: 0 };
    s.items.forEach((q, j) => { const a = answers[i]?.[j], ok = isRight(q, a); r[ok === null ? 'skipped' : ok ? 'right' : 'wrong']++; r.score += marks(q, a); });
    return r;
  });
  const sum = (k) => secs.reduce((a, s) => a + s[k], 0);
  return { secs, score: sum('score'), right: sum('right'), wrong: sum('wrong'), skipped: sum('skipped'), total: sum('total'), max: sum('total') * 3 };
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
