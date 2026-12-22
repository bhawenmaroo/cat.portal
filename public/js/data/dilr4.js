// DILR sets for radar charts, truth-tellers, family trees, directions and machines. Same contract as dilr.js.
// Every answer is found by going through all the cases.
import { permutations } from '../rng.js';
import { S, cast, list, solve, table, ul } from './dilr-kit.js';

const sum = (a) => a.reduce((x, y) => x + y, 0), others = (N, ...skip) => N.filter((_, i) => !skip.includes(i));
const only = (a, f) => { const m = f(...a); return a.filter((x) => x === m).length === 1 ? a.indexOf(m) : -1; };
const seq = (n) => Array.from({ length: n }, (_, i) => i);

// ---------- radar chart ----------
function radarSvg(axes, A, B, nA, nB) {
  const W = 620, H = 380, cx = 310, cy = 188, r = 140, at = (i, v) => { const t = (Math.PI * 2 * i) / axes.length - Math.PI / 2; return [cx + (Math.cos(t) * r * v) / 10, cy + (Math.sin(t) * r * v) / 10]; }, pts = (a) => a.map((v, i) => at(i, v).map((x) => x.toFixed(1)).join(',')).join(' '); let g = '';
  for (const v of [2, 4, 6, 8, 10]) g += `<polygon points="${pts(axes.map(() => v))}" fill="none" stroke="${S.line}"/><text x="${cx + 4}" y="${cy - (r * v) / 10 + 12}" fill="${S.muted}" font-size="10">${v}</text>`;
  axes.forEach((n, i) => { const [x, y] = at(i, 10), [a, b] = at(i, 11.3); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${S.line}"/><text x="${a}" y="${b + 4}" text-anchor="${Math.abs(a - cx) < 9 ? 'middle' : a > cx ? 'start' : 'end'}" fill="${S.ink}" font-size="13">${n}</text>`; });
  for (const [a, c, dash] of [[A, S.a, ''], [B, S.b, ' stroke-dasharray="6 4"']]) g += `<polygon points="${pts(a)}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="2"${dash}/>${a.map((v, i) => { const [x, y] = at(i, v); return `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`; }).join('')}`;
  g += `<line x1="16" x2="46" y1="20" y2="20" stroke="${S.a}" stroke-width="2"/><text x="52" y="24" fill="${S.ink}" font-size="13">${nA}</text><line x1="16" x2="46" y1="42" y2="42" stroke="${S.b}" stroke-width="2" stroke-dasharray="6 4"/><text x="52" y="46" fill="${S.ink}" font-size="13">${nB}</text>`;
  return `<figure class="fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Radar chart. ${axes.map((n, i) => `${n}: ${nA} ${A[i]}, ${nB} ${B[i]}`).join('; ')}">${g}</svg></figure>`;
}
function radar(R) {
  const [p, q] = cast(R, 2), axes = R.shuffle(['Reading', 'Writing', 'Maths', 'Logic', 'Memory', 'Speaking']), A = axes.map(() => R.int(1, 5) * 2), B = axes.map(() => R.int(1, 5) * 2), d = A.map((x, i) => Math.abs(x - B[i])), top = only(d, Math.max);
  const up = seq(6).filter((i) => A[i] > B[i]), low = seq(6).filter((i) => B[i] < A[i]), sA = sum(A), sB = sum(B); if (top < 0 || sA === sB || !up.length || up.length === 6) return null;
  const w = seq(6).filter((i) => i !== top), k = R.pick(w), wa = sA + A[k], wb = sB + B[k], both = seq(6).filter((i) => A[i] >= 6 && B[i] >= 6), all = `Read each axis from the centre. ${axes.map((n, i) => `${n}: ${A[i]} and ${B[i]}`).join('; ')} (${p} first).`, gap = Math.abs(wa - wb);
  if (!both.length || !gap) return null;
  return { title: 'Two sets of scores', html: `<p>The chart shows the scores of ${p} and ${q} out of 10 in six tests. Every score is an even number.</p>${radarSvg(axes, A, B, p, q)}`, qs: [
    { q: 'In which test do the two scores differ the most?', a: axes[top], w: R.shuffle(others(axes, top)), sol: `${all} The widest gap is ${d[top]}, in ${axes[top]}.` },
    { q: `In how many tests did ${p} score more than ${q}?`, a: low.length, sol: `${all} ${p} is ahead in ${list(up.map((i) => axes[i]))}.` },
    { q: `What is the difference between the two totals?`, a: Math.abs(sA - sB), sol: `${p}: ${A.join(' + ')} = ${sA}. ${q}: ${B.join(' + ')} = ${sB}.` },
    { q: 'In how many tests did both of them score 6 or more?', a: both.length, sol: `${all} Both reach 6 in ${list(both.map((i) => axes[i]))}.` },
    { q: `If the ${axes[k]} score is counted twice, by how much do the new totals differ?`, a: gap, sol: `Add the ${axes[k]} score once more to each total: ${p} ${sA} + ${A[k]} = ${wa}, and ${q} ${sB} + ${B[k]} = ${wb}. The difference is ${gap}.` },
  ] };
}

// ---------- truth-tellers and liars ----------
function liars(R) {
  const N = cast(R, 5), worlds = seq(32).map((m) => seq(5).map((i) => (m >> i) & 1)), truth = R.pick(worlds.filter((w) => sum(w) >= 2 && sum(w) <= 3)), says = [];
  for (const i of seq(5)) {
    const [a, b] = R.sample(seq(5).filter((x) => x !== i), 2), pool = R.shuffle([
      { t: `“${N[a]} is a liar.”`, f: (w) => !w[a] }, { t: `“${N[a]} is a truth-teller.”`, f: (w) => !!w[a] }, { t: `“${N[a]} and ${N[b]} are of the same type.”`, f: (w) => w[a] === w[b] }, { t: `“${N[a]} and ${N[b]} are of different types.”`, f: (w) => w[a] !== w[b] },
      { t: `“At least one of ${N[a]} and ${N[b]} is a liar.”`, f: (w) => !w[a] || !w[b] }, { t: '“There are exactly two truth-tellers among us.”', f: (w) => sum(w) === 2 }, { t: '“There are more liars than truth-tellers among us.”', f: (w) => sum(w) <= 2 }]).filter((c) => c.f(truth) === !!truth[i]);
    if (!pool.length) return null; says.push(pool[0]);
  }
  const ok = worlds.filter((w) => says.every((c, i) => c.f(w) === !!w[i])); if (ok.length !== 1) return null;
  const T = seq(5).filter((i) => truth[i]), F = seq(5).filter((i) => !truth[i]), name = (x) => list(x.map((i) => N[i])), x = R.pick(T), y = R.pick(F), pairs = seq(5).flatMap((i) => seq(5).filter((j) => j > i).map((j) => [i, j])), same = R.pick(pairs.filter(([i, j]) => truth[i] === truth[j])), diff = R.sample(pairs.filter(([i, j]) => truth[i] !== truth[j]), 3);
  const sol = `Suppose ${N[0]} tells the truth and follow what each statement forces; then suppose ${N[0]} lies. Only one case survives: ${name(T)} tell${T.length === 1 ? 's' : ''} the truth and ${name(F)} lie${F.length === 1 ? 's' : ''}.`;
  // What would be left if one speaker had stayed silent.
  const left = seq(5).map((k) => worlds.filter((w) => says.every((c, i) => i === k || c.f(w) === !!w[i])).length), k = R.int(0, 4);
  return { title: 'Who can be believed?', html: `<p>Each of five people is either a truth-teller, whose statements are always true, or a liar, whose statements are always false. They say:</p>${ul(says.map((c, i) => `${N[i]}: ${c.t}`))}`, qs: [
    { q: 'How many of the five are truth-tellers?', a: T.length, sol },
    { q: 'Which of these people is a truth-teller?', a: N[x], w: F.length >= 3 ? R.sample(F, 3).map((i) => N[i]) : [...F.map((i) => N[i]), 'None of the five'], sol },
    { q: 'Which two are of the same type?', a: name(same), w: diff.map(name), sol },
    { q: `Who is lying?`, a: name(F), w: [name([y, x].sort()), name(T), name(seq(5).filter((i) => i !== y))].filter((v) => v !== name(F)), sol },
    { q: `If ${N[k]} had said nothing, how many different answers to “who are the liars?” would fit the other four statements?`, a: left[k], sol: `Drop statement ${k + 1} and test the cases again. ${left[k] === 1 ? 'Still only one case fits, so that statement was not needed.' : `${left[k]} cases now fit.`} ${sol}` },
  ] };
}
// Each person makes two statements about a race; exactly one of the two is true.
function halfTrue(R) {
  const N = cast(R, 5), worlds = permutations(seq(5)), truth = R.pick(worlds), ord = ['first', 'second', 'third', 'fourth', 'last'], T = [], X = [];
  for (const p of seq(5)) for (const k of seq(5)) (truth[k] === p ? T : X).push({ t: `${N[p]} came ${ord[k]}`, f: (w) => w[k] === p, p, k });
  const cl = []; for (let i = 0; i < 40; i++) { const a = R.pick(T), b = R.pick(X); if (a.p === b.p || a.k === b.k) continue; const [c, d] = R.shuffle([a, b]); cl.push({ t: `“${c.t}, and ${d.t}.”`, f: (w) => c.f(w) !== d.f(w) }); }
  const got = solve(R, worlds, truth, cl, { max: 6 }); if (!got || got.clues.length < 3) return null;
  const at = (p) => truth.indexOf(p), full = `${got.path} Take the first statement, suppose its first half is true and see whether a contradiction follows; if so, its second half is true. The order is ${truth.map((p) => N[p]).join(', ')}.`, p = R.int(0, 4), gap = Math.abs(at(0) - at(4)) - 1, [a, b] = R.sample(seq(5), 2);
  return { title: 'Half of what they say', html: `<p>${list(N)} ran a race, with no ties. Each of these remarks has two halves. In every remark, exactly one half is true and the other is false.</p>${ul(got.clues)}`, qs: [
    { q: 'Who won the race?', a: N[truth[0]], w: R.shuffle(others(N, truth[0])), sol: full },
    { q: `In what position did ${N[p]} finish? Type a number from 1 to 5.`, a: at(p) + 1, sol: full },
    { q: `How many people finished between ${N[0]} and ${N[4]}?`, a: gap, sol: full },
    { q: 'Who came immediately after the winner?', a: N[truth[1]], w: R.shuffle(others(N, truth[1])), sol: full },
    { q: 'Which of these is correct?', a: at(a) < at(b) ? `${N[a]} ahead of ${N[b]}, and ${N[truth[4]]} last` : `${N[b]} ahead of ${N[a]}, and ${N[truth[4]]} last`, w: [at(a) < at(b) ? `${N[b]} ahead of ${N[a]}, and ${N[truth[4]]} last` : `${N[a]} ahead of ${N[b]}, and ${N[truth[4]]} last`, ...R.sample(seq(5).filter((i) => i !== truth[4]), 2).map((i) => `${N[truth[0]]} first, and ${N[i]} last`)], sol: full },
  ] };
}

// ---------- family tree ----------
function family(R) {
  // Grandparents 0,1; their children 2 and 4 (married to 3 and 5); 6 and 7 are the children of 2 and 3; 8 is the child of 4 and 5.
  const N = R.shuffle(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J']), m = seq(9).map(() => false); const pick = (a, b) => { const x = R.int(0, 1); m[a] = !!x; m[b] = !x; };
  pick(0, 1); pick(2, 3); pick(4, 5); for (const i of [6, 7, 8]) m[i] = R.int(0, 1) === 1;
  const par = (i) => (m[i] ? 'father' : 'mother'), sp = (i) => (m[i] ? 'husband' : 'wife'), ch = (i) => (m[i] ? 'son' : 'daughter'), sb = (i) => (m[i] ? 'brother' : 'sister'), [g, h] = R.shuffle([0, 1]), men = m.filter(Boolean).length; if (men < 3 || men > 6) return null;
  const clues = R.shuffle([`${N[g]} is the ${sp(g)} of ${N[h]}, and they have exactly two children.`, `${N[2]} is the ${ch(2)} of ${N[h]}.`, `${N[4]} is the ${sb(4)} of ${N[2]}.`, `${N[3]} is the ${par(3)} of ${N[6]} and the ${sp(3)} of ${N[2]}.`, `${N[7]} is the ${sb(7)} of ${N[6]}.`, `${N[8]} is the only child of ${N[4]} and ${N[5]}.`, `${N[6]} is a ${m[6] ? 'boy' : 'girl'} and ${N[8]} is a ${m[8] ? 'boy' : 'girl'}.`]);
  const tree = `Draw three rows. ${N[0]} and ${N[1]} are at the top. Their children are ${N[2]} (married to ${N[3]}) and ${N[4]} (married to ${N[5]}). ${N[6]} and ${N[7]} are the children of ${N[2]} and ${N[3]}; ${N[8]} is the child of ${N[4]} and ${N[5]}.`;
  const au = m[4] ? 'uncle' : 'aunt', rel = ['Cousin', m[8] ? 'Brother' : 'Sister', m[8] ? 'Nephew' : 'Niece', m[8] ? 'Uncle' : 'Aunt'], inl = (i) => `${par(i)[0].toUpperCase()}${par(i).slice(1)}-in-law`;
  return { title: 'Nine in the family', html: `<p>Nine people, ${[...N].sort().join(', ')}, belong to one family of three generations. Everyone who is married is married to a person of the other sex, and all the clues are about this family.</p>${ul(clues)}`, qs: [
    { q: `How is ${N[8]} related to ${N[6]}?`, a: rel[0], w: rel.slice(1), sol: `${tree} Their parents ${N[4]} and ${N[2]} are brother or sister to each other, so they are cousins.` },
    { q: `How is ${N[4]} related to ${N[7]}?`, a: au[0].toUpperCase() + au.slice(1), w: [m[4] ? 'Aunt' : 'Uncle', m[4] ? 'Father' : 'Mother', 'Cousin'], sol: `${tree} ${N[4]} is the ${sb(4)} of ${N[2]}, who is a parent of ${N[7]}.` },
    { q: 'How many men and boys are there in the family?', a: men, sol: `${tree} Mark each one from the clues, and use the fact that husband and wife differ. Male: ${list(seq(9).filter((i) => m[i]).map((i) => N[i]))}.` },
    { q: `How is ${N[g]} related to ${N[5]}?`, a: inl(g), w: [inl(1 - g), m[g] ? 'Father' : 'Mother', m[g] ? 'Brother-in-law' : 'Sister-in-law'], sol: `${tree} ${N[5]} is married to ${N[4]}, a child of ${N[g]}.` },
    { q: `How many grandchildren do ${N[0]} and ${N[1]} have?`, a: 3, sol: `${tree} The grandchildren are ${list([N[6], N[7], N[8]])}.` },
  ] };
}

// ---------- directions ----------
const DIR = ['north', 'east', 'south', 'west'], V = [[0, 1], [1, 0], [0, -1], [-1, 0]];
function walks(R) {
  const [p, q] = cast(R, 2), go = () => { let d = R.int(0, 3), x = 0, y = 0; const legs = [], first = d, D = []; for (let i = 0; i < 4; i++) { const n = R.int(2, 9), turn = i ? R.pick([1, 3]) : 0; d = (d + turn) % 4; x += V[d][0] * n; y += V[d][1] * n; legs.push(i ? `turns ${turn === 1 ? 'right' : 'left'} and walks ${n} km` : `walks ${n} km ${DIR[d]}`); D.push(n); } return { x, y, d, legs, first, len: sum(D) }; };
  const A = go(), B = go(), dx = B.x - A.x, dy = B.y - A.y, far = Math.hypot(dx, dy), home = Math.abs(A.x) + Math.abs(A.y); if (!Number.isInteger(far) || !dx || !dy || !A.x || !A.y || !B.x || !B.y) return null;
  const way = (x, y) => `${y > 0 ? 'North' : 'South'}-${x > 0 ? 'east' : 'west'}`, W4 = ['North-east', 'North-west', 'South-east', 'South-west'], spot = (o) => `${Math.abs(o.x)} km ${o.x > 0 ? 'east' : 'west'} and ${Math.abs(o.y)} km ${o.y > 0 ? 'north' : 'south'}`;
  const sol = `Put the start at (0, 0), with east as x and north as y. ${p} ends ${spot(A)} of it; ${q} ends ${spot(B)} of it.`, cap = (s) => s[0].toUpperCase() + s.slice(1);
  return { title: 'Two walks from one gate', html: `<p>${p} and ${q} start from the same gate on open ground.</p>${ul([A, B].map((o, i) => `${[p, q][i]} ${o.legs.slice(0, 3).join(', ')}, and finally ${o.legs[3]}.`))}`, qs: [
    { q: `In which direction is ${p} from the gate at the end?`, a: way(A.x, A.y), w: W4.filter((d) => d !== way(A.x, A.y)), sol },
    { q: `Which way is ${q} facing at the end?`, a: cap(DIR[B.d]), w: DIR.filter((_, i) => i !== B.d).map(cap), sol: `${q} sets off facing ${DIR[B.first]} and each turn changes the direction by 90°. The last leg is to the ${DIR[B.d]}.` },
    { q: 'How far apart are the two at the end, in a straight line, in km?', a: far, sol: `${sol} They are ${Math.abs(dx)} km apart east to west and ${Math.abs(dy)} km north to south, so the distance is √(${dx * dx} + ${dy * dy}) = ${far} km.` },
    { q: `${p} now returns to the gate, walking only along north–south and east–west lines. What is the least distance, in km?`, a: home, sol: `${sol} Along the two directions that is ${Math.abs(A.x)} + ${Math.abs(A.y)} = ${home} km.` },
    { q: `In which direction is ${q} from ${p} at the end?`, a: way(dx, dy), w: W4.filter((d) => d !== way(dx, dy)), sol: `${sol} From ${p}, ${q} is ${Math.abs(dx)} km ${dx > 0 ? 'east' : 'west'} and ${Math.abs(dy)} km ${dy > 0 ? 'north' : 'south'}.` },
  ] };
}

// ---------- a machine that rearranges numbers ----------
function machine(R) {
  const mode = R.int(0, 1), step = (a, i) => { const o = [...a], at = mode ? (i % 2 ? o.length - 1 - (i >> 1) : i >> 1) : i, rest = mode ? o.slice(i >> 1 === 0 && i % 2 === 0 ? 0 : Math.ceil(i / 2), o.length - Math.floor(i / 2)) : o.slice(i), v = mode && i % 2 ? Math.max(...rest) : Math.min(...rest), j = o.indexOf(v); o.splice(j, 1); o.splice(at, 0, v); return o; };
  const run = (a) => { const out = [a], end = [...a].sort((x, y) => x - y).join(); let c = a; for (let i = 0; i < a.length && c.join() !== end; i++) { const n = step(c, i); if (n.join() === c.join()) return null; out.push(n); c = n; } return out; };
  const draw = () => R.sample(seq(89).map((i) => i + 11), 6), X = run(draw()), Y = run(draw()); if (!X || !Y || X.length < 5 || Y.length < 5) return null;
  const line = (a) => a.join(' '), rule = mode ? 'Step 1 moves the smallest number to the left end. Step 2 moves the largest to the right end. Step 3 moves the next smallest to second place from the left, and so on, from the two ends in turn.' : 'Each step finds the smallest number not yet placed and moves it to the next place from the left. The others slide along without changing their order.';
  const all = `${rule} ${Y.map((a, i) => `${i ? 'Step ' + i : 'Input'}: ${line(a)}`).join('. ')}.`, k = R.int(2, Y.length - 2), pos = R.int(1, 4), v = Y[k][pos], last = Y.length - 1, half = Y[2];
  const swap = (a) => { const o = [...a], [i, j] = R.sample(seq(6), 2); [o[i], o[j]] = [o[j], o[i]]; return line(o); };
  return { title: 'The sorting machine', html: `<p>A machine rearranges a row of six numbers, one step at a time, by a fixed rule. It stops when the numbers are in increasing order. Here is what it did with one row:</p>${table(['Stage', 'Row'], X.map((a, i) => [i ? `Step ${i}` : 'Input', line(a)]))}<p>A new row is put in: <b>${line(Y[0])}</b></p>`, qs: [
    { q: 'How many steps does the machine need to finish the new row?', a: last, sol: all },
    { q: `What is the row after step ${k}?`, a: line(Y[k]), w: [...new Set([line(Y[k - 1]), line(Y[k + 1]), swap(Y[k]), swap(Y[k]), swap(Y[k])])].filter((x) => x !== line(Y[k])), sol: all },
    { q: `Which number is in place ${pos + 1} from the left after step ${k}?`, a: v, sol: all },
    { q: 'After step 2, what is the sum of the first and the last numbers in the row?', a: half[0] + half[5], sol: `${all} The sum is ${half[0]} + ${half[5]} = ${half[0] + half[5]}.` },
    { q: 'How many of the six numbers are in the same place in the new input and at the very end?', a: seq(6).filter((i) => Y[0][i] === Y[last][i]).length, sol: `${all} Compare the first row with the last, place by place.` },
  ] };
}
export const DILR4 = { 'di-chart': [radar], 'lr-truth': [liars, halfTrue], 'lr-family': [family, walks, machine] };

