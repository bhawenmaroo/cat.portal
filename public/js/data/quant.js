// Quant question generators. Every answer is computed, never typed in.
// Each entry: [level 1-3, R => ({ q, a, w?, f?, sol })]. No `w` means type-in-the-answer; `f` formats options.
import { gcd, lcm, fact, C, isInt, num, fr, ratio, rs, count, permutations } from '../rng.js';
import { QUANT2 } from './quant2.js';
import { QUANT3 } from './quant3.js';
import { QUANT4 } from './quant4.js';

const pct = (x) => num(x) + '%';
const sup = (n) => `<sup>${n}</sup>`, sub = (n) => `<sub>${n}</sub>`;
const TRIP = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]];
const powmod = (a, n, m) => { let r = 1; a %= m; while (n) { if (n & 1) r = (r * a) % m; a = (a * a) % m; n = Math.floor(n / 2); } return r; };
const term = (c, v) => (c === 0 ? '' : c > 0 ? ` + ${c === 1 ? '' : c}${v}` : ` − ${c === -1 ? '' : -c}${v}`);
const cst = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` − ${-c}`);

export const QUANT = {
  percent: [
    [1, (R) => {
      const [a, b, x] = R.pick([[25, 10, 12], [20, 8, 10], [50, 20, 20], [60, 28, 20], [25, 15, 8], [40, 12, 20], [25, 5, 16], [60, 20, 25]]);
      return { q: `The price of cooking oil rises by ${a}%. A family is willing to let its spending on oil rise by only ${b}%. By what percentage must it cut its consumption?`, a: x, w: [a - b, x + 3, x + 5, x - 2], f: pct,
        sol: `Spending = price × quantity, so the quantity multiplier is ${1 + b / 100} ÷ ${1 + a / 100} = ${num(1 - x / 100)}. That is a cut of ${x}%. Subtracting the two percentages (${a - b}%) is the usual trap.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ x: R.pick([10, 15, 20, 25, 30]), y: R.pick([4, 5, 8, 10]), w: R.pick([52, 54, 55, 56, 58, 60]), N: R.int(4, 60) * 5000 }), (v) => isInt((v.N * (100 - v.x) * (100 - v.y)) / 1e4) && isInt((v.N * (100 - v.x) * (100 - v.y) * (2 * v.w - 100)) / 1e6));
      const share = ((100 - v.x) * (100 - v.y) * (2 * v.w - 100)) / 1e6, M = v.N * share;
      return { q: `In a two-candidate election, ${v.x}% of the voters on the roll did not vote and ${v.y}% of the votes cast were invalid. The winner got ${v.w}% of the valid votes and won by ${num(M)} votes. How many voters were on the roll?`, a: Math.round(v.N),
        sol: `Margin = ${v.w}% − ${100 - v.w}% = ${2 * v.w - 100}% of valid votes. Valid votes are ${(100 - v.x) / 100} × ${(100 - v.y) / 100} of the roll. So roll × ${num(share * 1e4) } ÷ 10,000 = ${num(M)}, giving ${num(v.N)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(5, 9) * 4, d: R.int(2, 5) * 4, m: R.pick([200, 250, 300, 400, 500, 600]), a: R.int(4, 40) }), (v) => { const T = (v.d * v.m) / 100; return v.a < T && isInt(((v.p * v.m) / 100 + v.a) / v.m * 100) && v.p + v.d < 80; });
      const pass = (v.p * v.m) / 100 + v.a, b = ((v.p + v.d) * v.m) / 100 - pass, ans = (pass / v.m) * 100;
      return { q: `A candidate who scores ${v.p}% fails an exam by ${v.a} marks. Another who scores ${v.p + v.d}% gets ${num(b)} marks more than the pass mark. What percentage is needed to pass?`, a: Math.round(ans), w: [ans + 2, ans - 2, ans + 5, v.p + v.d / 2], f: pct,
        sol: `The ${v.d} percentage-point gap equals ${v.a} + ${num(b)} = ${num(v.a + b)} marks, so the maximum is ${v.m}. Pass mark = ${num((v.p * v.m) / 100)} + ${v.a} = ${num(pass)}, which is ${num(ans)}% of ${v.m}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ m: R.int(10, 60) * 100, w: R.int(10, 60) * 100, a: R.pick([5, 8, 10, 12]), b: R.pick([15, 20, 25]) }), (v) => v.m !== v.w);
      const N = v.m + v.w, M = v.m * (1 + v.a / 100) + v.w * (1 + v.b / 100);
      return { q: `A town had ${num(N)} people last year. Since then the number of men has risen by ${v.a}% and the number of women by ${v.b}%, and the total is now ${num(M)}. How many women were there last year?`, a: v.w,
        sol: `If everyone had grown by ${v.a}% the total would be ${num(N * (1 + v.a / 100))}. The extra ${num(M - N * (1 + v.a / 100))} comes from the additional ${v.b - v.a}% on women, so women = ${num(v.w)}.` };
    }],
  ],
  pl: [
    [1, (R) => {
      const v = R.until(() => ({ m: R.pick([25, 30, 40, 50, 60, 75, 80]), d: R.pick([10, 12, 15, 20, 25, 30]), c: R.int(4, 40) * 50 }), (v) => { const g = (1 + v.m / 100) * (1 - v.d / 100) - 1; return g > 0.01 && isInt(g * v.c); });
      const g = (1 + v.m / 100) * (1 - v.d / 100) - 1, P = Math.round(g * v.c);
      return { q: `A trader marks an article ${v.m}% above cost and then allows a discount of ${v.d}%. The profit is ${rs(P)}. What did the article cost?`, a: v.c, w: [v.c * 1.2, v.c * 0.8, v.c + 100, Math.round((P * 100) / Math.max(1, v.m - v.d))], f: rs,
        sol: `Selling price = ${1 + v.m / 100} × ${1 - v.d / 100} = ${+(1 + g).toFixed(4)} of cost, a profit of ${+(g * 100).toFixed(2)}%. Cost = ${P} ÷ ${+g.toFixed(4)} = ${rs(v.c)}.` };
    }],
    [2, (R) => {
      const [x, base] = R.pick([[10, 99], [20, 96], [25, 15], [50, 75]]), k = R.int(2, 12) * 40, S = base * k;
      const c1 = S / (1 + x / 100), c2 = S / (1 - x / 100), L = c1 + c2 - 2 * S;
      return { q: `Two paintings are sold for ${rs(S)} each. On one the dealer gains ${x}% and on the other loses ${x}%. What is the overall loss?`, a: Math.round(L), w: [0, L * 2, L / 2, L * 1.5], f: rs,
        sol: `Costs are ${rs(S)} ÷ ${1 + x / 100} = ${rs(c1)} and ${rs(S)} ÷ ${1 - x / 100} = ${rs(c2)}. Together ${rs(c1 + c2)} against sales of ${rs(2 * S)}: a loss of ${rs(L)}. With equal selling prices the loss is always x²/100 = ${num((x * x) / 100)}%.` };
    }],
    [2, (R) => {
      const [w, m, x] = R.pick([[800, 20, 50], [900, 8, 20], [800, 12, 40], [750, 20, 60], [960, 20, 25], [875, 5, 20], [900, 17, 30], [800, 4, 30]]);
      return { q: `A shopkeeper raises his price ${m}% above cost and also uses a weight of ${w} g in place of 1 kg. What is his actual profit percentage?`, a: x, w: [m + (1000 - w) / 10, x + 5, x - 5, x + 10], f: pct,
        sol: `He charges for 1000 g at ${1 + m / 100} times cost but gives ${w} g. Multiplier = ${1 + m / 100} × 1000/${w} = ${1 + x / 100}, a profit of ${x}%.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.pick([20, 25, 30, 40, 60]), p: R.int(-4, 6) * 5, t: R.int(2, 6) * 5 }), (v) => { const r = (v.t - (v.a * v.p) / 100) / (1 - v.a / 100); return v.p !== v.t && isInt(r) && r > 0 && r < 80 && v.p !== 0; });
      const r = Math.round((v.t - (v.a * v.p) / 100) / (1 - v.a / 100));
      return { q: `A wholesaler sells ${v.a}% of a consignment at a ${v.p > 0 ? 'profit' : 'loss'} of ${Math.abs(v.p)}%. At what profit percentage must the rest be sold to make ${v.t}% on the whole?`, a: r, w: [2 * v.t - v.p, r + 5, r - 4, r + 10], f: pct,
        sol: `Take cost as 100. The first ${v.a} units of cost contribute ${num((v.a * v.p) / 100)}. The remaining ${100 - v.a} must contribute ${v.t} − (${num((v.a * v.p) / 100)}) = ${num(v.t - (v.a * v.p) / 100)}, which is ${r}% of ${100 - v.a}.` };
    }],
  ],
  interest: [
    [1, (R) => {
      const r = R.pick([4, 5, 8, 10, 12, 15, 20]), P = R.int(4, 40) * 2500, D = (P * r * r) / 1e4;
      return { q: `On a certain sum at ${r}% per annum, the difference between compound interest (compounded yearly) and simple interest over 2 years is ${rs(D)}. What is the sum?`, a: P,
        sol: `For 2 years the difference is P(r/100)². So P = ${num(D)} ÷ ${+((r * r) / 1e4).toFixed(4)} = ${rs(P)}.` };
    }],
    [2, (R) => {
      const r = R.pick([5, 10, 20]), P = R.int(1, 12) * 8000, D = (P * r * r * (300 + r)) / 1e6;
      return { q: `The difference between compound and simple interest on ${rs(P)} at ${r}% per annum for 3 years, compounded yearly, is:`, a: D, w: [(3 * P * r * r) / 1e4, (P * r * r) / 1e4, D * 1.1, D * 0.9], f: rs,
        sol: `Difference = P·r²(300 + r)/100³ = ${num(P)} × ${r * r} × ${300 + r} ÷ 10,00,000 = ${rs(D)}. The option 3P(r/100)² leaves out interest on the third layer.` };
    }],
    [3, (R) => {
      const [r, x0, L0] = R.pick([[10, 121, 210], [20, 36, 55], [25, 25, 36], [5, 441, 820]]), k = R.int(2, 15) * 20, x = x0 * k, L = L0 * k;
      return { q: `A loan of ${rs(L)} at ${r}% per annum, compounded yearly, is repaid in two equal annual instalments. How much is each instalment?`, a: x, w: [L / 2 + (L * r) / 100, L / 2, x * 1.05, x * 0.95], f: rs,
        sol: `Discount each instalment to today: x/${1 + r / 100} + x/${+((1 + r / 100) ** 2).toFixed(4)} = ${num(L)}. Solving, x = ${rs(x)}.` };
    }],
    [1, (R) => {
      const t = R.int(3, 9), m = R.pick([2, 3]), k = R.int(3, 5);
      return { q: `A sum under compound interest becomes ${m} times itself in ${t} years. In how many years will it become ${m ** k} times itself?`, a: k * t,
        sol: `Every ${t} years multiplies the sum by ${m}. ${m ** k} = ${m}${sup(k)}, so it takes ${k} × ${t} = ${k * t} years.` };
    }],
  ],
  ratio: [
    [2, (R) => {
      const v = R.until(() => ({ x: R.int(5, 20), y: R.int(4, 18), s: R.int(1, 6) }), (v) => v.x > v.y && v.y > v.s + 1 && gcd(v.x, v.y) > 1 && gcd(v.x - v.s, v.y - v.s) < v.y - v.s);
      return { q: `The monthly incomes of Asha and Bela are in the ratio ${ratio(v.x, v.y)} and their expenditures are in the ratio ${ratio(v.x - v.s, v.y - v.s)}. Each saves ${rs(v.s * 1000)} a month. What is Asha’s monthly income?`, a: v.x * 1000, w: [v.y * 1000, (v.x - v.s) * 1000, (v.x + 2) * 1000, (v.x - 1) * 1000], f: rs,
        sol: `Let incomes be ${ratio(v.x, v.y).replace(' : ', 'k and ')}k. Subtract ₹${v.s * 1000} from each and set the ratio to ${ratio(v.x - v.s, v.y - v.s)}. Solving gives incomes of ${rs(v.x * 1000)} and ${rs(v.y * 1000)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(4, 12), b: R.int(4, 15), m: R.int(2, 8) }), (v) => v.a !== v.b);
      const A = v.a * 12, B = v.b * (12 - v.m), g = gcd(A, B), k = R.int(3, 12) * 500, P = ((A + B) / g) * k, ans = (B / g) * k;
      return { q: `Anil starts a business with ${rs(v.a * 10000)}. After ${v.m} months Bhavna joins with ${rs(v.b * 10000)}. The profit at the end of the year is ${rs(P)}. What is Bhavna’s share?`, a: ans, w: [(A / g) * k, (P * v.b) / (v.a + v.b), ans + k, ans - k], f: (x) => rs(Math.round(x)),
        sol: `Shares follow capital × time: ${v.a} × 12 : ${v.b} × ${12 - v.m} = ${ratio(A, B)}. Bhavna gets ${B / g}/${(A + B) / g} of ${rs(P)} = ${rs(ans)}.` };
    }],
    [1, (R) => {
      const a = R.int(2, 7), b = R.int(3, 8), c = R.int(2, 7), d = R.int(3, 9), g = gcd(gcd(a * c, b * c), b * d), t = [a * c, b * c, b * d].map((x) => x / g), k = R.int(3, 15) * 10;
      return { q: `${rs((t[0] + t[1] + t[2]) * k)} is shared among P, Q and R so that P : Q = ${a} : ${b} and Q : R = ${c} : ${d}. What does R receive?`, a: t[2] * k,
        sol: `Make Q common: P : Q : R = ${a * c} : ${b * c} : ${b * d} = ${t.join(' : ')}. R gets ${t[2]} parts of ${k} = ${rs(t[2] * k)}.` };
    }],
    [2, (R) => {
      const p = R.int(2, 7), q = R.int(2, 7), r = R.int(1, 5), k = R.int(5, 25), V = (p + 2 * q + 5 * r) * k;
      return { q: `A box holds ₹1, ₹2 and ₹5 coins, and the numbers of these coins are in the ratio ${p} : ${q} : ${r}. The coins are worth ${rs(V)} in all. How many coins are there?`, a: (p + q + r) * k,
        sol: `One “set” of ${p + q + r} coins is worth ${p} + ${2 * q} + ${5 * r} = ₹${p + 2 * q + 5 * r}. There are ${V} ÷ ${p + 2 * q + 5 * r} = ${k} sets, so ${(p + q + r) * k} coins.` };
    }],
  ],
  average: [
    [1, (R) => {
      const n = R.int(9, 25), d = R.int(1, 4), avg = R.int(28, 55), S = avg + d * (n + 1);
      return { q: `A batter scores ${S} in the ${n + 1}th innings and the average rises by ${d}. What is the average after this innings?`, a: avg + d,
        sol: `The score ${S} covers the new average plus ${d} extra run${d > 1 ? 's' : ''} for each of the ${n} earlier innings: new average = ${S} − ${n * d} = ${avg + d}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(40, 70), q: R.int(20, 45), k: R.int(4, 20), d: R.int(1, 5) }), (v) => v.p - v.d > v.q && ((v.p - v.d - v.q) * v.k) % v.d === 0 && ((v.p - v.d - v.q) * v.k) / v.d < 120);
      const n = ((v.p - v.d - v.q) * v.k) / v.d;
      return { q: `The average mark of a class is ${v.p}. When ${v.k} new students with an average of ${v.q} join, the class average falls by ${v.d}. How many students were in the class originally?`, a: n,
        sol: `Balance around the new average ${v.p - v.d}: the old students are each ${v.d} above it and the ${v.k} new ones are ${v.p - v.d - v.q} below. So n × ${v.d} = ${v.k} × ${v.p - v.d - v.q}, n = ${n}.` };
    }],
    [2, (R) => {
      const n = R.pick([20, 25, 30, 40, 50]), A = R.int(30, 60), x = R.int(20, 40), y = x + R.pick([1, 2, 3]) * n / 5, ans = A + (y - x) / n;
      return { q: `The average of ${n} observations was worked out as ${A}. Later it was found that ${y} had been read as ${x}. What is the correct average?`, a: ans, w: [A - (y - x) / n, ans + 0.5, ans + 1, A + (y - x) / 10], f: num,
        sol: `The total was short by ${y - x}, so the average was short by ${y - x}/${n} = ${num((y - x) / n)}. Correct average = ${num(ans)}.` };
    }],
    [3, (R) => {
      const n = R.int(5, 9), first = R.int(10, 30), a = first + (n - 1) / 2, big = R.int(2, 5);
      const lo = 1, max = n * first - ((n - 1) * n) / 2 + 0; // total minus the smallest distinct values
      const total = n * first, ans = total - ((n - 1) * n) / 2;
      return { q: `The average of ${n} distinct positive integers is ${first}. What is the largest value that any of them can take?`, a: ans,
        sol: `The total is ${total}. Make the other ${n - 1} as small as possible: 1 + 2 + … + ${n - 1} = ${(n * (n - 1)) / 2}. The largest is ${total} − ${(n * (n - 1)) / 2} = ${ans}.` };
    }],
  ],
  mixture: [
    [2, (R) => {
      const b = R.pick([4, 5, 10]), n = R.pick([2, 3]), V = b ** n * R.int(1, n === 3 ? 2 : 6), x = V / b, left = V * (1 - 1 / b) ** n;
      return { q: `A vessel has ${num(V)} litres of pure milk. ${num(x)} litres are drawn out and replaced with water, and this is done ${n} times in all. How many litres of milk remain?`, a: Math.round(left), w: [V - n * x, left + x / 2, left - x / 2, V * (1 - 1 / b) ** (n + 1)], f: num,
        sol: `Each round keeps ${b - 1}/${b} of the milk. Milk left = ${num(V)} × (${b - 1}/${b})${sup(n)} = ${num(left)} litres.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(20, 60), q: R.int(50, 110), g: R.pick([10, 20, 25]), m: R.int(25, 100) }), (v) => v.p < v.m - 2 && v.m + 2 < v.q && isInt(v.m * (1 + v.g / 100)) && gcd(v.q - v.m, v.m - v.p) > 1);
      const S = Math.round(v.m * (1 + v.g / 100));
      return { q: `Rice costing ₹${v.p}/kg is mixed with rice costing ₹${v.q}/kg and the mixture is sold at ₹${S}/kg for a profit of ${v.g}%. In what ratio (cheaper : dearer) were they mixed?`, a: ratio(v.q - v.m, v.m - v.p), w: [ratio(v.m - v.p, v.q - v.m), ratio(Math.abs(v.q - S) + 1, S - v.p), ratio(v.q - v.m + 1, v.m - v.p), ratio(v.q - v.m, v.m - v.p + 1)],
        sol: `Cost of the mixture = ${S} ÷ ${1 + v.g / 100} = ₹${v.m}. Alligation: cheaper : dearer = (${v.q} − ${v.m}) : (${v.m} − ${v.p}) = ${ratio(v.q - v.m, v.m - v.p)}. Always bring the selling price back to cost first.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(1, 7), b: R.int(1, 7), c: R.int(1, 7), d: R.int(1, 7), m: R.int(1, 4), n: R.int(1, 4) }), (v) => v.a * v.d !== v.b * v.c && v.m !== v.n);
      const l = (v.a + v.b) * (v.c + v.d), milk = v.m * v.a * (v.c + v.d) + v.n * v.c * (v.a + v.b), all = (v.m + v.n) * l;
      return { q: `Two alloys contain copper and zinc in the ratios ${v.a} : ${v.b} and ${v.c} : ${v.d}. They are melted together in the ratio ${v.m} : ${v.n} by weight. What is the ratio of copper to zinc in the new alloy?`, a: ratio(milk, all - milk), w: [ratio(v.a + v.c, v.b + v.d), ratio(v.m * v.a + v.n * v.c, v.m * v.b + v.n * v.d), ratio(all - milk, milk), ratio(milk + l, all - milk)],
        sol: `Copper fractions are ${v.a}/${v.a + v.b} and ${v.c}/${v.c + v.d}. Weighted copper = ${v.m}×${v.a}/${v.a + v.b} + ${v.n}×${v.c}/${v.c + v.d} = ${fr(milk, l)} out of ${v.m + v.n}, so copper : zinc = ${ratio(milk, all - milk)}. Adding the ratios term by term is wrong unless the batch sizes match.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(2, 9), b: R.int(1, 5), c: R.int(1, 7), d: R.int(1, 7), x: R.int(4, 30) }), (v) => { const f = v.a / (v.a + v.b), g = v.c / (v.c + v.d); return gcd(v.a, v.b) === 1 && gcd(v.c, v.d) === 1 && f > g + 0.05 && isInt((v.x * f) / (f - g)) && (v.x * f) / (f - g) < 200; });
      const f = v.a / (v.a + v.b), g = v.c / (v.c + v.d), V = Math.round((v.x * f) / (f - g));
      return { q: `A can holds milk and water in the ratio ${v.a} : ${v.b}. When ${v.x} litres of the mixture are removed and replaced with water, the ratio becomes ${v.c} : ${v.d}. What is the capacity of the can in litres?`, a: V,
        sol: `Only milk needs tracking. Its fraction falls from ${fr(v.a, v.a + v.b)} to ${fr(v.c, v.c + v.d)}, so 1 − ${v.x}/V = ${fr(v.c * (v.a + v.b), v.a * (v.c + v.d))}. Hence V = ${V}.` };
    }],
  ],
  work: [
    [1, (R) => {
      const v = R.until(() => ({ a: R.int(8, 30), b: R.int(10, 45), t: R.int(2, 9) }), (v) => { const r = v.b * (1 - v.t / v.a - v.t / v.b); return v.a !== v.b && r > 1 && isInt(r); });
      const r = Math.round(v.b * (1 - v.t / v.a - v.t / v.b)), L = lcm(v.a, v.b);
      return { q: `Arun can finish a job in ${v.a} days and Bina in ${v.b} days. They work together for ${v.t} days, after which Arun leaves. In how many more days will Bina finish?`, a: r,
        sol: `Take the job as ${L} units: Arun does ${L / v.a} and Bina ${L / v.b} a day. After ${v.t} days ${v.t * (L / v.a + L / v.b)} units are done, leaving ${L - v.t * (L / v.a + L / v.b)}. Bina needs ${r} days.` };
    }],
    [1, (R) => {
      const v = R.until(() => ({ a: R.int(6, 30), b: R.int(6, 36), c: R.int(8, 60) }), (v) => { const s = 1 / v.a + 1 / v.b - 1 / v.c; return v.a < v.b && s > 0.02 && isInt(1 / s) && v.c !== v.b; });
      const t = Math.round(1 / (1 / v.a + 1 / v.b - 1 / v.c));
      return { q: `Two pipes fill a tank in ${v.a} and ${v.b} hours, and a drain empties the full tank in ${v.c} hours. With all three open, how many hours does an empty tank take to fill?`, a: t,
        sol: `Net rate = 1/${v.a} + 1/${v.b} − 1/${v.c} = 1/${t} of the tank per hour, so ${t} hours.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(2, 6), q: R.int(1, 5), m: R.int(2, 9), w: R.int(2, 9), n: R.int(2, 9), x: R.int(2, 9), d: R.int(6, 20), i: R.int(2, 9), j: R.int(2, 9) }), (v) => { const W = (v.m * v.p + v.w * v.q) * v.d, e = W / (v.n * v.p + v.x * v.q), g = W / (v.i * v.p + v.j * v.q); return v.p > v.q && isInt(e) && isInt(g) && e !== v.d && g !== e && g !== v.d && v.m * v.x !== v.w * v.n; });
      const W = (v.m * v.p + v.w * v.q) * v.d, e = W / (v.n * v.p + v.x * v.q), g = W / (v.i * v.p + v.j * v.q);
      return { q: `${v.m} skilled and ${v.w} unskilled workers finish a job in ${v.d} days, while ${v.n} skilled and ${v.x} unskilled workers finish it in ${e} days. In how many days will ${v.i} skilled and ${v.j} unskilled workers finish it?`, a: g,
        sol: `Equate total work: ${v.d}(${v.m}s + ${v.w}u) = ${e}(${v.n}s + ${v.x}u), which gives s : u = ${ratio(v.p, v.q)}. Then total work = ${W / gcd(v.p, v.q)} units and the new team does ${(v.i * v.p + v.j * v.q) / gcd(v.p, v.q)} a day: ${g} days.` };
    }],
    [2, (R) => {
      const sim = (a, b) => { const L = lcm(a, b); let left = L, d = 0; for (;;) { const r = d % 2 ? L / b : L / a; if (left <= r) return d + left / r; left -= r; d++; } };
      const v = R.until(() => ({ a: R.int(6, 24), b: R.int(6, 30) }), (v) => v.a !== v.b && isInt(sim(v.a, v.b) * 2));
      const t = sim(v.a, v.b), L = lcm(v.a, v.b), h = (2 * v.a * v.b) / (v.a + v.b);
      return { q: `Alone, Ravi needs ${v.a} days and Sara ${v.b} days for a job. They work on alternate days, starting with Ravi. In how many days is the job done?`, a: t, w: [t + 1, t - 0.5, t + 0.5, Math.round(h) - 1], f: num,
        sol: `Take ${L} units: Ravi does ${L / v.a} a day, Sara ${L / v.b}, so each 2-day cycle does ${L / v.a + L / v.b}. Run whole cycles, then finish the remainder with whoever’s turn it is: ${num(t)} days.` };
    }],
  ],
  tsd: [
    [1, (R) => {
      const v = R.until(() => R.sample([10, 12, 15, 20, 24, 30, 36, 40, 45, 60, 72, 90], 3), (v) => isInt(3 / (1 / v[0] + 1 / v[1] + 1 / v[2])));
      const a = Math.round(3 / (1 / v[0] + 1 / v[1] + 1 / v[2])), m = (v[0] + v[1] + v[2]) / 3;
      return { q: `A van covers the first third of a route at ${v[0]} km/h, the next third at ${v[1]} km/h and the last third at ${v[2]} km/h. What is its average speed in km/h?`, a, w: [m, a + 2, a - 2, a + 5], f: num,
        sol: `Equal distances call for the harmonic mean: 3 ÷ (1/${v[0]} + 1/${v[1]} + 1/${v[2]}) = ${a} km/h. The simple mean ${num(m)} is the trap.` };
    }],
    [2, (R) => {
      const [p, q] = R.pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5], [1, 2], [5, 6], [4, 3], [3, 2], [5, 4]]), k = R.int(8, 16);
      return { q: `Two cyclists start together from towns X and Y towards each other. After they meet, the one from X takes ${p * p} hours to reach Y and the one from Y takes ${q * q} hours to reach X. If the cyclist from X rides at ${q * k} km/h, what is the speed of the other in km/h?`, a: p * k, w: [(q * k * p * p) / (q * q), p * k + 4, p * k - 4, q * k + 2], f: num,
        sol: `Speed ratio = √(time of the other after meeting) : √(own time) = √${q * q} : √${p * p} = ${q} : ${p}. So the other rides at ${q * k} × ${p}/${q} = ${p * k} km/h.` };
    }],
    [1, (R) => {
      const v = R.until(() => ({ u: R.int(3, 12), v: R.int(4, 20), m: R.int(1, 6) * 5, n: R.int(1, 6) * 5 }), (v) => v.v > v.u && isInt((v.u * v.v * (v.m + v.n)) / (60 * (v.v - v.u))));
      const D = Math.round((v.u * v.v * (v.m + v.n)) / (60 * (v.v - v.u)));
      return { q: `Going to school at ${v.u} km/h, Meera is ${v.m} minutes late. At ${v.v} km/h she is ${v.n} minutes early. How far is the school, in km?`, a: D,
        sol: `The two journeys differ by ${v.m + v.n} minutes: D/${v.u} − D/${v.v} = ${v.m + v.n}/60. So D = ${D} km.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ x: R.int(30, 90), y: R.int(10, 70) }), (v) => { const D = 3 * v.x - v.y; return D > v.x + 8 && D > v.y + 8 && v.x !== v.y && v.x < 1.95 * (D - v.x) && D - v.x < 1.95 * v.x; });
      const D = 3 * v.x - v.y;
      return { q: `Two buses leave P and Q at the same moment, each at its own constant speed, and shuttle between the two towns without stopping. They first meet ${v.x} km from P and next meet ${v.y} km from Q. What is the distance PQ in km?`, a: D,
        sol: `By the first meeting they have covered PQ together; by the second, 3 × PQ. So the bus from P has gone 3 × ${v.x} = ${3 * v.x} km, which is PQ + ${v.y}. PQ = ${D} km.` };
    }],
  ],
  races: [
    [1, (R) => {
      const b = R.int(8, 20), s = R.int(2, 6), t = R.int(2, 6), u = R.int(2, 6), down = (b + s) * t, up = (b - s) * u;
      return { q: `A boat covers ${down} km downstream in ${t} hours and ${up} km upstream in ${u} hours. What is the speed of the stream in km/h?`, a: s, w: [s + 1, 2 * s, b, s + 2], f: num,
        sol: `Downstream speed ${b + s}, upstream ${b - s}. Stream = half the difference = ${s} km/h.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ t: R.int(6, 20), T: R.int(15, 45), P: R.int(10, 50) * 10 }), (v) => v.T > v.t + 4 && isInt((v.P * v.t) / (v.T - v.t)) && isInt((v.P / (v.T - v.t)) * 3.6) && v.P / (v.T - v.t) < 40 && v.P / (v.T - v.t) > 9);
      const L = Math.round((v.P * v.t) / (v.T - v.t));
      return { q: `A train crosses a signal pole in ${v.t} seconds and a platform ${v.P} m long in ${v.T} seconds. How long is the train, in metres?`, a: L,
        sol: `The extra ${v.T - v.t} s is spent covering ${v.P} m, so the speed is ${num(v.P / (v.T - v.t))} m/s and the length is ${v.t} × that = ${L} m.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ x: R.int(2, 24) * 10, y: R.int(2, 24) * 10 }), (v) => isInt((v.x * v.y) / 1000) && v.x !== v.y);
      const ans = v.x + v.y - (v.x * v.y) / 1000;
      return { q: `In a 1000 m race A beats B by ${v.x} m, and in another 1000 m race B beats C by ${v.y} m. By how many metres would A beat C over 1000 m?`, a: ans, w: [v.x + v.y, ans - 10, ans + 5, Math.abs(v.x - v.y)], f: num,
        sol: `When A runs 1000, B runs ${1000 - v.x}. C runs ${(1000 - v.y) / 1000} of whatever B runs: ${num(((1000 - v.x) * (1000 - v.y)) / 1000)} m. A wins by ${num(ans)} m. Simply adding the leads overstates it.` };
    }],
    [2, (R) => {
      const h = R.int(1, 10), mode = R.pick(['coincide', 'opposite']);
      let m = 60 * h; if (mode === 'opposite') m += h < 6 ? 360 : -360;
      if (m === 0) m = 0;
      const f = (n) => `${Math.floor(n / 11)}${n % 11 ? ` ${n % 11}/11` : ''} minutes past ${h}`;
      if (h === 6 && mode === 'opposite') m = 0;
      return { q: `At what time between ${h} and ${h + 1} o’clock do the hands of a clock ${mode === 'coincide' ? 'coincide' : 'point in exactly opposite directions'}?`, a: f(m), w: [f(m + 11), f(m + 5), f(Math.abs(m - 6)), f(m + 27)],
        sol: `At ${h}:00 the hour hand is ${30 * h}° ahead. The minute hand gains 5.5° a minute and must ${mode === 'coincide' ? `gain ${30 * h}°` : 'be 180° away from the hour hand'}: ${m}/11 minutes, that is ${f(m)}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ L: R.int(3, 12) * 100, u: R.int(3, 10), v: R.int(2, 9) }), (v) => v.u > v.v && v.L % v.u === 0 && v.L % v.v === 0);
      const T = lcm(v.L / v.u, v.L / v.v), g = gcd(v.u, v.v), same = (v.u - v.v) / g;
      return { q: `Two runners start together from the same point on a ${v.L} m circular track, running in the same direction at ${v.u} m/s and ${v.v} m/s. After how many seconds are they first together again at the starting point?`, a: T,
        sol: `Lap times are ${v.L / v.u} s and ${v.L / v.v} s. They are both at the start at common multiples: LCM = ${T} s.${same > 1 ? ' They meet elsewhere on the track before that.' : ''}` };
    }],
  ],
  linear: [
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(3, 13), b: R.int(4, 17), c: R.int(80, 260) }), (v) => v.a < v.b && gcd(v.a, v.b) === 1 && count(1, 90, (x) => v.c - v.a * x > 0 && (v.c - v.a * x) % v.b === 0) >= 2);
      const n = count(1, 90, (x) => v.c - v.a * x > 0 && (v.c - v.a * x) % v.b === 0), x0 = [...Array(90).keys()].find((x) => x > 0 && (v.c - v.a * x) % v.b === 0);
      return { q: `Pens cost ₹${v.a} and markers ₹${v.b} each. Someone spends exactly ₹${v.c}, buying at least one of each. How many different combinations are possible?`, a: n,
        sol: `Solve ${v.a}x + ${v.b}y = ${v.c} in positive integers. The smallest x is ${x0} (y = ${(v.c - v.a * x0) / v.b}); then x rises by ${v.b} as y falls by ${v.a}. That gives ${n} solutions.` };
    }],
    [2, (R) => {
      const x = R.int(5, 30), y = R.int(3, 20), z = R.int(2, 25), k = R.pick([[3, 7, 4, 10], [2, 5, 3, 9], [4, 10, 5, 13]]);
      // combos chosen so that x+y+z follows from the two totals without finding x, y, z
      const [a, b, c, d] = k, A = a * x + b * y + z, B = c * x + d * y + z;
      // find integers p,q with p+q=1 and pa+qc=1, pb+qd=1
      let p = null; for (let i = -12; i <= 12; i++) if (i * a + (1 - i) * c === 1 && i * b + (1 - i) * d === 1) p = i;
      return { q: `${a} notebooks, ${b} pencils and 1 eraser cost ₹${A}. ${c} notebooks, ${d} pencils and 1 eraser cost ₹${B}. What do 1 notebook, 1 pencil and 1 eraser cost together, in ₹?`, a: x + y + z,
        sol: `Multiply the first total by ${p} and the second by ${1 - p} and add: the coefficients all become 1. ${p} × ${A} ${1 - p < 0 ? '−' : '+'} ${Math.abs(1 - p)} × ${B} = ${x + y + z}.` };
    }],
    [1, (R) => {
      const m = R.int(2, 5), a = R.int(2, 7), b = R.int(2, 9), c = R.int(5, 20), e = m * c + R.int(1, 9);
      return { q: `For what value of k does the system ${a}x + ${b}y = ${c}, ${a * m}x + ky = ${e} have no solution?`, a: b * m,
        sol: `No solution means parallel lines: the x and y coefficients share a ratio that the constants do not. k = ${b} × ${m} = ${b * m}, and ${e} ≠ ${m * c}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ s: R.int(2, 5), n: R.int(3, 9), t: R.int(2, 4), y: R.int(6, 24) }), (v) => { const f = v.s * (v.y - v.n) + v.n; return v.y > v.n + 2 && v.t < v.s && (f + 0) > v.y && isInt((f - v.t * v.y) / (v.t - 1)) && (f - v.t * v.y) / (v.t - 1) > 0 && (f - v.t * v.y) / (v.t - 1) < 50; });
      const f = v.s * (v.y - v.n) + v.n, k = Math.round((f - v.t * v.y) / (v.t - 1));
      return { q: `${v.n} years ago a mother was ${v.s} times as old as her son. ${k} years from now she will be ${v.t} times as old. What is the mother’s present age?`, a: f,
        sol: `With son S and mother M: M − ${v.n} = ${v.s}(S − ${v.n}) and M + ${k} = ${v.t}(S + ${k}). Solving, S = ${v.y} and M = ${f}.` };
    }],
  ],
  quadratic: [
    [1, (R) => {
      const s = R.int(3, 11), p = R.until(() => R.int(-12, 24), (p) => p !== 0 && s * s - 4 * p > 0), cube = R.pick([true, false]);
      const a = cube ? s ** 3 - 3 * s * p : s * s - 2 * p;
      return { q: `If α and β are the roots of x² − ${s}x${cst(p)} = 0, what is α${sup(cube ? 3 : 2)} + β${sup(cube ? 3 : 2)}?`, a,
        sol: `α + β = ${s}, αβ = ${p}. ${cube ? `(α + β)³ − 3αβ(α + β) = ${s ** 3} − ${3 * s * p < 0 ? `(${3 * s * p})` : 3 * s * p}` : `(α + β)² − 2αβ = ${s * s} − ${2 * p < 0 ? `(${2 * p})` : 2 * p}`} = ${a}.` };
    }],
    [2, (R) => {
      const r = R.int(2, 9), d = R.int(1, 8), s = 2 * r + d, p = r * (r + d);
      return { q: `The roots of x² − kx + ${p} = 0, where k > 0, differ by ${d}. What is k?`, a: s,
        sol: `(sum)² = (difference)² + 4 × product = ${d * d} + ${4 * p} = ${s * s}, so k = ${s}.` };
    }],
    [3, (R) => {
      const c = R.pick([24, 30, 36, 40, 42, 48, 54, 60, 64, 72, 84, 90, 96, 100, 120, 144]), pos = count(1, Math.floor(Math.sqrt(c)), (i) => c % i === 0);
      return { q: `For how many integer values of k does x² + kx + ${c} = 0 have two integer roots (which may be equal)?`, a: 2 * pos,
        sol: `The roots multiply to ${c}, so they form a factor pair. ${c} has ${pos} positive pairs, and each also works with both signs negative: 2 × ${pos} = ${2 * pos} values of k.` };
    }],
    [2, (R) => {
      const n = R.int(4, 15), c = n * (n - 1);
      return { q: `What is the value of √(${c} + √(${c} + √(${c} + …)))?`, a: n, w: [n - 1, n + 1, c / 2, 2 * n - 1], f: num,
        sol: `Call it x. Then x² = ${c} + x, so (x − ${n})(x + ${n - 1}) = 0. The value is positive: ${n}.` };
    }],
    [3, (R) => {
      const m = R.int(2, 9), n = R.int(1, 8), c = m * m + n;
      return { q: `For a positive number k, the least value of x² − kx + ${c} over real x is ${n}. What is k?`, a: 2 * m,
        sol: `Complete the square: the least value is ${c} − k²/4 = ${n}. So k² = ${4 * m * m} and k = ${2 * m}.` };
    }],
  ],
  ineq: [
    [2, (R) => {
      const a = R.int(-6, 4), b = a + R.int(3, 9), c = b - a + R.int(1, 12), n = count(-60, 60, (x) => Math.abs(x - a) + Math.abs(x - b) <= c);
      return { q: `How many integers x satisfy |x${cst(-a)}| + |x${cst(-b)}| ≤ ${c}?`, a: n,
        sol: `This is the sum of distances from ${a} and ${b}, which are ${b - a} apart. Between them the sum is ${b - a}; there is ${c - b + a} to spare, so x may go ${(c - b + a) / 2} beyond either end. That covers ${n} integers.` };
    }],
    [2, (R) => {
      const a = R.int(-7, 0), b = R.int(3, 11), c = R.int(a + 1, b - 1), n = b - a;
      return { q: `How many integers satisfy (x${cst(-a)})(x${cst(-b)}) / (x${cst(-c)})² ≤ 0?`, a: n,
        sol: `The denominator is positive except at x = ${c}, where the expression has no value. The numerator is ≤ 0 for ${a} ≤ x ≤ ${b}: ${b - a + 1} integers, less x = ${c}. Answer ${n}.` };
    }],
    [3, (R) => {
      const p = R.sample([...Array(17).keys()].map((x) => x - 6), 3).sort((a, b) => a - b), w = [1, R.int(2, 3), 1], f = (x) => p.reduce((s, q, i) => s + w[i] * Math.abs(x - q), 0);
      const best = Math.min(...p.map(f)), at = p[p.map(f).indexOf(best)];
      return { q: `What is the minimum value of |x${cst(-p[0])}| + ${w[1]}|x${cst(-p[1])}| + |x${cst(-p[2])}| over real x?`, a: best,
        sol: `A weighted sum of distances is smallest at the weighted median. Total weight is ${2 + w[1]}, and the median point is x = ${at}. The value there is ${best}.` };
    }],
    [2, (R) => {
      const m = R.int(2, 9), a = R.int(1, 5), b = a * m * m, min = 2 * a * m;
      return { q: `For x > 0, what is the least value of ${a === 1 ? '' : a}x + ${b}/x?`, a: min, w: [a * m, a + b, min + 2, min - 1], f: num,
        sol: `By AM–GM the sum is at least 2√(${a} × ${b}) = ${min}, reached when ${a === 1 ? '' : a}x = ${b}/x, i.e. x = ${m}.` };
    }],
  ],
  functions: [
    [2, (R) => {
      const a = R.int(2, 5), n = R.int(4, 6), s = (a * (a ** n - 1)) / (a - 1);
      return { q: `A function satisfies f(x + y) = f(x)·f(y) for all positive integers x, y, and f(1) = ${a}. What is f(1) + f(2) + … + f(${n})?`, a: s,
        sol: `f(n) = ${a}${sup('n')}. The sum is a GP: ${a}(${a}${sup(n)} − 1)/(${a} − 1) = ${num(s)}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(2, 5), b: R.int(1, 9), k: R.int(2, 6) }), (v) => v.a !== v.k * v.k);
      const N = v.b * (v.a - v.k * v.k), D = v.k * (v.a * v.a - 1);
      return { q: `If f(x) + ${v.a}f(1/x) = ${v.b === 1 ? '' : v.b}x for every non-zero x, what is f(${v.k})?`, a: fr(N, D), w: [fr(-N, D), fr(v.b * v.k, v.a + 1), fr(N, D + v.k), fr(N + 1, D)],
        sol: `Replace x by 1/x: f(1/x) + ${v.a}f(x) = ${v.b}/x. Eliminate f(1/x): (${v.a}² − 1)f(x) = ${v.a * v.b}/x − ${v.b}x. At x = ${v.k} this gives f(${v.k}) = ${fr(N, D)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(1, 5), b: R.int(-8, 10), c: R.int(12, 50), d: R.int(1, 6) }), (v) => isInt((v.c - v.b) / (v.a + v.d)));
      const x = Math.round((v.c - v.b) / (v.a + v.d)), y = v.a * x + v.b;
      return { q: `For real x, let g(x) be the smaller of ${v.a === 1 ? '' : v.a}x${cst(v.b)} and ${v.c} − ${v.d === 1 ? '' : v.d}x. What is the largest value of g(x)?`, a: y,
        sol: `One line rises and the other falls, so the smaller of the two peaks where they cross: x = ${x}, giving ${y}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(2, 7), b: R.int(1, 9), c: R.int(1, 4), k: R.int(2, 12) }), (v) => v.c * v.k !== v.a && v.a * v.a + v.b * v.c !== 0 && isInt((v.a * v.k + v.b) / (v.c * v.k - v.a)) && (v.a * v.k + v.b) / (v.c * v.k - v.a) !== v.k);
      const y = Math.round((v.a * v.k + v.b) / (v.c * v.k - v.a));
      return { q: `Let f(x) = (${v.a}x + ${v.b})/(${v.c === 1 ? '' : v.c}x − ${v.a}). If f is applied 2027 times in succession starting from ${v.k}, what is the result?`, a: y,
        sol: `Here f(f(x)) = x, so f undoes itself and only the parity matters. 2027 is odd, so the result is f(${v.k}) = ${v.a * v.k + v.b}/${v.c * v.k - v.a} = ${y}.` };
    }],
  ],
  logs: [
    [2, (R) => {
      const a = R.pick([2, 3, 5]), [e, tot, L] = R.pick([[[2, 4], 7, 4], [[2, 3], 11, 6]]);
      const f = (n) => num(a ** n);
      return { q: `If log${sub(a)} x + log${sub(a ** e[0])} x + log${sub(a ** e[1])} x = ${tot}, what is x?`, a: a ** L, w: [a ** (L - 1), a ** (L + 1), a ** (L - 2), a * L], f: num,
        sol: `Write everything to base ${a}: L(1 + 1/${e[0]} + 1/${e[1]}) = ${tot}, so L = ${L} and x = ${a}${sup(L)} = ${f(L)}.` };
    }],
    [1, (R) => {
      const [b, l] = R.pick([[2, 0.30103], [3, 0.47712], [6, 0.77815], [7, 0.8451]]), n = R.int(20, 90), d = Math.floor(n * l) + 1;
      return { q: `Given log${sub(10)} ${b} ≈ ${l}, how many digits does ${b}${sup(n)} have?`, a: d,
        sol: `log${sub(10)} ${b}${sup(n)} = ${n} × ${l} ≈ ${(n * l).toFixed(2)}. Digits = integer part + 1 = ${d}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ i: R.int(2, 6), j: R.int(0, 4), b: R.int(1, 9) }), (v) => v.i > v.j + 1);
      const x = v.b + 2 ** v.i, a = x - 2 ** v.j, k = v.i + v.j, other = a + v.b - x;
      return { q: `How many real values of x satisfy log${sub(2)}(x − ${a}) + log${sub(2)}(x − ${v.b}) = ${k}, and what is their sum?`, a: `1 value, sum ${x}`, w: [`2 values, sum ${a + v.b}`, `1 value, sum ${x + 2}`, `2 values, sum ${x + a}`, `1 value, sum ${a}`],
        sol: `(x − ${a})(x − ${v.b}) = ${2 ** k} gives x = ${x} or x = ${other}. Both logs need positive arguments, so x > ${Math.max(a, v.b)} and only x = ${x} survives.` };
    }],
    [2, (R) => {
      const p = R.pick([2, 3, 5]), v = R.until(() => ({ m: R.int(2, 9), n: R.int(2, 9), r: R.int(2, 9) }), (v) => gcd(v.m, v.n) === 1 && v.m !== v.r);
      return { q: `If log${sub('a')} b = ${fr(v.m, v.n)} and log${sub('b')} c = ${fr(v.r, v.m)}, where a, b, c are positive and not 1, what is log${sub('c')} a?`, a: fr(v.n, v.r), w: [fr(v.r, v.n), fr(v.m * v.m, v.n * v.r), fr(v.n + 1, v.r), fr(v.n, v.r + v.m)],
        sol: `Chain rule for logs: log${sub('a')} c = ${fr(v.m, v.n)} × ${fr(v.r, v.m)} = ${fr(v.r, v.n)}. The reciprocal is log${sub('c')} a = ${fr(v.n, v.r)}.` };
    }],
  ],
  surds: [
    [2, (R) => {
      const a = R.pick([2, 3, 5]), i = R.int(1, 3), j = i + R.int(1, 2), p = a ** i, q = a ** j;
      return { q: `What is the sum of all real x satisfying ${a * a}${sup('x')} − ${p + q}·${a}${sup('x')} + ${p * q} = 0?`, a: i + j,
        sol: `Put y = ${a}${sup('x')}: y² − ${p + q}y + ${p * q} = (y − ${p})(y − ${q}). So x = ${i} or ${j}, and the sum is ${i + j}.` };
    }],
    [1, (R) => {
      const n = R.int(2, 9), m = n + R.int(1, 8);
      return { q: `If √(${m + n} + 2√${m * n}) = √m + √n with integers m > n, what is m − n?`, a: m - n,
        sol: `We need m + n = ${m + n} and mn = ${m * n}, so m = ${m}, n = ${n}, difference ${m - n}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ x: R.int(3, 30), y: R.int(3, 30) }), (v) => v.x !== v.y && isInt((v.x * v.y) / (v.x + v.y)));
      const z = (v.x * v.y) / (v.x + v.y);
      return { q: `If 2${sup(v.x)} = p, and numbers a, b > 1 satisfy a${sup(v.x)} = b${sup(v.y)} = (ab)${sup('z')}, what is z?`.replace(`2${sup(v.x)} = p, and `, ''), a: z,
        sol: `Let the common value be k. Then a = k${sup('1/' + v.x)}, b = k${sup('1/' + v.y)}, ab = k${sup('1/z')}. So 1/z = 1/${v.x} + 1/${v.y}, z = ${z}.` };
    }],
    [2, (R) => {
      const k = R.int(3, 9), five = R.pick([true, false]), c = k ** 3 - 3 * k, s = k * k - 2;
      return { q: `If x + 1/x = ${k}, what is x${sup(five ? 5 : 3)} + 1/x${sup(five ? 5 : 3)}?`, a: five ? c * s - k : c,
        sol: `x² + 1/x² = ${k}² − 2 = ${s} and x³ + 1/x³ = ${k}³ − 3·${k} = ${c}.${five ? ` Multiply them and subtract x + 1/x: ${c} × ${s} − ${k} = ${num(c * s - k)}.` : ''}` };
    }],
  ],
  progressions: [
    [1, (R) => {
      const A = R.int(2, 6), B = R.int(-5, 9), k = R.int(8, 25), t = A * (2 * k - 1) + B;
      return { q: `The sum of the first n terms of a series is ${A}n²${term(B, 'n')}. What is its ${k}th term?`, a: t,
        sol: `Term k = S(k) − S(k − 1) = ${A}(2k − 1)${cst(B)}. At k = ${k} this is ${t}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(2, 12), p: R.int(1, 4), q: R.int(2, 5) }), (v) => v.p < v.q && gcd(v.p, v.q) === 1);
      const S = [v.a * v.q, v.q - v.p], S2 = [v.a * v.a * v.q * v.q, v.q * v.q - v.p * v.p];
      return { q: `An infinite geometric series has sum ${fr(...S)}, and the series formed by squaring its terms has sum ${fr(...S2)}. What is the common ratio of the original series?`, a: fr(v.p, v.q), w: [fr(v.q - v.p, v.q), fr(v.p, v.q + 1), fr(v.p * v.p, v.q * v.q), fr(v.p + 1, v.q + 2)],
        sol: `S = a/(1 − r) and T = a²/(1 − r²). Then S²/T = (1 + r)/(1 − r) = ${fr(S[0] * S[0] * S2[1], S[1] * S[1] * S2[0])}, so r = ${fr(v.p, v.q)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(1, 9), d: R.int(3, 7), b: R.int(1, 9), e: R.int(4, 9), n: R.int(40, 100) }), (v) => v.d !== v.e && gcd(v.d, v.e) === 1);
      const X = new Set(Array.from({ length: v.n }, (_, i) => v.a + i * v.d)), c = Array.from({ length: v.n }, (_, i) => v.b + i * v.e).filter((x) => X.has(x));
      return { q: `The progressions ${v.a}, ${v.a + v.d}, ${v.a + 2 * v.d}, … and ${v.b}, ${v.b + v.e}, ${v.b + 2 * v.e}, … each have ${v.n} terms. How many terms do they have in common?`, a: c.length,
        sol: `The first common term is ${c[0]} and common terms recur every LCM(${v.d}, ${v.e}) = ${v.d * v.e}. They must not exceed the smaller last term, ${Math.min(v.a + (v.n - 1) * v.d, v.b + (v.n - 1) * v.e)}, so there are ${c.length}.` };
    }],
    [2, (R) => {
      const a = R.int(1, 5), d = R.int(1, 5), n = R.int(8, 30), last = a + n * d;
      return { q: `What is the value of 1/(${a}·${a + d}) + 1/(${a + d}·${a + 2 * d}) + … + 1/(${last - d}·${last})?`, a: fr(n, a * last), w: [fr(n + 1, a * last), fr(n, last), fr(n * d, a * last + 1), fr(n - 1, a * last)],
        sol: `Each term is (1/${d})(1/first − 1/second), so the sum telescopes to (1/${d})(1/${a} − 1/${last}) = ${fr(n, a * last)}.` };
    }],
  ],
  maxima: [
    [2, (R) => {
      const [a, b] = R.pick([[2, 1], [3, 1], [3, 2]]), k = R.int(1, a + b > 4 ? 3 : 5), s = (a + b) * k, M = (a * k) ** a * (b * k) ** b;
      return { q: `x and y are positive real numbers with x + y = ${s}. What is the greatest value of x${sup(a)}${b > 1 ? `y${sup(b)}` : 'y'}?`, a: M,
        sol: `With a fixed sum, the product peaks when x/${a} = y/${b}. So x = ${a * k}, y = ${b * k}, and the value is ${num(M)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(5, 40) * 10, n: R.int(5, 40) * 10, a: R.pick([5, 10, 20]), b: R.pick([2, 4, 5, 10]) }), (v) => { const x = (v.a * v.n - v.b * v.p) / (2 * v.a * v.b); return isInt(x) && x > 0; });
      const x = (v.a * v.n - v.b * v.p) / (2 * v.a * v.b), best = v.p + v.a * x;
      return { q: `At ₹${v.p} a ticket, a theatre sells ${v.n} tickets. Every ₹${v.a} increase in price loses ${v.b} buyers. What ticket price (in ₹) gives the greatest revenue?`, a: best,
        sol: `Revenue = (${v.p} + ${v.a}x)(${v.n} − ${v.b}x). It is zero at x = −${num(v.p / v.a)} and x = ${num(v.n / v.b)}, and peaks midway at x = ${x}: price ₹${best}.` };
    }],
    [3, (R) => {
      const m = R.int(2, 6), n = R.int(5, 8), a = (n - 1) * (n - 2) * (n - 3) + m * n;
      return { q: `A cubic polynomial f(x) with leading coefficient 1 satisfies f(1) = ${m}, f(2) = ${2 * m} and f(3) = ${3 * m}. What is f(${n})?`, a,
        sol: `f(x) − ${m}x vanishes at 1, 2 and 3, so f(x) = (x − 1)(x − 2)(x − 3) + ${m}x. At x = ${n}: ${(n - 1) * (n - 2) * (n - 3)} + ${m * n} = ${a}.` };
    }],
    [2, (R) => {
      const p = R.int(-4, 4), q = R.until(() => R.int(-5, 5), (q) => q !== p), rp = R.int(-9, 12), k = R.int(-3, 4), rq = rp + k * (q - p), c = rp - k * p;
      return { q: `When a polynomial is divided by (x${cst(-p)}) the remainder is ${rp}, and by (x${cst(-q)}) it is ${rq}. What is the remainder on division by (x${cst(-p)})(x${cst(-q)})?`.replace(/\(x\)/g, 'x'), a: k === 0 ? `${c}` : `${k === 1 ? '' : k === -1 ? '−' : String(k).replace('-', '−')}x${cst(c)}`, w: [`${rp + rq}`, `${k + 2}x${cst(c + 1)}`, `${k + 5}x${cst(-c - 1)}`, `${rp * rq - 1}`],
        sol: `The remainder has the form mx + n and must equal ${rp} at x = ${p} and ${rq} at x = ${q}. So m = ${k} and n = ${c}.` };
    }],
  ],
  factors: [
    [1, (R) => {
      const e = [R.int(2, 6), R.int(1, 4), R.int(1, 3)], mode = R.pick(['odd', 'even', 'square']);
      const all = (e[0] + 1) * (e[1] + 1) * (e[2] + 1), odd = (e[1] + 1) * (e[2] + 1), sq = e.reduce((s, x) => s * (Math.floor(x / 2) + 1), 1);
      const a = { odd, even: all - odd, square: sq }[mode];
      return { q: `How many factors of 2${sup(e[0])} × 3${sup(e[1])} × 5${sup(e[2])} are ${{ odd: 'odd', even: 'even', square: 'perfect squares' }[mode]}?`, a,
        sol: { odd: `Use no 2s: (${e[1]} + 1)(${e[2]} + 1) = ${odd}.`, even: `All factors ${all} minus odd factors ${odd} = ${all - odd}.`, square: `Each exponent must be even, giving ${e.map((x) => Math.floor(x / 2) + 1).join(' × ')} = ${sq} choices.` }[mode] };
    }],
    [2, (R) => {
      const n = R.int(40, 180), v = (p) => { let s = 0, q = p; while (q <= n) { s += Math.floor(n / q); q *= p; } return s; };
      const [name, p, k, r] = R.pick([[12, 2, 2, 3], [18, 3, 2, 2], [24, 2, 3, 3], [45, 3, 2, 5], [10, 5, 1, 2]]);
      const a = Math.min(Math.floor(v(p) / k), v(r));
      return { q: `What is the highest power of ${name} that divides ${n}!?`, a,
        sol: `${name} = ${p}${k > 1 ? sup(k) : ''} × ${r}. ${n}! contains ${v(p)} factors of ${p} and ${v(r)} of ${r}. The limit is min(⌊${v(p)}/${k}⌋, ${v(r)}) = ${a}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ N: R.int(40, 700) }), (v) => v.N % 4 !== 2 && count(1, v.N, (a) => a * a < v.N && v.N % a === 0 && (v.N / a - a) % 2 === 0) >= 3);
      const n = count(1, v.N, (a) => a * a < v.N && v.N % a === 0 && (v.N / a - a) % 2 === 0);
      return { q: `In how many ways can ${v.N} be written as a² − b², where a and b are positive integers?`, a: n,
        sol: `(a − b)(a + b) = ${v.N} and the two factors must have the same parity${v.N % 2 ? '' : ' (both even)'}. Counting unequal factor pairs that qualify gives ${n}.` };
    }],
    [2, (R) => {
      const d = R.pick([36, 45, 72, 88, 99]), A = R.int(1, 9), B = R.int(0, 9), S = [];
      for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if ((A * 10000 + a * 1000 + B * 100 + 30 + b) % d === 0) S.push([a, b]);
      if (!S.length) return QUANT.factors[3][1](R);
      const parts = { 36: '4 and 9', 45: '5 and 9', 72: '8 and 9', 88: '8 and 11', 99: '9 and 11' }[d];
      return { q: `The five-digit number ${A}p${B}3q is divisible by ${d}, where p and q are digits. How many pairs (p, q) are possible?`, a: S.length,
        sol: `Test ${parts} separately: the last digits fix q, then the digit test fixes p. Valid pairs: ${S.map((s) => `(${s})`).join(', ')}.` };
    }],
  ],
  hcf: [
    [1, (R) => {
      const [a, b, c] = R.sample([6, 8, 9, 10, 12, 14, 15, 16, 18, 20], 3), r = R.int(2, 5), L = lcm(lcm(a, b), c);
      return { q: `What is the smallest number greater than ${r} that leaves remainder ${r} when divided by each of ${a}, ${b} and ${c}?`, a: L + r,
        sol: `LCM(${a}, ${b}, ${c}) = ${L}. Add the common remainder: ${L + r}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ s: R.sample([6, 8, 9, 10, 12, 14, 15, 16, 18, 20], 3), k: R.int(1, 5) }), (v) => lcm(lcm(v.s[0], v.s[1]), v.s[2]) < 2500 && v.k < Math.min(...v.s));
      const L = v.s.reduce(lcm), a = Math.floor((9999 + v.k) / L) * L - v.k, rem = v.s.map((x) => x - v.k);
      return { q: `What is the largest four-digit number that leaves remainders ${rem.join(', ')} when divided by ${v.s.join(', ')} respectively?`, a,
        sol: `Each remainder is ${v.k} short of its divisor, so the number + ${v.k} is a multiple of LCM = ${L}. The largest such four-digit number is ${a + v.k} − ${v.k} = ${a}.` };
    }],
    [3, (R) => {
      const h = R.int(4, 15), n = R.int(9, 30), c = count(1, Math.floor((n - 1) / 2), (x) => gcd(x, n) === 1);
      return { q: `How many unordered pairs of distinct positive integers have sum ${h * n} and HCF ${h}?`, a: c,
        sol: `Write them as ${h}x and ${h}y with x + y = ${n} and x, y coprime. The values of x below ${n / 2} coprime to ${n} number ${c}.` };
    }],
    [1, (R) => {
      const g = R.int(15, 60), p = R.int(4, 12), q = R.until(() => R.int(3, 11), (q) => gcd(p, q) === 1 && q !== p);
      return { q: `A hall ${g * p} cm by ${g * q} cm is to be paved with identical square tiles, none of them cut. What is the least number of tiles needed?`, a: p * q,
        sol: `The largest tile has side HCF(${g * p}, ${g * q}) = ${g} cm. Tiles = ${p} × ${q} = ${p * q}.` };
    }],
  ],
  remainders: [
    [2, (R) => {
      const m = R.pick([7, 9, 11, 13, 15, 17]), a = R.until(() => R.int(2, 40), (a) => gcd(a, m) === 1 && a % m > 1), n = R.int(50, 400), r = powmod(a, n, m);
      let c = 1; while (powmod(a, c, m) !== 1) c++;
      return { q: `What is the remainder when ${a}${sup(n)} is divided by ${m}?`, a: r,
        sol: `${a} ≡ ${a % m} (mod ${m}) and its powers repeat every ${c}. Since ${n} ≡ ${n % c} (mod ${c}), the remainder is ${n % c ? `that of ${a % m}${sup(n % c)}` : `that of ${a % m}${sup(0)}`} = ${r}.` };
    }],
    [1, (R) => {
      const a = R.int(12, 99), b = R.int(12, 99), m = R.int(20, 300), n = R.int(20, 300), u = powmod(a, m, 10), w = powmod(b, n, 10);
      return { q: `What is the units digit of ${a}${sup(m)} + ${b}${sup(n)}?`, a: (u + w) % 10,
        sol: `Units digits repeat every 4 powers. ${a}${sup(m)} ends in ${u} and ${b}${sup(n)} ends in ${w}, so the sum ends in ${(u + w) % 10}.` };
    }],
    [2, (R) => {
      const m = R.pick([7, 8, 9, 12, 14, 15, 20, 24]), n = R.int(20, 100); let s = 0, f = 1, stop = 0;
      for (let i = 1; i <= n; i++) { f = (f * i) % m; s = (s + f) % m; if (f === 0 && !stop) stop = i; }
      return { q: `What is the remainder when 1! + 2! + 3! + … + ${n}! is divided by ${m}?`, a: s,
        sol: `From ${stop}! onward every term is a multiple of ${m}. Add only the terms before that: the remainder is ${s}.` };
    }],
    [3, (R) => {
      const [a, b] = R.pick([[7, 9], [7, 11], [8, 11], [9, 13], [11, 13], [5, 13]]), r = R.int(1, a - 1), s = R.int(1, b - 1);
      let n = 100; while (n % a !== r || n % b !== s) n++;
      return { q: `What is the smallest three-digit number that leaves remainder ${r} when divided by ${a} and ${s} when divided by ${b}?`, a: n,
        sol: `List numbers of the form ${b}k + ${s} and check division by ${a}. Solutions repeat every ${a * b}; the first with three digits is ${n}.` };
    }],
  ],
  base: [
    [1, (R) => {
      const b = R.int(5, 9), d = [R.int(1, b - 1), R.int(0, b - 1), R.int(1, b - 1)], n = d[0] * b * b + d[1] * b + d[2];
      return { q: `In base b the number ${d.join('')} equals ${n} in base 10. What is b?`, a: b, w: [b + 1, b - 1, b + 2, b + 3], f: num,
        sol: `${d[0]}b² + ${d[1]}b + ${d[2]} = ${n}, and b must exceed ${Math.max(...d)}. This gives b = ${b}.` };
    }],
    [1, (R) => {
      const d = R.int(2, 7);
      return { q: `How many two-digit numbers are there which decrease by ${9 * d} when their digits are reversed? (Reversals such as 40 → 04 = 4 count.)`, a: 10 - d,
        sol: `(10a + b) − (10b + a) = 9(a − b) = ${9 * d}, so a − b = ${d}. a runs from ${d} to 9: ${10 - d} numbers.` };
    }],
    [2, (R) => {
      const s = R.int(6, 20), n = count(100, 999, (x) => String(x).split('').reduce((a, c) => a + +c, 0) === s);
      return { q: `How many three-digit numbers have digits that add up to ${s}?`, a: n,
        sol: `Fix the hundreds digit h from 1 to 9 and count pairs of digits adding to ${s} − h (for a target t ≤ 9 there are t + 1 pairs; for t > 9 there are 19 − t). The total is ${n}.` };
    }],
    [2, (R) => {
      const n = R.int(120, 900), T = 9 + 180 + (n - 99) * 3;
      return { q: `The pages of a book are numbered from 1, using ${num(T)} digits in all. How many pages does it have?`, a: n,
        sol: `Pages 1–9 use 9 digits and 10–99 use 180. The remaining ${num(T - 189)} digits make ${(T - 189) / 3} three-digit pages: 99 + ${n - 99} = ${n}.` };
    }],
  ],
  triangles: [
    [1, (R) => {
      const [a, b, c] = R.pick(TRIP), k = R.pick([1, 2, 3, 4]), r = ((a + b - c) * k) / 2;
      return { q: `The two shorter sides of a right triangle are ${a * k} cm and ${b * k} cm. What is the radius of its incircle, in cm?`, a: r, w: [(c * k) / 2, r + 1, r * 2, r + 2], f: num,
        sol: `The hypotenuse is ${c * k}. For a right triangle, inradius = (sum of legs − hypotenuse)/2 = (${a * k} + ${b * k} − ${c * k})/2 = ${num(r)}.` };
    }],
    [3, (R) => {
      const a = R.int(5, 14), b = a + R.int(1, 7), acute = R.pick([true, false]);
      const kind = (c) => { const s = [a, b, c].sort((x, y) => x - y); return Math.sign(s[0] ** 2 + s[1] ** 2 - s[2] ** 2); };
      const n = count(b - a + 1, a + b - 1, (c) => kind(c) === (acute ? 1 : -1));
      return { q: `Two sides of a triangle are ${a} and ${b}, and the third side is an integer. For how many values of the third side is the triangle ${acute ? 'acute' : 'obtuse'}-angled?`, a: n,
        sol: `The third side c lies from ${b - a + 1} to ${a + b - 1}. The triangle is right-angled at c² = ${b * b - a * a} and c² = ${a * a + b * b}. It is acute strictly between these and obtuse outside: ${n} integers are ${acute ? 'acute' : 'obtuse'}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ m: R.int(1, 5), n: R.int(1, 5), p: R.int(1, 5), q: R.int(1, 5), A: R.int(4, 30) * 6 }), (v) => gcd(v.m, v.n) === 1 && gcd(v.p, v.q) === 1 && isInt((v.A * v.m * v.q) / ((v.m + v.n) * (v.p + v.q))));
      const a = (v.A * v.m * v.q) / ((v.m + v.n) * (v.p + v.q));
      return { q: `In triangle ABC, D lies on BC with BD : DC = ${v.m} : ${v.n}, and E lies on AD with AE : ED = ${v.p} : ${v.q}. If the area of ABC is ${v.A}, what is the area of triangle BDE?`, a: Math.round(a),
        sol: `Triangles sharing a height have areas in the ratio of their bases. ABD = ${v.m}/${v.m + v.n} of ${v.A} = ${num((v.A * v.m) / (v.m + v.n))}; BDE = ${v.q}/${v.p + v.q} of that = ${num(a)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(6, 30), b: R.int(6, 30), c: R.int(6, 30) }), (v) => v.a < v.b + v.c - 1 && v.b < v.a + v.c && v.c < v.a + v.b && v.b !== v.c && isInt((v.a * v.c) / (v.b + v.c)));
      const x = Math.round((v.a * v.c) / (v.b + v.c));
      return { q: `In triangle ABC, AB = ${v.c}, AC = ${v.b} and BC = ${v.a}. The bisector of angle A meets BC at D. What is BD?`, a: x,
        sol: `The bisector divides BC in the ratio AB : AC = ${ratio(v.c, v.b)}. BD = ${v.a} × ${v.c}/${v.b + v.c} = ${x}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(6, 26), b: R.int(6, 26), c: R.int(6, 26) }), (v) => v.a < v.b + v.c && v.b < v.a + v.c && v.c < v.a + v.b && v.b !== v.c && isInt(Math.sqrt((2 * v.b ** 2 + 2 * v.c ** 2 - v.a ** 2) / 4)));
      const m = Math.round(Math.sqrt((2 * v.b ** 2 + 2 * v.c ** 2 - v.a ** 2) / 4));
      return { q: `In triangle PQR, PQ = ${v.c}, PR = ${v.b} and QR = ${v.a}. How long is the median from P?`, a: m,
        sol: `Apollonius: PQ² + PR² = 2(m² + (QR/2)²). So ${v.c ** 2 + v.b ** 2} = 2m² + ${num((v.a * v.a) / 2)}, m = ${m}.` };
    }],
  ],
  circles: [
    [2, (R) => {
      const [r, pairs] = R.pick([[25, [[7, 24], [15, 20]]], [65, [[16, 63], [25, 60], [33, 56], [39, 52]]], [50, [[14, 48], [30, 40]]]]), [x, y] = R.sample(pairs, 2), opp = R.pick([true, false]);
      const a = opp ? x[0] + y[0] : Math.abs(x[0] - y[0]);
      return { q: `Two parallel chords of lengths ${2 * x[1]} and ${2 * y[1]} lie on ${opp ? 'opposite sides' : 'the same side'} of the centre of a circle of radius ${r}. How far apart are they?`, a,
        sol: `Distances from the centre are √(${r}² − ${x[1]}²) = ${x[0]} and √(${r}² − ${y[1]}²) = ${y[0]}. On ${opp ? 'opposite sides, add' : 'the same side, subtract'}: ${a}.` };
    }],
    [2, (R) => {
      const v = R.until(() => { const [p, q, h] = R.pick(TRIP), k = R.int(1, 3); return { d: h * k, diff: p * k, t: q * k, s: R.int(1, 12) }; }, (v) => v.diff + 2 * v.s <= v.d);
      return { q: `Two circles have radii ${v.s + v.diff} cm and ${v.s} cm, and their centres are ${v.d} cm apart. How long is a direct common tangent, in cm?`, a: v.t,
        sol: `Direct common tangent = √(d² − (R − r)²) = √(${v.d}² − ${v.diff}²) = ${v.t} cm.` };
    }],
    [1, (R) => {
      const v = R.until(() => ({ a: R.int(2, 16), b: R.int(3, 40) }), (v) => isInt(Math.sqrt(v.a * (v.a + v.b))));
      const t = Math.round(Math.sqrt(v.a * (v.a + v.b)));
      return { q: `From a point P outside a circle, a tangent PT and a line cutting the circle at A and B (A nearer to P) are drawn. If PA = ${v.a} and AB = ${v.b}, what is PT?`, a: t,
        sol: `PT² = PA × PB = ${v.a} × ${v.a + v.b} = ${t * t}, so PT = ${t}. Use the whole length PB, not AB.` };
    }],
    [1, (R) => {
      const x = R.int(102, 158);
      return { q: `AB is a diameter of a circle and C, D are points on the circle such that ABCD is a cyclic quadrilateral. If angle ADC = ${x}°, what is angle BAC in degrees?`, a: x - 90, w: [180 - x, x / 2, x - 80, 90 - (180 - x) / 2], f: num,
        sol: `Opposite angles add to 180°, so angle ABC = ${180 - x}°. Angle ACB = 90° (angle in a semicircle). Angle BAC = 90 − ${180 - x} = ${x - 90}°.` };
    }],
  ],
  polygons: [
    [1, (R) => {
      const n = R.int(7, 20), d = (n * (n - 3)) / 2;
      return { q: `A regular polygon has ${d} diagonals. What is the size of each interior angle, in degrees?`, a: 180 - 360 / n, w: [360 / n, 180 - 360 / (n + 1), 180 - 360 / (n - 1), 180 - 360 / (n + 3)], f: num,
        sol: `n(n − 3)/2 = ${d} gives n = ${n}. Interior angle = 180 − 360/${n} = ${num(180 - 360 / n)}°.` };
    }],
    [1, (R) => {
      const [a, b, c] = R.pick(TRIP), k = R.int(1, 4);
      return { q: `A rhombus has side ${c * k} cm and one diagonal ${2 * a * k} cm. What is its area in cm²?`, a: 2 * a * b * k * k,
        sol: `Half-diagonals and side form a right triangle: ${a * k}, ${b * k}, ${c * k}. The diagonals are ${2 * a * k} and ${2 * b * k}, so area = half their product = ${2 * a * b * k * k}.` };
    }],
    [2, (R) => {
      const [p, h, c] = R.pick(TRIP), k = R.pick([1, 2]), s = R.int(4, 25);
      return { q: `An isosceles trapezium has parallel sides ${s + 2 * p * k} cm and ${s} cm and slant sides of ${c * k} cm each. What is its area in cm²?`, a: (s + p * k) * h * k,
        sol: `Drop perpendiculars: each end triangle has base ${p * k} and hypotenuse ${c * k}, so the height is ${h * k}. Area = ½(${s + 2 * p * k} + ${s}) × ${h * k} = ${(s + p * k) * h * k}.` };
    }],
    [2, (R) => {
      const k = R.int(4, 40);
      return { q: `The midpoints of the sides of a regular hexagon of area ${4 * k} cm² are joined in order to form a smaller hexagon. What is the area of the smaller hexagon in cm²?`, a: 3 * k,
        sol: `The new side is √3/2 of the old side, so the area ratio is 3/4: ${4 * k} × 3/4 = ${3 * k}.` };
    }],
  ],
  coord: [
    [2, (R) => {
      const p = R.int(-5, 5), q = R.int(-5, 5), k = R.int(3, 12);
      return { q: `What is the area of the region |x${cst(-p)}| + |y${cst(-q)}| ≤ ${k}?`.replace(/\|(x|y)\|/g, '|$1|'), a: 2 * k * k,
        sol: `It is a square with diagonals ${2 * k} each, wherever the centre is. Area = ½ × ${2 * k} × ${2 * k} = ${2 * k * k}.` };
    }],
    [1, (R) => {
      const v = R.until(() => Array.from({ length: 6 }, () => R.int(-6, 9)), (v) => Math.abs((v[2] - v[0]) * (v[5] - v[1]) - (v[4] - v[0]) * (v[3] - v[1])) > 8);
      const A = Math.abs((v[2] - v[0]) * (v[5] - v[1]) - (v[4] - v[0]) * (v[3] - v[1])) / 2;
      return { q: `What is the area of the triangle with vertices (${v[0]}, ${v[1]}), (${v[2]}, ${v[3]}) and (${v[4]}, ${v[5]})?`, a: A, w: [2 * A, A + 1.5, A - 1, A + 3], f: num,
        sol: `Shift the first vertex to the origin: the other two become (${v[2] - v[0]}, ${v[3] - v[1]}) and (${v[4] - v[0]}, ${v[5] - v[1]}). Area = ½|x₁y₂ − x₂y₁| = ${num(A)}.` };
    }],
    [1, (R) => {
      const m = R.until(() => R.int(-4, 5), (m) => m !== 0), x = R.int(-4, 4), y = R.int(-6, 8), a = x + R.int(1, 4), k = a + R.int(1, 5);
      return { q: `The points (${x}, ${y}), (${a}, ${y + m * (a - x)}) and (${k}, t) lie on one line. What is t?`, a: y + m * (k - x),
        sol: `Slope = ${m}. From (${x}, ${y}), t = ${y} + (${m})(${k - x}) = ${y + m * (k - x)}.` };
    }],
    [3, (R) => {
      const r2 = R.pick([25, 50, 65, 85, 100, 125, 130, 145, 169, 170]); let n = 0;
      for (let x = -13; x <= 13; x++) for (let y = -13; y <= 13; y++) if (x * x + y * y === r2) n++;
      return { q: `How many points with integer coordinates lie on the circle x² + y² = ${r2}?`, a: n,
        sol: `Write ${r2} as a sum of two squares in every way, then count signs and order (points on the axes count 4, pairs like (a, a) count 4, others 8). Total ${n}.` };
    }],
  ],
  mensuration: [
    [1, (R) => {
      const v = R.until(() => ({ R: R.int(3, 15), r: R.int(1, 6), h: R.int(1, 12) }), (v) => { const n = (4 * v.R ** 3) / (v.r ** 2 * v.h); return isInt(n) && n > 3 && n < 1500; });
      const n = Math.round((4 * v.R ** 3) / (v.r ** 2 * v.h));
      return { q: `A solid metal sphere of radius ${v.R} cm is melted and recast into cones of base radius ${v.r} cm and height ${v.h} cm. How many cones are made?`, a: n,
        sol: `(4/3)π·${v.R}³ ÷ (1/3)π·${v.r}²·${v.h} = 4 × ${v.R ** 3} ÷ ${v.r * v.r * v.h} = ${n}.` };
    }],
    [2, (R) => {
      const [a, b, c] = [R.int(3, 7), R.int(4, 8), R.int(5, 9)], m = R.int(0, 2);
      const val = [(a - 2) * (b - 2) * (c - 2), 2 * ((a - 2) * (b - 2) + (b - 2) * (c - 2) + (a - 2) * (c - 2)), 4 * (a + b + c - 6)][m];
      return { q: `A ${a} × ${b} × ${c} cm block is painted on all faces and cut into 1 cm cubes. How many of the small cubes have exactly ${['no', 'one', 'two'][m]} painted face${m === 1 ? '' : 's'}?`, a: val,
        sol: [`Strip a layer from every side: ${a - 2} × ${b - 2} × ${c - 2} = ${val}.`, `Face interiors: 2[${a - 2}·${b - 2} + ${b - 2}·${c - 2} + ${a - 2}·${c - 2}] = ${val}.`, `Edges without corners: 4[${a - 2} + ${b - 2} + ${c - 2}] = ${val}.`][m] };
    }],
    [2, (R) => {
      const k = R.int(2, 4), n = R.int(2, 15), small = n * 2;
      return { q: `A cone is cut by a plane parallel to its base at 1/${k} of its height from the apex. The small cone cut off has volume ${small} cm³. What is the volume of the remaining frustum, in cm³?`, a: small * (k ** 3 - 1),
        sol: `Volumes scale as the cube of height: whole = ${k}³ × ${small} = ${small * k ** 3}. Frustum = ${small * k ** 3} − ${small} = ${small * (k ** 3 - 1)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ R: R.int(6, 20), r: R.int(2, 6), n: R.int(3, 40) }), (v) => { const h = (4 * v.n * v.r ** 3) / (3 * v.R ** 2); return isInt(h) && h > 0; });
      const h = Math.round((4 * v.n * v.r ** 3) / (3 * v.R ** 2));
      return { q: `${v.n} iron balls of radius ${v.r} cm are dropped into a cylindrical jar of radius ${v.R} cm partly filled with water, and are fully covered. By how many cm does the water rise?`, a: h,
        sol: `Volume displaced: ${v.n} × (4/3)π·${v.r}³ = π·${v.R}²·h, so h = ${h} cm.` };
    }],
  ],
  trig: [
    [2, (R) => {
      const d = R.int(5, 60) * 2;
      return { q: `The angle of elevation of the top of a tower is 30°. After walking ${d} m straight towards it, the angle is 60°. How tall is the tower?`, a: `${d / 2}√3 m`, w: [`${d}√3 m`, `${d / 2} m`, `${d}/√3 m`, `${d + 10} m`],
        sol: `With height h, the distances are h√3 and h/√3. Their difference 2h/√3 = ${d}, so h = ${d / 2}√3 m.` };
    }],
    [1, (R) => {
      const [a, b, c] = R.pick(TRIP), k = R.int(-6, 9);
      return { q: `What is the maximum value of ${a} sin θ + ${b} cos θ${cst(k)}?`, a: c + k,
        sol: `a sin θ + b cos θ is at most √(a² + b²) = √(${a * a} + ${b * b}) = ${c}. Adding ${k} gives ${c + k}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(2, 9), q: R.int(2, 9) }), (v) => v.p < v.q && gcd(v.p, v.q) === 1);
      // tan = p/q ; (a sin + b cos)/(a sin - b cos)
      const [a, b] = R.until(() => [R.int(1, 7), R.int(1, 7)], ([a, b]) => a * v.p !== b * v.q);
      const N = a * v.p + b * v.q, D = a * v.p - b * v.q;
      return { q: `If tan θ = ${v.p}/${v.q}, what is (${a === 1 ? '' : a} sin θ + ${b === 1 ? '' : b} cos θ) / (${a === 1 ? '' : a} sin θ − ${b === 1 ? '' : b} cos θ)?`.replace(/\( /g, '('), a: fr(N, D), w: [fr(-N, D), fr(D, N), fr(N + 1, D), fr(N, D - 1 || -2)],
        sol: `Divide top and bottom by cos θ: (${a}·${v.p}/${v.q} + ${b}) / (${a}·${v.p}/${v.q} − ${b}) = ${fr(N, D)}.` };
    }],
  ],
  pnc: [
    [2, (R) => {
      const w = R.pick(['MONDAY', 'ORANGE', 'TRIANGLE', 'DAUGHTER', 'PENCIL', 'EQUATION', 'VOWELS', 'FORMULA', 'LEARNING', 'BANANA', 'SUCCESS']);
      const rep = (s) => { const c = {}; for (const x of s) c[x] = (c[x] || 0) + 1; return Object.values(c).reduce((a, n) => a * fact(n), 1); };
      const V = [...w].filter((x) => 'AEIOU'.includes(x)), K = [...w].filter((x) => !'AEIOU'.includes(x)), a = (fact(K.length + 1) / rep(K)) * (fact(V.length) / rep(V));
      return { q: `In how many arrangements of the letters of ${w} do all the vowels stand together?`, a,
        sol: `Treat the ${V.length} vowels as one block: ${K.length + 1} objects arranged in ${K.length + 1}!${rep(K) > 1 ? ` ÷ ${rep(K)}` : ''} = ${num(fact(K.length + 1) / rep(K))} ways. Inside the block: ${num(fact(V.length) / rep(V))} ways. Product ${num(a)}.` };
    }],
    [2, (R) => {
      const k = R.int(3, 5), m = R.int(1, 3), n = k * m + R.int(4, 10), a = C(n - k * m + k - 1, k - 1);
      return { q: `In how many ways can ${n} identical sweets be given to ${k} children so that each gets at least ${m}?`, a,
        sol: `Hand out ${m} each first, leaving ${n - k * m}. Distribute these freely: C(${n - k * m + k - 1}, ${k - 1}) = ${num(a)}.` };
    }],
    [2, (R) => {
      const m = R.int(5, 8), w = R.int(4, 7), k = R.pick([4, 5]), l = 2; let a = 0; for (let i = l; i <= k; i++) a += C(w, i) * C(m, k - i);
      const wrong = C(w, l) * C(m + w - l, k - l);
      return { q: `A committee of ${k} is to be formed from ${m} men and ${w} women with at least ${l} women. In how many ways can this be done?`, a, w: [wrong, C(m + w, k), a + C(m, k), a - C(w, k)], f: num,
        sol: `Add the cases by number of women: ${Array.from({ length: k - l + 1 }, (_, i) => `C(${w},${i + l})·C(${m},${k - i - l})`).join(' + ')} = ${num(a)}. Picking ${l} women first and then anyone double-counts (${num(wrong)}).` };
    }],
    [3, (R) => {
      const x = R.int(4, 6), y = R.int(3, 6), p = R.int(1, x - 1), q = R.int(1, y - 1), all = C(x + y, x), thr = C(p + q, p) * C(x - p + y - q, x - p);
      return { q: `On a street grid you walk from (0, 0) to (${x}, ${y}), always moving one block right or up. The crossing at (${p}, ${q}) is closed. How many routes are possible?`, a: all - thr,
        sol: `All routes: C(${x + y}, ${x}) = ${all}. Routes through the closed crossing: C(${p + q}, ${p}) × C(${x - p + y - q}, ${x - p}) = ${thr}. Allowed: ${all - thr}.` };
    }],
    [2, (R) => {
      const ds = [0, ...R.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 5)].sort(), div = R.pick([5, 2]);
      if (div === 5 && !ds.includes(5)) { ds.splice(ds.length - 1, 1, 5); ds.sort(); }
      const u = [...new Set(ds)], nums = u.flatMap((a) => u.flatMap((b) => u.flatMap((c) => u.map((d) => [a, b, c, d])))).filter((t) => t[0] && new Set(t).size === 4 && t[3] % div === 0).length;
      return { q: `How many four-digit numbers divisible by ${div} can be formed from the digits ${u.join(', ')} without repeating a digit?`, a: nums,
        sol: `Split on the last digit. If it is 0, the first three places fill freely from ${u.length - 1} digits. If it is another allowed digit, the first place cannot be 0. The total is ${nums}.` };
    }],
  ],
  prob: [
    [1, (R) => {
      const a = R.int(3, 8), b = R.int(2, 7), n = a + b, N = C(a, 2) + C(b, 2), D = C(n, 2);
      return { q: `Two balls are drawn together from a bag of ${a} red and ${b} blue balls. What is the probability that they are the same colour?`, a: fr(N, D), w: [fr(D - N, D), fr(a * a + b * b, n * n), fr(C(a, 2), D), fr(N + 1, D)],
        sol: `[C(${a},2) + C(${b},2)] / C(${n},2) = ${N}/${D} = ${fr(N, D)}.` };
    }],
    [2, (R) => {
      const d = R.sample([2, 3, 4, 5, 6], 3), N = d.reduce((a, x) => a * (x - 1), 1), D = d.reduce((a, x) => a * x, 1);
      return { q: `Three students solve a problem independently with probabilities 1/${d[0]}, 1/${d[1]} and 1/${d[2]}. What is the probability that the problem gets solved?`, a: fr(D - N, D), w: [fr(N, D), fr(1, D), fr(D - N - 1, D), fr(D - N + 1, D + 1)],
        sol: `It stays unsolved only if all three fail: ${d.map((x) => `${x - 1}/${x}`).join(' × ')} = ${fr(N, D)}. So the answer is 1 − ${fr(N, D)} = ${fr(D - N, D)}.` };
    }],
    [1, (R) => {
      const s = R.int(5, 13); let n = 0; for (let i = 1; i < 7; i++) for (let j = 1; j < 7; j++) for (let k = 1; k < 7; k++) if (i + j + k === s) n++;
      return { q: `Three fair dice are thrown. What is the probability that the total is ${s}?`, a: fr(n, 216), w: [fr(n + 3, 216), fr(Math.max(1, n - 2), 216), fr(n, 36 * 7), fr(1, 16)],
        sol: `Of the 216 ordered outcomes, ${n} add to ${s} (count each unordered triple with its arrangements). Probability ${fr(n, 216)}.` };
    }],
    [3, (R) => {
      const [a, b, c, d] = R.until(() => [R.int(2, 6), R.int(2, 6), R.int(2, 6), R.int(2, 6)], (v) => v[0] * v[3] !== v[1] * v[2]), N = a * (c + d), D = a * (c + d) + c * (a + b);
      return { q: `Box 1 has ${a} white and ${b} black balls; Box 2 has ${c} white and ${d} black. A box is picked at random and a ball drawn from it is white. What is the probability that it came from Box 1?`, a: fr(N, D), w: [fr(a, a + c), fr(D - N, D), fr(a, a + b), '1/2'],
        sol: `Compare the two ways of getting white: ½·${a}/${a + b} and ½·${c}/${c + d}. Box 1’s share is ${fr(N, D)}. Pooling the balls (${fr(a, a + c)}) is wrong because the boxes, not the balls, are equally likely.` };
    }],
  ],
  sets: [
    [1, (R) => {
      const v = R.until(() => ({ a: R.int(45, 85), b: R.int(35, 80) }), (v) => v.a + v.b > 105 && v.a !== v.b);
      return { q: `In a survey, ${v.a}% of people read newspaper A and ${v.b}% read newspaper B. What are the least and greatest possible percentages who read both?`, a: `${v.a + v.b - 100}% and ${Math.min(v.a, v.b)}%`, w: [`0% and ${Math.min(v.a, v.b)}%`, `${v.a + v.b - 100}% and ${Math.max(v.a, v.b)}%`, `${Math.abs(v.a - v.b)}% and ${Math.min(v.a, v.b)}%`, `0% and ${Math.max(v.a, v.b)}%`],
        sol: `The overlap is smallest when everyone reads at least one: ${v.a} + ${v.b} − 100 = ${v.a + v.b - 100}%. It is largest when the smaller group sits inside the larger: ${Math.min(v.a, v.b)}%.` };
    }],
    [2, (R) => {
      const [a, b, c, p, q, r, k] = [R.int(10, 40), R.int(10, 40), R.int(10, 40), R.int(4, 15), R.int(4, 15), R.int(4, 15), R.int(3, 12)];
      const A = a + p + q + k, B = b + p + r + k, X = c + q + r + k, T = a + b + c + p + q + r + k;
      return { q: `Each of ${T} students plays at least one of cricket, football and hockey. ${A} play cricket, ${B} football, ${X} hockey, and ${k} play all three. How many play exactly two games?`, a: p + q + r,
        sol: `Adding the three totals gives ${A + B + X}: those in exactly two are counted twice and those in all three, three times. ${A + B + X} − ${T} = (exactly two) + 2 × ${k}, so exactly two = ${p + q + r}.` };
    }],
    [2, (R) => {
      const N = R.int(20, 100) * 10, [x, y, z] = R.pick([[2, 3, 5], [2, 3, 7], [2, 5, 7], [3, 5, 7]]), n = count(1, N, (i) => i % x && i % y && i % z);
      return { q: `How many integers from 1 to ${N} are divisible by none of ${x}, ${y} and ${z}?`, a: n,
        sol: `Inclusion–exclusion: ${N} − (${[x, y, z].map((d) => Math.floor(N / d)).join(' + ')}) + (${[x * y, y * z, x * z].map((d) => Math.floor(N / d)).join(' + ')}) − ${Math.floor(N / (x * y * z))} = ${n}.` };
    }],
  ],
};
for (const more of [QUANT2, QUANT3, QUANT4]) for (const [topic, gens] of Object.entries(more)) (QUANT[topic] ||= []).push(...gens);
