// Turns the syllabus into a day-by-day plan. Pure functions: same inputs, same plan.
import { TASKS, TESTS } from './syllabus.js';

export const DEFAULTS = {
  start: '2027-01-22', end: '2027-11-10', exam: '2027-11-28',
  carry: 'spread',                 // 'spread' over the days left, or 'stack' onto the next day
  load: [1.4, 1, 1, 1, 1, 1, 1.4], // Sunday..Saturday; 0 is a rest day
  target: 95,
};

const MS = 864e5;
const utc = (d) => Date.parse(d + 'T00:00:00Z');
export const addDays = (d, n) => new Date(utc(d) + n * MS).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / MS);
export const weekday = (d) => new Date(utc(d)).getUTCDay();
export const localToday = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

const range = (from, to) => {
  const out = [];
  for (let i = 0, n = Math.max(0, daysBetween(from, to)); i <= n; i++) out.push(addDays(from, i));
  return out;
};

// Tests keep their calendar slot. Overdue ones come back every other day, starting today.
function placeTests(tests, from, s) {
  const total = Math.max(1, daysBetween(s.start, s.end)), out = new Map();
  let late = 0;
  for (const t of tests) {
    let d = addDays(s.start, Math.round(t.at * total));
    if (t.kind === 'mock' && s.load[0] > 0) d = addDays(d, (7 - weekday(d)) % 7); // mocks land on Sundays
    if (t.at === 0) d = s.start;
    if (d > s.end) d = s.end;
    if (d < from) d = addDays(from, 2 * late++);
    if (d > s.end) d = s.end < from ? from : s.end;
    out.set(t.id, d);
  }
  return out;
}

// Spread each section's remaining work evenly (by minutes) over the days that are left.
export function schedule(isDone, from, settings) {
  const s = { ...DEFAULTS, ...settings };
  const first = from < s.start ? s.start : from;
  const days = range(first, s.end < first ? first : s.end);
  const plan = new Map(days.map((d) => [d, []]));
  const byDate = placeTests(TESTS.filter((t) => !isDone(t.id)), first, s);
  const heavy = new Set();
  for (const t of TESTS) if (byDate.has(t.id)) {
    plan.get(byDate.get(t.id)).push(t.id);
    if (t.kind === 'mock') heavy.add(byDate.get(t.id));
  }
  let weights = days.map((d) => s.load[weekday(d)] * (heavy.has(d) ? 0.4 : 1));
  if (!weights.some((w) => w > 0)) weights = days.map(() => 1);
  const cum = [];
  weights.reduce((a, w, i) => (cum[i] = a + w), 0);
  const W = cum[cum.length - 1];
  for (const sec of ['VARC', 'DILR', 'QA']) {
    const left = TASKS.filter((t) => t.sec === sec && !isDone(t.id));
    const total = left.reduce((a, t) => a + t.min, 0);
    let done = 0, i = 0;
    for (const t of left) {
      const at = ((done + t.min / 2) / total) * W;
      while (i < days.length - 1 && (cum[i] < at || weights[i] === 0)) i++;
      plan.get(days[i]).push(t.id);
      done += t.min;
    }
  }
  return plan;
}

// The original plan, before anything was missed. Used for "expected by now" and for stacking.
export function baseline(settings) {
  return schedule(() => false, { ...DEFAULTS, ...settings }.start, settings);
}

// What is due on `today` under the chosen carry-over rule.
export function dueToday(isDone, today, settings, base = null) {
  const s = { ...DEFAULTS, ...settings };
  if (today < s.start) return [];
  if (s.carry !== 'stack') return schedule(isDone, today, s).get(today) || [];
  const out = [];
  for (const [d, ids] of base || baseline(s)) if (d <= today) out.push(...ids.filter((id) => !isDone(id)));
  return out;
}

// Upcoming days, given that today's list is already fixed.
export function upcoming(isDone, today, todayIds, settings, base = null) {
  const s = { ...DEFAULTS, ...settings };
  const taken = new Set(todayIds);
  if (s.carry === 'stack') {
    return new Map([...(base || baseline(s))].filter(([d]) => d > today).map(([d, ids]) => [d, ids.filter((id) => !isDone(id) && !taken.has(id))]));
  }
  if (today >= s.end) return new Map();
  return schedule((id) => isDone(id) || taken.has(id), today < s.start ? s.start : addDays(today, 1), s);
}

// Open tasks that slipped into today. Stacked work counts until it is done; spread work counts once,
// from the last day the list was opened up to yesterday.
export function missed(isDone, today, listFor, settings) {
  const s = { ...DEFAULTS, ...settings }, open = (ids) => ids.filter((id) => !isDone(id));
  if (today <= s.start) return [];
  const before = (plan) => [...plan].filter(([d]) => d < today).flatMap(([, ids]) => open(ids));
  if (s.carry === 'stack') return before(baseline(s));
  for (let d = addDays(today, -1); d >= s.start; d = addDays(d, -1)) {
    const ids = listFor(d);
    if (ids) return [...open(ids), ...before(upcoming(isDone, d, ids, s))];
  }
  return before(baseline(s));
}
