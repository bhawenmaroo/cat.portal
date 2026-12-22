import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS } from '../public/js/syllabus.js';
import { NOTES } from '../public/js/data/notes.js';
import { RC, buildTest, topicQuestions, score, isRight, percentile, FRESH_MOCKS } from '../public/js/engine.js';
import { JUMBLES, ODD, SUMMARIES, PLACES } from '../public/js/data/va.js';

const check = (q, where) => {
  assert.ok(q.q && q.sol && q.topic && q.sec, where);
  if (q.type === 'mc') { assert.equal(q.o.length, 4, where + q.q + q.o); assert.equal(new Set(q.o).size, 4, where + q.o); assert.ok(q.a >= 0 && q.a < 4, where); }
  else assert.match(q.a, /^-?\d+$/, where + q.q);
};
test('every topic has notes', () => { for (const t of TOPICS) { const n = NOTES[t.id]; assert.ok(n && n.k.length >= 2 && n.f.length && n.t.length && n.e.length === 2 && n.e[1], t.id); } });
test('reading and verbal banks are complete', () => {
  assert.equal(RC.length, 24); assert.equal(new Set(RC.map((p) => p.id)).size, 24);
  for (const p of RC) for (const q of p.qs) { assert.equal(new Set(q[2]).size, 4, p.id); assert.ok(q[3]); }
  for (const j of JUMBLES) assert.equal(j[0].length, 4); for (const o of ODD) assert.equal(o[0].length, 4);
  for (const s of SUMMARIES) assert.equal(new Set(s[1]).size, 4); for (const p of PLACES) assert.ok(p[2] >= 1 && p[2] <= 4 && p[0].length === 4);
});
test('every topic can produce a chapter test and a hard drill', () => {
  for (const t of TOPICS) for (const kind of ['practice', 'test', 'drill']) for (const seed of ['a', 'b', 'c']) {
    const T = buildTest(`${kind}:${t.id}:8`, [], t.id + seed);
    assert.ok(T.sections[0].items.length >= 8, t.id + ' ' + T.sections[0].items.length); T.sections[0].items.forEach((q) => check(q, t.id));
  }
});
test('mocks follow the 24-22-22 pattern, 40 minutes a section', () => {
  for (const n of [1, 2, 3, 4, 5, 9, 17]) {
    const m = buildTest(`mock:${n}`);
    assert.deepEqual(m.sections.map((s) => [s.sec, s.items.length, s.minutes]), [['VARC', 24, 40], ['DILR', 22, 40], ['QA', 22, 40]]);
    m.sections.forEach((s) => s.items.forEach((q) => check(q, `mock ${n}`)));
  }
});
test('a mock number always gives the same paper', () => {
  const strip = (m) => JSON.stringify(m.sections); assert.equal(strip(buildTest('mock:3')), strip(buildTest('mock:3')));
});
test('early mocks share no verbal content with each other or with practice', () => {
  const seen = new Set();
  for (let n = 1; n <= FRESH_MOCKS; n++) for (const g of new Set(buildTest(`mock:${n}`).sections[0].items.map((q) => q.gid || q.sol))) { assert.ok(!seen.has(g), g); seen.add(g); }
  for (let s = 0; s < 20; s++) for (const q of [...['rc-main', 'va-jumble', 'va-odd', 'va-summary', 'va-place'].flatMap((t) => topicQuestions(t, 8, 'p' + s)), ...buildTest('sectional:VARC:1', [], 's' + s).sections[0].items, ...buildTest('mix:VARC:8', [], 's' + s).sections[0].items]) assert.ok(!seen.has(q.gid || q.sol), q.gid || q.sol);
});
test('marking: +3, −1 for options only, 0 for skipped', () => {
  const items = [{ type: 'mc', a: 1 }, { type: 'mc', a: 1 }, { type: 'tita', a: '12' }, { type: 'tita', a: '-7' }, { type: 'mc', a: 0 }], r = score({ sections: [{ sec: 'QA', items }] }, [{ 0: 1, 1: 0, 2: '13', 3: '−7', 4: undefined }]);
  assert.deepEqual([r.score, r.right, r.wrong, r.skipped, r.max], [5, 2, 2, 1, 15]);
  assert.equal(isRight({ type: 'tita', a: '110000' }, '1,10,000'), true); assert.equal(isRight({ type: 'tita', a: '1234' }, ''), null); assert.equal(isRight({ type: 'mc', a: 0 }, 0), true);
});
test('percentile curve only goes up', () => { for (const s of ['ALL', 'VARC', 'DILR', 'QA']) for (let m = -20, p = -1; m < 210; m++) { const x = percentile(m, s); assert.ok(x >= p && x < 100); p = x; } });
