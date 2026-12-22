// DILR set generators. Logic sets are built backwards from a hidden arrangement: true clues are added
// until exactly one arrangement survives, so every set is guaranteed to have a single answer.
import { C, fr, num, permutations, ratio } from '../rng.js';

const NAMES = ['Aarav', 'Bhavya', 'Chirag', 'Divya', 'Eshan', 'Farah', 'Gauri', 'Harsh', 'Isha', 'Jatin', 'Kavya', 'Lakshya', 'Meher', 'Nikhil', 'Ojas', 'Pooja', 'Rohan', 'Sneha', 'Tanvi', 'Uday', 'Varun', 'Yash', 'Zoya'];
const cast = (R, n) => { const seen = new Set(); return R.shuffle(NAMES).filter((x) => !seen.has(x[0]) && seen.add(x[0])).slice(0, n).sort(); };
const P5 = permutations([0, 1, 2, 3, 4]), P7 = permutations([0, 1, 2, 3, 4, 5, 6]);
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const ul = (clues) => `<ol class="clues">${clues.map((c) => `<li>${c}</li>`).join('')}</ol>`;
const table = (head, rows) => `<div class="scroll"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

// Pick clues until one world is left, drop any that are redundant, and record how far each one narrows things.
function solve(R, worlds, truth, clues, { max = 9, strong = 2 } = {}) {
  const same = JSON.stringify(truth), valid = clues.filter((c) => c.f(truth));
  for (let attempt = 0; attempt < 40; attempt++) {
    let left = worlds, picked = [], nStrong = 0;
    for (const c of R.shuffle(valid)) {
      if (c.strong && nStrong >= strong) continue;
      const next = left.filter(c.f);
      if (next.length === left.length) continue;
      left = next; picked.push(c); nStrong += c.strong ? 1 : 0;
      if (left.length === 1 || picked.length > max + 4) break;
    }
    if (left.length !== 1) continue;
    for (const c of [...picked]) {
      const rest = picked.filter((x) => x !== c);
      let w = worlds; for (const x of rest) w = w.filter(x.f);
      if (w.length === 1) picked = rest;
    }
    if (picked.length > max || JSON.stringify(left[0]) !== same) continue;
    // Best order to use the clues: whichever cuts the most, each time.
    const steps = []; let w = worlds, pool = picked.map((c, i) => ({ ...c, n: i + 1 }));
    while (pool.length) {
      const best = pool.map((c) => ({ c, l: w.filter(c.f) })).sort((a, b) => a.l.length - b.l.length)[0];
      w = best.l; pool = pool.filter((x) => x !== best.c); steps.push(`clue ${best.c.n} (${w.length} left)`);
    }
    return { clues: picked.map((c) => c.t), path: `Out of ${num(worlds.length)} possible cases, use ${steps.join(' → ')}.` };
  }
  return null;
}
const settle = (R, make) => { for (let i = 0; i < 60; i++) { const s = make(R); if (s) return s; } throw new Error('set did not settle'); };

// ---------- drawings ----------
const S = { ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)', a: 'var(--c1)', b: 'var(--c2)', c: 'var(--c3)' };
function groupedBars(cats, series, unit) {
  const W = 620, H = 270, L = 44, B = 34, T = 14, max = Math.ceil(Math.max(...series.flatMap((s) => s.v)) / 50) * 50, bw = Math.min(24, (W - L - 20) / cats.length / series.length - 8), y = (v) => T + (H - T - B) * (1 - v / max), slot = (W - L - 10) / cats.length;
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = (max * i) / 4; g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${S.line}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" fill="${S.muted}" font-size="11">${v}</text>`; }
  cats.forEach((c, i) => {
    const x0 = L + slot * i + (slot - series.length * (bw + 2)) / 2;
    series.forEach((s, j) => { const x = x0 + j * (bw + 2), h = y(0) - y(s.v[i]); g += `<path d="M${x} ${y(0)}V${y(s.v[i]) + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${y(0)}z" fill="${[S.a, S.b][j]}"/><text x="${x + bw / 2}" y="${y(0) - h - 5}" text-anchor="middle" fill="${S.ink}" font-size="11">${s.v[i]}</text>`; });
    g += `<text x="${L + slot * (i + 0.5)}" y="${H - 12}" text-anchor="middle" fill="${S.muted}" font-size="12">${c}</text>`;
  });
  return `<figure class="fig"><div class="legend">${series.map((s, j) => `<span><i style="background:${[S.a, S.b][j]}"></i>${s.name}</span>`).join('')}<span class="muted">${unit}</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart of ${series.map((s) => s.name).join(' and ')}">${g}</svg></figure>`;
}
function pie(parts) {
  // Slices are told apart by direct labels and gaps, so one hue in steps is enough.
  const cx = 150, cy = 130, r = 100; let a = -Math.PI / 2, g = '';
  parts.forEach(([name, p], i) => {
    const b = a + (p / 100) * 2 * Math.PI, m = (a + b) / 2, big = b - a > Math.PI ? 1 : 0, pt = (t, q = r) => `${(cx + q * Math.cos(t)).toFixed(1)} ${(cy + q * Math.sin(t)).toFixed(1)}`;
    g += `<path d="M${cx} ${cy}L${pt(a)}A${r} ${r} 0 ${big} 1 ${pt(b)}Z" fill="${S.a}" fill-opacity="${(0.25 + 0.13 * i).toFixed(2)}" stroke="var(--card)" stroke-width="2"/>`;
    const right = Math.cos(m) >= 0;
    g += `<text x="${cx + 114 * Math.cos(m)}" y="${cy + 116 * Math.sin(m) + 4}" text-anchor="${right ? 'start' : 'end'}" fill="${S.ink}" font-size="12">${name} ${p}%</text>`;
    a = b;
  });
  return `<figure class="fig"><svg viewBox="-60 0 420 262" role="img" aria-label="Pie chart: ${parts.map((p) => p.join(' ') + '%').join(', ')}" style="max-width:440px">${g}</svg></figure>`;
}

// ---------- data interpretation ----------
function salesTable(R) {
  const firms = R.sample(['Ashoka', 'Banyan', 'Cedar', 'Deodar', 'Eucalyptus', 'Fir'], 5).sort(), yrs = [2021, 2022, 2023, 2024, 2025];
  const v = firms.map(() => { let x = R.int(16, 60) * 5; return yrs.map(() => { const y = x; x = Math.max(40, Math.round((x * R.pick([0.8, 0.9, 1.05, 1.1, 1.2, 1.25, 1.4])) / 5) * 5); return y; }); });
  const tot = yrs.map((_, j) => v.reduce((a, r) => a + r[j], 0)), g = v.map((r) => r[4] / r[0]), top = g.indexOf(Math.max(...g));
  if (new Set(g.map((x) => x.toFixed(3))).size < 5) return null;
  const [a, b] = R.sample([0, 1, 2, 3, 4], 2), y = R.int(1, 4), falls = v.flat().length && v.reduce((n, r) => n + r.slice(1).filter((x, j) => x < r[j]).length, 0);
  const above = firms.filter((_, i) => v[i][y] > tot[y] / 5).length, best = tot.indexOf(Math.max(...tot));
  if (tot.filter((x) => x === tot[best]).length > 1) return null;
  return {
    title: 'Five furniture makers',
    html: `<p>The table shows yearly sales, in ₹ crore, of five furniture makers.</p>${table(['Company', ...yrs], firms.map((f, i) => [f, ...v[i]]))}`,
    qs: [
      { q: 'Which company grew the most in percentage terms from 2021 to 2025?', a: firms[top], w: firms.filter((_, i) => i !== top), sol: `Compare 2025 ÷ 2021: ${firms.map((f, i) => `${f} ${g[i].toFixed(2)}`).join(', ')}. ${firms[top]} is highest.` },
      { q: `In ${yrs[y]}, how many companies had sales above the average of the five?`, a: above, sol: `The ${yrs[y]} total is ${tot[y]}, so the average is ${num(tot[y] / 5)}. ${above} of the five are above it.` },
      { q: `What was the ratio of ${firms[a]}’s total sales over the five years to ${firms[b]}’s?`, a: ratio(sum(v[a]), sum(v[b])), w: [ratio(sum(v[b]), sum(v[a]) + 5), ratio(sum(v[a]) + 25, sum(v[b])), ratio(sum(v[a]), sum(v[b]) + 30)], sol: `Totals are ${sum(v[a])} and ${sum(v[b])}: ${ratio(sum(v[a]), sum(v[b]))}.` },
      { q: 'Counting every company and every pair of consecutive years, how many times did sales fall?', a: falls, sol: `Read along each row and mark a drop from one year to the next. There are ${falls}.` },
      { q: 'In which year were the combined sales of the five companies highest?', a: String(yrs[best]), w: yrs.filter((_, i) => i !== best).map(String), sol: `Column totals are ${tot.join(', ')}. The largest is in ${yrs[best]}.` },
    ],
  };
}
const sum = (a) => a.reduce((x, y) => x + y, 0);

function missingTable(R) {
  const shops = ['North', 'South', 'East', 'West'], items = R.sample(['Kettles', 'Fans', 'Lamps', 'Irons', 'Mixers', 'Heaters'], 4), v = shops.map(() => items.map(() => R.int(12, 95)));
  const row = v.map(sum), col = items.map((_, j) => sum(v.map((r) => r[j]))), hidden = new Set();
  const solvable = (h) => { const s = new Set(h); for (let ch = true; ch; ) { ch = false; for (let i = 0; i < 4; i++) for (const line of [[0, 1, 2, 3].map((j) => i * 4 + j), [0, 1, 2, 3].map((j) => j * 4 + i)]) { const m = line.filter((c) => s.has(c)); if (m.length === 1) { s.delete(m[0]); ch = true; } } } return s.size === 0; };
  for (const c of R.shuffle([...Array(16).keys()])) if (hidden.size < 7 && solvable([...hidden, c])) hidden.add(c);
  if (hidden.size < 6) return null;
  const T = sum(row), i = row.indexOf(Math.max(...row)), H = [...hidden], x = H[0], y = H[1], big = Math.max(...v.flat()), pos = v.flat().indexOf(big);
  if (v.flat().filter((z) => z === big).length > 1 || row.filter((z) => z === row[i]).length > 1) return null;
  const nm = (c) => `${items[c % 4].toLowerCase()} sold by the ${shops[Math.floor(c / 4)]} shop`, val = (c) => v[Math.floor(c / 4)][c % 4], cj = col.indexOf(Math.max(...col));
  const hid = H.reduce((a, c) => a + val(c), 0);
  return {
    title: 'The smudged stock sheet',
    html: `<p>Four shops of a chain sell four products. A spill has made some of last month’s figures unreadable; these are shown as “?”. The row and column totals are intact.</p>${table(['Shop', ...items, 'Total'], [...shops.map((s, a) => [s, ...items.map((_, b) => (hidden.has(a * 4 + b) ? '?' : v[a][b])), row[a]]), ['Total', ...col, T]])}`,
    qs: [
      { q: `What was the number of ${nm(x)}?`, a: val(x), sol: `Begin with any row or column that has a single “?”, fill it, and repeat. The value is ${val(x)}.` },
      { q: `What was the number of ${nm(y)}?`, a: val(y), sol: `Continuing the same chain gives ${val(y)}.` },
      { q: 'What do all the unreadable figures add up to?', a: hid, sol: `Grand total ${T} minus every readable figure = ${hid}. There is no need to fill in the table for this one.` },
      { q: 'Which shop and product had the single highest sale?', a: `${shops[Math.floor(pos / 4)]}, ${items[pos % 4]}`, w: R.shuffle([...Array(16).keys()].filter((c) => c !== pos)).slice(0, 3).map((c) => `${shops[Math.floor(c / 4)]}, ${items[c % 4]}`), sol: `The completed table is ${v.map((r, a) => `${shops[a]}: ${r.join(', ')}`).join('; ')}. The highest is ${big}.` },
      { q: `Approximately what percentage of all units sold did ${items[cj].toLowerCase()} account for?`, a: (100 * col[cj]) / T, w: [(100 * col[cj]) / T + 4, (100 * col[cj]) / T - 5, (100 * col[cj]) / T + 9], f: (p) => p.toFixed(1) + '%', sol: `${col[cj]} ÷ ${T} = ${((100 * col[cj]) / T).toFixed(1)}%.` },
    ],
  };
}

function tradeChart(R) {
  const yrs = ['2020', '2021', '2022', '2023', '2024', '2025'], ex = yrs.map(() => R.int(12, 48) * 5), im = yrs.map(() => R.int(10, 46) * 5), bal = ex.map((e, i) => e - im[i]), best = bal.indexOf(Math.max(...bal));
  if (bal.filter((b) => b === bal[best]).length > 1 || bal.some((b) => b === 0) || bal[best] <= 0) return null;
  const g = ex.slice(1).map((e, i) => (e / ex[i] - 1) * 100), gi = g.indexOf(Math.max(...g)), def = bal.filter((b) => b < 0).length, a = R.int(1, 5), net = sum(bal);
  if (g.filter((x) => Math.abs(x - g[gi]) < 1).length > 1) return null;
  return {
    title: 'Exports and imports of a trading house',
    html: `<p>The chart shows the yearly exports and imports of a trading house. The balance for a year is exports minus imports.</p>${groupedBars(yrs, [{ name: 'Exports', v: ex }, { name: 'Imports', v: im }], '₹ crore')}`,
    qs: [
      { q: 'In which year was the balance highest?', a: yrs[best], w: yrs.filter((_, i) => i !== best), sol: `Balances are ${bal.join(', ')}. The highest is ${bal[best]} in ${yrs[best]}.` },
      { q: 'In how many years did imports exceed exports?', a: def, sol: `Negative balances occur in ${def} years.` },
      { q: 'In which year was the percentage growth in exports over the previous year the greatest?', a: yrs[gi + 1], w: yrs.slice(1).filter((_, i) => i !== gi), sol: `Growth rates are ${g.map((x) => x.toFixed(0) + '%').join(', ')}. The greatest is in ${yrs[gi + 1]}.` },
      { q: `Imports in ${yrs[a]} were what fraction of total trade (exports plus imports) that year?`, a: fr(im[a], im[a] + ex[a]), w: [fr(ex[a], im[a] + ex[a]), fr(im[a], ex[a]), fr(im[a] + 5, im[a] + ex[a]), fr(im[a], im[a] + ex[a] + 15)], sol: `${im[a]} ÷ (${im[a]} + ${ex[a]}) = ${fr(im[a], im[a] + ex[a])}.` },
      { q: 'What was the combined balance over all six years, in ₹ crore? (Use a minus sign if it is negative.)', a: net, sol: `Total exports ${sum(ex)} minus total imports ${sum(im)} = ${net}.` },
    ],
  };
}

function budgetPie(R) {
  const heads = R.sample(['Rent', 'Salaries', 'Marketing', 'Travel', 'Software', 'Training'], 5), p = R.shuffle([8, 12, 20, 25, 35].map((x) => x)), q = R.shuffle([10, 15, 20, 24, 31]), T = R.int(8, 30) * 100, gr = R.pick([20, 25, 40, 50]), U = T * (1 + gr / 100);
  const a1 = p.map((x) => (x * T) / 100), a2 = q.map((x) => (x * U) / 100), ch = a2.map((x, i) => (x / a1[i] - 1) * 100), top = ch.indexOf(Math.max(...ch)), a = R.int(0, 4), down = ch.filter((c) => c < -0.001).length;
  if (new Set(ch.map((x) => x.toFixed(1))).size < 5) return null;
  const b = R.pick([0, 1, 2, 3, 4].filter((i) => i !== a));
  return {
    title: 'How a start-up spends',
    html: `<p>The pie chart shows how a start-up’s spending of ₹${num(T)} lakh in 2024 was split. In 2025 total spending rose by ${gr}%, and the split is given in the table.</p>${pie(heads.map((h, i) => [h, p[i]]))}${table(['2025', ...heads], [['Share', ...q.map((x) => x + '%')]])}`,
    qs: [
      { q: `What central angle does ${heads[a]} take in the 2024 pie chart?`, a: p[a] * 3.6, w: [p[a] * 3.6 + 18, p[a] * 3.6 - 10.8, p[a] * 3], f: (x) => num(x) + '°', sol: `${p[a]}% of 360° = ${num(p[a] * 3.6)}°.` },
      { q: `By how many ₹ lakh did spending on ${heads[b]} change from 2024 to 2025?`, a: a2[b] - a1[b], w: [(q[b] - p[b]) * T / 100, a2[b] - a1[b] + T * 0.05, a1[b] - a2[b] - T * 0.02], f: (x) => (x > 0 ? 'Rose by ' : x < 0 ? 'Fell by ' : 'No change, ') + num(Math.abs(x)), sol: `2024: ${p[b]}% of ${T} = ${num(a1[b])}. 2025: ${q[b]}% of ${num(U)} = ${num(a2[b])}.` },
      { q: 'Which head had the greatest percentage rise in spending?', a: heads[top], w: heads.filter((_, i) => i !== top), sol: `The change depends only on (2025 share ÷ 2024 share): ${heads.map((h, i) => `${h} ${(q[i] / p[i]).toFixed(2)}`).join(', ')}.` },
      { q: 'On how many heads did the amount spent actually go down?', a: down, sol: `The amount falls when share ratio × ${1 + gr / 100} is below 1. That is true of ${down}.` },
      { q: `If ${heads[a]} had kept its 2024 share in 2025, what would have been spent on it in 2025, in ₹ lakh?`, a: (p[a] * U) / 100, w: [a1[a], a2[a] + 7, (p[a] * U) / 100 + 0.05 * T], f: num, sol: `${p[a]}% of ${num(U)} = ${num((p[a] * U) / 100)}.` },
    ],
  };
}

function tokens(R) {
  const who = cast(R, 5), worlds = [];
  for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let c = 1; c < 10; c++) for (let d = 1; d < 10; d++) for (let e = 1; e < 10; e++) if (new Set([a, b, c, d, e]).size === 5) worlds.push([a, b, c, d, e]);
  const t = R.pick(worlds), cl = [], N = who, pr = [2, 3, 5, 7];
  for (let i = 0; i < 5; i++) {
    cl.push({ t: `${N[i]}’s number is ${pr.includes(t[i]) ? 'prime' : 'not prime'}.`, f: (w) => pr.includes(w[i]) === pr.includes(t[i]) });
    cl.push({ t: `Exactly ${t.filter((x) => x > t[i]).length} of the others have a larger number than ${N[i]}.`, f: (w) => w.filter((x) => x > w[i]).length === t.filter((x) => x > t[i]).length });
    for (let j = 0; j < 5; j++) if (i !== j) {
      if (i < j) { cl.push({ t: `The numbers of ${N[i]} and ${N[j]} add up to ${t[i] + t[j]}.`, f: (w) => w[i] + w[j] === t[i] + t[j] }); cl.push({ t: `The numbers of ${N[i]} and ${N[j]} differ by ${Math.abs(t[i] - t[j])}.`, f: (w) => Math.abs(w[i] - w[j]) === Math.abs(t[i] - t[j]) }); }
      if (t[i] === 2 * t[j]) cl.push({ t: `${N[i]}’s number is twice ${N[j]}’s.`, f: (w) => w[i] === 2 * w[j], strong: 1 });
      for (let k = 0; k < 5; k++) if (k !== i && k !== j && i < j && t[i] + t[j] === t[k]) cl.push({ t: `${N[k]}’s number equals the sum of ${N[i]}’s and ${N[j]}’s.`, f: (w) => w[i] + w[j] === w[k], strong: 1 });
    }
  }
  const s = solve(R, worlds, t, cl, { max: 6 }); if (!s) return null;
  const hi = t.indexOf(Math.max(...t)), lo = t.indexOf(Math.min(...t)), full = `Numbers: ${N.map((n, i) => `${n} ${t[i]}`).join(', ')}.`, [x, y] = R.sample([0, 1, 2, 3, 4], 2);
  return {
    title: 'Five numbered tokens',
    html: `<p>${list(N)} each hold a token with a different whole number from 1 to 9. It is known that:</p>${ul(s.clues)}`,
    qs: [
      { q: 'What is the sum of all five numbers?', a: sum(t), sol: `${s.path} ${full}` },
      { q: 'Who has the largest number?', a: N[hi], w: N.filter((_, i) => i !== hi), sol: full },
      { q: `What is the product of ${N[x]}’s and ${N[y]}’s numbers?`, a: t[x] * t[y], sol: `${t[x]} × ${t[y]} = ${t[x] * t[y]}. ${full}` },
      { q: 'Who has the smallest number?', a: N[lo], w: N.filter((_, i) => i !== lo), sol: full },
      { q: 'How many of the five hold an even number?', a: t.filter((v) => v % 2 === 0).length, sol: full },
    ],
  };
}

function cubes(R) {
  const [a, b, c] = R.sample([4, 5, 6, 7, 8], 3), cnt = {}; let rb = 0, onlyR = 0;
  for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) {
    const f = [x === 0, x === a - 1, y === 0, y === b - 1, z === 0, z === c - 1], n = f.filter(Boolean).length; cnt[n] = (cnt[n] || 0) + 1;
    const red = f[0] || f[1], blue = f[2] || f[3], green = f[4] || f[5]; if (red && blue && !green) rb++; if (red && !blue && !green) onlyR++;
  }
  return {
    title: 'The painted block',
    html: `<p>A wooden block measures ${a} cm × ${b} cm × ${c} cm. The two faces measuring ${b} × ${c} are painted red, the two measuring ${a} × ${c} are painted blue, and the two measuring ${a} × ${b} are painted green. The block is then sawn into 1 cm cubes.</p>`,
    qs: [
      { q: 'How many small cubes have no paint at all?', a: cnt[0], sol: `Remove one layer from each side: ${a - 2} × ${b - 2} × ${c - 2} = ${cnt[0]}.` },
      { q: 'How many small cubes have exactly two painted faces?', a: cnt[2], sol: `These lie along edges, away from corners: 4 × (${a - 2} + ${b - 2} + ${c - 2}) = ${cnt[2]}.` },
      { q: 'How many small cubes have both red and blue paint but no green?', a: rb, sol: `Red and blue faces meet along four edges of length ${c}. Drop the corner at each end: 4 × ${c - 2} = ${rb}.` },
      { q: 'How many small cubes have red paint only?', a: onlyR, sol: `Interior of the two red faces: 2 × ${b - 2} × ${c - 2} = ${onlyR}.` },
      { q: 'How many small cubes have at least one painted face?', a: a * b * c - cnt[0], sol: `All ${a * b * c} cubes less the ${cnt[0]} unpainted ones = ${a * b * c - cnt[0]}.` },
    ],
  };
}

// ---------- logical reasoning ----------
function linear(R) {
  const N = cast(R, 7), t = R.pick(P7), cl = []; // t[i] = seat of person i, 0 = left end
  for (let i = 0; i < 7; i++) {
    cl.push({ t: `${N[i]} is ${t[i] === 0 || t[i] === 6 ? '' : 'not '}at an end of the row.`, f: (w) => (w[i] % 6 === 0) === (t[i] % 6 === 0) });
    if (t[i] === 3) cl.push({ t: `${N[i]} sits exactly in the middle.`, f: (w) => w[i] === 3, strong: 1 });
    for (let j = 0; j < 7; j++) if (i !== j) {
      cl.push({ t: `${N[i]} sits somewhere to the left of ${N[j]}.`, f: (w) => w[i] < w[j] });
      if (i < j) {
        const g = Math.abs(t[i] - t[j]) - 1;
        cl.push(g === 0 ? { t: `${N[i]} and ${N[j]} sit next to each other.`, f: (w) => Math.abs(w[i] - w[j]) === 1 } : { t: `Exactly ${g} ${g === 1 ? 'person sits' : 'people sit'} between ${N[i]} and ${N[j]}.`, f: (w) => Math.abs(w[i] - w[j]) === g + 1 });
      }
      if (t[j] === t[i] + 1) cl.push({ t: `${N[j]} sits immediately to the right of ${N[i]}.`, f: (w) => w[j] === w[i] + 1, strong: 1 });
    }
  }
  const s = solve(R, P7, t, cl, { max: 7 }); if (!s) return null;
  const at = []; t.forEach((p, i) => (at[p] = N[i])); const full = `Left to right: ${at.join(', ')}.`, k = R.pick([1, 2, 4, 5]), m = R.int(0, 5), [x, y] = R.until(() => R.sample([0, 1, 2, 3, 4, 5, 6], 2), ([x, y]) => Math.abs(t[x] - t[y]) > 1);
  return {
    title: 'Seven in a row',
    html: `<p>${list(N)} sit in a row of seven seats, all facing north. The following is known:</p>${ul(s.clues)}`,
    qs: [
      { q: 'Who sits in the middle seat?', a: at[3], w: R.shuffle(at.filter((_, i) => i !== 3)), sol: `${s.path} ${full}` },
      { q: 'Which two people sit at the ends?', a: [at[0], at[6]].sort().join(' and '), w: R.shuffle([[at[0], at[5]], [at[1], at[6]], [at[2], at[4]], [at[0], at[3]]]).map((p) => p.sort().join(' and ')), sol: full },
      { q: `How many people sit between ${N[x]} and ${N[y]}?`, a: Math.abs(t[x] - t[y]) - 1, sol: full },
      { q: `Who sits immediately to the right of ${at[m]}?`, a: at[m + 1], w: R.shuffle(at.filter((_, i) => i !== m + 1 && i !== m)), sol: full },
      { q: `Who is in the ${['', 'second', 'third', '', 'fifth', 'sixth'][k]} seat from the left?`, a: at[k], w: R.shuffle(at.filter((_, i) => i !== k)), sol: full },
    ],
  };
}

function circular(R) {
  // Seats 0-7 run clockwise; facing the centre, a person's left-hand neighbour is the next seat clockwise.
  const N = cast(R, 8), worlds = P7.map((p) => [0, ...p.map((x) => x + 1)]), t = R.pick(worlds), cl = [], d = (w, i, j) => (w[j] - w[i] + 8) % 8, W = ['', 'immediately', 'second', 'third'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (i !== j) {
    const k = d(t, i, j);
    if (i < j) {
      if (k === 4) cl.push({ t: `${N[i]} sits directly opposite ${N[j]}.`, f: (w) => d(w, i, j) === 4 });
      else cl.push({ t: `${N[i]} is not opposite ${N[j]}.`, f: (w) => d(w, i, j) !== 4 });
      if (k === 1 || k === 7) cl.push({ t: `${N[i]} and ${N[j]} are neighbours.`, f: (w) => [1, 7].includes(d(w, i, j)) });
      else cl.push({ t: `${N[i]} and ${N[j]} are not neighbours.`, f: (w) => ![1, 7].includes(d(w, i, j)) });
    }
    if (k > 1 && k < 4) cl.push({ t: `${N[j]} sits ${W[k]} to the left of ${N[i]}.`, f: (w) => d(w, i, j) === k, strong: 1 });
    if (k > 4 && k < 7) cl.push({ t: `${N[j]} sits ${W[8 - k]} to the right of ${N[i]}.`, f: (w) => d(w, i, j) === k, strong: 1 });
  }
  const s = solve(R, worlds, t, cl, { max: 7, strong: 4 }); if (!s) return null;
  const at = []; t.forEach((p, i) => (at[p] = N[i])); const full = `Clockwise from ${at[0]}: ${at.join(', ')}.`, g = (i) => at[(i + 16) % 8], [a, b, c] = R.sample([0, 1, 2, 3, 4, 5, 6, 7], 3);
  const others = (...x) => R.shuffle(at.filter((n) => !x.includes(n)));
  return {
    title: 'Around the table',
    html: `<p>${list(N)} sit at equal distances around a circular table, facing the centre.</p>${ul(s.clues)}`,
    qs: [
      { q: `Who sits directly opposite ${at[a]}?`, a: g(a + 4), w: others(g(a + 4), at[a]), sol: `${s.path} ${full}` },
      { q: `Who sits immediately to the right of ${at[b]}?`, a: g(b - 1), w: others(g(b - 1), at[b]), sol: `Facing the centre, right means anticlockwise. ${full}` },
      { q: `Who are the two neighbours of ${at[c]}?`, a: [g(c - 1), g(c + 1)].sort().join(' and '), w: [[g(c - 1), g(c + 2)], [g(c + 1), g(c - 2)], [g(c + 3), g(c - 3)]].map((p) => p.sort().join(' and ')), sol: full },
      { q: `Counting clockwise from ${at[a]}, how many people sit between ${at[a]} and ${at[b]}?`, a: ((b - a + 8) % 8) - 1, sol: full },
      { q: `If ${at[a]} and ${at[c]} swap seats, who will be opposite ${at[a]}?`, a: (c + 4) % 8 === a ? at[c] : g(c + 4), w: others((c + 4) % 8 === a ? at[c] : g(c + 4), at[a]), sol: `${at[a]} moves to ${at[c]}’s seat; the person facing that seat is ${(c + 4) % 8 === a ? at[c] : g(c + 4)}. ${full}` },
    ],
  };
}

function grid(R) {
  const N = cast(R, 5), D = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], X = R.sample(['robotics', 'poetry', 'climate', 'taxation', 'cinema', 'genetics', 'urban design'], 5);
  const worlds = P5.flatMap((a) => P5.map((b) => [a, b])), t = [R.pick(P5), R.pick(P5)], cl = []; // day of person i, topic of person i
  const dayOf = (w, x) => w[0][w[1].indexOf(x)];
  for (let i = 0; i < 5; i++) {
    for (let d = 0; d < 5; d++) if (t[0][i] !== d) cl.push({ t: `${N[i]} does not speak on ${D[d]}.`, f: (w) => w[0][i] !== d });
    for (let x = 0; x < 5; x++) {
      if (t[1][i] !== x) { cl.push({ t: `${N[i]} does not speak on ${X[x]}.`.replace('speak on', 'talk about'), f: (w) => w[1][i] !== x }); cl.push({ t: dayOf(t, x) > t[0][i] ? `${N[i]} speaks on an earlier day than the talk on ${X[x]}.` : `${N[i]} speaks on a later day than the talk on ${X[x]}.`, f: (w) => Math.sign(dayOf(w, x) - w[0][i]) === Math.sign(dayOf(t, x) - t[0][i]) }); }
      else cl.push({ t: `${N[i]} talks about ${X[x]}.`, f: (w) => w[1][i] === x, strong: 1 });
    }
    for (let j = 0; j < 5; j++) if (i !== j) {
      if (t[0][i] < t[0][j]) cl.push({ t: `${N[i]} speaks before ${N[j]}.`, f: (w) => w[0][i] < w[0][j] });
      if (dayOf(t, i) + 1 === dayOf(t, j)) cl.push({ t: `The talk on ${X[j]} is on the day right after the talk on ${X[i]}.`, f: (w) => dayOf(w, i) + 1 === dayOf(w, j) });
    }
  }
  for (let x = 0; x < 5; x++) if ([0, 4].includes(dayOf(t, x))) cl.push({ t: `The talk on ${X[x]} is on ${D[dayOf(t, x)]}.`, f: (w) => dayOf(w, x) === dayOf(t, x), strong: 1 });
  const s = solve(R, worlds, t, cl, { max: 8 }); if (!s) return null;
  const by = [0, 1, 2, 3, 4].map((d) => t[0].indexOf(d)), full = `Schedule: ${by.map((i, d) => `${D[d]}: ${N[i]} on ${X[t[1][i]]}`).join('; ')}.`, [a, b, c] = R.sample([0, 1, 2, 3, 4], 3), no = (arr, v) => R.shuffle(arr.filter((x) => x !== v));
  const line = (i, x) => `${N[i]}, ${X[x]}`;
  return {
    title: 'A week of talks',
    html: `<p>${list(N)} each give one talk on a different day from Monday to Friday. The topics, all different, are ${list(X)}.</p>${ul(s.clues)}`,
    qs: [
      { q: `Who speaks on ${D[a]}?`, a: N[by[a]], w: no(N, N[by[a]]), sol: `${s.path} ${full}` },
      { q: `What does ${N[b]} talk about?`, a: X[t[1][b]], w: no(X, X[t[1][b]]), sol: full },
      { q: `On which day is the talk on ${X[c]}?`, a: D[dayOf(t, c)], w: no(D, D[dayOf(t, c)]), sol: full },
      { q: 'Which speaker and topic are matched correctly?', a: line(a, t[1][a]), w: [line(b, t[1][c]), line(c, t[1][a]), line(a, t[1][b])], sol: full },
      { q: `How many talks take place before ${N[c]}’s?`, a: t[0][c], sol: full },
    ],
  };
}

function ranks(R) {
  const N = cast(R, 5), worlds = P5.flatMap((a) => P5.map((b) => [a.map((x) => x + 1), b.map((x) => x + 1)])), t = R.pick(worlds), cl = [], SJ = ['Logic', 'Writing'];
  const eq = t[0].filter((x, i) => x === t[1][i]).length;
  cl.push({ t: eq ? `Exactly ${eq} of them had the same rank in both papers.` : 'Nobody had the same rank in both papers.', f: (w) => w[0].filter((x, i) => x === w[1][i]).length === eq });
  for (let i = 0; i < 5; i++) {
    const tot = t[0][i] + t[1][i];
    cl.push({ t: `${N[i]}’s two ranks add up to ${tot}.`, f: (w) => w[0][i] + w[1][i] === tot, strong: tot < 4 || tot > 8 ? 1 : 0 });
    if (t[0][i] !== t[1][i]) cl.push({ t: `${N[i]} did better in ${SJ[t[0][i] < t[1][i] ? 0 : 1]} than in ${SJ[t[0][i] < t[1][i] ? 1 : 0]}.`, f: (w) => Math.sign(w[0][i] - w[1][i]) === Math.sign(t[0][i] - t[1][i]) });
    for (const p of [0, 1]) {
      if (t[p][i] !== 1) cl.push({ t: `${N[i]} did not come first in ${SJ[p]}.`, f: (w) => w[p][i] !== 1 });
      for (let j = 0; j < 5; j++) if (i !== j) {
        if (t[p][i] < t[p][j]) cl.push({ t: `${N[i]} ranked above ${N[j]} in ${SJ[p]}.`, f: (w) => w[p][i] < w[p][j] });
        if (t[0][i] === t[1][j]) cl.push({ t: `${N[i]}’s rank in Logic is the same as ${N[j]}’s rank in Writing.`, f: (w) => w[0][i] === w[1][j] });
      }
    }
  }
  const s = solve(R, worlds, t, cl, { max: 8 }); if (!s) return null;
  const order = (p) => [1, 2, 3, 4, 5].map((r) => N[t[p].indexOf(r)]), full = `Logic, best to worst: ${order(0).join(', ')}. Writing: ${order(1).join(', ')}.`, no = (v) => R.shuffle(N.filter((x) => x !== v)), k = R.int(1, 3), z = R.int(0, 4), tot = N.map((_, i) => t[0][i] + t[1][i]), mn = Math.min(...tot);
  return {
    title: 'Two papers, two rankings',
    html: `<p>${list(N)} took two papers, Logic and Writing. In each paper they were ranked 1 (best) to 5 with no ties.</p>${ul(s.clues)}`,
    qs: [
      { q: 'Who came first in Logic?', a: order(0)[0], w: no(order(0)[0]), sol: `${s.path} ${full}` },
      { q: `Who was ranked ${k + 1} in Writing?`, a: order(1)[k], w: no(order(1)[k]), sol: full },
      { q: `What is the sum of ${N[z]}’s two ranks?`, a: tot[z], sol: full },
      { q: 'What is the smallest sum of ranks obtained by any of the five?', a: mn, sol: `Rank sums are ${N.map((n, i) => `${n} ${tot[i]}`).join(', ')}.` },
      { q: 'How many of the five did better in Logic than in Writing?', a: t[0].filter((x, i) => x < t[1][i]).length, sol: full },
    ],
  };
}

function venn(R) {
  const [A, B, D] = R.pick([['tea', 'coffee', 'juice'], ['chess', 'carrom', 'badminton'], ['Hindi films', 'English films', 'Tamil films']]), a = R.int(8, 30), b = R.int(8, 30), c = R.int(8, 30), abc = R.int(4, 15), ac = R.int(3, 14), diff = R.int(1, 8), ab = ac + diff, bc = R.int(3, 16), none = R.int(3, 20);
  const nA = a + ab + ac + abc, nB = b + ab + bc + abc, nC = c + ac + bc + abc, T = a + b + c + ab + bc + ac + abc + none, two = ab + bc + ac;
  const why = `Only-pair regions: ${A}–${B} ${ab}, ${B}–${D} ${bc}, ${A}–${D} ${ac}; singles ${a}, ${b}, ${c}; all three ${abc}.`;
  return {
    title: 'Three likes',
    html: `<p>In a hostel of ${T} students, each student was asked which of ${A}, ${B} and ${D} they like.</p>${ul([`${nA} like ${A}, ${nB} like ${B} and ${nC} like ${D}.`, `${none} like none of the three and ${abc} like all three.`, `${a} like only ${A}.`, `The number who like exactly ${A} and ${B} is ${diff} more than the number who like exactly ${A} and ${D}.`])}`,
    qs: [
      { q: 'How many students like exactly two of the three?', a: two, sol: `Those liking at least one number ${T - none}. Sum of the three totals = ${nA + nB + nC} = ${T - none} + (exactly two) + 2 × ${abc}, so exactly two = ${two}.` },
      { q: `How many like ${A} and ${B} but not ${D}?`, a: ab, sol: `${A} total ${nA} − only ${a} − all three ${abc} = ${ab + ac} for the two pair regions, which differ by ${diff}: ${ab} and ${ac}.` },
      { q: `How many like only ${B}?`, a: b, sol: `${B} total ${nB} − ${ab} − ${bc} − ${abc} = ${b}. ${why}` },
      { q: `How many like ${B} or ${D} but not ${A}?`, a: b + c + bc, sol: `Everyone who likes something, less all ${A} likers: ${T - none} − ${nA} = ${b + c + bc}.` },
      { q: `If ${none > 5 ? 5 : 2} of the students who like none start to like ${D}, how many will then like exactly one?`, a: a + b + c + (none > 5 ? 5 : 2), sol: `Exactly one is now ${a} + ${b} + ${c} = ${a + b + c}; add the newcomers. ${why}` },
    ],
  };
}

const PAIRS = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];
let LEAGUES = null; // every way 10 matches can end: 1 first wins, 0 draw, -1 second wins
const leagues = () => (LEAGUES ||= Array.from({ length: 3 ** 10 }, (_, n) => PAIRS.map(() => { const r = (n % 3) - 1; n = Math.floor(n / 3); return r; })));
const tally = (w) => { const p = [0, 0, 0, 0, 0], win = [0, 0, 0, 0, 0], dr = [0, 0, 0, 0, 0]; PAIRS.forEach(([a, b], i) => { if (w[i] === 0) { p[a]++; p[b]++; dr[a]++; dr[b]++; } else { const x = w[i] > 0 ? a : b; p[x] += 3; win[x]++; } }); return { p, win, dr }; };
function league(R) {
  const N = R.sample(['Falcons', 'Tigers', 'Rhinos', 'Cobras', 'Panthers', 'Wolves', 'Eagles'], 5).sort(), t = R.pick(leagues()), T = tally(t);
  if (new Set(T.p).size < 4 || t.filter((x) => !x).length < 2 || t.filter((x) => !x).length > 5) return null;
  const cl = N.map((n, i) => ({ t: `${n} finished with ${T.p[i]} point${T.p[i] === 1 ? '' : 's'}.`, f: (w) => { let s = 0; for (let k = 0; k < 10; k++) { const [a, b] = PAIRS[k]; if (a === i || b === i) s += w[k] === 0 ? 1 : (w[k] > 0) === (a === i) ? 3 : 0; } return s === T.p[i]; } }));
  N.forEach((n, i) => { if (T.dr[i] === 0) cl.push({ t: `${n} did not draw a match.`, f: (w) => PAIRS.every(([a, b], k) => (a !== i && b !== i) || w[k] !== 0) }); if (T.win[i] === 0) cl.push({ t: `${n} did not win a match.`, f: (w) => tally(w).win[i] === 0 }); });
  PAIRS.forEach(([a, b], k) => cl.push({ t: t[k] === 0 ? `${N[a]} and ${N[b]} drew their match.` : `${N[t[k] > 0 ? a : b]} beat ${N[t[k] > 0 ? b : a]}.`, f: (w) => w[k] === t[k], strong: 1 }));
  const s = solve(R, leagues(), t, cl, { max: 9, strong: 4 }); if (!s) return null;
  const res = PAIRS.map(([a, b], k) => (t[k] === 0 ? `${N[a]}–${N[b]} drawn` : `${N[t[k] > 0 ? a : b]} beat ${N[t[k] > 0 ? b : a]}`)), full = `Results: ${res.join('; ')}.`, given = new Set(s.clues), open = [...Array(10).keys()].filter((k) => !given.has(t[k] === 0 ? `${N[PAIRS[k][0]]} and ${N[PAIRS[k][1]]} drew their match.` : `${N[PAIRS[k][t[k] > 0 ? 0 : 1]]} beat ${N[PAIRS[k][t[k] > 0 ? 1 : 0]]}.`));
  const k = R.pick(open), [a, b] = PAIRS[k], opts = [`${N[a]} won`, `${N[b]} won`, 'The match was drawn', 'It cannot be determined'], x = R.int(0, 4), top = Math.max(...T.p);
  return {
    title: 'A five-team league',
    html: `<p>Five teams, ${list(N)}, play each other exactly once. A win earns 3 points, a draw 1 point each and a loss 0. The following is known about the final table:</p>${ul(s.clues)}`,
    qs: [
      { q: `What happened in the match between ${N[a]} and ${N[b]}?`, a: opts[t[k] === 0 ? 2 : t[k] > 0 ? 0 : 1], w: opts.filter((_, i) => i !== (t[k] === 0 ? 2 : t[k] > 0 ? 0 : 1)), sol: `${s.path} ${full}` },
      { q: 'How many of the ten matches were drawn?', a: t.filter((r) => !r).length, sol: `Total points = 30 − (number of draws). ${full}` },
      { q: `How many matches did ${N[x]} win?`, a: T.win[x], sol: full },
      { q: 'What was the highest number of points earned by any team?', a: top, sol: `Points: ${N.map((n, i) => `${n} ${T.p[i]}`).join(', ')}.` },
      { q: 'What was the total number of points earned by all five teams?', a: sum(T.p), sol: `Each decided match gives 3 points and each draw 2: ${sum(T.p)}.` },
    ],
  };
}

function network(R) {
  const pos = { S: [40, 130], A: [200, 40], B: [200, 130], C: [200, 220], D: [380, 75], E: [380, 185], T: [560, 130] };
  const edges = R.shuffle([['S', 'A'], ['S', 'B'], ['S', 'C'], ['A', 'D'], ['B', 'D'], ['B', 'E'], ['C', 'E'], ['D', 'T'], ['E', 'T'], ['A', 'B'], ['D', 'E'], ['C', 'B']]).map(([a, b]) => [a, b, R.int(2, 15)]);
  const routes = (ed) => { const out = [], go = (n, path, c) => { if (n === 'T') return out.push([path.join('–'), c]); for (const [a, b, w] of ed) if (a === n) go(b, [...path, b], c + w); }; go('S', ['S'], 0); return out.sort((x, y) => x[1] - y[1]); };
  const all = routes(edges), [best, next] = all; if (best[1] === next[1]) return null;
  const pathEdges = best[0].split('–'), i = R.int(0, pathEdges.length - 2), shut = [pathEdges[i], pathEdges[i + 1]], alt = routes(edges.filter(([a, b]) => !(a === shut[0] && b === shut[1])));
  const via = R.pick(['A', 'B', 'C', 'D', 'E'].filter((n) => !best[0].includes(n))), viaR = all.filter((r) => r[0].includes(via)), hi = all[all.length - 1];
  const svg = `<figure class="fig"><svg viewBox="0 0 600 262" role="img" aria-label="Network of one-way roads. ${edges.map((e) => `${e[0]} to ${e[1]} ${e[2]}`).join(', ')}"><defs><marker id="arw" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="${S.muted}"/></marker></defs>${edges.map(([a, b, w]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return `<line x1="${x1 + ux * 18}" y1="${y1 + uy * 18}" x2="${x2 - ux * 20}" y2="${y2 - uy * 20}" stroke="${S.muted}" stroke-width="1.5" marker-end="url(#arw)"/><text x="${(x1 + x2) / 2 - uy * 13}" y="${(y1 + y2) / 2 + ux * -9 + 4}" text-anchor="middle" font-size="14" font-weight="600" fill="${S.ink}">${w}</text>`; }).join('')}${Object.entries(pos).map(([n, [x, y]]) => `<circle cx="${x}" cy="${y}" r="17" fill="var(--card)" stroke="${S.ink}" stroke-width="1.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" fill="${S.ink}">${n}</text>`).join('')}</svg></figure>`;
  return {
    title: 'Tolls on one-way roads',
    html: `<p>Every road in the network is one-way, in the direction of its arrow. The number beside a road is its toll in rupees. All trips run from S to T.</p>${svg}`,
    qs: [
      { q: 'How many different routes lead from S to T?', a: all.length, sol: `Work backwards, writing at each town the number of ways to reach T from it, and add along the arrows. Total ${all.length}.` },
      { q: 'What is the lowest total toll from S to T, in ₹?', a: best[1], sol: `Label each town with its cheapest toll from S. The best route is ${best[0]} at ₹${best[1]}.` },
      { q: `If the road from ${shut[0]} to ${shut[1]} is closed, what is the lowest total toll, in ₹?`, a: alt[0][1], sol: `The cheapest route left is ${alt[0][0]} at ₹${alt[0][1]}.` },
      { q: `What is the lowest total toll for a trip that must pass through ${via}, in ₹?`, a: viaR[0][1], sol: `Cheapest S to ${via} plus cheapest ${via} to T: ${viaR[0][0]} at ₹${viaR[0][1]}.` },
      { q: 'What is the highest total toll that any route from S to T can cost, in ₹?', a: hi[1], sol: `Repeat the labelling with the dearest toll at each town: ${hi[0]} at ₹${hi[1]}.` },
    ],
  };
}

function teams(R) {
  const N = cast(R, 8), all = []; for (let m = 0; m < 256; m++) { const s = [...Array(8).keys()].filter((i) => (m >> i) & 1); if (s.length === 4) all.push(s); }
  const p = R.shuffle([...Array(8).keys()]), has = (s, i) => s.includes(i), rules = [
    { t: `If ${N[p[0]]} is picked, ${N[p[1]]} must be picked too.`, f: (s) => !has(s, p[0]) || has(s, p[1]) },
    { t: `${N[p[2]]} and ${N[p[3]]} cannot both be picked.`, f: (s) => !(has(s, p[2]) && has(s, p[3])) },
    { t: `Exactly one of ${N[p[4]]} and ${N[p[5]]} must be picked.`, f: (s) => has(s, p[4]) !== has(s, p[5]) },
    { t: `At least one of ${N[p[6]]}, ${N[p[7]]} and ${N[p[0]]} must be picked.`, f: (s) => [6, 7, 0].some((i) => has(s, p[i])) },
    { t: `${N[p[5]]} will join only if ${N[p[2]]} does.`, f: (s) => !has(s, p[5]) || has(s, p[2]) },
    { t: `If ${N[p[1]]} is picked, ${N[p[6]]} cannot be.`, f: (s) => !has(s, p[1]) || !has(s, p[6]) },
  ], use = R.sample(rules, 4), ok = all.filter((s) => use.every((r) => r.f(s)));
  if (ok.length < 6 || ok.length > 20) return null;
  const nm = (s) => s.map((i) => N[i]).join(', '), freq = N.map((_, i) => ok.filter((s) => has(s, i)).length), x = R.pick([...Array(8).keys()].filter((i) => freq[i] && freq[i] < ok.length)), good = R.pick(ok), bad = R.sample(all.filter((s) => !ok.includes(s)), 3), max = Math.max(...freq), y = R.pick([...Array(8).keys()].filter((i) => i !== x));
  if (freq.filter((v) => v === max).length > 1) return null;
  const full = `The valid teams are: ${ok.map(nm).join(' | ')}.`;
  return {
    title: 'Picking a quiz team',
    html: `<p>A college must pick a team of four from ${list(N)}, under these rules:</p>${ul(use.map((r) => r.t))}`,
    qs: [
      { q: 'Which of these is an acceptable team?', a: nm(good), w: bad.map(nm), sol: `Check each option against the rules one at a time; only ${nm(good)} breaks none.` },
      { q: 'How many different teams are possible?', a: ok.length, sol: `Split on the most restrictive rule and count each case. ${full}` },
      { q: `How many of the possible teams include ${N[x]}?`, a: freq[x], sol: full },
      { q: 'Who appears in the largest number of possible teams?', a: N[freq.indexOf(max)], w: R.shuffle(N.filter((_, i) => i !== freq.indexOf(max))), sol: `${N[freq.indexOf(max)]} is in ${max} of the ${ok.length} teams. ${full}` },
      { q: `How many of the possible teams include neither ${N[x]} nor ${N[y]}?`, a: ok.filter((s) => !has(s, x) && !has(s, y)).length, sol: full },
    ],
  };
}

export const DILR = {
  'di-table': [salesTable, missingTable], 'di-chart': [tradeChart], 'di-pie': [budgetPie], 'di-quant': [tokens, cubes],
  'lr-linear': [linear], 'lr-circular': [circular], 'lr-grid': [grid], 'lr-rank': [ranks], 'lr-venn': [venn], 'lr-games': [league], 'lr-network': [network], 'lr-teams': [teams],
};
export const makeSet = (R, topic, which) => { const g = DILR[topic]; return settle(R, which == null ? R.pick(g) : g[which % g.length]); };
