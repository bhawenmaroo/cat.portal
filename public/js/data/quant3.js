// Quant generators on counting solutions, ranges and disguised standard ideas. Same format as quant.js.
// Counts are made by trying every case, so the answer does not rest on the method shown.
import { gcd, isInt, num, fr, count } from '../rng.js';

const sup = (n) => `<sup>${n}</sup>`, sub = (n) => `<sub>${n}</sub>`;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const divs = (n) => range(1, n).filter((d) => n % d === 0);
const neg = (x) => String(x).replace('-', '−'), co = (k) => (k === 1 ? '' : k);
const minus = (v, p) => (p === 0 ? v : p > 0 ? `${v} − ${p}` : `${v} + ${-p}`);

export const QUANT3 = {
  linear: [
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(3, 9), b: R.int(4, 11), N: R.int(60, 160) }), (v) => v.a < v.b && gcd(v.a, v.b) === 1 && count(1, 60, (x) => v.N - v.a * x > 0 && (v.N - v.a * x) % v.b === 0) >= 2);
      const xs = range(1, 60).filter((x) => v.N - v.a * x > 0 && (v.N - v.a * x) % v.b === 0);
      return { q: `How many pairs of positive integers (x, y) satisfy ${v.a}x + ${v.b}y = ${v.N}?`, a: xs.length, sol: `Find one solution: x = ${xs[0]}, y = ${(v.N - v.a * xs[0]) / v.b}. Raising x by ${v.b} lowers y by ${v.a}, so x can be ${xs.join(', ')} while y stays positive. That is ${xs.length} pairs.` };
    }],
    [3, (R) => {
      const n = R.pick([4, 6, 8, 9, 10, 12, 14, 15, 18, 20]), a = count(n + 1, n * n + n, (x) => (n * x) % (x - n) === 0);
      return { q: `How many ordered pairs of positive integers (x, y) satisfy 1/x + 1/y = 1/${n}?`, a, sol: `Clear the fractions and add ${n * n} to both sides: (x − ${n})(y − ${n}) = ${n * n}. Both factors must be positive, since two negative ones would have a product below ${n * n}. Each divisor of ${n * n} gives one ordered pair, and there are ${a} divisors.` };
    }],
  ],
  quadratic: [
    [2, (R) => {
      const c = R.pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 60]), d = divs(c), sums = [...new Set(d.map((x) => x + c / x))].sort((a, b) => a - b);
      return { q: `For how many integers m does x${sup(2)} + mx + ${c} = 0 have two integer roots, which may be equal?`, a: 2 * sums.length, sol: `The roots multiply to ${c} and so have the same sign. The positive pairs add up to ${sums.join(', ')}, which is ${sums.length} different sums. The negative pairs give the same sums with the sign changed, so m has ${2 * sums.length} values.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ p: R.int(1, 6), q: R.int(2, 9), k: R.int(5, 9) }), (v) => v.p < v.q && v.q < v.k && (v.k - v.p) * (v.k - v.q) !== v.p * v.q), f = (x) => (x - v.p) * (x - v.q), N = f(v.k), ok = range(-60, 60).filter((x) => f(x) === N);
      const other = v.p + v.q - v.k; if (ok.length !== 2) return QUANT3.quadratic[0][1](R);
      return { q: `If (x − ${v.p})(x − ${v.q}) = ${N}, what is the sum of the squares of the possible values of x?`, a: v.k ** 2 + other ** 2, sol: `Expand: x${sup(2)} − ${v.p + v.q}x ${v.p * v.q - N < 0 ? '−' : '+'} ${Math.abs(v.p * v.q - N)} = 0. One root is ${v.k}, since ${v.k - v.p} × ${v.k - v.q} = ${N}. The roots add up to ${v.p + v.q}, so the other is ${other}. The squares add up to ${v.k ** 2} + ${other ** 2} = ${v.k ** 2 + other ** 2}.` };
    }],
  ],
  ineq: [
    [2, (R) => {
      const a = R.int(-6, 2), c = a + R.int(5, 11), out = R.pick([true, false]), b = out ? c + R.int(2, 5) : R.int(a + 1, c - 1), ok = count(-40, 60, (x) => (x - a) * (x - b) ** 2 * (x - c) <= 0);
      return { q: `How many integers x satisfy (${minus('x', a)})(${minus('x', b)})${sup(2)}(${minus('x', c)}) ≤ 0?`, a: ok, sol: `The squared factor is never negative, so the sign depends on the other two: their product is 0 or less from x = ${neg(a)} to x = ${neg(c)}, which is ${c - a + 1} integers. The squared factor also makes the whole expression 0 at x = ${neg(b)}. ${out ? `That lies outside the range, so it adds one more: ${ok}.` : `That is already in the range, so the count stays ${ok}.`}` };
    }],
    [3, (R) => {
      const p = R.sample(range(-9, 15), 4).sort((x, y) => x - y), [a, b, c, d] = p, m = d - a + (c - b), t = m + 2 * R.int(1, 6), ok = count(-60, 60, (x) => p.reduce((s, y) => s + Math.abs(x - y), 0) <= t);
      if (c - b > 6) return QUANT3.ineq[0][1](R);
      return { q: `What is the least value of ${p.map((y) => `|${minus('x', y)}|`).join(' + ')} for real x?`, a: m, w: [d - a, m + (c - b || 1), 2 * (d - a), m + 3], sol: `Each term is the distance from x to a fixed point: ${p.map(neg).join(', ')}. The outer two distances add up to at least ${d - a}, and the inner two to at least ${c - b}. Any x from ${neg(b)} to ${neg(c)} reaches both limits, so the least value is ${m}.` };
    }],
  ],
  functions: [
    [2, (R) => {
      const n = R.pick([4, 5, 6]), T = [1, 1]; for (let i = 2; i <= n; i++) T[i] = T[i - 1] + (i - 1) * T[i - 2];
      return { q: `A function f takes each member of the set {1, 2, …, ${n}} to a member of the same set, and f(f(x)) = x for every x. How many such functions are there?`, a: T[n], w: [n ** 2, 2 ** n, T[n - 1], T[n] + n], sol: `Every number is either kept as it is or swapped with exactly one other. Let T(n) be the count. The last number is kept, leaving T(n − 1) ways, or swapped with one of n − 1 others, leaving T(n − 2) ways each. So T(n) = T(n − 1) + (n − 1)T(n − 2): ${range(1, n).map((i) => T[i]).join(', ')}.` };
    }],
    [3, (R) => {
      const a = R.pick([2, 3, 4, 5]), n = R.pick([21, 31, 41, 51, 61, 81, 101, 201]), s = range(1, n - 1).reduce((t, k) => t + a ** ((2 * k) / n) / (a ** ((2 * k) / n) + a), 0);
      return { q: `If f(x) = ${a * a}${sup('x')} / (${a * a}${sup('x')} + ${a}), what is f(1/${n}) + f(2/${n}) + … + f(${n - 1}/${n})?`, a: Math.round(s), sol: `Multiply the top and bottom of f(1 − x) by ${a * a}${sup('x')} and simplify: f(1 − x) = ${a} / (${a * a}${sup('x')} + ${a}). So f(x) + f(1 − x) = 1. Pair the first term with the last, the second with the one before it, and so on: ${n - 1} terms make ${(n - 1) / 2} pairs, each worth 1.` };
    }],
  ],
  logs: [
    [3, (R) => {
      const v = R.until(() => ({ p: R.int(-3, 6), g: R.int(1, 7), k: R.int(3, 6) }), (v) => v.p !== 0 && v.p + v.g !== 0), q = v.p + v.g, xs = range(q + 1, q + 70).filter((x) => (x - v.p) * (x - q) <= 2 ** v.k);
      return { q: `How many integers x satisfy log${sub(2)}(${minus('x', v.p)}) + log${sub(2)}(${minus('x', q)}) ≤ ${v.k}?`, a: xs.length, sol: `Both logs exist only when x is greater than ${neg(q)}. Combine them: (${minus('x', v.p)})(${minus('x', q)}) ≤ 2${sup(v.k)} = ${2 ** v.k}. ${xs.length ? `Try integers from ${neg(q + 1)} upwards: the product is ${(xs.at(-1) - v.p) * (xs.at(-1) - q)} at x = ${neg(xs.at(-1))} and ${(xs.at(-1) + 1 - v.p) * (xs.at(-1) + 1 - q)} at the next, so ${xs.length} work.` : `Even x = ${neg(q + 1)} gives ${1 + v.g}, which is too large, so none work.`}` };
    }],
  ],
  progressions: [
    [2, (R) => {
      const d = R.int(2, 5), a = R.int(1, 5), n = R.int(6, 15), last = a + n * d;
      return { q: `What is the value of 1/(${a} × ${a + d}) + 1/(${a + d} × ${a + 2 * d}) + … + 1/(${last - d} × ${last})?`, a: fr(n, a * last), w: [fr(n * d, a * last), fr(n - 1, a * (last - d)), fr(n + 1, a * (last + d)), fr(n, (a + d) * last)], sol: `Each term is 1/${d} of a difference: 1/(${a} × ${a + d}) = (1/${d})(1/${a} − 1/${a + d}). In the sum everything cancels except the first and last parts: (1/${d})(1/${a} − 1/${last}) = (1/${d}) × ${last - a}/${a * last} = ${fr(n, a * last)}.` };
    }],
    [3, (R) => {
      const n = R.pick([9, 14, 19, 20, 24, 29, 30, 39]), s = range(1, n).reduce((t, k) => t + k * k * (k % 2 ? -1 : 1), 0), a = Math.abs(s);
      return { q: `What is the value of ${n}${sup(2)} − ${n - 1}${sup(2)} + ${n - 2}${sup(2)} − … ${n % 2 ? '+' : '−'} 1${sup(2)}?`, a, w: [a + n, a - n, 2 * a, n * n - a], sol: `Pair the terms: ${n}${sup(2)} − ${n - 1}${sup(2)} = ${n} + ${n - 1}, and so on down. The squares disappear and what is left is ${n} + ${n - 1} + … + 1 = ${n} × ${n + 1} / 2 = ${a}.` };
    }],
  ],
  maxima: [
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(1, 5), b: R.int(1, 5), k: R.int(2, 9) }), (v) => v.a !== v.b && isInt(Math.sqrt(v.a * v.b * v.k * v.k)) === false && isInt(Math.sqrt(v.a * v.b)) === false), S = v.a * v.b;
      const u = R.pick([[1, 4, 9], [4, 9, 25], [1, 9, 16], [4, 1, 9], [9, 4, 25], [1, 16, 25]]), n = R.pick([1, 2, 4]), least = (Math.sqrt(u[0]) + Math.sqrt(u[1])) ** 2 / n; if (!isInt(least) || !S) return QUANT3.maxima[0][1](R);
      return { q: `x and y are positive and x + y = ${n}. What is the least value of ${u[0]}/x + ${u[1]}/y?`, a: least, w: [2 * (u[0] + u[1]) / n, (u[0] + u[1]) / n, least + 1, least - 1], sol: `Multiply by (x + y), which is ${n}: the product is ${u[0]} + ${u[1]} + ${co(u[0])}y/x + ${co(u[1])}x/y. The last two terms have a fixed product, ${u[0] * u[1]}, so they add up to at least 2√${u[0] * u[1]} = ${2 * Math.sqrt(u[0] * u[1])}. The product is at least ${u[0] + u[1] + 2 * Math.sqrt(u[0] * u[1])}${n > 1 ? `, and dividing by ${n} gives ${least}` : ''}.` };
    }],
  ],
  factors: [
    [3, (R) => {
      const N = R.pick([45, 48, 60, 72, 75, 80, 96, 105, 120, 135, 144, 160, 180, 192, 225, 240]), p = divs(N).filter((d) => d * d < N && (d + N / d) % 2 === 0);
      return { q: `How many pairs of positive integers (x, y) satisfy x${sup(2)} − y${sup(2)} = ${N}?`, a: p.length, sol: `(x − y)(x + y) = ${N}, and the two factors must be both odd or both even, or x would not be a whole number. The pairs of factors that qualify are ${p.map((d) => `${d} × ${N / d}`).join(', ')}${N === 144 || N === 225 ? ` (equal factors would make y = 0)` : ''}. Each gives one solution: ${p.length} in all.` };
    }],
  ],
  remainders: [
    [2, (R) => {
      const v = R.until(() => ({ m: R.int(7, 15), n: R.int(8, 19), r: R.int(1, 6), s: R.int(1, 7) }), (v) => v.m < v.n && gcd(v.m, v.n) === 1 && v.r !== v.s && v.m - v.r !== v.n - v.s), from = 100, a = range(from, 999).find((x) => x % v.m === v.r && x % v.n === v.s), first = range(1, v.m * v.n).find((x) => x % v.m === v.r && x % v.n === v.s);
      return { q: `What is the smallest three-digit number that leaves a remainder of ${v.r} when divided by ${v.m} and ${v.s} when divided by ${v.n}?`, a, sol: `List numbers of the form ${v.n}k + ${v.s} and check each for a remainder of ${v.r} with ${v.m}. The first is ${first}. Such numbers repeat every ${v.m} × ${v.n} = ${v.m * v.n}${first < 100 ? `, so the next is ${first + v.m * v.n}. The smallest with three digits is ${a}` : `, and ${first} already has three digits`}.` };
    }],
  ],
  triangles: [
    [2, (R) => {
      const [a, b] = R.until(() => [R.int(5, 14), R.int(6, 16)], ([a, b]) => a < b), all = range(b - a + 1, a + b - 1), kind = (c) => { const [x, y, z] = [a, b, c].sort((p, q) => p - q), s = x * x + y * y - z * z; return s < 0 ? 'o' : s > 0 ? 'a' : 'r'; }, want = R.pick(['a', 'o']), ok = all.filter((c) => kind(c) === want);
      return { q: `Two sides of ${want === 'a' ? 'an acute-angled' : 'an obtuse-angled'} triangle are ${a} and ${b}. How many whole-number lengths are possible for the third side?`, a: ok.length, sol: `Any triangle needs a third side c from ${b - a + 1} to ${a + b - 1}. The angle opposite the longest side is acute when the square of that side is less than the sum of the other two squares. If c is longest, compare c${sup(2)} with ${a * a + b * b}; if ${b} is longest, compare c${sup(2)} with ${b * b} − ${a * a} = ${b * b - a * a}. The triangle is acute for c = ${all.filter((c) => kind(c) === 'a').join(', ')} and obtuse for c = ${all.filter((c) => kind(c) === 'o').join(', ')}. That gives ${ok.length}.` };
    }],
  ],
  coord: [
    [3, (R) => {
      const a = R.int(5, 14), b = R.int(5, 14), g = gcd(a, b), n = count(1, a - 1, () => true) && range(1, a - 1).reduce((s, x) => s + count(1, b - 1, (y) => b * x + a * y < a * b), 0);
      return { q: `How many points with whole-number coordinates lie strictly inside the triangle with corners (0, 0), (${a}, 0) and (0, ${b})?`, a: n, sol: `Of the ${a - 1} × ${b - 1} = ${(a - 1) * (b - 1)} points strictly inside the rectangle on the same two sides, those on the diagonal number ${g} − 1 = ${g - 1} (${g} is the HCF of ${a} and ${b}). The rest are shared equally between the two halves: (${(a - 1) * (b - 1)} − ${g - 1}) / 2 = ${n}.` };
    }],
  ],
  pnc: [
    [3, (R) => {
      const v = R.until(() => ({ n: R.int(10, 18), lo: R.int(1, 2), hi: R.int(5, 9) }), (v) => 3 * v.lo < v.n && 3 * v.hi > v.n + 1 && v.n - 2 * v.lo > v.hi), T = [], out = []; for (let a = v.lo; a <= v.n; a++) for (let b = v.lo; a + b <= v.n - v.lo; b++) { const c = v.n - a - b; T.push(1); if (Math.max(a, b, c) > v.hi) out.push([a, b, c]); }
      const m = v.n - 3 * v.lo, big = m - (v.hi - v.lo + 1), two = out.filter((x) => x.filter((y) => y > v.hi).length > 1).length; if (two) return QUANT3.sets[0][1](R);
      return { q: `In how many ways can ${v.n} identical sweets be divided among three children so that each gets at least ${v.lo} and none gets more than ${v.hi}?`, a: T.length - out.length, sol: `Give ${v.lo} to each child, leaving ${m}. These can be shared freely in C(${m + 2}, 2) = ${T.length} ways. Now remove the cases where some child has more than ${v.hi}: give that child ${v.hi - v.lo + 1} more first, share the other ${big} in C(${big + 2}, 2) = ${out.length / 3} ways, and allow for any of the 3 children: ${out.length}. No two children can both be over the limit. ${T.length} − ${out.length} = ${T.length - out.length}.` };
    }],
  ],
  prob: [
    [2, (R) => {
      const n = R.pick([6, 8, 9, 10, 11, 12]), d = R.pick([3, 4]), k = range(1, n).reduce((s, x) => s + count(x + 1, n, (y) => (x + y) % d === 0), 0), all = (n * (n - 1)) / 2, c = range(0, d - 1).map((r) => count(1, n, (x) => x % d === r));
      return { q: `Two different numbers are chosen at random from 1 to ${n}. What is the probability that their sum is divisible by ${d}?`, a: fr(k, all), w: [`1/${d}`, fr(k + 1, all), fr(k - 1, all), fr(k, n * n), fr(k + 2, all)], sol: `Sort the numbers by remainder on division by ${d}: there are ${c.map((x, r) => `${x} with remainder ${r}`).join(', ')}. The two remainders must add up to 0 or ${d}. ${d === 3 ? `Pairs: ${(c[0] * (c[0] - 1)) / 2} (0 and 0) + ${c[1] * c[2]} (1 and 2)` : `Pairs: ${(c[0] * (c[0] - 1)) / 2} (0 and 0) + ${c[1] * c[3]} (1 and 3) + ${(c[2] * (c[2] - 1)) / 2} (2 and 2)`} = ${k}. Out of ${all} pairs, that is ${fr(k, all)}.` };
    }],
  ],
  sets: [
    [2, (R) => {
      const n = R.int(3, 6), [text, a, why] = R.pick([
        ['A ∪ B = S', 3 ** n, 'Each member of S is in A only, in B only or in both: 3 choices.'], ['A and B have no member in common', 3 ** n, 'Each member of S is in A only, in B only or in neither: 3 choices.'],
        ['A is a subset of B', 3 ** n, 'Each member of S is in both, in B only or in neither: 3 choices.'], ['A is a subset of B and A ≠ B', 3 ** n - 2 ** n, `Each member of S is in both, in B only or in neither, which gives 3${sup(n)} = ${3 ** n}. In 2${sup(n)} = ${2 ** n} of these A = B.`]]);
      return { q: `S is a set with ${n} members. In how many ways can two subsets A and B of S be chosen, in that order, so that ${text}?`, a, w: [2 ** n, 4 ** n, 3 ** n - 1, 3 ** n - 2 ** n, 3 ** n, 2 ** (n + 1)], sol: `${why} ${a === 3 ** n ? `The choices are independent, so the number of ways is 3${sup(n)} = ${a}.` : `That leaves ${a}.`}` };
    }],
  ],
  mixture: [
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(4, 20) * 5, b: R.int(3, 18) * 5, x: R.int(2, 8) * 5 }), (v) => v.x < v.a && isInt((v.x * v.b) / (v.b + v.x))), lost = (v.x * v.b) / (v.b + v.x);
      return { q: `Vessel P holds ${v.a} litres of milk and vessel Q holds ${v.b} litres of water. ${v.x} litres are poured from P into Q and stirred, and then ${v.x} litres of the mixture are poured back into P. How many litres of milk are now in P?`, a: v.a - lost, sol: `After the first pouring Q holds ${v.x} litres of milk in ${v.b + v.x}. The ${v.x} litres that return carry ${v.x} × ${v.x}/${v.b + v.x} = ${num((v.x * v.x) / (v.b + v.x))} litres of milk. P has ${v.a} − ${v.x} + ${num((v.x * v.x) / (v.b + v.x))} = ${v.a - lost}. Check: P is full again to ${v.a}, so the ${lost} litres of milk it lost must equal the water it gained.` };
    }],
  ],
  tsd: [
    [3, (R) => {
      const v = R.until(() => ({ p: R.int(20, 90), q: R.int(10, 80) }), (v) => { const D = 3 * v.p - v.q; return D > v.p && D > v.q && 2 * v.p !== D && (D + v.q) / v.p === 3; }), D = 3 * v.p - v.q, [A, B] = R.pick([['Tara', 'Vik'], ['Leela', 'Omar'], ['Ravi', 'Sana']]);
      return { q: `${A} starts from P and ${B} from Q at the same moment, each walking at a steady speed towards the other’s starting point. They pass each other ${v.p} m from P, go on to the far ends, turn back at once, and pass again ${v.q} m from Q. How many metres apart are P and Q?`, a: D, sol: `By the first meeting the two have together covered the distance PQ once; by the second, three times. So each has walked three times as far as at the first meeting. ${A} had walked ${v.p} m, and has now walked ${3 * v.p} m, which is PQ plus the ${v.q} m back from Q. PQ = ${3 * v.p} − ${v.q} = ${D} m.` };
    }],
  ],
};
