// The two countdowns on the Today page: to the next list of tasks (midnight on this device) and to CAT day.
import { niceDate } from './ui.js';

const two = (n) => String(n).padStart(2, '0');
export function split(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { weeks: Math.floor(s / 604800), days: Math.floor(s / 86400) % 7, hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
export const nextMidnight = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
export const startOf = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };

const UNITS = { day: ['hours', 'minutes', 'seconds'], exam: ['weeks', 'days', 'hours', 'minutes', 'seconds'] };
const cells = (kind, left) => UNITS[kind].map((u) => `<span><b>${two(left[u])}</b><small>${u}</small></span>`).join('');
const clockFor = (kind, to, label) => `<div class="countdown" role="timer" aria-label="${label}" data-kind="${kind}" data-to="${to}">${cells(kind, split(to - Date.now()))}</div>`;

export function timersView({ settings: s, today }) {
  const carry = s.carry === 'stack' ? 'added to the next day' : 'spread over the days left';
  const next = today < s.start
    ? `Day 1 is ${niceDate(s.start, { day: 'numeric', month: 'long', year: 'numeric' })}. Until then, the list shows what is still open from your first tasks.`
    : `Unfinished tasks are ${carry}.`;
  return `<section class="two timers">
  <div class="card stack"><h2>Next task update in</h2>${clockFor('day', nextMidnight(), 'Time until the next task update')}<p class="muted small">The list updates every night at 12:00. ${next} <a href="#/settings">Change in settings</a></p></div>
  <div class="card stack"><h2>Time left until CAT</h2>${clockFor('exam', startOf(s.exam), 'Time until CAT')}<p class="muted small">Counting to the start of ${niceDate(s.exam, { day: 'numeric', month: 'long', year: 'numeric' })}, the CAT date in your settings.</p></div></section>`;
}

export function tickTimers(root = document) {
  for (const el of root.querySelectorAll('.countdown')) el.innerHTML = cells(el.dataset.kind, split(+el.dataset.to - Date.now()));
}
