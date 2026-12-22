// DILR sets on bounds, reconstruction and rules. Same contract as dilr.js: R => { title, html, qs } or null to try again.
// Every answer is found by going through all the cases, not by formula alone.
import { num } from '../rng.js';
import { S, cast, list, solve, table, ul } from './dilr-kit.js';

const sum = (a) => a.reduce((x, y) => x + y, 0);
const best = (a) => { const m = Math.max(...a), i = a.indexOf(m); return a.lastIndexOf(m) === i ? i : -1; };
const others = (N, i) => N.filter((_, k) => k !== i);

// ---------- scatter chart ----------
function scatterSvg(pts, xs, ys, xName, yName) {
  const W = 620, H = 330, L = 50, Rr = 20, T = 14, B = 46, x = (v) => L + ((W - L - Rr) * (v - xs[0])) / (xs[1] - xs[0]), y = (v) => H - B - ((H - T - B) * (v - ys[0])) / (ys[1] - ys[0]); let g = '';
  for (let v = xs[0]; v <= xs[1]; v += xs[2]) g += `<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H - B}" stroke="${S.line}"/><text x="${x(v)}" y="${H - B + 17}" text-anchor="middle" fill="${S.muted}" font-size="12">${v}</text>`;
  for (let v = ys[0]; v <= ys[1]; v += ys[2]) g += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="${S.line}"/><text x="${L - 9}" y="${y(v) + 4}" text-anchor="end" fill="${S.muted}" font-size="12">${v}</text>`;
  for (const p of pts) g += `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5" fill="${S.a}"/><text x="${x(p.x) + 9}" y="${y(p.y) - 7}" fill="${S.ink}" font-size="13" font-weight="600">${p.n}</text>`;
  g += `<text x="${(L + W - Rr) / 2}" y="${H - 8}" text-anchor="middle" fill="${S.ink}" font-size="12">${xName}</text><text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" fill="${S.ink}" font-size="12">${yName}</text>`;
  return `<figure class="fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Scatter chart. ${pts.map((p) => `${p.n}: ${p.x} and ${p.y}`).join('; ')}">${g}</svg></figure>`;
}
function riders(R) {
  const N = ['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W'], xs = R.sample([10, 15, 20, 25, 30, 35, 40, 45], 8), p = N.map((n, i) => ({ n, x: xs[i], y: R.int(3, 10) })), per = R.pick([25, 30, 40]), hr = R.pick([50, 60, 80]);
  const pay = p.map((q) => per * q.x + hr * q.y), rate = p.map((q) => q.x / q.y), t = best(rate), top = best(pay), low = best(pay.map((v) => -v)); if ([t, top, low].includes(-1) || new Set(rate).size < 8 || t === top) return null;
  const more = 5, less = 5 * R.pick([4, 5]), k = less / more, line = p.filter((q) => q.x === k * q.y).length, gain = p.filter((q) => q.x > k * q.y); if (line || gain.length < 2 || gain.length > 6) return null;
  const beaten = p.filter((a) => p.some((b) => b.x > a.x && b.y < a.y)), cut = Math.round((sum(pay) / 8) / 100) * 100, over = p.filter((_, i) => pay[i] > cut); if (pay.includes(cut) || beaten.length < 2 || beaten.length > 6) return null;
  const all = `Pay in rupees: ${p.map((q, i) => `${q.n} ${num(pay[i])}`).join(', ')}.`;
  return { title: 'Eight delivery riders', html: `<p>The chart shows the parcels delivered and the hours worked by eight riders, P to W, on one day. A rider is paid ₹${per} for each parcel and ₹${hr} for each hour.</p>${scatterSvg(p, [5, 50, 5], [2, 11, 1], 'Parcels delivered', 'Hours worked')}`, qs: [
    { q: 'Which rider delivered the most parcels per hour?', a: N[t], w: R.shuffle(others(N, t)), sol: `Divide parcels by hours. The best points lie low and to the right. ${p.map((q, i) => `${q.n} ${num(rate[i])}`).join(', ')}. The highest is ${N[t]}.` },
    { q: `How many riders earned more than ₹${num(cut)} that day?`, a: over.length, sol: `${all} Above ₹${num(cut)}: ${list(over.map((q) => q.n))}.` },
    { q: 'By how many rupees did the highest-paid rider’s earnings exceed those of the lowest-paid?', a: pay[top] - pay[low], sol: `${all} The gap is ${num(pay[top])} − ${num(pay[low])} = ${num(pay[top] - pay[low])}.` },
    { q: `The company thinks of paying ₹${more} more for each parcel and ₹${less} less for each hour. How many of the riders would have earned more that day?`, a: gain.length, sol: `A rider gains when ${more} × parcels is greater than ${less} × hours, that is, when parcels are more than ${k} times the hours. That holds for ${list(gain.map((q) => q.n))}.` },
    { q: 'How many riders were outdone by somebody who delivered more parcels in fewer hours?', a: beaten.length, sol: `A rider is outdone if another point lies lower and to the right. That is true of ${list(beaten.map((q) => q.n))}.` },
  ] };
}

// ---------- totals known, cells unknown ----------
function truckloads(R) { for (let i = 0; i < 30; i++) { const s = loads(R); if (s) return s; } return null; }
function loads(R) {
  const T = R.int(24, 34), split = () => { const a = R.int(7, 14), b = R.int(6, 13); return [a, b, T - a - b]; }, r = split(), c = split(); if (Math.min(...r, ...c) < 6 || new Set([...r, ...c]).size < 5) return null;
  const W = ['Agra', 'Bhopal', 'Cuttack'], X = ['Shop 1', 'Shop 2', 'Shop 3'], worlds = [];
  for (let a = 0; a <= Math.min(r[0], c[0]); a++) for (let b = 0; b <= Math.min(r[0] - a, c[1]); b++) { const d = r[0] - a - b; if (d > c[2]) continue; for (let e = 0; e <= Math.min(r[1], c[0] - a); e++) for (let f = 0; f <= Math.min(r[1] - e, c[1] - b); f++) { const g = r[1] - e - f, h = c[0] - a - e, i = c[1] - b - f, j = r[2] - h - i; if (g + d <= c[2] && j >= 0 && d + g + j === c[2]) worlds.push([a, b, d, e, f, g, h, i, j]); } }
  const hi = (w, k) => Math.max(...w.map((m) => m[k])), lo = (w, k) => Math.min(...w.map((m) => m[k])), cell = (k) => [Math.floor(k / 3), k % 3];
  const k1 = R.int(0, 8), need = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((k) => k !== k1 && r[cell(k)[0]] + c[cell(k)[1]] > T); if (!need.length) return null;
  const k2 = R.pick(need), two = worlds.filter((m) => m.every((v) => v >= 2)), k3 = R.pick([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((k) => k !== k1 && k !== k2)); if (!two.length) return null;
  const [i1, j1] = cell(k1), [i2, j2] = cell(k2), [i3, j3] = cell(k3), diag = Math.max(...worlds.map((m) => m[0] + m[4] + m[8]));
  const i5 = [0, 1, 2].find((i) => r[i] <= c[2]); if (i5 === undefined) return null; const ways = worlds.filter((m) => m[3 * i5] === 0 && m[3 * i5 + 1] === 0).length, rest = [0, 1, 2].filter((i) => i !== i5); if (ways < 3) return null;
  if (hi(worlds, k1) !== Math.min(r[i1], c[j1]) || lo(worlds, k2) !== r[i2] + c[j2] - T || hi(two, k3) !== Math.min(r[i3], c[j3]) - 4) return null;
  return { title: 'Three warehouses, three shops', html: `<p>One day, three warehouses sent ${T} truckloads to three shops. Only the totals were written down, and any warehouse may have sent nothing to some shop.</p>${table(['Warehouse', 'Loads sent'], W.map((n, i) => [n, r[i]]))}${table(['Shop', 'Loads received'], X.map((n, i) => [n, c[i]]))}`, qs: [
    { q: `What is the greatest number of loads that ${W[i1]} could have sent to ${X[j1]}?`, a: hi(worlds, k1), sol: `${W[i1]} sent ${r[i1]} and ${X[j1]} received ${c[j1]}, so the smaller, ${hi(worlds, k1)}, is the limit. The other loads can always be arranged around it.` },
    { q: `What is the least number of loads that ${W[i2]} must have sent to ${X[j2]}?`, a: lo(worlds, k2), sol: `The other two warehouses sent ${T - r[i2]} in all. Even if every one of those went to ${X[j2]}, it would need ${c[j2]} − ${T - r[i2]} = ${lo(worlds, k2)} more, and only ${W[i2]} is left to send them.` },
    { q: `Suppose that every warehouse sent at least 2 loads to every shop. What is the greatest number that ${W[i3]} could have sent to ${X[j3]}?`, a: hi(two, k3), sol: `${W[i3]} must send 2 to each of the other two shops, which leaves ${r[i3] - 4}. ${X[j3]} must take 2 from each of the other two warehouses, which leaves ${c[j3] - 4}. The smaller is ${hi(two, k3)}.` },
    { q: 'What is the greatest possible total of loads sent from Agra to Shop 1, Bhopal to Shop 2 and Cuttack to Shop 3?', a: diag, sol: `Each of the three routes is limited by the smaller of its two totals: ${[0, 1, 2].map((i) => Math.min(r[i], c[i])).join(' + ')} = ${diag}. All three limits can be reached together, since no two of the routes share a warehouse or a shop.` },
    { q: `If ${W[i5]} sent loads to Shop 3 only, in how many ways could the other two warehouses have divided their loads among the shops?`, a: ways, sol: `Shop 3 then needs ${c[2] - r[i5]} more. Choose how many of these come from ${W[rest[0]]}, and how many ${W[rest[0]]} sends to Shop 1; everything else follows from the totals. Listing the choices that keep every number at 0 or more gives ${ways}.` },
  ] };
}

// ---------- marks reconstructed ----------
function quizMarks(R) {
  const Q = R.pick([12, 14, 15]), N = cast(R, 4), truth = N.map(() => { const r = R.int(4, Q - 3); return [r, R.int(1, Q - r)]; }), score = truth.map(([r, w]) => 3 * r - w); if (new Set(score).size < 4) return null;
  const can = score.map((s) => { const o = []; for (let r = 0; r <= Q; r++) { const w = 3 * r - s; if (w >= 0 && r + w <= Q) o.push([r, w]); } return o; }); if (can.some((o) => o.length < 2)) return null;
  const worlds = can.reduce((a, o) => a.flatMap((m) => o.map((x) => [...m, x])), [[]]), at = (m, i) => m[i][0] + m[i][1], blank = (m) => sum(m.map((_, i) => Q - at(m, i))), clues = [
    { t: `Together, the four left ${blank(truth)} questions blank.`, f: (m) => blank(m) === blank(truth) }, { t: `Together, the four gave ${sum(truth.map((x) => x[1]))} wrong answers.`, f: (m) => sum(m.map((x) => x[1])) === sum(truth.map((x) => x[1])) }];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) {
    clues.push({ t: `${N[i]} attempted more questions than ${N[j]}.`, f: (m) => at(m, i) > at(m, j) }, { t: `${N[i]} had more wrong answers than ${N[j]}.`, f: (m) => m[i][1] > m[j][1] });
    if (i < j) clues.push({ t: `${N[i]} and ${N[j]} had the same number of wrong answers.`, f: (m) => m[i][1] === m[j][1] }, { t: `${N[i]} and ${N[j]} attempted the same number of questions.`, f: (m) => at(m, i) === at(m, j) });
  }
  const s = solve(R, worlds, truth, clues, { max: 5 }); if (!s || s.clues.length < 2) return null;
  const A = truth.map((_, i) => at(truth, i)), t = best(A), k = R.int(0, 3), j = R.pick([0, 1, 2, 3].filter((i) => i !== k)), hard = truth.map(([r, w]) => 3 * r - 2 * w), h = best(hard); if (t < 0 || h < 0) return null;
  const full = `Take away one right answer and three wrong ones and the score stays the same, so each score has only a few possible splits. ${s.path} The splits (right, wrong, blank) are ${N.map((n, i) => `${n} ${truth[i][0]}, ${truth[i][1]}, ${Q - A[i]}`).join('; ')}.`;
  return { title: 'Scores without the answer sheets', html: `<p>Four friends took a quiz of ${Q} questions. A right answer earned 3 marks, a wrong one lost 1, and a blank scored 0.</p>${table(['Player', 'Score'], N.map((n, i) => [n, score[i]]))}${ul(s.clues)}`, qs: [
    { q: `How many questions did ${N[k]} answer correctly?`, a: truth[k][0], sol: full },
    { q: `How many questions did ${N[j]} leave blank?`, a: Q - A[j], sol: full },
    { q: 'Who attempted the most questions?', a: N[t], w: R.shuffle(others(N, t)), sol: `${N[t]} attempted ${A[t]}. ${full}` },
    { q: 'How many right answers did the four give in all?', a: sum(truth.map((x) => x[0])), sol: full },
    { q: 'If each wrong answer had lost 2 marks and not 1, what would the highest score have been?', a: hard[h], sol: `Take one more mark away for each wrong answer: ${N.map((n, i) => `${n} ${hard[i]}`).join(', ')}. ${full}` },
  ] };
}

// ---------- a game with a rule ----------
function pebbles(R) {
  const M = R.pick([[1, 3, 4], [1, 4], [2, 3], [2, 5], [1, 4, 5], [2, 3, 4], [3, 4], [1, 5, 6]]), [A, B] = cast(R, 2), win = [false], Z = 60;
  for (let n = 1; n <= Z; n++) win[n] = M.some((m) => m <= n && !win[n - m]);
  const lose = win.map((w, n) => (w ? 0 : n)).filter((n) => n > 0), moves = (n) => M.filter((m) => m <= n && !win[n - m]), top = R.pick([20, 25, 30]), L = lose.filter((n) => n <= top);
  const right = R.pick(lose.filter((n) => n > 8 && n < 25)), near = R.sample([...Array(17).keys()].map((i) => i + 8).filter((n) => win[n]), 3), one = R.pick([...Array(20).keys()].map((i) => i + 15).filter((n) => win[n] && moves(n).length === 1)), under = R.pick([40, 45, 50]), last = Math.max(...lose.filter((n) => n < under));
  const slips = []; for (let n = 14; n < 30; n++) if (win[n]) for (const m of M) if (win[n - m] && moves(n - m).length === 1) slips.push([n, m]); if (!slips.length || one === undefined) return null; const [n5, m5] = R.pick(slips), reply = moves(n5 - m5)[0];
  const say = list(M.map(String)).replace(/ and (\d+)$/, ' or $1'), key = `Work upwards from an empty pile, marking a pile “lost” when every move from it leaves the other player a won pile. For the player about to move, the lost piles are ${lose.filter((n) => n < 32).join(', ')} and so on.`;
  return { title: 'The last pebble', html: `<p>${A} and ${B} play a game with a pile of pebbles. They move in turn, and ${A} always moves first. A move takes exactly ${say} pebbles from the pile. A player who cannot move loses the game. Assume that both play as well as possible unless a question says otherwise.</p>`, qs: [
    { q: `With which of these piles will ${B} win?`, a: right, w: near, sol: `${key} Of the four, only ${right} is a lost pile for ${A}.` },
    { q: `For how many pile sizes from 1 to ${top} will ${B} win?`, a: L.length, sol: `${key} Up to ${top} there are ${L.length}.` },
    { q: `The pile has ${one} pebbles. How many must ${A} take first to be sure of winning?`, a: moves(one)[0], sol: `${A} must leave a lost pile. Taking ${moves(one)[0]} leaves ${one - moves(one)[0]}; no other move leaves one. ${key}` },
    { q: `What is the largest pile of fewer than ${under} pebbles with which ${B} will win?`, a: last, sol: `Continue the list of lost piles: ${lose.filter((n) => n > last - 16 && n <= last).join(', ')}. The next one is ${lose.find((n) => n > last)}. ${key}` },
    { q: `The pile has ${n5} pebbles, and ${A} begins, by mistake, by taking ${m5}. How many should ${B} take in reply?`, a: reply, sol: `${n5 - m5} are left. Taking ${reply} leaves ${n5 - m5 - reply}, which is a lost pile for ${A}. ${key}` },
  ] };
}

// ---------- one-way streets ----------
function oneWay(R) {
  const L = 'ABCDEFGHIJKL', E = []; for (let i = 0; i < 12; i++) { if (i % 4 < 3) E.push([i, i + 1]); if (i < 8) E.push([i, i + 4]); }
  const shut = R.sample(E.filter(([a, b]) => ![0, 11].includes(a) && b !== 11), 2), D = E.filter((e) => !shut.includes(e));
  const walk = (at, path) => (at === 11 ? [path] : D.filter(([a]) => a === at).flatMap(([, b]) => walk(b, [...path, b]))), P = walk(0, [0]); if (P.length < 4) return null;
  const thru = (v) => P.filter((p) => p.includes(v)).length, uses = ([a, b]) => P.filter((p) => p.some((v, i) => v === a && p[i + 1] === b)).length, turns = (p) => p.slice(1, -1).filter((v, i) => v - p[i] !== p[i + 2] - v).length;
  const mid = [1, 2, 4, 5, 6, 7, 8, 9, 10], v = R.pick(mid.filter((x) => thru(x) > 1 && thru(x) < P.length)), u = R.pick(mid.filter((x) => x !== v && thru(x) > 0 && thru(x) < P.length)), cand = D.filter((e) => uses(e) > 0 && uses(e) < P.length && e[0] !== 0), tc = [1, 2, 3, 4].map((k) => [k, P.filter((p) => turns(p) === k).length]).filter((x) => x[1] > 0); if (v === undefined || u === undefined || !cand.length || !tc.length) return null;
  const e = R.pick(cand), [k, nk] = R.pick(tc), name = (p) => p.map((i) => L[i]).join(''), px = (i) => 60 + (i % 4) * 160, py = (i) => 40 + Math.floor(i / 4) * 95; let g = `<defs><marker id="ow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="${S.muted}"/></marker></defs>`;
  for (const [a, b] of D) { const h = b === a + 1; g += `<line x1="${px(a) + (h ? 18 : 0)}" y1="${py(a) + (h ? 0 : 18)}" x2="${px(b) - (h ? 20 : 0)}" y2="${py(b) - (h ? 0 : 20)}" stroke="${S.muted}" stroke-width="2" marker-end="url(#ow)"/>`; }
  for (let i = 0; i < 12; i++) g += `<circle cx="${px(i)}" cy="${py(i)}" r="17" fill="var(--card)" stroke="${S.ink}" stroke-width="1.5"/><text x="${px(i)}" y="${py(i) + 5}" text-anchor="middle" fill="${S.ink}" font-size="14" font-weight="600">${L[i]}</text>`;
  const every = `Write 1 at A, then at each junction add up the numbers on the junctions that lead into it. The ${P.length} routes are ${P.map(name).join(', ')}.`;
  return { title: 'One-way streets', html: `<p>The map shows twelve junctions and the one-way streets that join them. A van drives from A to L, always in the direction of the arrows.</p><figure class="fig"><svg viewBox="0 0 600 270" role="img" aria-label="One-way streets: ${D.map(([a, b]) => `${L[a]} to ${L[b]}`).join(', ')}">${g}</svg></figure>`, qs: [
    { q: 'How many different routes can the van take from A to L?', a: P.length, sol: every },
    { q: `How many of the routes pass through ${L[v]}?`, a: thru(v), sol: `Multiply the number of ways from A to ${L[v]} by the number from ${L[v]} to L: ${thru(v)}. ${every}` },
    { q: `How many routes are left if junction ${L[u]} is closed?`, a: P.length - thru(u), sol: `${thru(u)} of the ${P.length} routes pass through ${L[u]}, which leaves ${P.length - thru(u)}. ${every}` },
    { q: `How many routes are left if only the street from ${L[e[0]]} to ${L[e[1]]} is closed?`, a: P.length - uses(e), sol: `${uses(e)} of the ${P.length} routes use that street. ${every}` },
    { q: `On how many of the routes does the van change direction exactly ${['once', 'twice', '3 times', '4 times'][k - 1]}?`, a: nk, sol: `Follow each route and count the changes between across and down. Those with ${k}: ${P.filter((p) => turns(p) === k).map(name).join(', ')}. ${every}` },
  ] };
}

// ---------- how large or small an overlap can be ----------
function clubs(R) {
  const n = R.int(20, 30), z = [R.int(12, n - 3), R.int(12, n - 3), R.int(12, n - 3)], E = sum(z) - n; if (new Set(z).size < 3 || E - n < 1 || E - n > 8) return null;
  const [C, D, F] = R.pick([['chess', 'drama', 'film'], ['music', 'debate', 'quiz'], ['cycling', 'reading', 'cooking']]), W = [];
  for (let t = 0; t <= Math.min(...z); t++) for (let a = 0; a <= Math.min(z[0], z[1]) - t; a++) for (let b = 0; b <= Math.min(z[0] - a, z[2]) - t; b++) { const c = E - 2 * t - a - b; if (c < 0) continue; const o = [z[0] - t - a - b, z[1] - t - a - c, z[2] - t - b - c]; if (Math.min(...o) >= 0) W.push({ t, two: a + b + c, o }); }
  if (!W.length) return null; const ts = W.map((w) => w.t), hi = Math.max(...ts), lo = Math.min(...ts), one = Math.max(...W.map((w) => sum(w.o))), solo = Math.max(...W.map((w) => w.o[0])), k = R.int(lo + 1, hi - 1); if (hi - lo < 3) return null;
  if (hi !== Math.min(Math.floor(E / 2), ...z) || lo !== E - n || one !== n - E + hi || solo !== Math.min(z[0], n - Math.max(z[1], z[2]))) return null;
  const key = `The three lists hold ${sum(z)} names for ${n} students, ${E} more than there are people. A student in exactly two clubs adds 1 to this excess and a student in all three adds 2, so (exactly two) + 2 × (all three) = ${E}.`;
  return { title: 'Three clubs', html: `<p>A hostel has ${n} students, and each of them belongs to at least one of three clubs. The ${C} club has ${z[0]} members, the ${D} club ${z[1]} and the ${F} club ${z[2]}.</p>`, qs: [
    { q: 'What is the greatest possible number of students in all three clubs?', a: hi, sol: `${key} The number in all three can therefore be at most ${hi}, and no club is too small for that.` },
    { q: 'What is the least possible number of students in all three clubs?', a: lo, sol: `${key} Those in two or three clubs cannot be more than ${n}, so the number in all three is at least ${E} − ${n} = ${lo}.` },
    { q: `If exactly ${k} students belong to all three clubs, how many belong to exactly two?`, a: E - 2 * k, sol: `${key} With ${k} in all three, exactly two = ${E} − ${2 * k} = ${E - 2 * k}.` },
    { q: 'What is the greatest possible number of students who belong to exactly one club?', a: one, sol: `${key} To leave the most students with one club, use up the excess with as many in all three as possible: ${hi} in all three and ${E - 2 * hi} in exactly two. That leaves ${n} − ${hi} − ${E - 2 * hi} = ${one}.` },
    { q: `What is the greatest possible number of students who belong to the ${C} club and to no other?`, a: solo, sol: `The larger of the other two clubs already has ${Math.max(z[1], z[2])} members, so at most ${n} − ${Math.max(z[1], z[2])} = ${n - Math.max(z[1], z[2])} students are in neither of them. The ${C} club has ${z[0]} members, which ${solo === z[0] ? 'is the tighter limit' : 'is enough'}, so the answer is ${solo}.` },
  ] };
}

// ---------- unequal shares ----------
const ORD = [[0, 1, 2, 3]]; for (let i = 0; i < 3; i++) for (const p of [...ORD]) for (let j = i + 1; j < 4; j++) { const q = [...p]; [q[i], q[j]] = [q[j], q[i]]; ORD.push(q); }
function shares(R) {
  const T = R.int(17, 21), N = cast(R, 4), G = R.sample(['poetry', 'history', 'travel', 'science', 'crime'], 4).sort(), C = [];
  for (let a = 1; a < T; a++) for (let b = 1; a + b < T; b++) for (let c = 1; a + b + c < T; c++) { const d = T - a - b - c, x = [a, b, c, d]; if (new Set(x).size === 4 && Math.max(...x) <= 9) C.push(x); }
  const worlds = C.flatMap((n) => ORD.map((g) => [n, g])), truth = R.pick(worlds), of = (m, g) => m[0][m[1].indexOf(g)], clues = [];
  for (let i = 0; i < 4; i++) {
    clues.push({ t: `${N[i]} borrowed ${truth[0][i] % 2 ? 'an odd' : 'an even'} number of books.`, f: (m) => m[0][i] % 2 === truth[0][i] % 2 });
    for (let g = 0; g < 4; g++) clues.push({ t: `${N[i]} did not borrow ${G[g]} books.`, f: (m) => m[1][i] !== g }, { t: `${N[i]} borrowed more books than the person who took ${G[g]}.`, f: (m) => m[0][i] > of(m, g) }, { t: `${N[i]} borrowed fewer books than the person who took ${G[g]}.`, f: (m) => m[0][i] < of(m, g) });
    for (let j = 0; j < 4; j++) if (i !== j) { const d = truth[0][i] - truth[0][j]; if (d > 1) clues.push({ t: `${N[i]} borrowed ${d} more books than ${N[j]}.`, f: (m) => m[0][i] - m[0][j] === d, strong: true }); clues.push({ t: `${N[i]} borrowed exactly twice as many books as ${N[j]}.`, f: (m) => m[0][i] === 2 * m[0][j], strong: true }); }
  }
  for (let g = 0; g < 4; g++) for (let h = 0; h < 4; h++) if (g < h) { const s = of(truth, g) + of(truth, h); clues.push({ t: `There were ${s} ${G[g]} and ${G[h]} books in all.`, f: (m) => of(m, g) + of(m, h) === s, strong: true }); }
  const s = solve(R, worlds, truth, clues, { max: 8, strong: 3 }); if (!s) return null;
  const [n, g] = truth, k = R.int(0, 3), [a, b, c] = R.sample([0, 1, 2, 3], 3), top = best(n), full = `${s.path} The shares are ${N.map((x, i) => `${x} ${n[i]} ${G[g[i]]}`).join(', ')}.`;
  return { title: 'Four borrowers', html: `<p>${list(N)} borrowed ${T} books from a library. Each borrowed at least one book and no more than nine, no two borrowed the same number, and each kept to one subject. The four subjects, ${list(G)}, were all different.</p>${ul(s.clues)}`, qs: [
    { q: 'Who borrowed the most books?', a: N[top], w: R.shuffle(others(N, top)), sol: full },
    { q: `How many books did ${N[k]} borrow?`, a: n[k], sol: full },
    { q: `Which subject did ${N[a]} choose?`, a: G[g[a]], w: others(G, g[a]), sol: full },
    { q: `Who borrowed the ${G[g[b]]} books?`, a: N[b], w: R.shuffle(others(N, b)), sol: full },
    { q: `How many ${G[g[c]]} books were borrowed?`, a: n[c], sol: full },
  ] };
}

export const DILR3 = { 'di-chart': [riders], 'di-table': [truckloads], 'di-quant': [quizMarks], 'lr-games': [pebbles], 'lr-network': [oneWay], 'lr-venn': [clubs], 'lr-teams': [shares] };
