// Pieces shared by the DILR set generators.
import { num } from '../rng.js';

const NAMES = ['Aarav', 'Bhavya', 'Chirag', 'Divya', 'Eshan', 'Farah', 'Gauri', 'Harsh', 'Isha', 'Jatin', 'Kavya', 'Lakshya', 'Meher', 'Nikhil', 'Ojas', 'Pooja', 'Rohan', 'Sneha', 'Tanvi', 'Uday', 'Varun', 'Yash', 'Zoya'];
export const cast = (R, n) => { const seen = new Set(); return R.shuffle(NAMES).filter((x) => !seen.has(x[0]) && seen.add(x[0])).slice(0, n).sort(); };
export const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const ul = (clues) => `<ol class="clues">${clues.map((c) => `<li>${c}</li>`).join('')}</ol>`;
export const table = (head, rows) => `<div class="scroll"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

// Pick clues until one world is left, drop any that are redundant, and record how far each one narrows things.
export function solve(R, worlds, truth, clues, { max = 9, strong = 2 } = {}) {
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

export const S = { ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)', a: 'var(--c1)', b: 'var(--c2)', c: 'var(--c3)' };
