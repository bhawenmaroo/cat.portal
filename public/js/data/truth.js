// Truth-teller and liar puzzles. Every case is tried, and only puzzles with exactly one answer are kept.
const NAMES = ['Asha', 'Bilal', 'Chitra', 'Dev', 'Esha', 'Farid', 'Gauri', 'Harsh'];

// `who` speaks about `a` (and `b`). `holds` says whether the claim is true when t[i] means person i tells the truth.
const claim = (R, who, n) => {
  const [a, b] = R.sample([0, 1, 2].filter((i) => i !== who), 2), kind = R.int(0, 3);
  return [
    { say: `${n[a]} is a liar`, holds: (t) => !t[a] },
    { say: `${n[a]} tells the truth`, holds: (t) => t[a] },
    { say: `${n[a]} and ${n[b]} are of the same type`, holds: (t) => t[a] === t[b] },
    { say: `exactly one of ${n[a]} and ${n[b]} is a liar`, holds: (t) => t[a] !== t[b] },
  ][kind];
};
const CASES = Array.from({ length: 8 }, (_, m) => [0, 1, 2].map((i) => !(m & (1 << i))));

export function truthPuzzle(R) {
  for (;;) {
    const n = R.sample(NAMES, 3), said = [0, 1, 2].map((i) => claim(R, i, n));
    const fits = CASES.filter((t) => said.every((c, i) => c.holds(t) === t[i]));
    if (fits.length !== 1) continue;
    const liars = (t) => { const l = n.filter((_, i) => !t[i]); return !l.length ? 'Nobody' : l.length === 3 ? 'All three' : l.join(' and '); };
    const a = liars(fits[0]);
    return {
      q: `Each of ${n[0]}, ${n[1]} and ${n[2]} either always tells the truth or always lies.<br>${said.map((c, i) => `${n[i]} says: “${c.say[0].toUpperCase()}${c.say.slice(1)}.”`).join('<br>')}<br>Who is lying?`,
      a, w: R.sample(CASES.map(liars).filter((x) => x !== a), 3),
      sol: `Try every case: a truth-teller’s statement must be true and a liar’s must be false. Only one case works: ${n.map((x, i) => `${x} ${fits[0][i] ? 'tells the truth' : 'lies'}`).join(', ')}.`,
    };
  }
}
