import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../public/js/rng.js';
import { REASON } from '../public/js/data/reason.js';
import { GK, IE } from '../public/js/data/gk.js';
import { WORDS, GRAMMAR, CRIT, ETHICS, CASES } from '../public/js/data/omet-verbal.js';

const N = 250, each = (k, i, f) => { for (let s = 0; s < N; s++) f(REASON[k][i](rng(`${k}${i}${s}`))); };
test('every reasoning pattern gives four different options and an explanation', () => {
  for (const [k, G] of Object.entries(REASON)) G.forEach((_, i) => each(k, i, (x) => { const o = [x.a, ...x.w].map(String); assert.equal(new Set(o).size, 4, `${k} ${i} ${o}`); assert.doesNotMatch(x.q + x.sol + o, /undefined|NaN|null/, k + i); assert.ok(x.sol.length > 20); }));
});
// The answers below are worked out again from the words of the question, not from the generator.
test('directions agree with a walk on a map', () => {
  const V = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] }, order = Object.keys(V);
  each('or-direction', 0, (x) => {
    const [, a, d0, t1, b, t2, c] = /walks (\d+) m (\w+), turns (\w+) and walks (\d+) m, then turns (\w+) again and walks (\d+) m/.exec(x.q); let d = order.indexOf(d0), p = [0, 0];
    const go = (n) => { p = p.map((v, i) => v + V[order[d]][i] * n); }, turn = (t) => { d = (d + (t === 'right' ? 1 : 3)) % 4; };
    go(+a); turn(t1); go(+b); turn(t2); go(+c);
    const want = /How far/.test(x.q) ? `${Math.hypot(...p)} m` : `${p[1] > 0 ? 'North' : 'South'}-${p[0] > 0 ? 'east' : 'west'}`; assert.equal(x.a, want, x.q);
  });
});
test('data sufficiency agrees with a search of all two-digit numbers', () => {
  const read = (s) => { const n = (r) => +r.exec(s)[1], dig = (v) => [Math.floor(v / 10), v % 10];
    if (/at most/.test(s)) { const [, a, b, r, m] = /greater than (\d+) and at most (\d+), and leaves a remainder of (\d+) when divided by (\d+)/.exec(s).map(Number); return (v) => v > a && v <= b && v % m === r; }
    if (/multiple/.test(s)) { const k = n(/of (\d+)/); return (v) => v % k === 0; } if (/sum/.test(s)) { const k = n(/is (\d+)/); return (v) => dig(v)[0] + dig(v)[1] === k; } if (/product/.test(s)) { const k = n(/is (\d+)/); return (v) => dig(v)[0] * dig(v)[1] === k; }
    if (/square/.test(s)) return (v) => [16, 25, 36, 49, 64, 81].includes(v); if (/cube/.test(s)) return (v) => [27, 64].includes(v); if (/tens digit/.test(s)) { const k = n(/is (\d+) more/); return (v) => dig(v)[0] - dig(v)[1] === k; }
    if (/remainder/.test(s)) { const [, r, m] = /of (\d+) when divided by (\d+)/.exec(s).map(Number); return (v) => v % m === r; } const k = n(/greater than (\d+)/); return (v) => v > k; };
  const all = Array.from({ length: 90 }, (_, i) => i + 10);
  each('or-enough', 0, (x) => { const [, A, B] = /<b>I\.<\/b> (.*?)<br><b>II\.<\/b> (.*?)<br>/.exec(x.q), a = all.filter(read(A)), b = all.filter(read(B)), c = a.filter((v) => b.includes(v)); assert.ok(c.length, x.q);
    const want = a.length === 1 && b.length === 1 ? /^Either/ : a.length === 1 || b.length === 1 ? /^One/ : c.length === 1 ? /^Both/ : /^Even/; assert.match(x.a, want, x.q); });
});
test('conclusions agree with random groups of people', () => {
  const holds = (s, G) => { const [, k, a, neg, b] = /^(All|No|Some) (\w+) are (not )?(\w+)$/.exec(s), A = G[a], B = G[b]; return k === 'All' ? A.every((v) => B.includes(v)) : k === 'No' ? !A.some((v) => B.includes(v)) : neg ? A.some((v) => !B.includes(v)) : A.some((v) => B.includes(v)); };
  each('or-syllogism', 0, (x) => {
    const S = /Statements:<\/b> (.*?)\.<br>/.exec(x.q)[1].split('. '), [, c1, c2] = /I\. (.*?)\. II\. (.*?)\.<br>/.exec(x.q), names = [...new Set((S.join(' ') + ' ' + c1 + ' ' + c2).match(/\w+/g).filter((w) => !['All', 'No', 'Some', 'are', 'not'].includes(w)))], R = rng(x.q); let ok1 = true, ok2 = true, seen = 0;
    // Seven kinds of person, one for each overlap; a world is any mix of them.
    for (let m = 1; m < 128; m++) { const P = [1, 2, 3, 4, 5, 6, 7].filter((_, i) => m & (1 << i)), G = Object.fromEntries(names.map((n, i) => [n, P.filter((v) => v & (1 << i))])); if (Object.values(G).some((g) => !g.length) || !S.every((s) => holds(s, G))) continue; seen++; ok1 &&= holds(c1, G); ok2 &&= holds(c2, G); }
    assert.ok(seen, x.q); assert.equal(x.a, ok1 && ok2 ? 'Both follow' : ok1 ? 'Only conclusion I follows' : ok2 ? 'Only conclusion II follows' : 'Neither follows', x.q);
  });
});
test('ranks and days agree with counting', () => {
  each('or-order', 0, (x) => { const m = /class of (\d+), \w+ is (\d+)/.exec(x.q); if (m) assert.equal(parseInt(x.a), +m[1] - +m[2] + 1); else { const [, a, b] = /is (\d+)\w+ from the left and (\d+)/.exec(x.q); assert.equal(x.a, +a + +b - 1); } });
  each('or-calendar', 2, (x) => { const [, d1, d2, y] = /^(\d+ \w+) \d{4} is a .* is (\d+ \w+) (\d{4})/.exec(x.q); assert.ok(d1); assert.equal(x.a, new Date(`${d2} ${y} UTC`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }), x.q); });
});
test('fixed questions are complete, and length does not give the answer away', () => {
  const sets = { gk: GK.map((g) => [g[2], g[3], g[4]]), start: IE.map((g) => [g[1], g[2], g[3]]), grammar: GRAMMAR.map((g) => [g[1], g[2], g[3]]), critical: CRIT.map((g) => [g[2], g[3], g[4]]), ethics: ETHICS.map((g) => [g[1], g[2], g[3]]), cases: CASES.flatMap((c) => c[2].map((g) => [g[1], g[2], g[3]])) };
  for (const [k, list] of Object.entries(sets)) { let longest = 0; for (const [a, w, why] of list) { assert.equal(new Set([a, ...w]).size, 4, k + a); assert.ok(why.length > 8, k + a); if (a.length > Math.max(...w.map((x) => x.length))) longest++; } assert.ok(longest / list.length <= 0.42, `${k}: right answer longest in ${longest} of ${list.length}`); }
  assert.equal(new Set(GK.map((g) => g[1])).size, 125); assert.equal(WORDS.length, 125); assert.equal(CASES.length, 15);
});
