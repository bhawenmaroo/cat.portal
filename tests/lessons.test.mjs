import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, TASKS, ALL, TASK, TOPIC } from '../public/js/syllabus.js';
import { buildTest, SUB_EACH, subShare } from '../public/js/engine.js';
import { LESSONS_QA } from '../public/js/data/lessons-qa.js';
import { LESSONS_DILR } from '../public/js/data/lessons-lr.js';
import { LESSONS_VARC } from '../public/js/data/lessons-va.js';
import { LESSONS_MORE } from '../public/js/data/lessons-more.js';
import { READS, GENRES } from '../public/js/data/reads.js';
import { GUIDE } from '../public/js/data/guide.js';
import { CLOZE } from '../public/js/data/cloze.js';
import { SUBS } from '../public/js/data/subs.js';
import { QUANT } from '../public/js/data/quant.js';
import { DILR } from '../public/js/data/dilr.js';
import { guideFor, quickSpec, practiceSpec } from '../public/js/guide.js';

const LESSONS = { ...LESSONS_VARC, ...LESSONS_DILR, ...LESSONS_QA, ...LESSONS_MORE };
test('every concept in the syllabus has a complete lesson', () => {
  for (const t of TOPICS) {
    assert.equal(LESSONS[t.id]?.length, t.subs.length, t.id);
    LESSONS[t.id].forEach((l, i) => { const at = `${t.id} ${i}`; assert.equal(l.length, 7, at); assert.ok(l[1].length >= 3, at); for (const x of [l[0], ...l[1], ...l.slice(2)]) assert.ok(typeof x === 'string' && x.length > 1, at); });
  }
  assert.deepEqual(Object.keys(LESSONS).sort(), TOPICS.map((t) => t.id).sort());
});
test('every Quant and DILR concept has its own practice, and no pattern is left out', () => {
  for (const [bank, sec] of [[QUANT, 'QA'], [DILR, 'DILR']]) for (const t of TOPICS.filter((x) => x.sec === sec && !x.bank)) {
    assert.equal(SUBS[t.id]?.length, t.subs.length, t.id); SUBS[t.id].forEach((s, i) => assert.ok(s.length && s.every((k) => bank[t.id][k]), `${t.id} ${i}`));
    assert.equal(new Set(SUBS[t.id].flat()).size, bank[t.id].length, t.id + ' has a pattern with no concept');
  }
});
test('concept practice has the size and share it promises', () => {
  for (const t of TOPICS) t.subs.forEach((s, i) => { for (const spec of [quickSpec(t, i), practiceSpec(t, i)]) {
    const T = buildTest(spec, [], 'x'), n = +spec.split(':')[2], items = T.sections[0].items; assert.ok(items.length >= n, spec + ' ' + items.length);
    if (t.bank) assert.equal(items.length, n, spec); else if (t.sec !== 'VARC') { assert.equal(items.length, n, spec); assert.equal(T.title || T.sections[0].name, s); }
    if (t.sec === 'QA') assert.ok(subShare(t.id, i, n) <= SUBS[t.id][i].length * SUB_EACH && subShare(t.id, i, n) >= Math.min(4, n));
  } });
});
test('every task says what to do in two or three short steps', () => {
  for (const t of ALL) {
    const g = guideFor(t); assert.ok(g?.steps.length >= 2 && g.steps.length <= 3 && g.done && g.button, t.id); assert.ok(t.title.length <= 100, t.title);
    for (const s of g.steps) assert.ok(s.replace(/<[^>]+>/g, '').length <= 100, s);
    for (const [, id, i] of JSON.stringify(g).matchAll(/#\/topic\/([a-z-]+)(?:\/(\d+))?/g)) assert.ok(TOPIC[id] && (i === undefined || LESSONS[id][+i]), t.id);
    if (t.kind === 'learn') { const [, , id, i] = t.go.split('/'); assert.equal(t.title, 'Read the lesson: ' + TOPIC[id].subs[+i]); }
  }
});
test('no task sends anyone outside the portal', () => { for (const t of ALL) { assert.doesNotMatch(t.go, /https?:/); assert.doesNotMatch(JSON.stringify(guideFor(t)), /https?:/); } });
test('every reading task has an essay in the subject it names', () => {
  assert.equal(READS.length % GENRES.length, 0); assert.equal(new Set(READS.map((r) => r[0])).size, READS.length);
  for (const [title, paras, point, jobs] of READS) { assert.equal(paras.length, jobs.length, title); assert.ok(point.length > 40); const w = paras.join(' ').split(/\s+/).length; assert.ok(w > 200 && w < 450, title + ' ' + w); }
  for (let n = 1; n <= 150; n++) assert.ok(TASK['read.' + n].title.includes(READS[(n - 1) % READS.length][0]));
});
test('paragraphs with blanks have four blanks, four different words for each, and one right answer', () => {
  for (const [text, words, why] of CLOZE) { for (const k of [1, 2, 3, 4]) assert.equal(text.split(`(${k})`).length, 2, text); assert.equal(words.length, 4); for (const w of words) assert.equal(new Set(w).size, 4, w.join()); assert.ok(why); }
  for (let s = 0; s < 20; s++) for (const q of buildTest('practice:va-cloze:8', [], 's' + s).sections[0].items) assert.match(q.a, /^[1-4]{4}$/);
});
test('CAT mocks have the verbal mix of 2026', () => {
  for (const n of [1, 2, 9, 40]) { const c = {}; for (const q of buildTest('mock:' + n).sections[0].items) if (q.topic.startsWith('va-')) c[q.topic] = (c[q.topic] || 0) + 1; assert.deepEqual(c, { 'va-summary': 2, 'va-jumble': 3, 'va-cloze': 3 }); }
});
test('the guide has answers with safe links', () => { for (const [, , , entries] of GUIDE) for (const [q, a] of entries) { assert.ok(q && a.length > 40, q); for (const [, h] of a.matchAll(/href="([^"]+)"/g)) assert.match(h, /^(#\/|https:\/\/iimcat\.ac\.in)/); } });

// The worked examples were solved by hand. These are the ones a computer can count again on its own.
test('worked examples in Quant agree with a direct count', () => {
  const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), ans = (t, i, k = 1) => LESSONS_QA[t][i][k === 1 ? 3 : 5], has = (t, i, k, v) => assert.ok(ans(t, i, k).replace(/,/g, '').includes(String(v)), `${t} ${i} ${k}: wanted ${v} in ${ans(t, i, k)}`);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), sum = (a) => a.reduce((x, y) => x + y, 0), pw = (b, e, m) => { let r = 1n; for (let i = 0; i < e; i++) r = (r * BigInt(b)) % BigInt(m); return Number(r); }, fact = (n) => (n ? BigInt(n) * fact(n - 1) : 1n), W = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  has('races', 5, 1, new Date(Date.UTC(2027, 2, 1)).toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' }));
  assert.equal(R(1, 60).flatMap((x) => R(1, 60).filter((y) => 3 * x + 5 * y === 60)).length, 3); has('linear', 1, 1, 'Three');
  has('linear', 1, 2, R(1, 60).flatMap((x) => R(1, 60).filter((y) => 6 * (x + y) === x * y)).length);
  has('quadratic', 1, 1, R(-50, 50).filter((k) => k * k < 36).length); has('quadratic', 2, 1, new Set(R(-12, 12).filter((a) => a && 12 % a === 0).map((a) => a + 12 / a)).size);
  assert.equal(R(-99, 99).filter((x) => Math.abs(x - 1) + Math.abs(x + 2) <= 7).length, 8); has('ineq', 1, 2, 'Eight');
  has('ineq', 1, 1, Math.min(...R(0, 10).map((x) => Math.abs(x - 1) + Math.abs(x - 4) + Math.abs(x - 9))));
  has('functions', 3, 1, sum(R(1, 10).map((n) => Math.floor(Math.sqrt(n))))); has('logs', 3, 1, String(2n ** 50n).length); has('logs', 3, 2, String(3n ** 20n).length);
  assert.equal(R(-99, 99).filter((x) => x > 2 && x - 2 < 9).length, 8); has('logs', 2, 2, 'eight');
  assert.equal(R(-50, 50).filter((x) => (x - 3) ** (x - 5) === 1).length, 2); has('surds', 2, 2, 'Two');
  has('progressions', 0, 1, sum(R(10, 99).filter((n) => n % 7 === 0))); assert.equal(R(1, 100).filter((n) => n % 4 === 3 && n >= 3 && n % 5 === 2).length, 5); has('progressions', 2, 1, 'Five');
  has('progressions', 2, 2, R(1, 200).filter((n) => n >= 5 && n % 3 === 2 && n >= 6 && n % 4 === 2).length); has('progressions', 4, 1, sum(R(1, 10).map((n) => n * (n + 1))));
  has('maxima', 0, 1, Math.max(...R(1, 11).map((x) => x * x * (12 - x)))); has('maxima', 1, 1, 50 + R(0, 99).reduce((b, n) => ((50 + n) * (200 - 2 * n) > (50 + b) * (200 - 2 * b) ? n : b), 0)); has('maxima', 1, 2, Math.max(...R(1, 29).map((w) => w * (60 - 2 * w))));
  const div = (n) => R(1, n).filter((d) => n % d === 0); has('factors', 1, 1, div(360).length); has('factors', 1, 2, div(360).filter((d) => d % 2 === 0).length);
  const zeros = (n, b) => { let f = fact(n), k = 0; while (f % BigInt(b) === 0n) { f /= BigInt(b); k++; } return k; }; has('factors', 2, 1, zeros(100, 10)); has('factors', 2, 2, zeros(20, 12));
  has('factors', 3, 1, R(1, 50).flatMap((a) => R(1, a).filter((b) => a * a - b * b === 45)).length); has('factors', 3, 2, div(72).length / 2);
  has('hcf', 1, 1, R(6, 999).find((n) => [6, 8, 9].every((d) => n % d === 5))); has('hcf', 1, 2, R(1, 999).find((n) => n % 4 === 3 && n % 6 === 5 && n % 8 === 7));
  assert.equal(R(1, 29).filter((a) => gcd(a, 60 - a) === 12).length, 2); assert.equal(R(1, 150).flatMap((a) => R(a, 150).filter((b) => gcd(a, b) === 5 && (a * b) / 5 === 150)).length, 4); has('hcf', 2, 2, 'Four');
  has('remainders', 0, 1, pw(7, 83, 10)); has('remainders', 0, 2, (pw(2, 40, 10) + pw(3, 41, 10)) % 10); has('remainders', 1, 1, pw(2, 100, 11)); has('remainders', 1, 2, pw(5, 49, 12));
  has('remainders', 2, 1, R(1, 99).find((n) => n % 5 === 2 && n % 7 === 3)); has('remainders', 2, 2, R(100, 999).find((n) => n % 5 === 2 && n % 7 === 3)); has('remainders', 3, 1, (98 * 99 * 101) % 100); has('remainders', 3, 2, Number(R(1, 50).reduce((a, n) => a + fact(n), 0n) % 12n));
  has('base', 0, 1, parseInt('243', 5)); assert.equal(parseInt('32', 7), 23); has('base', 2, 1, R(1, 150).join('').length); has('base', 1, 1, R(10, 99).filter((n) => n - +[...String(n)].reverse().join('') === 27).length);
  has('triangles', 3, 1, R(1, 99).filter((c) => c > 3 && c < 17).length); assert.equal(R(1, 9).flatMap((a) => R(a, 9).filter((b) => { const c = 9 - a - b; return c >= b && a + b > c; })).length, 3); has('triangles', 3, 2, 'Three');
  has('coord', 2, 2, R(-2, 2).flatMap((x) => R(-2, 2).filter((y) => Math.abs(x) + Math.abs(y) <= 2)).length);
  has('pnc', 0, 1, R(100, 999).filter((n) => { const d = String(n); return /^[1-5]{3}$/.test(d) && new Set(d).size === 3 && n % 2 === 0; }).length); has('pnc', 0, 2, R(1000, 9999).filter((n) => String(n).includes('7')).length);
  has('prob', 0, 1, R(1, 6).flatMap((a) => R(1, 6).filter((b) => a + b === 8)).length + '/36'); has('sets', 2, 1, R(1, 100).filter((n) => n % 2 === 0 || n % 5 === 0).length); has('sets', 2, 2, R(1, 60).filter((n) => n % 2 && n % 3 && n % 5).length);
  has('sets', 3, 1, R(0, 63).filter((m) => m & 1 && !(m & 2)).length); has('sets', 3, 2, R(0, 31).filter((m) => m & 0b10101).length);
  has('numbers', 4, 1, 47 * 47); assert.ok(20 / 27 > 17 / 23); has('mensuration', 4, 1, 22 * 17 - 300); assert.ok(W.length);
});
test('search finds the usual questions', async () => {
  globalThis.document ||= { getElementById: () => null, addEventListener() {}, documentElement: { dataset: {} } }; globalThis.addEventListener ||= () => {}; globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.location ||= { hash: '', hostname: 'localhost' }; globalThis.history ||= {};
  const { search } = await import('../public/js/learn.js');
  const top = (q, want) => { const h = search(q).slice(0, 5); assert.ok(h.some((x) => x.href.startsWith(want)), `${q}: ${h.map((x) => x.href)}`); };
  for (const [q, w] of [['CI', '#/topic/interest'], ['compound interest', '#/topic/interest'], ['permutations', '#/topic/pnc'], ['HCF', '#/topic/hcf'], ['para jumbles', '#/topic/va-jumble'], ['escalator', '#/topic/races/4'], ['liars', '#/topic/lr-truth'], ['eligibility', '#/guide/apply'], ['negative marking', '#/guide/exam'], ['harmonic mean', '#/topic/progressions'], ['clock angle', '#/topic/races'], ['how many mocks should I take', '#/guide/prepare'], ['stars and bars', '#/topic/pnc/3'], ['fee', '#/guide/apply'], ['calculator', '#/guide/exam'], ['percentages', '#/topic/percent'], ['derangement', '#/topic/pnc/4'], ['assumption', '#/topic/rc-inference/4'], ['circle', '#/topic/circles']]) top(q, w);
  assert.deepEqual(search('zzqx'), []); assert.deepEqual(search(''), []);
});
test('worked examples on dates, clocks, letters and liars agree with a direct count', () => {
  const day = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' }), M = LESSONS_MORE, C = M['rs-calendar'];
  assert.equal(day(2027, 1, 1), 'Friday'); assert.ok(C[1][5].startsWith(day(2027, 1, 26))); assert.equal(day(2026, 11, 10), 'Tuesday'); assert.ok(C[2][3].startsWith(day(2027, 11, 10))); assert.ok(C[2][5].startsWith(day(2028, 11, 10)));
  const angle = (h, m) => { const x = Math.abs(30 * h - 5.5 * m); return Math.min(x, 360 - x); }; assert.ok(C[0][3].startsWith(angle(4, 20) + '°')); assert.ok(C[0][5].startsWith(angle(9, 30) + '°'));
  const at = (c) => c.charCodeAt(0) - 64, map = (w, f) => [...w].map((c) => String.fromCharCode(64 + f(at(c)))).join(''), sum = (w) => [...w].reduce((a, c) => a + at(c), 0), K = M['rs-code'];
  assert.equal(map('MAP', (x) => x + 2), 'OCR'); assert.ok(K[0][3].startsWith(map('SUN', (x) => x + 2))); assert.equal(map('CAT', (x) => 27 - x), 'XZG'); assert.ok(K[0][5].startsWith(map('DOG', (x) => 27 - x)));
  assert.equal(sum('DOG'), 26); assert.ok(K[1][3].startsWith(String(sum('CAT')))); assert.equal(2 * sum('AT'), 42); assert.ok(K[1][5].startsWith(String(2 * sum('IN'))));
  const cases = (n, ...says) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => !!(m & (1 << i)))).filter((t) => says.every(([i, f]) => f(t) === t[i]));
  assert.deepEqual(cases(3, [0, (t) => !t[1]], [1, (t) => !t[2]], [2, (t) => !t[0] && !t[1]]), [[false, true, false]]);
  assert.deepEqual(cases(2, [0, (t) => !t[0] || !t[1]]), [[true, false]]);
  assert.equal(cases(2, [0, (t) => !t[1]], [1, (t) => !t[0]]).length, 2);
  assert.deepEqual(cases(3, [0, (t) => t[2]], [2, (t) => !t[1]], [1, (t) => t[0] !== t[2]]), [[true, false, true]]);
  assert.ok(cases(2, [0, (t) => t[0] === t[1]]).every((t) => t[1])); assert.ok(cases(2, [0, (t) => t[0] !== t[1]]).every((t) => !t[1]));
});
