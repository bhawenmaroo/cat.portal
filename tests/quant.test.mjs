import test from 'node:test';
import assert from 'node:assert/strict';
import { QUANT } from '../public/js/data/quant.js';
import { rng, num } from '../public/js/rng.js';
import { TOPICS } from '../public/js/syllabus.js';

test('every quant topic has generators at more than one level', () => {
  for (const t of TOPICS.filter((t) => t.sec === 'QA')) {
    assert.ok(QUANT[t.id]?.length >= 3, t.id);
    assert.ok(new Set(QUANT[t.id].map((g) => g[0])).size >= 2, t.id);
  }
});
for (const [topic, gens] of Object.entries(QUANT)) gens.forEach(([lvl, make], i) => {
  test(`${topic} #${i + 1} stays well-formed over 150 seeds`, () => {
    for (let s = 0; s < 150; s++) {
      const g = make(rng(`${topic}${i}${s}`)), where = `seed ${s}: ${g.q} => ${g.a}`;
      assert.ok(g.q && g.sol, where);
      assert.doesNotMatch(g.q + g.sol + g.a, /NaN|undefined|Infinity|null|\+ -|− -/, where + g.sol);
      if (!g.w) assert.ok(Number.isInteger(g.a), 'typed answers are whole numbers: ' + where);
      else {
        const f = g.f || String, right = f(g.a);
        assert.ok(new Set(g.w.map(f).filter((x) => x !== right && !/NaN|undefined/.test(x))).size >= 2, 'needs distractors: ' + where + JSON.stringify(g.w));
      }
    }
  });
});
