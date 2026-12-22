import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule, dueToday, upcoming, missed, baseline, addDays, daysBetween, weekday, DEFAULTS } from '../public/js/scheduler.js';
import { ALL, TASK, TASKS } from '../public/js/syllabus.js';

const none = () => false, S = DEFAULTS, mins = (ids) => ids.reduce((a, i) => a + TASK[i].min, 0);
const flat = (p) => [...p.values()].flat();
test('dates', () => { assert.equal(daysBetween(S.start, S.end), 292); assert.equal(addDays('2027-02-28', 1), '2027-03-01'); assert.equal(weekday('2027-01-22'), 5); });
test('the plan holds every task exactly once and ends on 10 November', () => {
  const p = baseline(); assert.equal(p.size, 293); assert.equal([...p.keys()].pop(), '2027-11-10');
  assert.deepEqual(flat(p).sort(), ALL.map((t) => t.id).sort());
});
test('missed work is spread over the days left, and nothing is lost', () => {
  const first = mins([...schedule(none, S.start, S).values()].flat()) / 293, p = schedule(none, '2027-03-01', S);
  assert.deepEqual(flat(p).sort(), ALL.map((t) => t.id).sort());
  const later = mins(flat(p)) / p.size; assert.ok(later > first * 1.1, 'load per day rises'); assert.ok(Math.max(...[...p.values()].map(mins)) < 420, 'no monstrous day');
});
test('study order within a section never changes', () => {
  const order = new Map(TASKS.map((t, i) => [t.id, i]));
  for (const from of [S.start, '2027-05-05']) for (const sec of ['VARC', 'DILR', 'QA']) { const o = flat(schedule(none, from, S)).filter((i) => TASK[i].sec === sec).map((i) => order.get(i)); assert.deepEqual(o, [...o].sort((a, b) => a - b)); }
});
test('stack mode puts missed work on the next day', () => {
  const s = { ...S, carry: 'stack' }, b = baseline(s), d1 = b.get(S.start), d2 = b.get('2027-01-23');
  assert.deepEqual(dueToday(none, '2027-01-23', s, b), [...d1, ...d2]); assert.deepEqual(dueToday((i) => d1.includes(i), '2027-01-23', s, b), d2);
});
test('rest days stay free of study tasks', () => {
  const p = schedule(none, S.start, { ...S, load: [1, 1, 1, 0, 1, 1, 1] });
  for (const [d, ids] of p) if (weekday(d) === 3) assert.ok(ids.every((i) => TASK[i].sec === 'TEST'), d);
});
test('before the start nothing is due; the last day and after take all that is left', () => {
  assert.deepEqual(dueToday(none, '2026-12-23', S), []);
  assert.equal(dueToday(none, S.end, S).length, ALL.length); assert.equal(dueToday(none, '2027-11-12', S).length, ALL.length);
});
test('today plus upcoming is everything left, with no overlap', () => {
  for (const carry of ['spread', 'stack']) { const s = { ...S, carry }, t = '2027-04-10', due = dueToday(none, t, s), rest = flat(upcoming(none, t, due, s)); assert.equal(new Set([...due, ...rest]).size, due.length + rest.length); assert.equal(due.length + rest.length, ALL.length); }
});

test('missed work is counted over every missed day, not only yesterday', () => {
  const s = DEFAULTS, day = (n) => addDays(s.start, n), none = () => false, base = [...baseline(s).values()];
  const first4 = base.slice(0, 4).flat();
  assert.deepEqual(missed(none, s.start, () => null, s), []);
  assert.deepEqual(missed(none, day(4), () => null, s), first4);                       // never opened
  assert.deepEqual(missed(none, day(4), () => null, { ...s, carry: 'stack' }), first4);
  assert.equal(missed((id) => first4.includes(id), day(4), () => null, s).length, 0); // all done
  const opened = missed(none, day(4), (d) => (d === day(1) ? ['mock.1'] : null), s);   // last opened on day 2
  assert.ok(opened.includes('mock.1') && opened.length > 1 && new Set(opened).size === opened.length);
});
