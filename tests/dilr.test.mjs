import test from 'node:test';
import assert from 'node:assert/strict';
import { DILR, makeSet } from '../public/js/data/dilr.js';
import { rng } from '../public/js/rng.js';
import { TOPICS } from '../public/js/syllabus.js';

test('every DILR topic has a generator', () => {
  for (const t of TOPICS.filter((t) => t.sec === 'DILR' && !t.bank)) assert.ok(DILR[t.id]?.length, t.id);
});
for (const [topic, gens] of Object.entries(DILR)) gens.forEach((_, i) => {
  test(`${topic} ${i + 1}: sets settle and are well-formed`, () => {
    for (let s = 0; s < (topic === 'lr-games' ? 6 : 15); s++) {
      const g = makeSet(rng(`${topic}/${i}/${s}`), topic, i);
      assert.equal(g.qs.length, 5);
      for (const q of g.qs) {
        const where = `${topic} seed ${s}: ${q.q} => ${q.a}`;
        assert.doesNotMatch(q.q + q.sol + q.a + g.html, /NaN|undefined|Infinity/, where);
        if (!q.w) assert.ok(Number.isInteger(q.a), where);
        else { const f = q.f || String; assert.ok(new Set(q.w.map(f).filter((x) => x !== f(q.a))).size >= 2, where + ' ' + q.w.map(f)); }
      }
    }
  });
});
