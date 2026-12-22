import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPIC, TOPICS } from '../public/js/syllabus.js';
import { buildTest, score } from '../public/js/engine.js';
import { OMETS, SKILLS, FOUNDATION, ADVANCED, LIVE, OMET_TOPICS } from '../public/js/data/omet.js';

const key = (q) => (q.gid || '') + q.q + [...(q.o || [])].sort();
function check(spec, sizes) {
  const T = buildTest(spec), items = T.sections.flatMap((s) => s.items);
  assert.deepEqual(T.sections.map((s) => s.items.length), sizes, spec);
  assert.equal(new Set(items.map(key)).size, items.length, 'repeat in ' + spec);
  for (const q of items) {
    assert.ok(q.q && q.sol && TOPIC[q.topic], spec); assert.doesNotMatch(q.q + q.sol + (q.o || ""), /undefined|NaN|\{\d\}/, spec);
    if (q.type === 'mc') { assert.equal(q.o.length, 4, spec); assert.equal(new Set(q.o).size, 4, spec + q.o); assert.ok(q.a >= 0 && q.a < 4, spec); } else assert.match(q.a, /^-?\d+$/, spec);
  }
  return T;
}
const sizes = (p) => p.sections.map((s) => s.parts.reduce((a, x) => a + x[1], 0));

test('every mock for another exam matches its format', () => {
  for (const [k, p] of Object.entries(OMETS)) for (let n = 1; n <= p.papers + (p.extra || 0); n++) {
    const T = check(`omet:${k}:${n}`, sizes(p));
    assert.ok(T.sections.every((s) => s.items.every((q) => q.type === 'mc')), k + ' has a typed answer');
    assert.equal(T.free ? T.minutes : T.sections.reduce((a, s) => a + s.minutes, 0), p.minutes, k);
  }
});
test('formats have the reported number of questions', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(OMETS).map(([k, p]) => [k, sizes(p).reduce((a, b) => a + b)])), { snap: 60, xat: 75, nmat: 108, cmat: 100, cet: 150, mat: 150 });
});
test('every skill, advanced and scheduled paper is complete', () => {
  for (const [k, p] of Object.entries(SKILLS)) for (let n = 1; n <= p.papers; n++) check(`skill:${k}:${n}`, sizes(p));
  for (const [k, m] of Object.entries(ADVANCED)) for (let n = 1; n <= m[2]; n++) check(`adv:${k}:${n}`, [m[3]]);
  for (const m of LIVE) check(`live:${m.n}`, [24, 22, 22]);
});
test('the general awareness, ethics, decision and critical series repeat nothing', () => {
  for (const k of ['ga', 'ethics', 'decisions', 'critical', 'startup']) { const all = Array.from({ length: SKILLS[k].papers }, (_, i) => buildTest(`skill:${k}:${i + 1}`).sections[0].items.map((q) => q.q)).flat(); assert.equal(new Set(all).size, all.length, k); }
});
test('scheduled mocks fall on Sundays, in order, and end before the last week of the plan', () => {
  LIVE.forEach((m, i) => { assert.equal(new Date(m.from + 'T00:00:00Z').getUTCDay(), 0); if (i) assert.ok(m.from > LIVE[i - 1].to); }); assert.ok(LIVE.at(-1).to < '2027-11-10');
});
test('a paper is the same each time, and practice works in every extra topic', () => {
  for (const s of ['omet:snap:2', 'omet:cet:3', 'skill:figures:4', 'adv:QA:1', 'live:5']) assert.deepEqual(buildTest(s).sections, buildTest(s).sections, s);
  for (const t of OMET_TOPICS) assert.ok(buildTest(`practice:${t.id}:12`, [], 'x').sections[0].items.length >= 10, t.id);
});
test('marking follows each exam', () => {
  const all = (T, f) => T.sections.map((s) => Object.fromEntries(s.items.map((q, i) => [i, f(q)]))), right = (q) => q.a, wrong = (q) => (q.a + 1) % 4;
  for (const [k, r, w] of [['snap', 60, -15], ['xat', 75, -18.75], ['nmat', 324, 0], ['cmat', 400, -100], ['cet', 150, 0], ['mat', 150, -37.5]]) { const T = buildTest(`omet:${k}:1`); assert.equal(score(T, all(T, right)).score, r, k); assert.ok(score(T, all(T, wrong)).score === w, k); }
  const X = buildTest('omet:xat:1'), blank = score(X, [{}, {}, {}]); assert.equal(blank.penalty, 6.3); assert.equal(blank.score, -6.3);
});
