import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS } from '../public/js/syllabus.js';
import { buildTest } from '../public/js/engine.js';
import { FOUNDATION } from '../public/js/data/omet.js';
import { OPEN } from '../public/js/data/open.js';

test('every topic has its foundation tests', () => {
  for (const t of TOPICS) for (let n = 1; n <= FOUNDATION[t.sec][0]; n++) {
    const items = buildTest(`base:${t.id}:${n}`).sections[0].items; assert.equal(items.length, FOUNDATION[t.sec][1], t.id);
    for (const q of items) if (q.type === 'mc') { assert.equal(new Set(q.o).size, 4, t.id + q.q + q.o); assert.ok(q.a >= 0, t.id); }
  }
});
test('every open question has at least four different options', () => { for (const q of OPEN) assert.ok(new Set(q[2]).size >= 4, q[1]); });
