// More DILR set generators. Same contract as dilr.js: R => { title, html, qs } or null to try again.
import { num, permutations, ratio } from '../rng.js';
import { S, cast, list, solve, table, ul } from './dilr-kit.js';

const sum = (a) => a.reduce((x, y) => x + y, 0);
const P6 = permutations([0, 1, 2, 3, 4, 5]);
const uniq = (a) => new Set(a).size === a.length;
const others = (N, ...skip) => N.filter((_, i) => !skip.includes(i));

function lines(cats, series, unit) {
  const W = 620, H = 260, L = 44, Rr = 80, B = 30, T = 18, all = series.flatMap((s) => s.v), lo = Math.floor(Math.min(...all) / 20) * 20 - 20, hi = Math.ceil(Math.max(...all) / 20) * 20 + 10;
  const x = (i) => L + 16 + ((W - L - Rr - 16) * i) / (cats.length - 1), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo)); let g = '';
  for (let i = 0; i <= 4; i++) { const v = lo + ((hi - lo) * i) / 4; g += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="${S.line}"/>`; }
  cats.forEach((c, i) => { g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" fill="${S.muted}" font-size="12">${c}</text>`; });
  series.forEach((s, j) => {
    const col = [S.a, S.b][j]; g += `<polyline points="${s.v.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2"/>`;
    s.v.forEach((v, i) => { const up = v >= series[1 - j].v[i]; g += `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${col}"/><text x="${x(i)}" y="${y(v) + (up ? -9 : 18)}" text-anchor="middle" fill="${S.ink}" font-size="11">${v}</text>`; });
    g += `<text x="${W - Rr + 14}" y="${y(s.v[s.v.length - 1]) + 4}" fill="${S.ink}" font-size="12">${s.name}</text>`;
  });
  return `<figure class="fig"><div class="legend">${series.map((s, j) => `<span><i style="background:${[S.a, S.b][j]}"></i>${s.name}</span>`).join('')}<span class="muted">${unit}</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of ${series.map((s) => s.name).join(' and ')}">${g}</svg></figure>`;
}

// ---------- data interpretation ----------
function shares(R) {
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'], [A, B] = R.sample(['Altus', 'Borealis', 'Corvid', 'Dunmore'], 2).sort();
  const walk = (s) => { const v = [s]; while (v.length < 7) v.push(v[v.length - 1] + R.pick([-20, -15, -10, -5, 5, 10, 15, 20, 25])); return v; };
  const a = walk(R.int(20, 30) * 5), b = walk(R.int(20, 30) * 5);
  if (Math.min(...a, ...b) < 60 || a.some((x, i) => Math.abs(x - b[i]) < 10)) return null;
  const up = a.slice(1).map((x, i) => (x > a[i] && b[i + 1] > b[i] ? 1 : 0)), gap = a.map((x, i) => Math.abs(x - b[i])), G = Math.max(...gap); if (gap.filter((x) => x === G).length > 1) return null;
  const g = b.slice(1).map((x, i) => x / b[i]), top = g.indexOf(Math.max(...g)); if (g.filter((x) => Math.abs(x - g[top]) < 0.004).length > 1) return null;
  let best = 0, at; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) if (a[j] - a[i] > best) { best = a[j] - a[i]; at = [i, j]; }
  if (!best) return null; const more = a.filter((x, i) => x > b[i]).length;
  return { title: 'Two share prices', html: `<p>The chart shows the price in rupees of one share of ${A} and of ${B} at the end of each month.</p>${lines(m, [{ name: A, v: a }, { name: B, v: b }], 'Rupees a share')}`, qs: [
    { q: `From one month to the next, how many times did both prices rise together?`, a: sum(up), sol: `Compare each month with the one before. Both rose in ${sum(up) ? m.slice(1).filter((_, i) => up[i]).join(', ') : 'no month'}.` },
    { q: 'In which month was the gap between the two prices largest?', a: m[gap.indexOf(G)], w: R.shuffle(m.filter((_, i) => gap[i] !== G)), sol: `The gaps are ${gap.join(', ')}. The largest, ${G}, is in ${m[gap.indexOf(G)]}.` },
    { q: `In which month did ${B} grow fastest in percentage terms over the month before?`, a: m[top + 1], w: R.shuffle(m.slice(1).filter((_, i) => i !== top)), sol: `Divide each price by the one before: ${g.map((x, i) => `${m[i + 1]} ${x.toFixed(3)}`).join(', ')}.` },
    { q: `An investor bought 100 shares of ${A} at the end of one month and sold them at the end of a later month. What is the largest profit possible, in rupees?`, a: best * 100, sol: `Look for the biggest rise from an earlier month to a later one: ${a[at[0]]} in ${m[at[0]]} to ${a[at[1]]} in ${m[at[1]]}, ₹${best} a share.` },
    { q: `At the end of how many months did ${A} cost more than ${B}?`, a: more, sol: `Read the two prices month by month. ${A} is higher in ${more || 'none'} of the 7.` },
  ] };
}

function marksheet(R) {
  const N = cast(R, 6), sub = ['Maths', 'English', 'Science', 'History'], v = N.map(() => sub.map(() => R.int(12, 48) * 2)), tot = v.map(sum), fails = v.map((r) => r.filter((x) => x < 40).length);
  const pass = fails.filter((f) => f === 0).length; if (!uniq(tot) || pass < 1 || pass > 4 || !fails.includes(1)) return null;
  const top = tot.indexOf(Math.max(...tot)), avg = sub.map((_, j) => sum(v.map((r) => r[j])) / 6), hi = avg.indexOf(Math.max(...avg)); if (!uniq(avg)) return null;
  const grace = v.filter((r) => sum(r.map((x) => Math.max(0, 40 - x))) <= 10).length, spread = v.map((r) => Math.max(...r) - Math.min(...r)), k = spread.indexOf(Math.min(...spread)); if (spread.filter((x) => x === spread[k]).length > 1) return null;
  return { title: 'Six mark sheets', html: `<p>Six students sat four papers of 100 marks each. A student passes only by scoring at least 40 in every paper.</p>${table(['Student', ...sub], N.map((n, i) => [n, ...v[i]]))}`, qs: [
    { q: 'How many students passed?', a: pass, sol: `Strike out anyone with a mark below 40. ${list(N.filter((_, i) => !fails[i]))} ${pass > 1 ? 'remain' : 'remains'}.` },
    { q: 'Who had the highest total?', a: N[top], w: R.shuffle(others(N, top)), sol: `Totals: ${N.map((n, i) => `${n} ${tot[i]}`).join(', ')}.` },
    { q: 'Which paper had the highest average?', a: sub[hi], w: sub.filter((_, j) => j !== hi), sol: `Column totals: ${sub.map((s, j) => `${s} ${num(avg[j] * 6)}`).join(', ')}.` },
    { q: 'Suppose each student may be given up to 10 grace marks in all, split over the papers in any way. How many could then pass?', a: grace, sol: `Add up how far each student falls short of 40: ${N.map((n, i) => `${n} ${sum(v[i].map((x) => Math.max(0, 40 - x)))}`).join(', ')}. ${grace} need 10 or fewer.` },
    { q: 'Whose highest and lowest marks were closest together?', a: N[k], w: R.shuffle(others(N, k)), sol: `Highest minus lowest: ${N.map((n, i) => `${n} ${spread[i]}`).join(', ')}.` },
  ] };
}

function twoYears(R) {
  const heads = R.sample(['Rent', 'Food', 'Travel', 'Fees', 'Clothes', 'Savings'], 5), T1 = R.int(6, 12) * 1000 * 5, T2 = T1 + R.int(1, 5) * 5000;
  const split = () => { const c = R.sample([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18], 4).sort((a, b) => a - b), e = [0, ...c, 20]; return e.slice(1).map((x, i) => (x - e[i]) * 5); };
  const p = split(), q = split(), a = p.map((x) => (x * T1) / 100), b = q.map((x) => (x * T2) / 100), d = b.map((x, i) => x - a[i]);
  if (Math.max(...p, ...q) > 45 || !uniq(d) || d.some((x) => x === 0)) return null;
  const up = d.indexOf(Math.max(...d)), trap = p.map((x, i) => i).filter((i) => q[i] < p[i] && d[i] > 0).length, i = R.pick([0, 1, 2, 3, 4]), rise = d.filter((x) => x > 0).length, [s, t] = R.sample([0, 1, 2, 3, 4], 2);
  const chg = (100 * d[i]) / a[i]; if (d[up] <= 0) return null;
  return { title: 'A household in two years', html: `<p>A household spent ₹${num(T1)} a month in 2025 and ₹${num(T2)} a month in 2026. The table shows how each year’s total was divided.</p>${table(['Head', '2025', '2026'], heads.map((h, k) => [h, p[k] + '%', q[k] + '%']))}`, qs: [
    { q: 'Which head rose by the largest amount in rupees?', a: heads[up], w: R.shuffle(others(heads, up)), sol: `Turn shares into rupees. Changes: ${heads.map((h, k) => `${h} ${d[k] > 0 ? '+' : '−'}${num(Math.abs(d[k]))}`).join(', ')}.` },
    { q: `How much a month, in rupees, went on ${heads[i]} in 2026?`, a: b[i], sol: `${q[i]}% of ₹${num(T2)} = ₹${num(b[i])}.` },
    { q: `By roughly what percentage did spending on ${heads[i]} change?`, a: Math.round(chg), w: [q[i] - p[i], Math.round(chg) + 9, Math.round(chg) - 8, -Math.round(chg)], f: (x) => (x === 0 ? 'No change' : `${x > 0 ? 'Up' : 'Down'} ${Math.abs(x)}%`), sol: `It went from ₹${num(a[i])} to ₹${num(b[i])}, a change of ${chg.toFixed(1)}%. The difference in shares (${q[i] - p[i]}) is not the percentage change.`.replace(/-(?=\d)/g, '−') },
    { q: 'On how many heads did the household spend more rupees in 2026 than in 2025?', a: rise, sol: `From the changes in rupees, ${list(heads.filter((_, k) => d[k] > 0))} went up${trap ? `. ${list(heads.filter((_, k) => q[k] < p[k] && d[k] > 0))} did so in spite of a smaller share` : ''}.` },
    { q: `What was the ratio of 2025 spending on ${heads[s]} to 2026 spending on ${heads[t]}?`, a: ratio(a[s], b[t]), w: [ratio(p[s], q[t]), ratio(b[t], a[s]), ratio(a[s] + 1000, b[t]), ratio(a[s], b[t] + 2000)], sol: `₹${num(a[s])} to ₹${num(b[t])} is ${ratio(a[s], b[t])}.` },
  ] };
}

function pairWeights(R) {
  const w = R.sample(Array.from({ length: 34 }, (_, i) => i + 12), 5).sort((a, b) => a - b), pairs = (v) => v.flatMap((x, i) => v.slice(i + 1).map((y) => x + y)).sort((a, b) => a - b), s = pairs(w);
  if (!uniq(s)) return null;
  const T = sum(s) / 4, c = T - s[0] - s[9]; // the standard route: middle = total − lightest pair − heaviest pair
  const e = s[8] - c;
  const tgt = R.pick([w[0] + w[1] + w[2], w[1] + w[2] + w[4], w[0] + w[3] + w[4]]), tri = w.flatMap((x, i) => w.slice(i + 1).flatMap((y, j) => w.slice(i + j + 2).map((z) => x + y + z)));
  return { title: 'Five parcels, weighed in pairs', html: `<p>Five parcels, each a whole number of kilograms, are weighed two at a time in every possible pair. The ten readings, in kg, are:</p><p><b>${s.join(', ')}</b></p>`, qs: [
    { q: 'What is the total weight of the five parcels, in kg?', a: T, sol: `Each parcel appears in 4 readings. The readings add up to ${sum(s)}, so the total is ${T}.` },
    { q: 'What is the weight of the third-heaviest parcel, in kg?', a: c, sol: `The smallest reading is the two lightest parcels and the largest is the two heaviest. Middle = ${T} − ${s[0]} − ${s[9]} = ${c}.` },
    { q: 'What is the weight of the heaviest parcel, in kg?', a: e, sol: `The second-largest reading, ${s[8]}, is the heaviest plus the middle one. Heaviest = ${s[8]} − ${c} = ${e}.` },
    { q: 'What is the weight of the lightest parcel, in kg?', a: w[0], sol: `The second-smallest reading, ${s[1]}, is the lightest plus the middle one. Lightest = ${s[1]} − ${c} = ${w[0]}. The five are ${w.join(', ')}.` },
    { q: `How many different sets of three parcels weigh more than ${tgt} kg in all?`, a: tri.filter((x) => x > tgt).length, sol: `The weights are ${w.join(', ')}. The ten possible totals are ${tri.sort((x, y) => x - y).join(', ')}.` },
  ] };
}

// ---------- logical reasoning ----------
function doubleRow(R) {
  // Seats 0-2 are the back row, 3-5 the front row directly below; both rows face the reader, so left and right are as drawn.
  const N = cast(R, 6), t = R.pick(P6), row = (s) => (s < 3 ? 0 : 1), col = (s) => s % 3, cl = [];
  for (let i = 0; i < 6; i++) {
    cl.push({ t: `${N[i]} is in the ${row(t[i]) ? 'front' : 'back'} row.`, f: (w) => row(w[i]) === row(t[i]) });
    cl.push({ t: `${N[i]} is ${col(t[i]) === 1 ? '' : 'not '}in the middle of a row.`, f: (w) => (col(w[i]) === 1) === (col(t[i]) === 1) });
    for (let j = 0; j < 6; j++) if (i !== j) {
      if (i < j) cl.push({ t: `${N[i]} and ${N[j]} are in ${row(t[i]) === row(t[j]) ? 'the same row' : 'different rows'}.`, f: (w) => (row(w[i]) === row(w[j])) === (row(t[i]) === row(t[j])) });
      if (row(t[i]) === 0 && t[j] === t[i] + 3) cl.push({ t: `${N[i]} is directly behind ${N[j]}.`, f: (w) => row(w[i]) === 0 && w[j] === w[i] + 3, strong: 1 });
      if (row(t[i]) === row(t[j]) && t[j] === t[i] + 1) cl.push({ t: `${N[i]} is immediately to the left of ${N[j]}.`, f: (w) => row(w[i]) === row(w[j]) && w[j] === w[i] + 1, strong: 1 });
      if (col(t[i]) !== col(t[j]) && i < j) cl.push({ t: `${N[i]} and ${N[j]} are in different columns.`, f: (w) => col(w[i]) !== col(w[j]) });
    }
  }
  const s = solve(R, P6, t, cl, { max: 7, strong: 2 }); if (!s) return null;
  const at = (k) => N[t.indexOf(k)], c = R.int(0, 2), i = R.int(0, 5), full = `Back row: ${[0, 1, 2].map(at).join(', ')}. Front row: ${[3, 4, 5].map(at).join(', ')}.`, corner = [0, 2, 3, 5].map(at), dia = (k) => [5, null, 3, 2, null, 0][k], x = R.pick([0, 2, 3, 5]);
  return { title: 'A photograph in two rows', html: `<p>${list(N)} stand for a photograph in two rows of three, the front row directly in front of the back row. Left and right are as seen in the picture.</p>${ul(s.clues)}`, qs: [
    { q: `Who is ${['on the left', 'in the middle', 'on the right'][c]} of the back row?`, a: at(c), w: R.shuffle(others(N, t.indexOf(c))), sol: `${s.path} ${full}` },
    { q: `Who shares a column with ${N[i]}?`, a: at((t[i] + 3) % 6), w: R.shuffle(others(N, i, t.indexOf((t[i] + 3) % 6))), sol: full },
    { q: 'Which three people make up the front row?', a: [3, 4, 5].map(at).sort().join(', '), w: R.shuffle([[0, 4, 5], [3, 1, 5], [3, 4, 2], [0, 1, 5], [0, 1, 2]]).map((k) => k.map(at).sort().join(', ')), sol: full },
    { q: `Who stands at the corner diagonally opposite ${at(x)}?`, a: at(dia(x)), w: R.shuffle(N.filter((n) => n !== at(x) && n !== at(dia(x)))), sol: full },
    { q: 'Which of these people does not stand at a corner?', a: at(R.pick([1, 4])), w: R.shuffle(corner), sol: `${full} Only ${at(1)} and ${at(4)} are in the middle of a row.` },
  ] };
}

function roundTable(R) {
  // Seven chairs, no opposites; positions run clockwise and person 0 is fixed to remove rotations.
  const N = cast(R, 7), worlds = P6.map((p) => [0, ...p.map((x) => x + 1)]), t = R.pick(worlds), d = (w, i, j) => (w[j] - w[i] + 7) % 7, between = (w, i, j) => Math.min(d(w, i, j), d(w, j, i)) - 1, cl = [], O = ['', 'next', 'second', 'third'];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (i !== j) {
    const k = d(t, i, j); if (k <= 3) cl.push({ t: `Going clockwise from ${N[i]}, ${N[j]} is ${O[k]}.`, f: (w) => d(w, i, j) === k, strong: 1 });
    if (i < j) { const b = between(t, i, j); cl.push({ t: b ? `${N[i]} and ${N[j]} are not neighbours.` : `${N[i]} and ${N[j]} are neighbours.`, f: (w) => (between(w, i, j) === 0) === (b === 0) }); if (b) cl.push({ t: `The shorter way round from ${N[i]} to ${N[j]} passes ${b} other ${b > 1 ? 'people' : 'person'}.`, f: (w) => between(w, i, j) === b }); }
  }
  const s = solve(R, worlds, t, cl, { max: 7, strong: 2 }); if (!s) return null;
  const at = (k) => N[t.indexOf((k + 14) % 7)], full = `Clockwise from ${N[0]}: ${[0, 1, 2, 3, 4, 5, 6].map(at).join(', ')}.`, a = R.int(0, 6), b = R.int(0, 6), [x, y] = R.sample([0, 1, 2, 3, 4, 5, 6], 2), c = R.int(0, 6);
  const swap = t[x] === (t[y] + 1) % 7 ? N[y] : at(t[y] + 1), nb = [at(t[a] - 1), at(t[a] + 1)].sort().join(' and '), wrong = R.shuffle([[1, 2], [-2, -1], [2, 3], [-1, 2], [-2, 1], [-3, 3]]).map(([p, q]) => [at(t[a] + p), at(t[a] + q)].sort().join(' and ')).filter((z) => z !== nb);
  return { title: 'Seven at a round table', html: `<p>${list(N)} sit round a circular table with seven chairs.</p>${ul(s.clues)}`, qs: [
    { q: `Who are the two neighbours of ${N[a]}?`, a: nb, w: wrong, sol: `${s.path} ${full}` },
    { q: `Going clockwise from ${N[b]}, who is third?`, a: at(t[b] + 3), w: R.shuffle(others(N, b, t.indexOf((t[b] + 3) % 7))), sol: full },
    { q: `Going clockwise from ${N[x]} to ${N[y]}, how many people are passed on the way?`, a: d(t, x, y) - 1, sol: full },
    { q: `${N[c]} leaves and the chair is taken away. Who are now neighbours who were not before?`, a: [at(t[c] - 1), at(t[c] + 1)].sort().join(' and '), w: R.shuffle([[1, 2], [-2, -1], [2, 3], [-3, -2], [-1, 2]]).map(([p, q]) => [at(t[c] + p), at(t[c] + q)].sort().join(' and ')), sol: `${full} The people on either side of ${N[c]} close up.` },
    { q: `If ${N[x]} and ${N[y]} change places, who sits next clockwise from ${N[x]}?`, a: swap, w: R.shuffle(N.filter((n) => n !== swap && n !== N[x])), sol: `${full} ${N[x]} moves to ${N[y]}’s chair, and the next person clockwise from there is ${swap}.` },
  ] };
}

function timetable(R) {
  // Six talks: slot = 2 × day + (0 morning, 1 afternoon).
  const N = R.sample(['Art', 'Botany', 'Chess', 'Drama', 'Ethics', 'Finance', 'Geology', 'History'], 6).sort(), D = ['Monday', 'Tuesday', 'Wednesday'], t = R.pick(P6), day = (s) => s >> 1, am = (s) => s % 2 === 0, cl = [];
  for (let i = 0; i < 6; i++) {
    cl.push({ t: `${N[i]} is in the ${am(t[i]) ? 'morning' : 'afternoon'}.`, f: (w) => am(w[i]) === am(t[i]) });
    const no = R.pick([0, 1, 2].filter((x) => x !== day(t[i]))); cl.push({ t: `${N[i]} is not on ${D[no]}.`, f: (w) => day(w[i]) !== no });
    for (let j = 0; j < 6; j++) if (i !== j) {
      if (t[i] < t[j]) cl.push({ t: `${N[i]} comes earlier in the week than ${N[j]}${day(t[i]) === day(t[j]) ? '' : ', on a different day'}.`, f: day(t[i]) === day(t[j]) ? (w) => w[i] < w[j] : (w) => day(w[i]) < day(w[j]) });
      if (i < j && day(t[i]) === day(t[j])) cl.push({ t: `${N[i]} and ${N[j]} are on the same day.`, f: (w) => day(w[i]) === day(w[j]), strong: 1 });
      if (t[j] === t[i] + 1) cl.push({ t: `${N[j]} is the very next talk after ${N[i]}.`, f: (w) => w[j] === w[i] + 1, strong: 1 });
    }
  }
  const s = solve(R, P6, t, cl, { max: 7, strong: 1 }); if (!s) return null;
  const at = (k) => N[t.indexOf(k)], full = `${D.map((d, k) => `${d}: ${at(2 * k)}, then ${at(2 * k + 1)}`).join('. ')}.`, a = R.int(0, 5), b = R.int(0, 5), c = R.int(0, 5), slot = (k) => `${D[day(k)]} ${am(k) ? 'morning' : 'afternoon'}`, e = R.pick([1, 2, 3, 4]);
  return { title: 'Six talks in three days', html: `<p>A college holds talks on ${list(N)}, one each morning and one each afternoon from Monday to Wednesday.</p>${ul(s.clues)}`, qs: [
    { q: `When is the talk on ${N[a]}?`, a: slot(t[a]), w: R.shuffle([0, 1, 2, 3, 4, 5].filter((k) => k !== t[a])).map(slot), sol: `${s.path} ${full}` },
    { q: `Which talk shares a day with ${N[b]}?`, a: at(t[b] ^ 1), w: R.shuffle(others(N, b, t.indexOf(t[b] ^ 1))), sol: full },
    { q: 'Which are the three morning talks?', a: [0, 2, 4].map(at).sort().join(', '), w: R.shuffle([[1, 2, 4], [0, 3, 4], [0, 2, 5], [1, 3, 4], [1, 3, 5]]).map((k) => k.map(at).sort().join(', ')), sol: full },
    { q: `How many talks come before ${N[c]}?`, a: t[c], sol: full },
    { q: `Which talk comes immediately after ${at(e)}?`, a: at(e + 1), w: R.shuffle(others(N, t.indexOf(e), t.indexOf(e + 1))), sol: full },
  ] };
}

function partialOrder(R) {
  const N = cast(R, 6), t = R.pick(P6), rel = []; // t[i] = place, 0 = first
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (t[i] < t[j]) rel.push([i, j]);
  const use = R.sample(rel, 5), ok = P6.filter((w) => use.every(([i, j]) => w[i] < w[j])), first = N.filter((_, i) => ok.some((w) => w[i] === 0));
  const need = (skip) => P6.filter((w) => use.every((u, k) => k === skip || u && w[u[0]] < w[u[1]])).length;
  if (ok.length < 8 || ok.length > 40 || use.some((_, k) => need(k) === ok.length) || first.length < 2 || first.length > 4) return null;
  const rng = N.map((_, i) => { const p = ok.map((w) => w[i] + 1); return [Math.min(...p), Math.max(...p)]; }), a = R.int(0, 5), b = R.pick([0, 1, 2, 3, 4, 5].filter((i) => i !== a)), pairs = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (ok.some((w) => w[i] < w[j]) && ok.some((w) => w[i] > w[j])) pairs.push([i, j]);
  const f = R.pick([0, 1, 2, 3, 4, 5].filter((i) => ok.some((w) => w[i] === 0))), sure = rel.filter(([i, j]) => ok.every((w) => w[i] < w[j])); if (pairs.length < 3) return null;
  const good = R.pick(sure), say = ([i, j]) => `${N[i]} finished ahead of ${N[j]}`;
  return { title: 'Half-remembered race results', html: `<p>${list(N)} ran a race with no ties. A spectator remembers only this:</p>${ul(use.map(([i, j]) => `${N[i]} finished ahead of ${N[j]}.`))}`, qs: [
    { q: 'How many different finishing orders agree with these facts?', a: ok.length, sol: `Draw an arrow from each faster runner to each slower one, then place those with no arrow coming in and count case by case. There are ${ok.length}.` },
    { q: 'How many of the six could have won the race?', a: first.length, sol: `Only a runner whom nobody is known to have beaten can be first: ${list(first)}.` },
    { q: `What is the worst place ${N[a]} could have taken? (Give a number, where 1 is first.)`, a: rng[a][1], sol: rng[a][1] === 6 ? `Nobody is known to have finished behind ${N[a]}, so ${N[a]} could have been last.` : `${6 - rng[a][1]} of the others must have finished behind ${N[a]}, so ${N[a]} took place ${rng[a][1]} at worst.` },
    { q: `If ${N[f]} won, how many finishing orders are possible?`, a: ok.filter((w) => w[f] === 0).length, sol: `Fix ${N[f]} in first place and arrange the other five under the remaining facts.` },
    { q: 'Which of these must be true?', a: say(good), w: R.shuffle(pairs.map((p) => (R.int(0, 1) ? p : [p[1], p[0]]))).slice(0, 5).map(say), sol: `Follow the arrows: there is a chain from ${N[good[0]]} to ${N[good[1]]}. In each other option the two runners could finish in either order.` },
  ] };
}

function overlap(R) {
  const N = R.int(30, 60), T = [0, 1, 2].map(() => R.int(10, 32)); if (sum(T) <= N || !uniq(T) || Math.max(...T) >= N) return null;
  const [A, B, C] = T, all = [];
  for (let g = 0; g <= Math.min(...T); g++) for (let x = 0; x + g <= Math.min(A, B); x++) for (let y = 0; y + g <= Math.min(B, C); y++) {
    const z = A + B + C - N - 2 * g - x - y; if (z < 0) continue; const a = A - g - x - z, b = B - g - x - y, c = C - g - y - z; if (a >= 0 && b >= 0 && c >= 0) all.push({ g, x, y, z, a, b, c });
  }
  if (all.length < 5) return null;
  const G = all.map((s) => s.g), hi = Math.max(...G), lo = Math.min(...G), L = R.sample(['tea', 'coffee', 'juice', 'milk', 'soda'], 3), one = all.map((s) => s.a + s.b + s.c), E = R.int(lo, hi), two = A + B + C - N - 2 * E;
  if (hi < 3) return null; const only = all.filter((s) => s.g === hi).map((s) => s.a), mo = Math.max(...only);
  return { title: 'Who drinks what?', html: `<p>All ${N} people in an office drink at least one of ${list(L)}. ${A} drink ${L[0]}, ${B} drink ${L[1]} and ${C} drink ${L[2]}.</p>`, qs: [
    { q: 'What is the largest possible number who drink all three?', a: hi, sol: `The three lists hold ${sum(T)} names for ${N} people, so there are ${sum(T) - N} repeats. Someone on all three lists uses up 2 repeats, which gives at most ${Math.floor((sum(T) - N) / 2)}${hi < Math.floor((sum(T) - N) / 2) ? `, and the shortest list brings this down to ${hi}` : ''}.` },
    { q: 'What is the smallest possible number who drink all three?', a: lo, sol: `Make as many repeats as possible come from people on exactly two lists. ${lo ? `Even so, ${lo} must be on all three.` : 'All the repeats can be covered this way, so the answer is 0.'}` },
    { q: 'What is the largest possible number who drink exactly one of the three?', a: Math.max(...one), sol: `Those on one list are fewest when repeats are spread out and most when they are packed into people on all three. With ${hi} on all three and ${sum(T) - N - 2 * hi} on exactly two, ${N} − ${hi} − ${sum(T) - N - 2 * hi} = ${Math.max(...one)} are on one.` },
    { q: `If ${E} drink all three, how many drink exactly two?`, a: two, sol: `There are ${sum(T) - N} repeats. The ${E} on all three use ${2 * E}, leaving ${two} people on exactly two lists.` },
    { q: `When the number who drink all three is as large as possible, what is the largest number who could drink only ${L[0]}?`, a: mo, sol: `With ${hi} on all three, ${sum(T) - N - 2 * hi} on exactly two lists remain to be placed. Keeping them off the ${L[0]} list as far as the other two totals allow leaves ${mo} who drink only ${L[0]}.` },
  ] };
}

function knockout(R) {
  const order = [1, 16, 8, 9, 5, 12, 4, 13, 3, 14, 6, 11, 7, 10, 2, 15], pUp = R.pick([0.25, 0.35]), rounds = [order], ups = [];
  while (rounds[rounds.length - 1].length > 1) { const cur = rounds[rounds.length - 1], next = []; for (let i = 0; i < cur.length; i += 2) { const [a, b] = [Math.min(cur[i], cur[i + 1]), Math.max(cur[i], cur[i + 1])], u = R.next() < pUp; next.push(u ? b : a); if (u) ups.push({ r: rounds.length - 1, w: b, l: a }); } rounds.push(next); }
  const nm = ['round 1', 'the quarter-finals', 'the semi-finals', 'the final'], r1 = ups.filter((u) => u.r === 0), champ = rounds[4][0], semi = rounds[2], fin = rounds[3], other = fin.find((x) => x !== champ);
  if (ups.length < 4 || ups.length > 7 || r1.length < 2 || !ups.some((u) => u.r > 0)) return null;
  const path = [0, 1, 2, 3].map((r) => { const i = rounds[r].indexOf(champ); return rounds[r][i ^ 1]; }), tell = nm.map((n, r) => { const u = ups.filter((x) => x.r === r).map((x) => x.w); return `Upsets in ${n}: ${u.length ? 'won by ' + list(u.map((x) => 'seed ' + x)) : 'none'}.`; });
  const out = rounds[1].filter((x) => !semi.includes(x)), high = Math.min(...out);
  return { title: 'Sixteen seeds', html: `<p>Sixteen players, seeded 1 (best) to 16, play a knockout. The draw, from top to bottom, is below: neighbours meet in round 1, then the winners of neighbouring matches meet, and so on.</p><p><b>${Array.from({ length: 8 }, (_, i) => `${order[2 * i]} v ${order[2 * i + 1]}`).join(', ')}</b></p><p>The better seed won every match, except for these upsets:</p>${ul(tell)}`, qs: [
    { q: 'Which seed won the tournament?', a: champ, sol: `Fill in the draw round by round. Quarter-finalists: ${rounds[1].join(', ')}. Semi-finalists: ${semi.join(', ')}. Finalists: ${fin.join(', ')}. Winner: ${champ}.` },
    { q: 'What is the sum of the seeds of the four semi-finalists?', a: sum(semi), sol: `The semi-finalists are seeds ${list(semi)}: ${semi.join(' + ')} = ${sum(semi)}.` },
    { q: 'Whom did the winner beat in the semi-final?', a: path[2], w: R.shuffle(rounds[1].filter((x) => x !== path[2] && x !== champ)), f: (x) => 'Seed ' + x, sol: `The winner, seed ${champ}, beat seeds ${list(path)} in turn.` },
    { q: 'What is the best (lowest-numbered) seed that lost in the quarter-finals?', a: high, sol: `The quarter-final losers were seeds ${list(out)}.` },
    { q: `If the final had gone the other way, how many of the winner’s four victories would have been over better seeds?`, a: [0, 1, 2, 3].filter((r) => (r === 3 ? champ : rounds[r][rounds[r].indexOf(other) ^ 1]) < other).length, sol: `Seed ${other} would have beaten seeds ${list([0, 1, 2, 3].map((r) => (r === 3 ? champ : rounds[r][rounds[r].indexOf(other) ^ 1])))}. Count those with a number below ${other}.` },
  ] };
}

function pipes(R) {
  const V = ['S', 'A', 'B', 'C', 'D', 'T'], E = [['S', 'A'], ['S', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'C'], ['B', 'D'], ['C', 'T'], ['D', 'T']], cap = E.map(() => R.int(2, 12) * 5);
  // Greatest flow = smallest cut; with four middle points there are only 16 cuts to compare.
  const flow = (c) => { let best = Infinity, cut; for (let m = 0; m < 16; m++) { const L = new Set(['S', ...['A', 'B', 'C', 'D'].filter((_, i) => m & (1 << i))]), e = E.map((x, i) => i).filter((i) => L.has(E[i][0]) && !L.has(E[i][1])), v = sum(e.map((i) => c[i])); if (v < best) { best = v; cut = e; } } return [best, cut]; };
  const name = (i) => `${E[i][0]}–${E[i][1]}`, [F, cut] = flow(cap), without = (i) => flow(cap.map((x, k) => (k === i ? 0 : x)))[0], more = (i) => flow(cap.map((x, k) => (k === i ? x + 500 : x)))[0], k = R.int(2, 5), gain = E.map((_, i) => more(i) - F), best = Math.max(...gain), who = gain.indexOf(best);
  if (cut.length < 2 || cut.join() === '0,1' || !best || gain.filter((g) => g === best).length > 1 || without(k) === F) return null;
  const c2 = R.pick([['A', 'B', 'C', 'D'][R.int(0, 3)]]), shut = flow(cap.map((x, i) => (E[i].includes(c2) ? 0 : x)))[0], cutSay = (c) => c.map((i) => `${name(i)} (${cap[i]})`).join(' + ');
  return { title: 'Water through a town', html: `<p>Water flows from a reservoir S to a town T through pumping stations A, B, C and D. The table gives the most each pipe can carry, in million litres a day. Water flows only from the first point named to the second, and stations store none.</p>${table(['Pipe', 'Limit'], E.map((_, i) => [name(i), cap[i]]))}`, qs: [
    { q: 'What is the most water that can reach T, in million litres a day?', a: F, sol: `Any set of pipes that separates S from T limits the flow. The tightest such set is ${cutSay(cut)} = ${F}, and this amount can be sent.` },
    { q: `If pipe ${name(k)} is shut, what is the most that can reach T?`, a: without(k), sol: `Set ${name(k)} to 0 and look for the tightest set again: ${cutSay(flow(cap.map((x, i) => (i === k ? 0 : x)))[1].filter((i) => i !== k))} = ${without(k)}.` },
    { q: 'Only one pipe can be replaced by a much larger one. Which choice increases the supply to T the most?', a: name(who), w: R.shuffle(E.map((_, i) => i).filter((i) => i !== who)).map(name), sol: `Only a pipe in the tightest set can help. Replacing ${name(who)} raises the supply from ${F} to ${F + best}; every other choice adds less.` },
    { q: `If station ${c2} breaks down, what is the most that can reach T?`, a: shut, sol: `Remove every pipe that touches ${c2}. What is left can carry ${shut}.` },
    { q: 'How much of the total capacity of the pipes leaving S goes unused when the supply to T is greatest?', a: cap[0] + cap[1] - F, sol: `The two pipes leaving S can carry ${cap[0]} + ${cap[1]} = ${cap[0] + cap[1]}. The greatest supply is ${F}.` },
  ] };
}

function shifts(R) {
  const N = cast(R, 7), day = (m, i) => (m >> i) & 1, all = Array.from({ length: 128 }, (_, m) => m).filter((m) => { const d = N.filter((_, i) => day(m, i)).length; return d === 3 || d === 4; }), p = R.shuffle([0, 1, 2, 3, 4, 5, 6]);
  const rules = [
    { t: `${N[p[0]]} and ${N[p[1]]} must work the same shift.`, f: (m) => day(m, p[0]) === day(m, p[1]) },
    { t: `${N[p[2]]} and ${N[p[3]]} must work different shifts.`, f: (m) => day(m, p[2]) !== day(m, p[3]) },
    { t: `If ${N[p[4]]} works the day shift, so does ${N[p[2]]}.`, f: (m) => !day(m, p[4]) || day(m, p[2]) },
    { t: `If ${N[p[0]]} works the night shift, ${N[p[5]]} works the day shift.`, f: (m) => day(m, p[0]) || day(m, p[5]) },
    { t: `${N[p[6]]} and ${N[p[4]]} cannot both work the night shift.`, f: (m) => day(m, p[6]) || day(m, p[4]) },
    { t: `${N[p[5]]} and ${N[p[6]]} must work different shifts.`, f: (m) => day(m, p[5]) !== day(m, p[6]) },
  ], use = R.sample(rules, 4), ok = all.filter((m) => use.every((r) => r.f(m))); if (ok.length < 5 || ok.length > 16) return null;
  const nm = (m) => N.filter((_, i) => day(m, i)).join(', '), cnt = N.map((_, i) => ok.filter((m) => day(m, i)).length), a = R.pick([0, 1, 2, 3, 4, 5, 6].filter((i) => cnt[i] && cnt[i] < ok.length)); if (a === undefined) return null;
  const four = ok.filter((m) => nm(m).split(', ').length === 4).length, good = R.pick(ok), bad = R.sample(all.filter((m) => !ok.includes(m)), 3), mx = Math.max(...cnt), top = cnt.indexOf(mx); if (cnt.filter((x) => x === mx).length > 1) return null;
  const full = `The possible day shifts are: ${ok.map(nm).join(' | ')}.`;
  return { title: 'Day and night shifts', html: `<p>Seven guards, ${list(N)}, are divided between a day shift and a night shift. One shift has 3 guards and the other 4.</p>${ul(use.map((r) => r.t))}`, qs: [
    { q: 'Which of these could be the complete day shift?', a: nm(good), w: bad.map(nm), sol: `Test each option against the rules, remembering that everyone not named works nights. Only ${nm(good)} breaks none.` },
    { q: 'In how many ways can the guards be divided?', a: ok.length, sol: `Start with a rule that ties two people together, then test each other rule in turn. ${full}` },
    { q: `In how many of these is ${N[a]} on the day shift?`, a: cnt[a], sol: full },
    { q: 'In how many of the possible divisions does the day shift have 4 guards?', a: four, sol: full },
    { q: 'Who is on the day shift in the largest number of possible divisions?', a: N[top], w: R.shuffle(others(N, top)), sol: `${N[top]} is there in ${mx} of ${ok.length}. ${full}` },
  ] };
}

export const DILR2 = {
  'di-table': [marksheet], 'di-chart': [shares], 'di-pie': [twoYears], 'di-quant': [pairWeights],
  'lr-linear': [doubleRow], 'lr-circular': [roundTable], 'lr-grid': [timetable], 'lr-rank': [partialOrder], 'lr-venn': [overlap], 'lr-games': [knockout], 'lr-network': [pipes], 'lr-teams': [shifts],
};
