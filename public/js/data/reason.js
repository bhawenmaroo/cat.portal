// Single reasoning questions, as asked in SNAP, NMAT, CMAT, MAT and MAH-CET. Each generator returns { q, a, w, sol }.
// Answers are computed, and the ones with conclusions are checked against every possible case.
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', L = (n) => AZ[((n % 26) + 26) % 26], at = (c) => AZ.indexOf(c);
const near = (R, a, ds) => R.shuffle(ds.map((d) => a + d).filter((x) => x !== a && x > 0));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const BOYS = ['Arjun', 'Dev', 'Imran', 'Kabir', 'Manav', 'Om'], GIRLS = ['Bela', 'Esha', 'Gita', 'Juhi', 'Lata', 'Nina'];

// ---------- series ----------
const numberSeries = [
  (R) => { const a = R.int(3, 20), d = R.int(3, 9), e = R.int(1, 4), s = [a]; for (let i = 0; i < 6; i++) s.push(s[i] + d + i * e); return [s, `The gaps are ${s.slice(1).map((x, i) => x - s[i]).join(', ')}: each is ${e} more than the last.`]; },
  (R) => { const m = R.int(2, 3), c = R.int(1, 5) * R.pick([1, -1]), s = [R.int(6, 9)]; for (let i = 0; i < 5; i++) s.push(s[i] * m + c); return [s, `Each number is ${m} times the one before, ${c > 0 ? 'plus' : 'minus'} ${Math.abs(c)}.`]; },
  (R) => { const k = R.int(2, 7), c = R.int(1, 6) * R.pick([1, -1]), s = [0, 1, 2, 3, 4, 5].map((i) => (k + i) ** 2 + c); return [s, `The numbers are ${k}², ${k + 1}², ${k + 2}² and so on, each ${c > 0 ? 'plus' : 'minus'} ${Math.abs(c)}.`]; },
  (R) => { const a = R.int(2, 9), b = R.int(20, 40), d = R.int(2, 6), e = R.int(2, 6), s = []; for (let i = 0; i < 4; i++) s.push(a + i * d, b - i * e); return [s, `Two series take turns: ${s.filter((_, i) => i % 2 === 0).join(', ')} (up by ${d}) and ${s.filter((_, i) => i % 2).join(', ')} (down by ${e}).`]; },
  (R) => { const s = [R.int(1, 6), R.int(4, 11)]; for (let i = 0; i < 5; i++) s.push(s[i] + s[i + 1]); return [s, 'From the third number on, each is the sum of the two before it.']; },
  (R) => { const k = R.int(1, 3), s = [0, 1, 2, 3, 4].map((i) => (k + i) ** 3 + (k + i)); return [s, `The numbers are n³ + n for n = ${k}, ${k + 1}, ${k + 2} and so on.`]; },
];
const nextNumber = (R) => { const [s, why] = R.pick(numberSeries)(R), a = s.at(-1), g = Math.max(1, Math.round(Math.abs(a) / 25)); return { q: `What comes next in the series?<br>${s.slice(0, -1).join(', ')}, ?`, a, w: R.sample([-2, -1, 1, 2, 3, 4], 3).map((d) => a + d * g), sol: `${why} So the next number is ${a}.` }; };
const wrongNumber = (R) => {
  const [s, why] = numberSeries[R.int(0, 2)](R), i = R.int(2, 4), t = s.slice(0, 6), right = t[i]; t[i] += R.pick([-2, -1, 1, 2]);
  if (new Set(t).size < 6) return wrongNumber(R);
  return { q: `One number in this series is wrong. Which one?<br>${t.join(', ')}`, a: t[i], w: R.sample(t.filter((_, k) => k !== i), 3), sol: `${why} So ${t[i]} should be ${right}.`.replace(/^The gaps are/, 'With the right number, the gaps are') };
};
const letterSeries = (R) => {
  const p = [R.int(0, 25), R.int(0, 25)], d = [R.pick([1, 2, 3, 4]), R.pick([-1, -2, -3, 5])], term = (i) => L(p[0] + i * d[0]) + L(p[1] + i * d[1]), a = term(4), move = (x) => `${Math.abs(x)} place${Math.abs(x) > 1 ? 's' : ''} ${x > 0 ? 'forward' : 'back'}`;
  return { q: `What comes next in the series?<br>${[0, 1, 2, 3].map(term).join(', ')}, ?`, a, w: [L(at(a[0]) + 1) + a[1], a[0] + L(at(a[1]) + 1), L(at(a[0]) - 1) + L(at(a[1]) - 1)], sol: `The first letter moves ${move(d[0])} each time and the second ${move(d[1])}, going round from Z to A where needed. The next term is ${a}.` };
};
// ---------- codes ----------
const WORDS = ['MARKET', 'PLANET', 'BRIDGE', 'CANDLE', 'FOREST', 'GARDEN', 'WINTER', 'SILVER', 'ORANGE', 'PENCIL', 'TEMPLE', 'ROCKET', 'JUNGLE', 'BASKET', 'HUNTER', 'MIRROR'];
const twist = (R, x) => { const i = R.int(1, x.length - 2), o = [...x]; o[i] = L(at(o[i]) + R.pick([1, -1, 2])); return o.join(''); };
const three = (R, a) => { const s = new Set(); while (s.size < 3) { const x = twist(R, a); if (x !== a) s.add(x); } return [...s]; };
const codes = [
  (R) => { const k = R.int(1, 5) * R.pick([1, -1]); return [(w) => [...w].map((c) => L(at(c) + k)).join(''), `Each letter moves ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'} in the alphabet`]; },
  (R) => { const k = R.int(1, 3); return [(w) => [...w].reverse().map((c) => L(at(c) + k)).join(''), `The word is written backwards, and then each letter moves ${k} place${k > 1 ? 's' : ''} forward`]; },
  () => [(w) => [...w].map((c) => L(25 - at(c))).join(''), 'Each letter is replaced by the one as far from the end of the alphabet as it is from the start: A by Z, B by Y and so on'],
  () => [(w) => [...w].map((c, i) => L(at(c) + (i % 2 ? -1 : 1))).join(''), 'Letters in odd places move one forward and letters in even places move one back'],
];
const letterCode = (R) => { const [f, why] = R.pick(codes)(R), [x, y] = R.sample(WORDS, 2), a = f(y); return { q: `In a code, ${x} is written as ${f(x)}. How is ${y} written in that code?`, a, w: three(R, a), sol: `${why}. So ${y} becomes ${a}.` }; };
const sumCode = (R) => {
  const W = ['CAT', 'DOG', 'SUN', 'PEN', 'BOX', 'MAP', 'JAR', 'KEY', 'FIG', 'TOP', 'HEN', 'ICE'], [x, y, z] = R.sample(W, 3), k = R.int(0, 3), v = (w) => [...w].reduce((s, c) => s + at(c) + 1, k), a = v(z);
  return { q: `If ${x} = ${v(x)} and ${y} = ${v(y)}, then ${z} = ?`, a, w: near(R, a, [-3, -2, -1, 1, 2, 3, 26]).slice(0, 3), sol: `Add the places of the letters in the alphabet (A = 1)${k ? `, then add ${k}` : ''}. ${z}: ${[...z].map((c) => at(c) + 1).join(' + ')}${k ? ` + ${k}` : ''} = ${a}.` };
};
const sentenceCode = (R) => {
  const e = R.sample(['rain', 'falls', 'today', 'boats', 'sail', 'home', 'birds'], 5), c = R.sample(['pa', 'ti', 'mo', 'ke', 'su', 'ra', 'lo', 'ni'], 5), say = (ix) => R.shuffle(ix), A = [0, 1, 2], B = [0, 3, 4], X = [1, 3];
  // Word 0 is in the first two messages, 1 in the first and third, 3 in the second and third.
  const line = (ix) => `“${say(ix).map((i) => e[i]).join(' ')}” is “${say(ix).map((i) => c[i]).join(' ')}”`, ask = R.pick([0, 1, 3, 2, 4]);
  const why = { 0: 'It is the only word common to the first two messages', 1: 'It is the only word common to the first and third messages', 3: 'It is the only word common to the second and third messages', 2: 'The other two words of the first message can be matched with the other messages, which leaves this one', 4: 'The other two words of the second message can be matched with the other messages, which leaves this one' }[ask];
  return { q: `In a code language, ${line(A)}, ${line(B)} and ${line(X)}. The words may be in any order. What is the code for “${e[ask]}”?`, a: c[ask], w: R.sample(c.filter((_, i) => i !== ask), 3), sol: `${why}. The same holds for its code, so “${e[ask]}” is “${c[ask]}”.` };
};
// ---------- family ----------
// Each chain: who is related to whom, and the answer for a man or a woman.
const KIN = [
  [['the father', 'the mother'], 'parent', ['the father', 'the mother'], ['grandfather', 'grandmother'], 'A parent of a parent is a grandparent'],
  [['the brother', 'the sister'], 'sib', ['the father', 'the mother'], ['uncle', 'aunt'], 'A brother or sister of a parent is an uncle or aunt'],
  [['the son', 'the daughter'], 'child', ['the brother', 'the sister'], ['nephew', 'niece'], 'A child of a brother or sister is a nephew or niece'],
  [['the son', 'the daughter'], 'child', ['the son', 'the daughter'], ['grandson', 'granddaughter'], 'A child of a child is a grandchild'],
  [['the father', 'the mother'], 'parent', ['the husband', 'the wife'], ['father-in-law', 'mother-in-law'], 'A parent of a husband or wife is a parent-in-law'],
  [['the brother', 'the sister'], 'sib', ['the husband', 'the wife'], ['brother-in-law', 'sister-in-law'], 'A brother or sister of a husband or wife is a brother- or sister-in-law'],
];
const FAMILY = [['father', 'mother'], ['grandfather', 'grandmother'], ['uncle', 'aunt'], ['nephew', 'niece'], ['brother', 'sister'], ['cousin', 'cousin'], ['father-in-law', 'mother-in-law'], ['brother-in-law', 'sister-in-law'], ['grandson', 'granddaughter'], ['son', 'daughter']];
const blood = (R) => {
  const [r1, , r2, ans, why] = R.pick(KIN), g = R.int(0, 1), h = R.int(0, 1), X = R.pick(g ? GIRLS : BOYS), Y = R.pick((h ? GIRLS : BOYS).filter((n) => n !== X)), Z = R.pick((/husband|wife/.test(r2[h]) ? (h ? BOYS : GIRLS) : [...BOYS, ...GIRLS]).filter((n) => n !== X && n !== Y)), a = ans[g];
  return { q: `${X} is ${r1[g]} of ${Y}. ${Y} is ${r2[h]} of ${Z}. How is ${X} related to ${Z}?`, a: a[0].toUpperCase() + a.slice(1), w: R.sample(FAMILY.map((f) => f[g]).filter((x) => x !== a), 3).map((x) => x[0].toUpperCase() + x.slice(1)), sol: `${Y} links the two. ${why}, and ${X} is ${g ? 'a woman' : 'a man'}, so ${X} is the ${a} of ${Z}.` };
};
// [speaker is a woman, the other is a woman, what is said, answer, others, reason]
const SAID = [
  [0, 1, 'Her mother is the only daughter of my mother.', 'Niece', ['Sister', 'Cousin', 'Daughter'], (s) => `The only daughter of ${s}’s mother is ${s}’s sister. Her daughter is ${s}’s niece.`],
  [0, 0, 'He is the only son of my father’s father.', 'Father', ['Uncle', 'Brother', 'Grandfather'], (s) => `${s}’s father is a son of that grandfather, and there is only one son.`],
  [1, 0, 'He is the only son of my father’s father.', 'Father', ['Uncle', 'Brother', 'Grandfather'], (s) => `${s}’s father is a son of that grandfather, and there is only one son.`],
  [0, 1, 'Her father is my father’s only brother.', 'Cousin', ['Sister', 'Niece', 'Aunt'], (s) => `The brother of ${s}’s father is ${s}’s uncle, and an uncle’s daughter is a cousin.`],
  [1, 0, 'His mother is the only daughter of my mother.', 'Son', ['Nephew', 'Brother', 'Cousin'], (s) => `${s} is a woman, so the only daughter of her mother is ${s} herself.`],
  [0, 1, 'She is the daughter of my father’s only son.', 'Daughter', ['Niece', 'Sister', 'Cousin'], (s) => `${s} is a man, so his father’s only son is ${s} himself.`],
  [1, 1, 'Her father is the only son of my father.', 'Niece', ['Sister', 'Daughter', 'Cousin'], (s) => `The only son of ${s}’s father is ${s}’s brother, and a brother’s daughter is a niece.`],
];
const pointing = (R) => {
  const [g, h, said, a, w, why] = R.pick(SAID), S = R.pick(g ? GIRLS : BOYS), O = R.pick((h ? GIRLS : BOYS).filter((n) => n !== S));
  return { q: `Pointing to ${O}, ${S}, a ${g ? 'woman' : 'man'}, said, “${said}” How is ${O} related to ${S}?`, a, w, sol: `${why(S)} So ${O} is ${S}’s ${a.toLowerCase()}.` };
};
// ---------- directions ----------
const DIR = ['north', 'east', 'south', 'west'], STEP = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const side = (x, y) => [y > 0 ? 'north' : y < 0 ? 'south' : '', x > 0 ? 'east' : x < 0 ? 'west' : ''].filter(Boolean).join('-');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const walk = (R) => {
  const [p, q, h] = R.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]), [u, v] = R.shuffle([p, q]), extra = R.int(2, 9), d = R.int(0, 3), t1 = R.pick([1, 3]), who = R.pick([...BOYS, ...GIRLS]);
  // Out, turn, across, then back part of the way: the net legs are u and v.
  const D = [d, (d + t1) % 4, (d + 2 * t1) % 4], len = [u + extra, v, extra], x = D.reduce((s, k, i) => s + STEP[k][0] * len[i], 0), y = D.reduce((s, k, i) => s + STEP[k][1] * len[i], 0), turn = t1 === 1 ? 'right' : 'left';
  const text = `${who} walks ${len[0]} m ${DIR[d]}, turns ${turn} and walks ${v} m, then turns ${turn} again and walks ${extra} m.`, net = `Overall, that is ${Math.abs(y)} m ${y > 0 ? 'north' : 'south'} and ${Math.abs(x)} m ${x > 0 ? 'east' : 'west'}.`;
  if (R.int(0, 1)) return { q: `${text} How far is ${who} from the starting point in a straight line?`, a: `${h} m`, w: [`${u + v} m`, `${h + 1} m`, `${h + 3} m`], sol: `The third stretch undoes ${extra} m of the first. ${net} The distance is √(${u}² + ${v}²) = ${h} m.` };
  const a = side(x, y); return { q: `${text} In which direction is ${who} from the starting point?`, a: cap(a), w: ['North-east', 'North-west', 'South-east', 'South-west'].filter((o) => o !== cap(a)), sol: `The third stretch undoes ${extra} m of the first. ${net} So the direction is ${a}.` };
};
const facing = (R) => {
  let d = R.int(0, 3); const s = d, T = Array.from({ length: 4 }, () => R.pick(['right', 'left', 'round'])), path = []; for (const t of T) { d = (d + { right: 1, left: 3, round: 2 }[t]) % 4; path.push(DIR[d]); }
  const say = { right: 'turns right', left: 'turns left', round: 'turns right round' }, who = R.pick([...BOYS, ...GIRLS]);
  return { q: `${who} is facing ${DIR[s]}, then ${T.map((t) => say[t]).join(', then ')}. Which way is ${who} facing now?`, a: cap(DIR[d]), w: DIR.filter((_, i) => i !== d).map(cap), sol: `Follow the turns from ${DIR[s]}: ${path.join(', ')}.` };
};
// ---------- order and position ----------
const rank = (R) => {
  const n = R.int(28, 60), i = R.int(6, n - 8), who = R.pick([...BOYS, ...GIRLS]), end = n - i + 1, nth = (k) => k + (['th', 'st', 'nd', 'rd'][(k % 100 > 10 && k % 100 < 14) || k % 10 > 3 ? 0 : k % 10]);
  if (R.int(0, 1)) return { q: `In a class of ${n}, ${who} is ${nth(i)} from the top. What is ${who}’s position from the bottom?`, a: nth(end), w: [nth(end - 1), nth(end + 1), nth(end + 2)], sol: `Position from the bottom = ${n} − ${i} + 1 = ${end}.` };
  return { q: `In a row, ${who} is ${nth(i)} from the left and ${nth(end)} from the right. How many people are in the row?`, a: n, w: [n + 1, n - 1, n + 2], sol: `${i} + ${end} − 1 = ${n}, because ${who} has been counted from both ends.` };
};
const taller = (R) => {
  const P = R.sample([...BOYS, ...GIRLS], 5), k = R.int(0, 4), clue = R.shuffle([0, 1, 2, 3].map((i) => (R.int(0, 1) ? `${P[i]} is taller than ${P[i + 1]}` : `${P[i + 1]} is shorter than ${P[i]}`)));
  return { q: `${clue.join('. ')}. Who is ${['the tallest', 'the second tallest', 'in the middle by height', 'the second shortest', 'the shortest'][k]}?`, a: P[k], w: R.sample(P.filter((_, i) => i !== k), 3), sol: `Join the statements into one chain, tallest first: ${P.join(', ')}.` };
};
const swap = (R) => {
  const a = R.int(8, 18), b = R.int(8, 18), c = a + R.int(3, 9), n = c + b - 1, [A, B] = R.sample([...BOYS, ...GIRLS], 2), end = n - a + 1;
  return { q: `In a row, ${A} is number ${a} from the left and ${B} is number ${b} from the right. When they change places, ${A} is number ${c} from the left. What is now ${B}’s position from the right?`, a: end, w: near(R, end, [-2, -1, 1, 2, 3]).slice(0, 3), sol: `${A} now stands where ${B} stood, so that place is ${c} from the left and ${b} from the right: the row has ${c} + ${b} − 1 = ${n} people. ${B} stands at number ${a} from the left, which is ${n} − ${a} + 1 = ${end} from the right.` };
};
// ---------- syllogisms: checked against every way the three groups can overlap ----------
const REGION = [1, 2, 3, 4, 5, 6, 7], WORLDS = Array.from({ length: 128 }, (_, m) => REGION.filter((_, i) => m & (1 << i))).filter((w) => [1, 2, 4].every((b) => w.some((r) => r & b)));
const HOLDS = { all: (w, a, b) => w.every((r) => !(r & a) || r & b), no: (w, a, b) => !w.some((r) => r & a && r & b), some: (w, a, b) => w.some((r) => r & a && r & b), not: (w, a, b) => w.some((r) => r & a && !(r & b)) };
const TERMS = [['pens', 'books', 'chairs'], ['doctors', 'singers', 'runners'], ['roses', 'flowers', 'gifts'], ['poets', 'teachers', 'dancers'], ['cups', 'plates', 'spoons'], ['lions', 'kings', 'heroes'], ['engineers', 'painters', 'cyclists'], ['clouds', 'kites', 'birds']];
const syllogism = (R) => {
  const t = R.pick(TERMS), n = { 1: t[0], 2: t[1], 4: t[2] }, say = ([k, a, b]) => ({ all: `All ${n[a]} are ${n[b]}`, no: `No ${n[a]} are ${n[b]}`, some: `Some ${n[a]} are ${n[b]}`, not: `Some ${n[a]} are not ${n[b]}` })[k];
  const want = R.int(0, 3);
  const [P, C, ok] = R.until(() => {
    const P = [[R.pick(['all', 'no', 'some']), ...R.shuffle([1, 2])], [R.pick(['all', 'all', 'no', 'some']), ...R.shuffle([2, 4])]], C = [0, 1].map(() => [R.pick(['all', 'no', 'some', 'some', 'not']), ...R.shuffle(R.pick([[1, 4], [1, 4], [1, 2], [2, 4]]))]);
    const W = WORLDS.filter((w) => P.every(([k, a, b]) => HOLDS[k](w, a, b))), each = C.map(([k, a, b]) => W.map((w) => HOLDS[k](w, a, b)));
    return [P, C, each.map((e) => e.every(Boolean)), W.length && !(each.some((e) => !e.every(Boolean)) && W.every((_, i) => each[0][i] || each[1][i]) && !each.some((e) => e.every(Boolean)))];
  }, ([P, C, ok, fair]) => fair && ok[0] + 2 * ok[1] === want && say(C[0]) !== say(C[1]) && !C.some((c) => P.some((p) => say(p) === say(c))) && !C.some(([k, a, b]) => P.some(([j, x, y]) => j === k && ['some', 'no'].includes(k) && a === y && b === x)) && C.some(([, a, b]) => a + b === 5) );
  const O = ['Neither follows', 'Only conclusion I follows', 'Only conclusion II follows', 'Both follow'], a = O[ok[0] + 2 * ok[1]];
  return { q: `Take the statements as true, even if they seem odd, and assume that each group has at least one member.<br><b>Statements:</b> ${P.map(say).join('. ')}.<br><b>Conclusions:</b> I. ${say(C[0])}. II. ${say(C[1])}.<br>Which conclusions must be true?`, a, w: O.filter((x) => x !== a), sol: `Draw circles for ${t[0]}, ${t[1]} and ${t[2]} in every way that the statements allow. Conclusion I ${ok[0] ? 'holds in all of them, so it follows' : 'fails in at least one of them, so it does not follow'}. Conclusion II ${ok[1] ? 'holds in all of them, so it follows' : 'fails in at least one of them, so it does not follow'}.` };
};
// ---------- data sufficiency: checked against every two-digit number ----------
const facts = (R) => [
  () => { const k = R.int(6, 19); return [`The number is a multiple of ${k}.`, (n) => n % k === 0]; },
  () => { const s = R.int(3, 16); return [`The sum of its digits is ${s}.`, (n) => Math.floor(n / 10) + (n % 10) === s]; },
  () => ['The number is a perfect square.', (n) => Number.isInteger(Math.sqrt(n))],
  () => { const d = R.int(1, 7); return [`Its tens digit is ${d} more than its units digit.`, (n) => Math.floor(n / 10) - (n % 10) === d]; },
  () => { const p = R.int(6, 40); return [`The product of its digits is ${p}.`, (n) => Math.floor(n / 10) * (n % 10) === p]; },
  () => { const m = R.int(5, 9), r = R.int(1, m - 1); return [`It leaves a remainder of ${r} when divided by ${m}.`, (n) => n % m === r]; },
  () => { const a = R.int(3, 8) * 10; return [`The number is greater than ${a}.`, (n) => n > a]; },
  () => ['The number is a perfect cube.', (n) => n === 27 || n === 64],
];
const enough = (R) => {
  const all = Array.from({ length: 90 }, (_, i) => i + 10), want = R.int(0, 3), O = ['One statement alone is enough, but the other alone is not', 'Either statement alone is enough', 'Both together are enough, but neither alone is', 'Even both together are not enough'];
  // Two statements that each single out the same number.
  const exact = () => { const n = R.int(20, 89), [m, k] = R.sample([5, 6, 7, 8, 9, 11, 12, 13], 2), lo = R.int(1, m - 1), hi = R.int(1, k - 1), one = (d, back) => { const a = n - back, b = a + d; return [`The number is greater than ${a} and at most ${b}, and leaves a remainder of ${n % d} when divided by ${d}.`, (v) => v > a && v <= b && v % d === n % d]; }; return [one(m, lo), one(k, hi)]; };
  const [A, B, x, y, z] = R.until(() => { const F = want === 1 ? exact() : want === 0 && R.int(0, 1) ? R.shuffle([exact()[0], R.pick(facts(R))()]) : R.sample(facts(R), 2).map((f) => f()), x = all.filter(F[0][1]), y = all.filter(F[1][1]); return [F[0], F[1], x, y, x.filter((n) => y.includes(n))]; },
    ([, , x, y, z]) => z.length > 0 && [x.length === 1 !== (y.length === 1), x.length === 1 && y.length === 1, x.length > 1 && y.length > 1 && z.length === 1, z.length > 1 && z.length < 12 && x.length > 1 && y.length > 1][want]);
  const show = (l) => (l.length === 1 ? `only ${l[0]}` : l.length < 7 ? l.join(', ') : `${l.length} numbers`), a = O[want];
  return { q: `What is the two-digit number?<br><b>I.</b> ${A[0]}<br><b>II.</b> ${B[0]}<br>Which is true?`, a, w: O.filter((o) => o !== a), sol: `Statement I allows ${show(x)}. Statement II allows ${show(y)}. Together they allow ${show(z)}. ${want === 0 ? `Only statement ${x.length === 1 ? 'I' : 'II'} settles the number by itself.` : a + '.'}` };
};
// ---------- clocks and calendars ----------
const dayAfter = (R) => { const d = R.int(0, 6), n = R.int(20, 200), a = (d + n) % 7; return { q: `If today is ${DAYS[d]}, what day will it be ${n} days from now?`, a: DAYS[a], w: R.sample(DAYS.filter((_, i) => i !== a), 3), sol: `${n} = 7 × ${Math.floor(n / 7)} + ${n % 7}. Whole weeks change nothing, so count ${n % 7} day${n % 7 === 1 ? '' : 's'} on from ${DAYS[d]}: ${DAYS[a]}.` }; };
const hands = (R) => { const h = R.int(1, 12), m = R.int(1, 11) * 5, x = Math.abs(30 * (h % 12) - 5.5 * m), a = Math.min(x, 360 - x); if (a === 0) return hands(R); return { q: `What is the smaller angle between the hands of a clock at ${h}:${String(m).padStart(2, '0')}?`, a: `${a}°`, w: R.shuffle([a + 7.5, a + 15, Math.abs(a - 7.5) || 52.5, a + 30]).slice(0, 3).map((v) => `${v}°`), sol: `The hour hand is at 30 × ${h % 12} + ${m} ÷ 2 = ${30 * (h % 12) + m / 2}°. The minute hand is at 6 × ${m} = ${6 * m}°. The difference is ${x}°${x > 180 ? `, so the smaller angle is 360 − ${x} = ${a}°` : ''}.` }; };
const weekday = (R) => { const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], len = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], m = R.int(2, 8), k = R.int(1, 3), y = R.pick([2025, 2026, 2027]), d = R.int(1, 28), e = R.int(1, 28), days = len.slice(m, m + k).reduce((a, b) => a + b, 0) - d + e, w0 = new Date(Date.UTC(y, m, d)).getUTCDay(), a = (w0 + days) % 7; return { q: `${d} ${M[m]} ${y} is a ${DAYS[w0]}. What day is ${e} ${M[m + k]} ${y}?`, a: DAYS[a], w: R.sample(DAYS.filter((_, i) => i !== a), 3), sol: `There are ${days} days between the dates. ${days} = 7 × ${Math.floor(days / 7)} + ${days % 7}, so count ${days % 7} day${days % 7 === 1 ? '' : 's'} on from ${DAYS[w0]}: ${DAYS[a]}.` }; };

// ---------- figures ----------
const svg = (name, body) => `<svg class="fig" viewBox="0 0 90 90" width="78" height="78" role="img"><title>${name}</title><rect x="1" y="1" width="88" height="88" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/>${body}</svg>`;
const RING = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]], CELL = ['top left', 'top middle', 'top right', 'middle right', 'bottom right', 'bottom middle', 'bottom left', 'middle left'];
const px = (k) => RING[k].map((v) => 20 + 25 * v);
const row = (list) => `<span class="figs">${list.join('')}<b class="fig-q">?</b></span>`;
const TURN = ['up', 'up and right', 'right', 'down and right', 'down', 'down and left', 'left', 'up and left'];
const arrow = (d, dots) => svg(`Arrow pointing ${TURN[d]}, ${dots} dot${dots === 1 ? '' : 's'}`, `<g transform="rotate(${45 * d} 45 40)" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M45 62V18M34 29L45 17L56 29"/></g>${Array.from({ length: dots }, (_, i) => `<circle cx="${45 + (i - (dots - 1) / 2) * 11}" cy="79" r="3.6" fill="currentColor"/>`).join('')}`);
const grid = (dot, sq) => svg(`Circle at ${CELL[dot]}, square at ${CELL[sq]}`, `<path d="M32.500 8V82M57.500 8V82M8 32.500H82M8 57.500H82" stroke="currentColor" stroke-opacity=".4"/>${dot === sq ? `<rect x="${px(sq)[0] - 9}" y="${px(sq)[1] - 9}" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="${px(dot)[0]}" cy="${px(dot)[1]}" r="5" fill="currentColor"/>` : `<circle cx="${px(dot)[0]}" cy="${px(dot)[1]}" r="8" fill="currentColor"/><rect x="${px(sq)[0] - 8}" y="${px(sq)[1] - 8}" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.500"/>`}`);
const SHAPE = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'seven-sided figure', 8: 'octagon' };
const ngon = (n, r) => Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0); return `${(45 + r * Math.cos(t)).toFixed(1)},${(45 + r * Math.sin(t)).toFixed(1)}`; }).join(' ');
const nest = (out, inn, full) => svg(`${cap(SHAPE[inn])}${full ? ' filled in' : ' in outline'} inside ${SHAPE[out] === 'octagon' ? 'an' : 'a'} ${SHAPE[out]}`, `<polygon points="${ngon(out, 38)}" fill="none" stroke="currentColor" stroke-width="2.500"/><polygon points="${ngon(inn, 16)}" fill="${full ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.500"/>`);
const every = (n) => ({ 1: 'one place', 2: 'two places', 3: 'three places' })[n];
const figures = [
  (R) => { const d = R.int(0, 7), t = R.pick([1, 2, 3, 5, 6, 7]), b = R.int(1, 2), f = (i, e = 0, x = 0) => arrow((d + i * t + e + 8) % 8, b + i + x); return { q: `Which figure comes next?${row([0, 1, 2, 3].map((i) => f(i)))}`, a: f(4), w: [f(4, 0, -1), f(4, 2), f(4, 4, -1)], sol: `The arrow turns ${t > 4 ? (8 - t) * 45 : t * 45}° ${t > 4 ? 'anticlockwise' : 'clockwise'} each time, and one dot is added. That gives an arrow pointing ${TURN[(d + 4 * t) % 8]} with ${b + 4} dots.` }; },
  (R) => { const p = R.int(0, 7), q = (p + R.int(2, 6)) % 8, u = R.int(1, 3), v = R.int(1, 3), at = (s, k, i) => (((s + k * i) % 8) + 8) % 8, f = (i, x = 0, y = 0) => grid(at(p + x, u, i), at(q + y, -v, i)); return { q: `Which figure comes next?${row([0, 1, 2, 3].map((i) => f(i)))}`, a: f(4), w: [f(4, 1), f(4, 0, 1), f(4, -1, -1)], sol: `Around the edge of the grid, the circle moves ${every(u)} clockwise and the square ${every(v)} anticlockwise each time. The circle reaches the ${CELL[at(p, u, 4)]} cell and the square the ${CELL[at(q, -v, 4)]} cell.` }; },
  (R) => { const o = R.int(3, 4), n = R.pick([7, 8]), s = R.int(0, 1), f = (i, x = 0, y = 0, z = 0) => nest(o + i + x, n - i + y, (i + s + z) % 2 === 1); return { q: `Which figure comes next?${row([0, 1, 2, 3].map((i) => f(i)))}`, a: f(4), w: [f(4, 0, 0, 1), f(4, -1), f(4, 0, 1)], sol: `The outer figure gains a side each time, the inner one loses a side, and the inner one is filled in every other time. So the next is a ${SHAPE[n - 4]}, ${(4 + s) % 2 ? 'filled in' : 'in outline'}, inside ${o === 4 ? 'an' : 'a'} ${SHAPE[o + 4]}.` }; },
  (R) => { const t = R.pick([2, 4, 6]), d = R.int(0, 7), c = R.int(1, 2), e = (d + R.pick([1, 3, 5, 7])) % 8, f = (x, n) => arrow((x + 8) % 8, n), say = t === 4 ? 'turns right round' : `turns a quarter turn ${t === 2 ? 'clockwise' : 'anticlockwise'}`; return { q: `The first figure is changed into the second by a rule. The same rule is applied to the third. Which figure results?<span class="figs">${f(d, c)}<b>→</b>${f(d + t, c + 2)}<b class="fig-gap"></b>${f(e, c + 1)}<b>→</b><b class="fig-q">?</b></span>`, a: f(e + t, c + 3), w: [f(e + t, c + 2), f(e - t + (t === 4 ? 2 : 0), c + 3), f(e, c + 3)], sol: `The arrow ${say} and two dots are added. So the third becomes an arrow pointing ${TURN[(e + t) % 8]} with ${c + 3} dots.` }; },
];
export const REASON = {
  'or-series': [nextNumber, wrongNumber, letterSeries, nextNumber], 'or-code': [letterCode, sumCode, sentenceCode], 'or-family': [blood, pointing, blood], 'or-direction': [walk, facing],
  'or-order': [rank, taller, swap], 'or-syllogism': [syllogism], 'or-enough': [enough], 'or-calendar': [dayAfter, hands, weekday], 'or-figure': figures,
};
