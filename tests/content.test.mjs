import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS } from '../public/js/syllabus.js';
import { NOTES } from '../public/js/data/notes.js';
import { RC, buildTest, topicQuestions, score, isRight, percentile, FRESH_MOCKS } from '../public/js/engine.js';
import { JUMBLES, ODD, SUMMARIES, PLACES } from '../public/js/data/va.js';
import { RC3 } from '../public/js/data/rc3.js';
import { RC4 } from '../public/js/data/rc4.js';
import * as VA1 from '../public/js/data/va.js';
import * as VA2 from '../public/js/data/va2.js';
import { MODULES } from '../public/js/engine.js';
import { PAPERS } from '../public/js/data/papers.js';

const check = (q, where) => {
  assert.ok(q.q && q.sol && q.topic && q.sec, where);
  if (q.type === 'mc') { assert.equal(q.o.length, 4, where + q.q + q.o); assert.equal(new Set(q.o).size, 4, where + q.o); assert.ok(q.a >= 0 && q.a < 4, where); }
  else assert.match(q.a, /^-?\d+$/, where + q.q);
};
test('every topic has notes', () => { for (const t of TOPICS) { const n = NOTES[t.id]; assert.ok(n && n.k.length >= 2 && n.f.length && n.t.length && n.e.length === 2 && n.e[1], t.id); } });
test('reading and verbal banks are complete', () => {
  assert.equal(RC.length, 32); assert.equal(new Set([...RC, ...RC3].map((p) => p.id)).size, 40);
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
  for (const n of [1, 2, 3, 4, 5, 6, 7, 17, 60, 128, 200]) {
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
  for (let s = 0; s < 20; s++) for (const q of [...['rc-main', 'va-jumble', 'va-odd', 'va-summary', 'va-place'].flatMap((t) => topicQuestions(t, 8, 'p' + s)), ...buildTest('sectional:VARC', [], 's' + s).sections[0].items, ...buildTest('sectional:VARC:' + (s + 1)).sections[0].items, ...buildTest('mini:' + (s + 1)).sections[0].items, ...buildTest('module:verbal:' + (1 + (s % 10))).sections[0].items, ...buildTest(`daily:2027-02-${10 + s}`).sections[0].items, ...buildTest('mix:VARC:8', [], 's' + s).sections[0].items]) assert.ok(!seen.has(q.gid || q.sol), q.gid || q.sol);
});
test('marking: +3, −1 for options only, 0 for skipped', () => {
  const items = [{ type: 'mc', a: 1 }, { type: 'mc', a: 1 }, { type: 'tita', a: '12' }, { type: 'tita', a: '-7' }, { type: 'mc', a: 0 }], r = score({ sections: [{ sec: 'QA', items }] }, [{ 0: 1, 1: 0, 2: '13', 3: '−7', 4: undefined }]);
  assert.deepEqual([r.score, r.right, r.wrong, r.skipped, r.max], [5, 2, 2, 1, 15]);
  assert.equal(isRight({ type: 'tita', a: '110000' }, '1,10,000'), true); assert.equal(isRight({ type: 'tita', a: '1234' }, ''), null); assert.equal(isRight({ type: 'mc', a: 0 }, 0), true);
});
test('percentile curve only goes up', () => { for (const s of ['ALL', 'VARC', 'DILR', 'QA']) for (let m = -20, p = -1; m < 210; m++) { const x = percentile(m, s); assert.ok(x >= p && x < 100); p = x; } });

test('every year from 2007 to 2026 has a full paper in its own format', () => {
  assert.deepEqual(PAPERS.map((p) => p.year), Array.from({ length: 20 }, (_, i) => 2007 + i));
  const passages = [];
  for (const p of PAPERS) {
    const T = buildTest(`paper:${p.year}`), want = p.sections.map((s) => s.parts.reduce((a, x) => a + x[1], 0));
    assert.deepEqual(T.sections.map((s) => s.items.length), want, String(p.year));
    assert.equal(p.sections[0].minutes ? p.sections.reduce((a, s) => a + s.minutes, 0) : T.minutes, p.minutes, String(p.year));
    const items = T.sections.flatMap((s) => s.items); items.forEach((q) => check(q, p.year + ' '));
    assert.equal(new Set(items.map((q) => (q.gid || '') + q.q)).size, items.length, 'repeat in ' + p.year);
    if (p.year < 2015) assert.ok(items.every((q) => q.type === 'mc'), 'typed answer in ' + p.year);
    else assert.ok(items.some((q) => q.type === 'tita'));
    assert.deepEqual(buildTest(`paper:${p.year}`).sections, T.sections);
    passages.push(new Set(items.filter((q) => q.prose).map((q) => q.gid)));
  }
  for (let i = 1; i < passages.length; i++) for (const g of passages[i]) assert.ok(!passages[i - 1].has(g), 'neighbours share ' + g);
});
test('new passages are complete and older marking is applied', () => {
  assert.equal(RC3.length, 8); let longest = 0;
  for (const p of RC3) { assert.equal(p.qs.length, 4); for (const q of p.qs) { assert.equal(new Set(q[2]).size, 4); if (q[2][0].length > Math.max(...q[2].slice(1).map((x) => x.length))) longest++; } }
  assert.ok(longest <= 16, 'right option is longest too often: ' + longest);
  const T = buildTest('paper:2007'), all = (f) => T.sections.map((s) => Object.fromEntries(s.items.map((q, i) => [i, f(q)])));
  assert.equal(score(T, all((q) => q.a)).score, 300); assert.equal(score(T, all((q) => (q.a + 1) % 4)).score, -75);
});
test('mocks hold typed answers to the number CAT uses', () => {
  for (let n = 1; n <= 12; n++) { const [, d, q] = buildTest(`mock:${n}`).sections.map((s) => s.items.filter((x) => x.type === 'tita').length); assert.ok(d <= 11 && q <= 8); }
});

test('the added passages and verbal items are complete and do not give the answer away by length', () => {
  const longest = (list) => list.filter((o) => o[0].length > Math.max(...o.slice(1).map((x) => x.length))).length;
  const rc = RC4.flatMap((p) => p.qs.map((q) => q[2])), va = [...VA2.SUMMARIES2, ...VA2.ENDINGS].map((s) => s[1]);
  for (const o of [...rc, ...va]) assert.equal(new Set(o).size, 4);
  assert.ok(longest(rc) <= 12 && longest(va) <= 7, longest(rc) + ' ' + longest(va));
  for (const j of VA2.JUMBLES2) assert.equal(j[0].length, 4); for (const o of VA2.ODD2) assert.equal(o[0].length, 4);
  for (const p of VA2.PLACES2) assert.ok(p[2] >= 1 && p[2] <= 4 && p[0].length === 4);
});
test('every kind of short exam has the size it advertises, no repeats, and is the same each time', () => {
  const look = (spec, want) => {
    const T = buildTest(spec), items = T.sections.flatMap((s) => s.items);
    assert.deepEqual(T.sections.map((s) => s.items.length), want, spec); items.forEach((q) => check(q, spec + ' '));
    assert.equal(new Set(items.map((q) => (q.gid || '') + q.q)).size, items.length, 'repeat in ' + spec);
    assert.deepEqual(buildTest(spec).sections, T.sections, spec); return T;
  };
  for (const n of [1, 2, 25, 50]) look('mini:' + n, [12, 10, 11]);
  for (const [k, m] of Object.entries(MODULES)) for (const n of [1, 2, m[4]]) assert.equal(look(`module:${k}:${n}`, [m[2]]).sections[0].minutes, m[3]);
  for (const s of ['DILR', 'QA']) for (const n of [1, 50, 100]) look(`sectional:${s}:${n}`, [22]);
  for (const n of [1, 20]) look('sectional:VARC:' + n, [24]);
  for (const d of ['2026-12-23', '2027-01-22', '2027-11-10']) { const T = look('daily:' + d, [4, 4, 4]); assert.ok(T.free && T.minutes === 25); }
  assert.notDeepEqual(buildTest('module:algebra:1').sections, buildTest('module:algebra:2').sections);
});

test('explanations point to an option by the letter it has on screen', () => {
  const text = [...RC, ...RC3].flatMap((p) => p.qs.map((q) => q[3])).concat([...VA1.SUMMARIES, ...VA2.SUMMARIES2, ...VA2.ENDINGS].map((s) => s[2]));
  for (const s of text) assert.doesNotMatch(s, /\b(first|second|third|fourth|last) option\b|\boption [A-D]\b/i, s);
  const [, o, why] = VA2.ENDINGS[4]; assert.match(why, /\{2\}/); let seen = 0;
  for (let i = 0; i < 40; i++) for (const q of topicQuestions('va-place', 8, 'letters' + i)) { assert.doesNotMatch(q.sol, /\{\d\}/); if (q.o?.includes(o[1])) { seen++; assert.ok(q.sol.includes('Option ' + 'ABCD'[q.o.indexOf(o[1])]), q.sol); } }
  assert.ok(seen > 5);
});

test('truth-teller puzzles have exactly the one answer they give', () => {
  for (let s = 0; s < 40; s++) for (const q of topicQuestions('rs-binary', 5, 'truth' + s)) {
    const said = [...q.q.matchAll(/(\w+) says: “(.+?)\.”/g)].map((m) => [m[1], m[2].toLowerCase()]), names = said.map((x) => x[0]);
    assert.equal(said.length, 3);
    const fits = [...Array(8).keys()].map((m) => [0, 1, 2].map((i) => !(m & (1 << i)))).filter((t) => said.every(([, text], i) => {
      const [a, b] = names.map((n, k) => [text.indexOf(n.toLowerCase()), k]).filter(([p]) => p >= 0).sort((x, y) => x[0] - y[0]).map(([, k]) => k);
      const holds = text.includes('same type') ? t[a] === t[b] : text.includes('exactly one') ? t[a] !== t[b] : text.includes('is a liar') ? !t[a] : t[a];
      return holds === t[i];
    }));
    assert.equal(fits.length, 1, q.q);
    const liars = names.filter((_, i) => !fits[0][i]);
    assert.equal(q.o[q.a], !liars.length ? 'Nobody' : liars.length === 3 ? 'All three' : liars.join(' and '), q.q);
  }
});
