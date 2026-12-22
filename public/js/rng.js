// Seeded randomness and small number helpers shared by the question generators.
export function rng(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  const next = () => {
    h |= 0; h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = {
    next,
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (a) => a[Math.floor(next() * a.length)],
    shuffle: (a) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; },
    sample: (a, n) => R.shuffle(a).slice(0, n),
    // Draw values until they satisfy the condition.
    until: (make, ok) => { for (let i = 0; i < 20000; i++) { const v = make(); if (ok(v)) return v; } throw new Error('generator could not settle'); },
  };
  return R;
}
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const fact = (n) => (n < 2 ? 1 : n * fact(n - 1));
export const C = (n, r) => { if (r < 0 || r > n) return 0; let x = 1; for (let i = 1; i <= r; i++) x = (x * (n - r + i)) / i; return Math.round(x); };
export const isInt = (x) => Math.abs(x - Math.round(x)) < 1e-9;
export const num = (x) => (isInt(x) ? Math.round(x).toLocaleString('en-IN') : String(+x.toFixed(2)));
export const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };
export const ratio = (a, b) => { const g = gcd(a, b); return `${a / g} : ${b / g}`; };
export const rs = (x) => '₹' + num(x);
export const count = (a, b, ok) => { let c = 0; for (let i = a; i <= b; i++) if (ok(i)) c++; return c; };
export const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
