// Quant patterns that complete the syllabus: one or more for every concept that had none.
// Same contract as quant.js: [level, R => ({ q, a, w?, f?, sol })].
import { gcd, isInt, num, fr, C, fact } from '../rng.js';

const pct = (x) => num(x) + '%', sup = (n) => `<sup>${n}</sup>`, range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const isPrime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d);
const sg = (k, v = '') => (k === 0 ? '' : `${k < 0 ? ' − ' : ' + '}${Math.abs(k) === 1 && v ? '' : Math.abs(k)}${v}`);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HERON = [[13, 14, 15, 84], [13, 20, 21, 126], [10, 13, 13, 60], [17, 25, 28, 210], [9, 10, 17, 36], [7, 15, 20, 42], [11, 13, 20, 66], [15, 26, 37, 156], [25, 39, 56, 420], [12, 17, 25, 90]];

export const QUANT4 = {
  percent: [[2, (R) => {
    const a = R.pick([10, 20, 25, 30, 40, 50]), b = R.pick([10, 15, 20, 25, 30].filter((x) => x !== a)), c = R.pick([5, 10, 20]), m = (1 + a / 100) * (1 - b / 100) * (1 + c / 100), P = 2000 * R.int(2, 9), a1 = Math.round(P * m * 100) / 100;
    if (!isInt(a1)) return { q: `A price of ₹${num(P)} rises by ${a}% and then falls by ${b}%. What is it now, in rupees?`, a: Math.round(P * (1 + a / 100) * (1 - b / 100)), sol: `Multiply the factors: ${num(P)} × ${1 + a / 100} × ${1 - b / 100} = ${num(P * (1 + a / 100) * (1 - b / 100))}.` };
    return { q: `A price of ₹${num(P)} rises by ${a}%, then falls by ${b}%, then rises by ${c}%. What is it now, in rupees?`, a: Math.round(a1), sol: `Multiply the factors one after another: ${num(P)} × ${1 + a / 100} × ${1 - b / 100} × ${1 + c / 100} = ${num(a1)}. Adding the percentages would give a different, wrong answer.` };
  }]],
  pl: [[1, (R) => {
    const [a, b] = R.pick([[20, 10], [30, 10], [25, 20], [40, 25], [50, 20], [20, 15], [30, 20], [40, 10], [10, 10], [50, 30]]), e = 100 - ((100 - a) * (100 - b)) / 100;
    return { q: `Which single discount equals two successive discounts of ${a}% and ${b}%?`, a: e, w: [a + b, e + 2, e - 2, (a + b) / 2], f: pct, sol: `${1 - a / 100} × ${1 - b / 100} = ${num(1 - e / 100)}, so the buyer pays ${num(100 - e)}% and saves ${num(e)}%. The second discount is taken on a smaller price, so the answer is less than ${a + b}%.` };
  }]],
  interest: [[2, (R) => {
    const r = R.pick([10, 20]), P = 8000 * R.int(1, 9), t = R.pick([1, 1.5]), n = 2 * t, A = P * (1 + r / 200) ** n;
    return { q: `₹${num(P)} is lent at ${r}% a year, compounded every half-year. What is the compound interest after ${t === 1 ? 'one year' : 'one and a half years'}, in rupees?`, a: Math.round(A - P), sol: `Halve the rate and double the periods: ${r / 2}% for ${n} half-years. Amount = ${num(P)} × ${1 + r / 200}${sup(n)} = ${num(A)}, so the interest is ${num(A - P)}.` };
  }], [2, (R) => {
    const r = R.pick([10, 20, 25]), V = { 10: 1000, 20: 125, 25: 64 }[r] * R.int(r === 10 ? 20 : 200, r === 10 ? 90 : 900), n = R.pick([2, 3]), now = V * (1 - r / 100) ** n;
    return { q: `A machine loses ${r}% of its value every year. It is worth ₹${num(now)} today. What was it worth ${n} years ago, in rupees?`, a: Math.round(V), sol: `Each year multiplies the value by ${1 - r / 100}. So the old value is ${num(now)} ÷ ${1 - r / 100}${sup(n)} = ${num(V)}.` };
  }]],
  average: [[2, (R) => {
    const v = R.until(() => ({ a: R.int(50, 65), b: R.int(68, 85), p: R.int(1, 5), q: R.int(1, 5) }), (v) => gcd(v.p, v.q) === 1 && v.p !== v.q && isInt((v.a * v.p + v.b * v.q) / (v.p + v.q))), m = (v.a * v.p + v.b * v.q) / (v.p + v.q), k = R.int(3, 8);
    return { q: `In a class the boys average ${v.a} marks, the girls average ${v.b}, and the whole class averages ${m}. There are ${k * (v.p + v.q)} students. How many are boys?`, a: k * v.p, sol: `Boys : girls = (${v.b} − ${m}) : (${m} − ${v.a}) = ${v.b - m} : ${m - v.a} = ${v.p} : ${v.q}. Out of ${k * (v.p + v.q)}, the boys are ${k * v.p}.` };
  }]],
  work: [[2, (R) => {
    const v = R.until(() => ({ a: R.pick([6, 8, 10, 12, 15]), b: R.pick([8, 10, 12, 15, 20, 24]), d: R.int(2, 6) }), (v) => { const c = 1 - v.d / v.a - v.d / v.b; return v.a < v.b && c > 0.05 && c < 0.6; });
    const share = 1 - v.d / v.a - v.d / v.b, k = R.int(2, 6), pay = v.a * v.b * 10 * k, c = Math.round(pay * share);
    return { q: `A alone can do a job in ${v.a} days and B alone in ${v.b} days. With help from C they finish it in ${v.d} days. The pay for the job is ₹${num(pay)}, shared by work done. What does C get, in rupees?`, a: c, sol: `In ${v.d} days A does ${fr(v.d, v.a)} and B does ${fr(v.d, v.b)} of the job. C does the rest, ${fr(v.a * v.b - v.d * (v.a + v.b), v.a * v.b)}, and gets that share of ₹${num(pay)}: ₹${num(c)}.` };
  }]],
  races: [[3, (R) => {
    // N steps in view, escalator moves e steps while the walker takes one step a time unit.
    const v = R.until(() => ({ N: R.int(4, 12) * 10, u: R.int(2, 6), w: R.int(1, 4), t: R.int(8, 30) }), (v) => (v.u + v.w) * v.t === v.N && isInt((v.N * v.u) / (v.u + v.w)));
    const up = v.u * v.t;
    return { q: `Mira walks up a moving escalator at ${v.u} steps a second and reaches the top in ${v.t} seconds. Standing still on it, the ride takes ${num(v.N / v.w)} seconds. How many steps would she climb if the escalator were switched off?`, a: v.N, sol: `Walking, she climbs ${v.u} × ${v.t} = ${up} steps herself. In those ${v.t} seconds the escalator covers ${v.t} ÷ ${num(v.N / v.w)} of its length, so her ${up} steps are the other ${fr(v.u, v.u + v.w)}. The length is ${up} ÷ ${fr(v.u, v.u + v.w)} = ${v.N} steps.` };
  }], [2, (R) => {
    const y = R.int(2024, 2031), m = R.int(0, 11), d = R.int(1, 28), gap = R.int(60, 400), from = new Date(Date.UTC(y, m, d)), to = new Date(from.getTime() + gap * 864e5), a = DAYS[to.getUTCDay()], i = to.getUTCDay();
    return { q: `${d} ${MONTHS[m]} ${y} is a ${DAYS[from.getUTCDay()]}. What day of the week is it ${gap} days later?`, a, w: [DAYS[(i + 1) % 7], DAYS[(i + 6) % 7], DAYS[(i + 3) % 7]], sol: `Whole weeks change nothing, so divide by 7: ${gap} = 7 × ${Math.floor(gap / 7)} + ${gap % 7}. Count ${gap % 7} day${gap % 7 === 1 ? '' : 's'} on from ${DAYS[from.getUTCDay()]}: ${a}.` };
  }]],
  quadratic: [[2, (R) => {
    const c = R.pick([4, 9, 16, 25, 36, 49]), r = 2 * Math.sqrt(c);
    return { q: `For how many integer values of k does x² + kx + ${c} = 0 have no real roots?`, a: 2 * r - 1, sol: `No real roots means k² − ${4 * c} is negative, so k lies strictly between −${r} and ${r}. That is ${2 * r - 1} integers, counting 0.` };
  }], [3, (R) => {
    const v = R.until(() => [R.int(-6, 9), R.int(1, 9), R.int(2, 9)], (v) => new Set(v).size === 3 && !v.includes(0) && v[0] + v[1] + v[2] !== 0), [a, b, c] = v, s = a + b + c, p = a * b + b * c + c * a, q = a * b * c;
    return { q: `The roots of x³${sg(-s, 'x²')}${sg(p, 'x')}${sg(-q)} = 0 are a, b and c. What is a² + b² + c²?`, a: s * s - 2 * p, sol: `For a cubic with leading coefficient 1, the sum of the roots is ${String(s).replace('-', '−')} and the sum of the products in pairs is ${String(p).replace('-', '−')}. Then a² + b² + c² = (sum)² − 2(pairs) = ${s * s} − 2 × (${String(p).replace('-', '−')}) = ${s * s - 2 * p}.` };
  }]],
  functions: [[2, (R) => {
    const n = R.int(4, 9), k = R.int(1, 2 * n), a = range(1, n * n + k).reduce((t, i) => t + Math.floor(Math.sqrt(i)), 0);
    return { q: `[x] is the greatest integer not more than x. What is [√1] + [√2] + [√3] + … + [√${n * n + k}]?`, a, sol: `[√i] equals m for the 2m + 1 numbers from m² to (m + 1)² − 1. Add m(2m + 1) for m = 1 to ${n - 1}, then ${n} for each of the last ${k + 1} numbers. The total is ${a}.` };
  }], [2, (R) => {
    const v = R.until(() => [R.int(-9, 0), R.int(2, 12), R.int(-8, 11)], (v) => v[2] > v[0] && v[2] < v[1]), [a, b, c] = v, n = b - a;
    const neg = (x) => (x < 0 ? ` + ${-x}` : x ? ` − ${x}` : '');
    return { q: `How many integers are in the domain of f(x) = √((x${neg(a)})(${b} − x)) / (x${neg(c)})?`.replace('(x)(', 'x(').replace('/ (x)', '/ x'), a: n, sol: `The square root needs x between ${String(a).replace('-', '−')} and ${b}, both allowed: ${n + 1} integers. The denominator rules out x = ${String(c).replace('-', '−')}, which is one of them. That leaves ${n}.` };
  }]],
  progressions: [[2, (R) => {
    const v = R.until(() => ({ a: R.int(2, 12), b: R.int(3, 40) }), (v) => v.a < v.b && isInt((2 * v.a * v.b) / (v.a + v.b))), h = (2 * v.a * v.b) / (v.a + v.b);
    return { q: `${v.a}, x and ${v.b} are in harmonic progression. What is x?`, a: h, sol: `The reciprocals are in arithmetic progression, so 2/x = 1/${v.a} + 1/${v.b}. That gives x = 2 × ${v.a} × ${v.b} ÷ (${v.a} + ${v.b}) = ${h}.` };
  }]],
  numbers: [[1, (R) => {
    const n = R.int(5, 12), k = R.int(2, n - 2);
    return { q: `${n} whole numbers are multiplied together and the product is odd. If ${k} of the numbers are each increased by 1, what can be said about the sum of all ${n} numbers after the change?`, a: (n - k) % 2 ? 'It is odd' : 'It is even', w: [(n - k) % 2 ? 'It is even' : 'It is odd', 'It is a multiple of 4', 'It can be odd or even'], sol: `An odd product means every number is odd. After the change ${k} are even and ${n - k} are odd. ${n - k} odd numbers add to an ${(n - k) % 2 ? 'odd' : 'even'} total, and the even ones do not change that.` };
  }], [2, (R) => {
    const lo = R.int(10, 80), hi = lo + R.int(25, 45), p = range(lo, hi).filter(isPrime);
    return { q: `How many prime numbers are there from ${lo} to ${hi}?`, a: p.length, sol: `Cross out multiples of 2, 3, 5, 7 and 11. What is left: ${p.join(', ')}. That is ${p.length}.` };
  }], [2, (R) => {
    const v = R.until(() => ({ a: R.int(0, 9), b: R.int(10, 98) }), (v) => v.b % 11), n = v.a * 99 + v.b, g = gcd(n, 990);
    return { q: `The recurring decimal 0.${v.a}${v.b}${v.b}${v.b}… is written as a fraction in its lowest terms. What is the sum of its numerator and denominator?`, a: n / g + 990 / g, sol: `Let x be the number. 1000x − 10x removes the repeating part: 990x = ${v.a}${v.b} − ${v.a} = ${n}. So x = ${n}/990 = ${fr(n, 990)}, and the sum is ${n / g + 990 / g}.` };
  }], [2, (R) => {
    const k = R.pick([3, 5, 7]), m = R.int(12, 60);
    const lo = 2 * m + 1 - (k - 1);
    return { q: `The sum of ${k} consecutive odd numbers is ${k * (2 * m + 1)}. What is the smallest of them?`, a: lo, sol: `The average is the middle number: ${k * (2 * m + 1)} ÷ ${k} = ${2 * m + 1}. The smallest is ${k - 1} below it: ${lo}.` };
  }], [1, (R) => {
    const a = R.int(3, 9) * 100, d = R.int(2, 9), e = R.int(2, 9);
    return { q: `What is ${a + d} × ${a - d} + ${d * d} − ${a * (a - e)}?`, a: a * e, sol: `(${a} + ${d})(${a} − ${d}) + ${d}² = ${a}². Then ${a}² − ${a} × ${a - e} = ${a} × ${e} = ${a * e}. Look for a² − b² before multiplying.` };
  }], [3, (R) => {
    const s = R.pick([20, 24, 30, 36, 40, 42, 48, 50, 60]), p = range(2, s / 2).filter((x) => isPrime(x) && isPrime(s - x));
    return { q: `In how many ways can ${s} be written as the sum of two prime numbers? The order of the two does not matter.`, a: p.length, sol: `Test primes up to ${s / 2} and check that the other number is prime too: ${p.map((x) => `${x} + ${s - x}`).join(', ')}. That is ${p.length}.` };
  }]],
  triangles: [[1, (R) => {
    const [a, b, c, A] = R.pick(HERON), k = R.int(1, 3);
    return { q: `The sides of a triangle are ${a * k} cm, ${b * k} cm and ${c * k} cm. What is its area in cm²?`, a: A * k * k, sol: `Heron’s formula: s = ${((a + b + c) * k) / 2}, and the area is √(s(s − a)(s − b)(s − c)) = √(${[(a + b + c) / 2, (b + c - a) / 2, (a + c - b) / 2, (a + b - c) / 2].map((x) => num(x * k)).join(' × ')}) = ${A * k * k}.` };
  }]],
  circles: [[2, (R) => {
    const r = R.pick([7, 14, 21, 28]), t = R.pick([45, 60, 90, 120, 135, 180].filter((t) => isInt((t * 22 * r * r) / (360 * 7)))), A = (t * 22 * r * r) / (360 * 7);
    return { q: `A sector of a circle of radius ${r} cm has an angle of ${t}° at the centre. What is its area in cm²? Take π = 22/7.`, a: Math.round(A), sol: `The sector is ${fr(t, 360)} of the circle: ${fr(t, 360)} × 22/7 × ${r}² = ${num(A)}.` };
  }]],
  coord: [[2, (R) => {
    const a = R.int(1, 7) * R.pick([1, -1]), b = R.int(1, 7) * R.pick([1, -1]), r = R.int(3, 12), c = a * a + b * b - r * r;
    return { q: `What is the radius of the circle x² + y²${sg(-2 * a, 'x')}${sg(-2 * b, 'y')}${sg(c)} = 0?`, a: r, sol: `Complete the squares: (x${sg(-a)})² + (y${sg(-b)})² = ${a * a} + ${b * b}${sg(-c)} = ${r * r}. The radius is ${r}.` };
  }]],
  mensuration: [[2, (R) => {
    const k = R.int(1, 4), [h, half, l] = R.pick([[4, 3, 5], [12, 5, 13], [8, 6, 10], [15, 8, 17]]), s = 2 * half * k;
    return { q: `A pyramid has a square base of side ${s} cm and is ${h * k} cm high, with its top directly above the centre of the base. What is its total surface area in cm²?`, a: s * s + 2 * s * l * k, sol: `The slant height comes from Pythagoras: √(${h * k}² + ${half * k}²) = ${l * k}. Four triangles have area 4 × ½ × ${s} × ${l * k} = ${2 * s * l * k}. Add the base, ${s * s}: ${s * s + 2 * s * l * k}.` };
  }], [1, (R) => {
    const L = R.int(20, 60), W = R.int(12, L - 4), p = R.int(1, 3), a = (L + 2 * p) * (W + 2 * p) - L * W;
    return { q: `A garden ${L} m long and ${W} m wide has a path ${p} m wide all round it on the outside. What is the area of the path in m²?`, a, sol: `The outer rectangle is ${L + 2 * p} by ${W + 2 * p}, because the path adds ${p} m at both ends. Area = ${(L + 2 * p) * (W + 2 * p)} − ${L * W} = ${a}.` };
  }], [3, (R) => {
    const r = R.int(1, 4), k = R.pick([2, 3]), Rr = r * k, h = 3 * R.int(2, 6), v = (h * (Rr * Rr + Rr * r + r * r)) / 3;
    return { q: `A bucket is a frustum of a cone with radii ${Rr} cm and ${r} cm and height ${h} cm. Its volume is nπ cm³. What is n?`, a: v, sol: `Volume of a frustum = ⅓πh(R² + Rr + r²) = ⅓π × ${h} × (${Rr * Rr} + ${Rr * r} + ${r * r}) = ${v}π.` };
  }]],
  pnc: [[3, (R) => {
    const n = R.int(4, 7), k = R.int(0, n - 3), D = [1, 0, 1, 2, 9, 44, 265, 1854];
    return { q: `${n} letters are put at random into ${n} addressed envelopes, one in each. In how many ways can exactly ${k === 0 ? 'none' : k} of them be in the right envelope?`.replace('exactly none', 'none'), a: C(n, k) * D[n - k], sol: `${k ? `Choose the ${k} that ${k === 1 ? 'is' : 'are'} right: ${C(n, k)} way${C(n, k) === 1 ? '' : 's'}. The other ${n - k} must all be wrong` : `All ${n} must be wrong`}, a derangement: D(${n - k}) = ${D[n - k]}. ${k ? `Total ${C(n, k)} × ${D[n - k]} = ${C(n, k) * D[n - k]}.` : ''}` };
  }], [2, (R) => {
    const w = R.pick(['CAT', 'MATH', 'RANK', 'MOCK', 'PRIME', 'STUDY', 'POINT', 'CHAIR'].filter((x) => new Set(x).size === x.length && !/\d/.test(x))), L = [...w].sort(); let rest = [...L], rank = 1; const parts = [];
    for (const [i, c] of [...w].entries()) { const j = rest.indexOf(c); rank += j * fact(w.length - 1 - i); if (i < w.length - 1) parts.push(`${j} × ${w.length - 1 - i}!`); rest = rest.filter((x) => x !== c); }
    return { q: `All the arrangements of the letters of ${w} are listed as in a dictionary. At what position does ${w} itself come?`, a: rank, sol: `For each letter, count the unused letters that come before it and multiply by the arrangements of what follows: ${parts.join(' + ')} = ${rank - 1} words come earlier. So the position is ${rank}.` };
  }], [2, (R) => {
    const n = R.int(4, 8), k = R.int(2, n - 1), a = R.int(2, 3);
    return { q: `What is the coefficient of x${sup(k)} in the expansion of (1 + ${a}x)${sup(n)}?`, a: C(n, k) * a ** k, sol: `The term is C(${n}, ${k}) × (${a}x)${sup(k)} = ${C(n, k)} × ${a ** k} x${sup(k)}. The coefficient is ${C(n, k) * a ** k}.` };
  }]],
  prob: [[2, (R) => {
    const v = R.until(() => ({ w: R.int(4, 12) * 10, l: R.int(1, 6) * 10, k: R.int(1, 3) }), (v) => isInt((v.w * v.k - v.l * (6 - v.k)) / 6) && v.w * v.k !== v.l * (6 - v.k)), e = (v.w * v.k - v.l * (6 - v.k)) / 6;
    return { q: `In a game you roll a fair die. You win ₹${v.w} if it shows ${v.k === 1 ? '6' : v.k === 2 ? '5 or 6' : '4, 5 or 6'} and lose ₹${v.l} otherwise. If you play 60 times, what total gain do you expect, in rupees? Use a minus sign for a loss.`, a: 60 * e, sol: `Expected gain per game = ${fr(v.k, 6)} × ${v.w} − ${fr(6 - v.k, 6)} × ${v.l} = ${String(e).replace('-', '−')}. Over 60 games: ${num(60 * e).replace('-', '−')}.` };
  }]],
};

