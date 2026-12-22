// More Quant generators, in the same format as quant.js: [level, R => ({ q, a, w?, f?, sol })].
import { gcd, lcm, fact, C, isInt, num, fr, rs, count } from '../rng.js';

const pct = (x) => num(x) + '%';
const sup = (n) => `<sup>${n}</sup>`, sub = (n) => `<sub>${n}</sub>`;
const cst = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` − ${-c}`);
const powmod = (a, n, m) => { let r = 1; a %= m; while (n) { if (n & 1) r = (r * a) % m; a = (a * a) % m; n = Math.floor(n / 2); } return r; };

export const QUANT2 = {
  percent: [
    [1, (R) => {
      const [p, x] = R.pick([[25, 20], [60, 37.5], [100, 50], [150, 60], [300, 75], [400, 80]]), [A, B] = R.pick([['Asha', 'Bela'], ['Karan', 'Dev'], ['Mira', 'Noor']]);
      return { q: `${A} earns ${p}% more than ${B}. By what percentage does ${B} earn less than ${A}?`, a: x, w: [p, x + 5, x - 7.5, x + 12.5], f: pct,
        sol: `Let ${B} earn 100, so ${A} earns ${100 + p}. The gap of ${p} is now measured against ${100 + p}: ${p}/${100 + p} = ${pct(x)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ f: R.pick([75, 80, 84, 85, 88, 90]), d: R.pick([10, 15, 20, 25, 40]), N: R.int(4, 60) * 10 }), (v) => isInt((v.N * (100 - v.f)) / (100 - v.d)));
      const a = Math.round((v.N * (100 - v.f)) / (100 - v.d));
      return { q: `Fresh grapes are ${v.f}% water by weight and dried grapes are ${v.d}% water. How many kilograms of dried grapes can be made from ${v.N} kg of fresh grapes?`, a,
        sol: `Only water leaves, so the pulp is unchanged. Pulp = ${100 - v.f}% of ${v.N} = ${num((v.N * (100 - v.f)) / 100)} kg. That is ${100 - v.d}% of the dried weight, which is therefore ${a} kg.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ x: R.pick([10, 20, 25, 30, 40, 50]), y: R.pick([10, 20, 25, 30, 40]), s: R.pick([20, 25, 30, 40, 50, 60]) }), (v) => v.x !== v.y && isInt((v.s * v.x + (100 - v.s) * -v.y) / 100) && v.s * v.x !== (100 - v.s) * v.y);
      const net = (v.s * v.x - (100 - v.s) * v.y) / 100;
      return { q: `Food takes up ${v.s}% of a family’s budget. Food prices rise by ${v.x}% while the price of everything else falls by ${v.y}%. If the family buys exactly the same things, by what percentage does its spending change?`, a: net, w: [v.x - v.y, -net, net + 5, net - 4], f: (x) => (x === 0 ? 'No change' : `${x > 0 ? 'Rises' : 'Falls'} by ${num(Math.abs(x))}%`),
        sol: `Take the budget as 100. Food goes from ${v.s} to ${num(v.s * (1 + v.x / 100))} and the rest from ${100 - v.s} to ${num((100 - v.s) * (1 - v.y / 100))}. The total is ${num(100 + net)}.` };
    }],
  ],
  pl: [
    [2, (R) => {
      const v = R.until(() => ({ n: R.int(3, 20), N: R.int(15, 80) }), (v) => v.n < v.N && isInt((100 * v.n) / (v.N - v.n)) && (100 * v.n) / (v.N - v.n) <= 60);
      const x = (100 * v.n) / (v.N - v.n);
      return { q: `By selling ${v.N} pens a shopkeeper gains an amount equal to the selling price of ${v.n} pens. What is the profit percentage?`, a: x, w: [(100 * v.n) / v.N, (100 * v.n) / (v.N + v.n), x + 5, x - 4], f: pct,
        sol: `Let each pen sell for ₹1. Sales are ${v.N}, the profit is ${v.n}, so the cost is ${v.N - v.n}. Profit = ${v.n}/${v.N - v.n} = ${x}%.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ x: R.pick([4, 5, 8, 10, 12, 15, 20]), y: R.pick([5, 8, 10, 12, 15, 20, 25]), c: R.int(5, 60) * 50 }), (v) => isInt((v.c * (v.x + v.y)) / 100));
      const k = (v.c * (v.x + v.y)) / 100;
      return { q: `A lamp is sold at a loss of ${v.x}%. Had it been sold for ${rs(k)} more, there would have been a gain of ${v.y}%. What did the lamp cost, in rupees?`, a: v.c,
        sol: `Moving from ${v.x}% below cost to ${v.y}% above it is ${v.x + v.y}% of cost. So ${v.x + v.y}% of cost = ${rs(k)} and cost = ${rs(v.c)}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ b: R.int(3, 8), g: R.int(1, 3), d: R.pick([5, 10, 15, 20]), m: R.pick([40, 50, 60, 75, 80, 100]) }), (v) => { const p = (100 * v.b * (1 + v.m / 100) * (1 - v.d / 100)) / (v.b + v.g) - 100; return p > 2 && isInt(p * 4); });
      const p = (100 * v.b * (1 + v.m / 100) * (1 - v.d / 100)) / (v.b + v.g) - 100;
      return { q: `A store marks its goods ${v.m}% above cost. It gives ${v.g} free with every ${v.b} bought, and a further ${v.d}% off the bill. What is its profit percentage when a customer takes up the offer?`, a: p, w: [v.m - v.d, p + 5, p + 10, p - 2.5], f: pct,
        sol: `Let each item cost 100. The customer takes ${v.b + v.g} items (cost ${100 * (v.b + v.g)}) and pays for ${v.b} at ${100 + v.m}, less ${v.d}%: ${num(v.b * (100 + v.m) * (1 - v.d / 100))}. The profit is ${pct(p)} of cost.` };
    }],
  ],
  interest: [
    [1, (R) => {
      const v = R.until(() => ({ P: R.int(8, 60) * 250, r: R.int(4, 15), s: R.int(2, 4), t: R.int(5, 9) }), (v) => isInt((v.P * v.r) / 100));
      const i = (v.P * v.r) / 100;
      return { q: `At simple interest a sum grows to ${rs(v.P + i * v.s)} in ${v.s} years and to ${rs(v.P + i * v.t)} in ${v.t} years. What is the sum, in rupees?`, a: v.P,
        sol: `${v.t - v.s} years of interest = ${rs(i * (v.t - v.s))}, so one year gives ${rs(i)}. Take off ${v.s} years of interest from ${rs(v.P + i * v.s)}: ${rs(v.P)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(4, 30) * 500, b: R.int(4, 30) * 500, r: R.int(5, 9), s: R.int(10, 14) }), (v) => v.a !== v.b && isInt((v.a * v.r + v.b * v.s) / 100));
      const I = (v.a * v.r + v.b * v.s) / 100, T = v.a + v.b;
      return { q: `Rohit invests ${rs(T)} in two parts, one at ${v.r}% and the other at ${v.s}% simple interest a year. Together they earn ${rs(I)} in a year. How much is invested at ${v.r}%, in rupees?`, a: v.a,
        sol: `If all of it earned ${v.s}% the interest would be ${rs((T * v.s) / 100)}. The shortfall of ${rs((T * v.s) / 100 - I)} comes from the ${v.s - v.r}% less earned on the first part: ${rs(v.a)}.` };
    }],
  ],
  ratio: [
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(2, 9), b: R.int(3, 12), x: R.int(2, 12), k: R.int(3, 30) }), (v) => v.a < v.b && gcd(v.a, v.b) === 1 && gcd(v.a * v.x + v.k, v.b * v.x + v.k) > 3);
      const p = v.a * v.x + v.k, q = v.b * v.x + v.k, g = gcd(p, q);
      return { q: `Two numbers are in the ratio ${v.a} : ${v.b}. When ${v.k} is added to each, the ratio becomes ${p / g} : ${q / g}. What is the larger number?`, a: v.b * v.x,
        sol: `Write them as ${v.a}x and ${v.b}x. Then ${q / g}(${v.a}x + ${v.k}) = ${p / g}(${v.b}x + ${v.k}), which gives x = ${v.x}. The larger is ${v.b * v.x}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ k: R.int(2, 12), x: R.int(2, 8), z: R.int(2, 9), X: R.int(2, 10), Z: R.int(2, 9) }), (v) => v.x !== v.X && v.z !== v.Z && isInt((v.k * v.x ** 2) / v.z) && isInt((v.k * v.X ** 2) / v.Z));
      const y = (v.k * v.x ** 2) / v.z, Y = (v.k * v.X ** 2) / v.Z;
      return { q: `y varies directly as the square of x and inversely as z. When x = ${v.x} and z = ${v.z}, y = ${y}. What is y when x = ${v.X} and z = ${v.Z}?`, a: Y,
        sol: `y = kx²/z. From the first set, k = ${y} × ${v.z} ÷ ${v.x ** 2} = ${v.k}. Then y = ${v.k} × ${v.X ** 2} ÷ ${v.Z} = ${Y}.` };
    }],
  ],
  average: [
    [1, (R) => {
      const n = R.int(3, 12) * 2 + 1, m = R.int(20, 90) * 2 + 1;
      return { q: `The average of ${n} consecutive odd numbers is ${m}. What is the largest of them?`, a: m + n - 1,
        sol: `The average is the middle number, with ${(n - 1) / 2} numbers above it, each 2 more than the last. Largest = ${m} + 2 × ${(n - 1) / 2} = ${m + n - 1}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(50, 85), b: R.int(50, 85), c: R.int(50, 85), k: R.int(2, 9) }), (v) => { const D = 4 * v.b - 3 * v.a, A = 3 * v.a - (4 * v.c - 2 * D - v.k); return v.a !== v.b && D > 40 && D < 110 && A > 40 && A < 110; });
      const D = 4 * v.b - 3 * v.a, E = D + v.k, BC = 4 * v.c - D - E, A = 3 * v.a - BC;
      return { q: `The average weight of A, B and C is ${v.a} kg. When D joins them the average becomes ${v.b} kg. E, who weighs ${v.k} kg more than D, then replaces A, and the average of B, C, D and E is ${v.c} kg. What is A’s weight in kg?`, a: A,
        sol: `D = 4 × ${v.b} − 3 × ${v.a} = ${D}, so E = ${E}. B + C = 4 × ${v.c} − ${D} − ${E} = ${BC}. A = ${3 * v.a} − ${BC} = ${A}.` };
    }],
  ],
  mixture: [
    [1, (R) => {
      const v = R.until(() => ({ V: R.int(4, 40) * 5, m: R.pick([60, 70, 75, 80, 90]), n: R.pick([40, 45, 50, 60, 64, 72]) }), (v) => v.m > v.n && isInt((v.V * v.m) / v.n));
      const x = (v.V * v.m) / v.n - v.V;
      return { q: `How many litres of water must be added to ${v.V} litres of a mixture that is ${v.m}% milk, so that it becomes ${v.n}% milk?`, a: Math.round(x),
        sol: `The milk stays at ${num((v.V * v.m) / 100)} litres. It must be ${v.n}% of the new total, which is ${num(v.V + x)} litres. Water added = ${num(x)} litres.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(5, 9) * 10, q: R.int(1, 4) * 10, r: R.int(5, 17) * 5, N: R.int(4, 30) * 5 }), (v) => v.r < v.p && v.r > v.q && isInt((v.N * (v.r - v.q)) / (v.p - v.q)));
      const x = (v.N * (v.r - v.q)) / (v.p - v.q);
      return { q: `A chemist mixes a ${v.p}% acid solution with a ${v.q}% acid solution to get ${v.N} litres of ${v.r}% acid. How many litres of the ${v.p}% solution are used?`, a: Math.round(x),
        sol: `By alligation the parts are (${v.r} − ${v.q}) : (${v.p} − ${v.r}) = ${v.r - v.q} : ${v.p - v.r}. The stronger solution is ${v.r - v.q}/${v.p - v.q} of ${v.N} = ${num(x)} litres.` };
    }],
  ],
  work: [
    [2, (R) => {
      const v = R.until(() => ({ k: R.int(2, 5), d: R.int(4, 60) }), (v) => isInt(v.d / (v.k - 1)) && isInt((v.k * v.d) / (v.k * v.k - 1)));
      const A = v.d / (v.k - 1), B = A * v.k, T = (v.k * v.d) / (v.k * v.k - 1);
      return { q: `Priya works ${['', '', 'twice', '3 times', '4 times', '5 times'][v.k]} as fast as Neel and finishes a job in ${v.d} days fewer than he does. In how many days can they finish it together?`, a: Math.round(T),
        sol: `Their times are in the ratio 1 : ${v.k}, so ${v.d} days is ${v.k - 1} part${v.k > 2 ? 's' : ''}. So Priya takes ${A} days and Neel ${B}. Together: (${A} × ${B}) ÷ (${A} + ${B}) = ${num(T)} days.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ M: R.int(8, 40), D: R.int(12, 40), d: R.int(3, 15), x: R.int(2, 15) }), (v) => v.d < v.D && v.x < v.M / 2 && isInt((v.M * (v.D - v.d)) / (v.M - v.x)));
      const rest = (v.M * (v.D - v.d)) / (v.M - v.x);
      return { q: `${v.M} workers can finish a job in ${v.D} days. After ${v.d} days, ${v.x} of them leave. How many days does the whole job take?`, a: v.d + rest,
        sol: `Work left = ${v.M} × ${v.D - v.d} = ${v.M * (v.D - v.d)} worker-days. ${v.M - v.x} workers need ${rest} more days. Total = ${v.d} + ${rest} = ${v.d + rest}.` };
    }],
  ],
  tsd: [
    [1, (R) => {
      const v = R.until(() => ({ b: R.int(3, 9), a: R.int(2, 8), m: R.int(4, 30) }), (v) => v.a < v.b && gcd(v.a, v.b) === 1 && isInt((v.m * v.a) / (v.b - v.a)));
      const t = (v.m * v.a) / (v.b - v.a);
      return { q: `Walking at ${v.a}/${v.b} of the usual speed, a student reaches school ${v.m} minutes late. What is the usual time for the walk, in minutes?`, a: t,
        sol: `Time becomes ${v.b}/${v.a} of usual, so the extra is ${v.b - v.a}/${v.a} of the usual time. ${v.b - v.a}/${v.a} × t = ${v.m} gives t = ${t}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ u: R.int(6, 14) * 5, w: R.int(8, 20) * 5, t: R.pick([10, 12, 15, 20, 24, 30, 40]) }), (v) => v.w > v.u && isInt((v.w * v.u * v.t) / (60 * (v.w - v.u))));
      const d = (v.w * v.u * v.t) / (60 * (v.w - v.u));
      return { q: `A thief drives off at ${v.u} km/h. ${v.t} minutes later the police set out from the same place along the same road at ${v.w} km/h. How many kilometres from the start is the thief caught?`, a: Math.round(d),
        sol: `The thief’s lead is ${v.u} × ${v.t}/60 = ${num((v.u * v.t) / 60)} km and closes at ${v.w - v.u} km/h. The police drive ${v.w} × lead ÷ ${v.w - v.u} = ${num(d)} km.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ D: R.int(6, 40) * 10, u: R.int(4, 12) * 5, w: R.int(4, 12) * 5, b: R.int(12, 30) * 5 }), (v) => isInt(v.D / (v.u + v.w)) === false && isInt((v.b * v.D) / (v.u + v.w)) && v.b > Math.max(v.u, v.w));
      const d = (v.b * v.D) / (v.u + v.w);
      return { q: `Two trains ${v.D} km apart approach each other on one track at ${v.u} km/h and ${v.w} km/h. A bird flies back and forth between them at ${v.b} km/h until they meet. How many kilometres does the bird fly?`, a: Math.round(d),
        sol: `Ignore the zigzag. The trains meet after ${v.D} ÷ ${v.u + v.w} hours, and the bird flies all that time: ${v.b} × ${v.D} ÷ ${v.u + v.w} = ${num(d)} km.` };
    }],
  ],
  races: [
    [1, (R) => {
      const v = R.until(() => ({ p: R.int(8, 30) * 10, q: R.int(8, 30) * 10, u: R.int(4, 10) * 9, w: R.int(4, 10) * 9 }), (v) => isInt(((v.p + v.q) * 18) / (5 * (v.u + v.w))));
      const t = ((v.p + v.q) * 18) / (5 * (v.u + v.w));
      return { q: `Two trains, ${v.p} m and ${v.q} m long, run in opposite directions on parallel tracks at ${v.u} km/h and ${v.w} km/h. In how many seconds do they pass each other completely?`, a: Math.round(t),
        sol: `Together they cover ${v.p + v.q} m at ${v.u + v.w} km/h = ${num(((v.u + v.w) * 5) / 18)} m/s. Time = ${num(t)} seconds.` };
    }],
    [2, (R) => {
      const h = R.int(1, 11), m = R.int(1, 29) * 2, x = Math.abs(30 * h - 5.5 * m), a = Math.min(x, 360 - x);
      if (a < 5) return QUANT2.races[1][1](R);
      return { q: `What is the smaller angle, in degrees, between the hands of a clock at ${h}:${String(m).padStart(2, '0')}?`, a,
        sol: `The hour hand is at 30 × ${h} + ${m}/2 = ${30 * h + m / 2}° and the minute hand at 6 × ${m} = ${6 * m}°. They are ${x}° apart${x > 180 ? `, so the smaller angle is 360 − ${x} = ${a}°` : ''}.` };
    }],
  ],
  linear: [
    [1, (R) => {
      const g = R.int(6, 40), h = R.int(6, 40);
      return { q: `A farm has goats and hens, ${g + h} heads and ${4 * g + 2 * h} legs in all. How many goats are there?`, a: g,
        sol: `If all were hens there would be ${2 * (g + h)} legs. Each goat adds 2 more, so goats = (${4 * g + 2 * h} − ${2 * (g + h)}) ÷ 2 = ${g}.` };
    }],
    [2, (R) => {
      const x = R.int(2, 12), y = R.int(2, 12), z = R.int(2, 12);
      return { q: `If x + y = ${x + y}, y + z = ${y + z} and z + x = ${z + x}, what is xyz?`, a: x * y * z,
        sol: `Adding all three, x + y + z = ${x + y + z}. Subtract each equation in turn: z = ${z}, x = ${x}, y = ${y}. The product is ${x * y * z}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(2, 9), b: R.int(2, 9), n: R.int(40, 160) }), (v) => v.a < v.b && gcd(v.a, v.b) === 1);
      const all = []; for (let x = 0; v.a * x <= v.n; x++) if ((v.n - v.a * x) % v.b === 0) all.push(x + (v.n - v.a * x) / v.b);
      if (all.length < 3) return QUANT2.linear[2][1](R);
      return { q: `A courier has exactly ${v.n} kg of goods to pack in boxes that hold ${v.a} kg or ${v.b} kg. Every box used must be full. What is the smallest number of boxes that will do?`, a: Math.min(...all),
        sol: `Solve ${v.a}x + ${v.b}y = ${v.n} in whole numbers and use as many ${v.b} kg boxes as possible. The possible totals are ${all.sort((p, q) => p - q).join(', ')}, so the least is ${all[0]}.` };
    }],
  ],
  quadratic: [
    [2, (R) => {
      const k = R.int(2, 5), r = R.int(2, 9);
      return { q: `One root of x² − ${(k + 1) * r}x + c = 0 is ${['', '', 'twice', '3 times', '4 times', '5 times'][k]} the other. What is c?`, a: k * r * r,
        sol: `Let the roots be r and ${k}r. Their sum ${k + 1}r = ${(k + 1) * r} gives r = ${r}. The product is c = ${r} × ${k * r} = ${k * r * r}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ p: R.int(3, 12), q: R.int(1, 15) }), (v) => v.p * v.p > 4 * v.q);
      return { q: `If α and β are the roots of x² − ${v.p}x + ${v.q} = 0, what is α${sup(3)} + β${sup(3)}?`, a: v.p ** 3 - 3 * v.p * v.q,
        sol: `α³ + β³ = (α + β)³ − 3αβ(α + β) = ${v.p}³ − 3 × ${v.q} × ${v.p} = ${v.p ** 3 - 3 * v.p * v.q}.` };
    }],
  ],
  ineq: [
    [1, (R) => {
      const a = R.int(-9, 5), b = a + R.int(4, 16), s = a + b, p = a * b;
      return { q: `How many integers x satisfy x²${s === 0 ? '' : s > 0 ? ` − ${s === 1 ? '' : s}x` : ` + ${s === -1 ? '' : -s}x`}${cst(p)} &lt; 0?`, a: b - a - 1,
        sol: `The expression factorises as (x${cst(-a)})(x${cst(-b)}) and is negative strictly between ${a} and ${b}. That leaves ${b - a - 1} integers.`.replace(/\(x\)/g, 'x') };
    }],
    [3, (R) => {
      const n = R.int(3, 14);
      return { q: `How many pairs of integers (x, y) satisfy |x| + |y| ≤ ${n}?`, a: 2 * n * n + 2 * n + 1,
        sol: `|x| + |y| = k has 4k solutions for k ≥ 1, and 1 solution for k = 0. Total = 1 + 4(1 + 2 + … + ${n}) = 1 + ${2 * n * (n + 1)} = ${2 * n * n + 2 * n + 1}.` };
    }],
  ],
  functions: [
    [2, (R) => {
      const a = R.int(2, 6), b = R.int(1, 9), k = R.int(3, 15);
      return { q: `f(x) = ax + b with a > 0, and f(f(x)) = ${a * a}x + ${a * b + b} for all x. What is f(${k})?`, a: a * k + b,
        sol: `f(f(x)) = a²x + ab + b. So a = ${a}, and b(a + 1) = ${a * b + b} gives b = ${b}. f(${k}) = ${a} × ${k} + ${b} = ${a * k + b}.` };
    }],
    [3, (R) => {
      const c = R.int(2, 7), n = R.int(10, 60) * 2 + 1;
      return { q: `If f(x) = ${c * c}${sup('x')} / (${c * c}${sup('x')} + ${c}), what is f(1/${n}) + f(2/${n}) + … + f(${n - 1}/${n})?`, a: (n - 1) / 2,
        sol: `f(1 − x) = ${c} / (${c * c}${sup('x')} + ${c}), so f(x) + f(1 − x) = 1. The ${n - 1} terms pair off into ${(n - 1) / 2} pairs, each worth 1.` };
    }],
  ],
  logs: [
    [1, (R) => {
      const [a, b] = R.pick([[2, 5], [2, 7], [2, 11], [2, 12], [3, 4], [3, 5], [3, 6], [3, 7], [4, 3], [4, 5], [4, 6], [5, 2], [5, 3], [5, 4]]);
      return { q: `If log${sub(a)}(log${sub(b)} x) = 1, what is x?`, a: b ** a,
        sol: `The inner logarithm must equal ${a}. So x = ${b}${sup(a)} = ${b ** a}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ e: R.int(3, 6), c: R.int(1, 40) }), (v) => v.c <= 2 ** v.e - 2 && (2 ** v.e - v.c) % 2 === 0), u = 2 ** v.e, d = (u - v.c) ** 2 / 2 - u;
      return { q: `log 2, log(2${sup('x')} − ${v.c}) and log(2${sup('x')}${cst(d)}) are in arithmetic progression. What is x?`, a: v.e,
        sol: `Then (2${sup('x')} − ${v.c})² = 2(2${sup('x')}${cst(d)}). With u = 2${sup('x')} the roots are ${u} and ${2 * v.c + 2 - u}. The second makes 2${sup('x')} − ${v.c} zero or negative, so u = ${u} and x = ${v.e}.` };
    }],
  ],
  surds: [
    [1, (R) => {
      const b = R.pick([2, 3, 5]), m = R.int(2, 3), x = R.int(2, b === 5 ? 3 : 5), N = b ** (x + m) - b ** x;
      return { q: `If ${b}${sup('x + ' + m)} − ${b}${sup('x')} = ${num(N)}, what is x?`, a: x,
        sol: `Take out ${b}${sup('x')}: ${b}${sup('x')}(${b ** m} − 1) = ${num(N)}, so ${b}${sup('x')} = ${b ** x} and x = ${x}.` };
    }],
    [2, (R) => {
      const a = R.int(1, 5), b = a + R.int(4, 12), A = a * a, B = b * b;
      return { q: `What is the value of 1/(√${A} + √${A + 1}) + 1/(√${A + 1} + √${A + 2}) + … + 1/(√${B - 1} + √${B})?`, a: b - a,
        sol: `Each term 1/(√n + √(n + 1)) equals √(n + 1) − √n. Everything cancels except √${B} − √${A} = ${b} − ${a} = ${b - a}.` };
    }],
  ],
  progressions: [
    [2, (R) => {
      const v = R.until(() => ({ p: R.int(5, 20), q: R.int(8, 30) }), (v) => v.q > v.p + 1);
      return { q: `In an arithmetic progression with a positive first term, the sum of the first ${v.p} terms equals the sum of the first ${v.q} terms. For how many terms, counted from the first, is the sum zero?`, a: v.p + v.q,
        sol: `The sum of n terms is a quadratic in n that is 0 at n = 0. Taking equal values at ${v.p} and ${v.q}, it is symmetric about their midpoint, so its other zero is at ${v.p} + ${v.q} = ${v.p + v.q}.` };
    }],
    [3, (R) => {
      const k = R.int(3, 9), K = k * k, D = (k - 1) ** 2;
      return { q: `What is the sum of the infinite series 1 + 2/${k} + 3/${K} + 4/${k ** 3} + …?`, a: fr(K, D), w: [fr(k, k - 1), fr(K, D + 1), fr(K + k, D), fr(k + 1, k - 1)],
        sol: `Call it S. Then S − S/${k} = 1 + 1/${k} + 1/${K} + … = ${k}/${k - 1}. So S = (${k}/${k - 1})² = ${fr(K, D)}.` };
    }],
  ],
  maxima: [
    [1, (R) => {
      const L = R.int(5, 40) * 4;
      return { q: `A farmer has ${L} m of fencing to enclose a rectangular plot, one side of which is a long wall that needs no fence. What is the greatest area possible, in m²?`, a: (L * L) / 8,
        sol: `Let the two sides at right angles to the wall be x each; the third is ${L} − 2x. Since 2x + (${L} − 2x) is fixed, the product is greatest when 2x = ${L / 2}. Area = ${L / 4} × ${L / 2} = ${(L * L) / 8}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(2, 7), b: R.int(2, 7), n: R.int(40, 130) }), (v) => v.a !== v.b && gcd(v.a, v.b) === 1);
      let best = 0, at; for (let x = 1; v.a * x < v.n; x++) if ((v.n - v.a * x) % v.b === 0) { const y = (v.n - v.a * x) / v.b; if (x * y > best) { best = x * y; at = [x, y]; } }
      return { q: `x and y are positive integers with ${v.a}x + ${v.b}y = ${v.n}. What is the greatest possible value of xy?`, a: best,
        sol: `The product is largest when ${v.a}x and ${v.b}y are as nearly equal as integers allow, near ${num(v.n / 2)} each. The best pair is x = ${at[0]}, y = ${at[1]}, giving ${best}.` };
    }],
  ],
  factors: [
    [2, (R) => {
      const a = R.int(2, 5), b = R.int(1, 3), p = R.pick([5, 7, 11]), N = 2 ** a * 3 ** b * p, s = (2 ** (a + 1) - 1) * ((3 ** (b + 1) - 1) / 2) * (p + 1);
      return { q: `What is the sum of all the factors of ${num(N)}, including 1 and the number itself?`, a: s,
        sol: `${num(N)} = 2${sup(a)} × 3${sup(b)} × ${p}. The sum is (${Array.from({ length: a + 1 }, (_, i) => 2 ** i).join(' + ')})(${Array.from({ length: b + 1 }, (_, i) => 3 ** i).join(' + ')})(1 + ${p}) = ${2 ** (a + 1) - 1} × ${(3 ** (b + 1) - 1) / 2} × ${p + 1} = ${num(s)}.` };
    }],
    [3, (R) => {
      const a = R.int(3, 6), b = R.int(2, 5), c = R.int(1, 3), [i, j] = [R.int(1, 2), R.int(1, 2)], M = 2 ** i * 3 ** j;
      const all = (a - i + 1) * (b - j + 1) * (c + 1), bad = (a - i + 1) * (b - j + 1) * c;
      return { q: `How many factors of 2${sup(a)} × 3${sup(b)} × 5${sup(c)} are multiples of ${M} but not of 10?`, a: all - bad,
        sol: `A multiple of ${M} already has a 2, so it must contain no 5. The power of 2 runs from ${i} to ${a} (${a - i + 1} ways) and that of 3 from ${j} to ${b} (${b - j + 1} ways): ${all - bad}.` };
    }],
  ],
  hcf: [
    [1, (R) => {
      const v = R.until(() => ({ h: R.int(3, 15), p: R.int(2, 11), q: R.int(2, 11) }), (v) => v.p !== v.q && gcd(v.p, v.q) === 1);
      return { q: `The HCF of two numbers is ${v.h} and their LCM is ${v.h * v.p * v.q}. One of them is ${v.h * v.p}. What is the other?`, a: v.h * v.q,
        sol: `Product of the numbers = HCF × LCM = ${v.h} × ${v.h * v.p * v.q}. Divide by ${v.h * v.p} to get ${v.h * v.q}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ t: R.sample([6, 8, 9, 10, 12, 15, 18, 20, 24], 3), H: R.int(5, 14) }), (v) => { const l = v.t.reduce(lcm); return l > 40 && l <= 180; }), l = v.t.reduce(lcm), t = v.t.sort((a, b) => a - b);
      return { q: `Three bells ring every ${t[0]}, ${t[1]} and ${t[2]} minutes. They ring together at 8:00. How many more times will they ring together in the next ${v.H} hours?`, a: Math.floor((60 * v.H) / l),
        sol: `They ring together every LCM(${t.join(', ')}) = ${l} minutes. ${60 * v.H} ÷ ${l} contains ${Math.floor((60 * v.H) / l)} whole intervals.` };
    }],
  ],
  remainders: [
    [1, (R) => {
      const m = R.pick([7, 9, 11, 12, 13]), k = R.int(20, 90) * m, t = R.sample([1, 2, 3, 4, 5, 6], 3).sort(), p = t[0] * t[1] * t[2];
      return { q: `What is the remainder when ${k + t[0]} × ${k + t[1]} × ${k + t[2]} is divided by ${m}?`, a: p % m,
        sol: `${k} is a multiple of ${m}, so the factors leave remainders ${t.join(', ')}. Their product is ${p}, which leaves ${p % m}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ a: R.int(2, 9) * 10 + R.pick([1, 1, 3, 7, 9]), n: R.int(12, 90) }), (v) => powmod(v.a, v.n, 100) >= 10), x = powmod(v.a, v.n, 100);
      let o = 1; while (powmod(v.a, o, 100) !== 1) o++;
      return { q: `What is the number formed by the last two digits of ${v.a}${sup(v.n)}?`, a: x,
        sol: `Work with remainders on division by 100. The powers of ${v.a} repeat every ${o} steps, and ${v.n} leaves ${v.n % o} on division by ${o}. ${v.n % o ? `${v.a}${sup(v.n % o)} ends in ${x}` : 'So it ends in 01'}.` };
    }],
  ],
  base: [
    [2, (R) => {
      const d = R.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort(), s = d[0] + d[1] + d[2];
      return { q: `What is the sum of all the three-digit numbers that use each of the digits ${d[0]}, ${d[1]} and ${d[2]} exactly once?`, a: 222 * s,
        sol: `There are 6 such numbers, and each digit stands twice in each place. Sum = 2 × ${s} × 111 = ${222 * s}.` };
    }],
    [2, (R) => {
      const d = R.int(1, 9), N = R.int(2, 9) * 100, a = count(1, N, () => false) + Array.from({ length: N }, (_, i) => String(i + 1).split(String(d)).length - 1).reduce((x, y) => x + y, 0);
      return { q: `The numbers from 1 to ${N} are written out in full. How many times is the digit ${d} written?`, a,
        sol: `In every 100 numbers a digit appears 10 times in the units place and 10 times in the tens place: ${N / 100} × 20 = ${N / 5}. ${d < N / 100 ? `As a hundreds digit it appears 100 more times` : d === N / 100 ? `It appears once more as the hundreds digit of ${N}` : 'It is never a hundreds digit here'}. Total ${a}.` };
    }],
  ],
  triangles: [
    [2, (R) => {
      const v = R.until(() => ({ m: R.int(1, 5), n: R.int(1, 5), k: R.int(2, 9) }), (v) => gcd(v.m, v.n) === 1), A = v.m * v.m * v.k, B = ((v.m + v.n) ** 2 - v.m ** 2) * v.k;
      return { q: `In triangle ABC, D is on AB and E is on AC with DE parallel to BC, and AD : DB = ${v.m} : ${v.n}. The area of triangle ADE is ${A} cm². What is the area of BCED in cm²?`, a: B,
        sol: `AD : AB = ${v.m} : ${v.m + v.n}, so the areas of ADE and ABC are as ${v.m ** 2} : ${(v.m + v.n) ** 2}. BCED takes ${(v.m + v.n) ** 2 - v.m ** 2} of those parts, each ${v.k} cm²: ${B}.` };
    }],
    [3, (R) => {
      const P = R.int(10, 26), t = []; for (let a = 1; a <= P; a++) for (let b = a; b <= P; b++) { const c = P - a - b; if (c >= b && a + b > c) t.push([a, b, c]); }
      return { q: `How many different triangles have sides that are whole numbers and a perimeter of ${P}?`, a: t.length,
        sol: `The longest side must be less than ${P / 2} and at least ${P}/3. Listing by longest side: ${t.map((x) => x.join('-')).join(', ')}.` };
    }],
  ],
  circles: [
    [1, (R) => {
      const v = R.until(() => ({ a: R.int(6, 20), b: R.int(6, 20), c: R.int(6, 20) }), (v) => v.a + v.c - v.b > 3);
      return { q: `A circle touches all four sides of quadrilateral ABCD. If AB = ${v.a} cm, BC = ${v.b} cm and CD = ${v.c} cm, what is DA in cm?`, a: v.a + v.c - v.b,
        sol: `Tangents from a point are equal, so AB + CD = BC + DA. DA = ${v.a} + ${v.c} − ${v.b} = ${v.a + v.c - v.b}.` };
    }],
    [3, (R) => {
      const [h, list] = R.pick([[12, [[13, 5], [15, 9], [20, 16], [37, 35]]], [8, [[10, 6], [17, 15]]], [24, [[25, 7], [26, 10], [30, 18], [40, 32]]], [15, [[17, 8], [25, 20], [39, 36]]]]), [p, q] = R.sample(list, 2), k = R.int(1, 2);
      return { q: `Two circles of radii ${p[0] * k} cm and ${q[0] * k} cm cross each other. Their centres are ${(p[1] + q[1]) * k} cm apart, on opposite sides of the common chord. How long is the chord, in cm?`, a: 2 * h * k,
        sol: `The line of centres bisects the chord at right angles. If the distances to it are x and ${(p[1] + q[1]) * k} − x, then ${p[0] * k}² − x² = ${q[0] * k}² − (${(p[1] + q[1]) * k} − x)², so x = ${p[1] * k}. Half the chord is √(${(p[0] * k) ** 2} − ${(p[1] * k) ** 2}) = ${h * k}, and the chord is ${2 * h * k}.` };
    }],
  ],
  polygons: [
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(5, 25), b: R.int(5, 25), d: R.int(6, 40) }), (v) => { const e = Math.sqrt(2 * (v.a ** 2 + v.b ** 2) - v.d ** 2); return v.a < v.b && v.d < v.a + v.b && v.d > v.b - v.a && e > 0 && Number.isInteger(e) && e !== v.d; });
      const e = Math.sqrt(2 * (v.a ** 2 + v.b ** 2) - v.d ** 2);
      return { q: `A parallelogram has sides ${v.a} cm and ${v.b} cm, and one diagonal is ${v.d} cm. How long is the other diagonal, in cm?`, a: e,
        sol: `The squares of the diagonals add up to 2(a² + b²) = 2(${v.a ** 2} + ${v.b ** 2}) = ${2 * (v.a ** 2 + v.b ** 2)}. Taking off ${v.d ** 2} leaves ${e ** 2} = ${e}².` };
    }],
    [1, (R) => {
      const n = R.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]), e = 360 / n;
      return { q: `Each interior angle of a regular polygon is ${180 - 2 * e}° larger than each exterior angle. How many sides does it have?`, a: n,
        sol: `Interior + exterior = 180° and their difference is ${180 - 2 * e}°, so the exterior angle is ${e}°. Sides = 360 ÷ ${e} = ${n}.` };
    }],
  ],
  coord: [
    [1, (R) => {
      const [a, b, c] = R.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17]]), k = R.int(2, 3), d = R.int(1, 7), p = R.int(1, 20), q = p + d * c;
      return { q: `What is the distance between the parallel lines ${a}x + ${b}y = ${p} and ${a * k}x + ${b * k}y = ${q * k}?`, a: d,
        sol: `Divide the second by ${k}: ${a}x + ${b}y = ${q}. The distance is |${q} − ${p}| ÷ √(${a}² + ${b}²) = ${q - p} ÷ ${c} = ${d}.` };
    }],
    [2, (R) => {
      const [a, b, c] = R.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]), k = R.int(1, 3);
      return { q: `A line meets the axes at (${a * c * k}, 0) and (0, ${b * c * k}). What is its shortest distance from the origin?`, a: a * b * k,
        sol: `The line and the axes form a right triangle with legs ${a * c * k} and ${b * c * k} and hypotenuse ${c * c * k}. The height to the hypotenuse is the product of the legs divided by it: ${a * b * k}.` };
    }],
  ],
  mensuration: [
    [1, (R) => {
      const [a, b, c, d] = R.pick([[2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15], [2, 10, 11, 15]]), k = R.int(1, 4);
      return { q: `What is the length, in metres, of the longest straight rod that fits in a room ${c * k} m long, ${b * k} m wide and ${a * k} m high?`, a: d * k,
        sol: `The space diagonal is √(${c * k}² + ${b * k}² + ${a * k}²) = √${(d * k) ** 2} = ${d * k}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ x: R.pick([10, 20, 25, 30, 40, 50, 100]), y: R.pick([10, 20, 25, 30, 40, 50, 60]) }), (v) => Math.abs((1 + v.x / 100) ** 2 * (1 - v.y / 100) - 1) > 0.02), n = +(((1 + v.x / 100) ** 2 * (1 - v.y / 100) - 1) * 100).toFixed(4);
      return { q: `The radius of a cylinder is increased by ${v.x}% and its height is reduced by ${v.y}%. How does its volume change?`, a: n, w: [2 * v.x - v.y, v.x - v.y, -n, n + 5, n - 7], f: (x) => (Math.abs(x) < 1e-9 ? 'No change' : `${x > 0 ? 'Up' : 'Down'} ${num(Math.abs(x))}%`),
        sol: `Volume depends on r²h, so it is multiplied by ${1 + v.x / 100}² × ${+(1 - v.y / 100).toFixed(2)} = ${+(1 + n / 100).toFixed(5)}: ${n > 0 ? 'up' : 'down'} ${num(Math.abs(n))}%.` };
    }],
  ],
  trig: [
    [2, (R) => {
      const d = R.pick([1, 2, 3, 5, 6, 9, 10, 15, 18]), n = 90 / d;
      return { q: `What is the value of sin²${d}° + sin²${2 * d}° + sin²${3 * d}° + … + sin²90°?`, a: (n + 1) / 2, w: [n / 2, (n - 1) / 2, n, n + 1, (n + 3) / 2], f: num,
        sol: `sin²θ + sin²(90° − θ) = 1. The ${n - 1} terms before the last add up to ${num((n - 1) / 2)}${n % 2 ? '' : ' (sin²45° = 1/2 is left on its own)'}, and sin²90° adds 1.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ b: R.int(3, 9), a: R.int(2, 12) }), (v) => v.a > v.b && v.a < 1.41 * v.b && gcd(v.a, v.b) === 1), n = v.a ** 2 - v.b ** 2, d = 2 * v.b ** 2;
      return { q: `If sin θ + cos θ = ${v.a}/${v.b}, what is sin θ cos θ?`, a: fr(n, d), w: [fr(n, v.b ** 2), fr(n, 2 * d), fr(v.a ** 2, d), fr(v.a, 2 * v.b)],
        sol: `Square both sides: 1 + 2 sin θ cos θ = ${v.a ** 2}/${v.b ** 2}. So sin θ cos θ = ½(${v.a ** 2}/${v.b ** 2} − 1) = ${fr(n, d)}.` };
    }],
  ],
  pnc: [
    [2, (R) => {
      const n = R.int(5, 8), a = fact(n - 1) - 2 * fact(n - 2);
      return { q: `In how many ways can ${n} people sit round a circular table if two of them refuse to sit next to each other? (Rotations count as the same seating.)`, a,
        sol: `Without the condition there are ${n - 1}! = ${fact(n - 1)} seatings. Treat the two as one block to count those where they sit together: 2 × ${n - 2}! = ${2 * fact(n - 2)}. The difference is ${a}.` };
    }],
    [3, (R) => {
      const n = R.int(4, 8), a = 3 ** n - 3 * 2 ** n + 3;
      return { q: `In how many ways can ${n} different books be given to 3 children so that every child gets at least one?`, a,
        sol: `All ways: 3${sup(n)} = ${3 ** n}. Take off those that miss a given child, 3 × 2${sup(n)} = ${3 * 2 ** n}, and add back the 3 in which one child gets everything: ${a}.` };
    }],
    [2, (R) => {
      const n = R.int(8, 15), k = R.int(4, 6);
      return { q: `Of ${n} points in a plane, ${k} lie on one straight line. No other three are in line. How many triangles can be drawn with these points as corners?`, a: C(n, 3) - C(k, 3),
        sol: `Any 3 points make a triangle unless all come from the line: C(${n}, 3) − C(${k}, 3) = ${C(n, 3)} − ${C(k, 3)} = ${C(n, 3) - C(k, 3)}.` };
    }],
  ],
  prob: [
    [1, (R) => {
      const n = R.int(4, 7), k = R.int(1, n - 1), c = C(n, k), d = 2 ** n;
      return { q: `A fair coin is tossed ${n} times. What is the probability of exactly ${k} head${k > 1 ? 's' : ''}?`, a: fr(c, d), w: [fr(k, n), fr(c + 1, d), fr(1, d), fr(c, 2 * d), fr(c + 3, d)],
        sol: `Of the ${d} equally likely results, C(${n}, ${k}) = ${c} have exactly ${k} head${k > 1 ? 's' : ''}. Probability = ${fr(c, d)}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(2, 7), b: R.int(3, 11), N: R.int(3, 12) * 10 }), (v) => v.a < v.b && gcd(v.a, v.b) === 1), A = Math.floor(v.N / v.a), B = Math.floor(v.N / v.b), AB = Math.floor(v.N / (v.a * v.b)), x = A + B - AB;
      return { q: `A whole number from 1 to ${v.N} is picked at random. What is the probability that it is divisible by ${v.a} or ${v.b}?`, a: fr(x, v.N), w: [fr(A + B, v.N), fr(x - AB, v.N), fr(A, v.N), fr(x + 2, v.N), fr(x - 1, v.N)],
        sol: `${A} are multiples of ${v.a}, ${B} of ${v.b} and ${AB} of both. That is ${A} + ${B} − ${AB} = ${x} numbers out of ${v.N}: ${fr(x, v.N)}.` };
    }],
    [3, (R) => {
      const v = R.until(() => ({ p: R.int(1, 8), g: R.int(80, 98), f: R.int(3, 20) }), (v) => (v.p * v.g) % 10 === 0 || (v.p * v.g) % 4 === 0), n = v.p * v.g, d = n + (100 - v.p) * v.f;
      return { q: `${v.p}% of the bulbs a factory makes are faulty. A test flags ${v.g}% of the faulty bulbs, but also flags ${v.f}% of the good ones. A bulb is flagged. What is the probability that it is faulty?`, a: fr(n, d), w: [fr(v.g, 100), fr(n, 100 * 100), fr(v.p, 100), fr(d - n, d)],
        sol: `Out of 10,000 bulbs, ${num(n)} are faulty and flagged, while ${num(d - n)} are good and flagged. Probability = ${n}/${d}${fr(n, d) === `${n}/${d}` ? '' : ` = ${fr(n, d)}`}. Because few bulbs are faulty, this is far below ${v.g}%.` };
    }],
  ],
  sets: [
    [2, (R) => {
      const n = R.int(5, 11), o = Math.ceil(n / 2);
      return { q: `How many subsets of {1, 2, 3, …, ${n}} contain at least one even number?`, a: 2 ** n - 2 ** o,
        sol: `All subsets: 2${sup(n)} = ${2 ** n}. Those with no even number use only the ${o} odd numbers: 2${sup(o)} = ${2 ** o}. The difference is ${2 ** n - 2 ** o}.` };
    }],
    [2, (R) => {
      const v = R.until(() => ({ a: R.int(65, 95), b: R.int(65, 95), c: R.int(65, 95) }), (v) => v.a + v.b + v.c > 203);
      return { q: `In a town, ${v.a}% of homes have a fridge, ${v.b}% a television and ${v.c}% a scooter. At least what percentage must have all three?`, a: v.a + v.b + v.c - 200,
        sol: `The shares lacking each item are ${100 - v.a}%, ${100 - v.b}% and ${100 - v.c}%. If these never overlap they cover ${300 - v.a - v.b - v.c}%, so at least ${v.a + v.b + v.c - 200}% have everything.` };
    }],
  ],
};
