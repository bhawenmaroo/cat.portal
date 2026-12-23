import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { addEventListener() {} };
const { split, nextMidnight, startOf } = await import('../public/js/timers.js');

test('time left is split into weeks, days, hours, minutes and seconds', () => {
  assert.deepEqual(split(((2 * 7 + 3) * 86400 + 4 * 3600 + 5 * 60 + 6) * 1000), { weeks: 2, days: 3, hours: 4, minutes: 5, seconds: 6 });
  assert.deepEqual(split(-1000), { weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test('the task list changes at the next local midnight', () => {
  assert.equal(nextMidnight(new Date(2026, 11, 31, 23, 59)), startOf('2027-01-01'));
});
