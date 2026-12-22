import test from 'node:test';
import assert from 'node:assert/strict';
import { RC5 } from '../public/js/data/rc5.js';
import { JUMBLES3, ODD3, SUMMARIES3, PLACES3 } from '../public/js/data/va3.js';
import { DILR3 } from '../public/js/data/dilr3.js';
import { QUANT3 } from '../public/js/data/quant3.js';
import { TOPIC } from '../public/js/syllabus.js';
import { RC, buildTest } from '../public/js/engine.js';
import { RC3 } from '../public/js/data/rc3.js';
import { rng } from '../public/js/rng.js';

const plain = (s) => s.replace(/<sup>/g, '^').replace(/<[^>]+>/g, '');
const longest = (list) => list.filter((o) => o[0].length > Math.max(...o.slice(1).map((x) => x.length))).length;

test('new passages and verbal items are complete', () => {
  assert.equal(new Set([...RC, ...RC3, ...RC5].map((p) => p.id)).size, RC.length + RC3.length + RC5.length);
  const o = [...RC5.flatMap((p) => p.qs.map((q) => q[2])), ...SUMMARIES3.map((s) => s[1])];
  for (const p of RC5) { assert.equal(p.qs.length, 4); assert.ok(p.text.split(/\s+/).length > 230, p.id); for (const [t, , , why] of p.qs) { assert.ok(TOPIC[t], t); assert.ok(why.length > 40); } }
  for (const x of o) { assert.equal(x.length, 4); assert.equal(new Set(x).size, 4); }
  assert.ok(longest(o) <= o.length / 2, `${longest(o)} of ${o.length}`);
  for (const p of RC5) for (const m of [...p.qs.map((q) => q[1] + q[3]).join(' ').matchAll(/“([^”…]{12,})”/g)]) { const x = m[1].replace(/[.:,]$/, ''); if (!/Literally|Edge of|You may fall/.test(x)) assert.ok(p.text.includes(x), `${p.id} misquotes: ${x}`); }
  for (const j of JUMBLES3) assert.equal(j[0].length, 4); for (const x of ODD3) assert.ok(x[0].length === 4 && x.length === 3); for (const p of PLACES3) assert.ok(p[0].length === 4 && p[2] >= 1 && p[2] <= 4);
});
test('new quant answers agree with a separate count', () => {
  const each = (t, i, f) => { for (let s = 0; s < 40; s++) { const g = QUANT3[t][i][1](rng(`check${t}${i}${s}`)); f(g, plain(g.q)); } };
  each('factors', 0, (g, q) => { const N = +/= (\d+)\?/.exec(q)[1]; let c = 0; for (let x = 1; x <= N; x++) for (let y = 1; y < x; y++) if (x * x - y * y === N) c++; assert.equal(g.a, c, q); });
  each('sets', 0, (g, q) => { const n = +/with (\d) members/.exec(q)[1], F = 2 ** n; let c = 0; for (let a = 0; a < F; a++) for (let b = 0; b < F; b++) if (/∪/.test(q) ? (a | b) === F - 1 : /no member/.test(q) ? !(a & b) : (a & b) === a && (!/≠/.test(q) || a !== b)) c++; assert.equal(g.a, c, q); });
  each('mixture', 0, (g, q) => { const [a, b, x] = q.match(/\d+/g).map(Number), share = x / (b + x); assert.ok(Math.abs(a - x + x * share - g.a) < 1e-9, q); });
  each('maxima', 0, (g, q) => { const m = /x \+ y = (\d).*of (\d+)\/x \+ (\d+)\/y/.exec(q).slice(1).map(Number); let lo = 1e9; for (let i = 1; i < 20000; i++) { const x = (m[0] * i) / 20000; lo = Math.min(lo, m[1] / x + m[2] / (m[0] - x)); } assert.ok(Math.abs(lo - g.a) < 0.001, q + lo); });
  each('tsd', 0, (g, q) => { const [p, r] = q.match(/\d+/g).map(Number), D = g.a, va = p, vb = D - p; let t = 0, a = 0, b = 0, hits = []; const at = (v, t) => { const d = (v * t) % (2 * D); return d <= D ? d : 2 * D - d; }; let last = -D; for (t = 0.0005; hits.length < 2 && t < 8; t += 0.001) { a = at(va, t); b = D - at(vb, t); if (Math.sign(a - b) !== Math.sign(last)) hits.push(a); last = a - b; } assert.ok(Math.abs(hits[0] - p) < 1 && Math.abs(D - hits[1] - r) < 1, q + hits); });
  each('functions', 0, (g, q) => { const n = +/… ?, (\d)|(\d)\}/.exec(q)[2]; let c = 0; const f = []; const go = (i) => { if (i === n) { if (f.every((x, k) => f[x] === k)) c++; return; } for (let v = 0; v < n; v++) { f[i] = v; go(i + 1); } }; if (n < 6) { go(0); assert.equal(g.a, c, q); } });
});
test('new sets settle quickly every time', () => {
  for (const [t, [g]] of Object.entries(DILR3)) for (let s = 0; s < 120; s++) { const R = rng(`settle${t}${s}`); let n = 1; while (!g(R)) assert.ok(++n < 150, `${t} is slow to settle`); }
});
test('the new kinds of set turn up in mocks', () => {
  const seen = new Set(); for (let n = 1; n <= 40; n++) for (const q of buildTest('mock:' + n).sections[1].items) seen.add(q.title);
  for (const t of ['Eight delivery riders', 'Three warehouses, three shops', 'Scores without the answer sheets', 'The last pebble', 'One-way streets', 'Three clubs', 'Four borrowers']) assert.ok(seen.has(t), t);
});
