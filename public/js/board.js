// The progress board: every day's tasks on one page, ticked or not.
import { TASK } from './syllabus.js';
import { esc, plural, niceDate, dayProgress } from './ui.js';
import * as store from './store.js';
import { today, isDone, doneOn, dayList, doneBy, taskRow, streak } from './views.js';

const FILTERS = [['all', 'All'], ['done', 'Done'], ['open', 'Not done']];
const opened = new Map();
export const keepDay = (d, on) => opened.set(d, on);

export function boardView(filter = 'all') {
  const t = today(), by = doneOn();
  const dates = [...new Set([t, ...by.keys(), ...store.list('day:').map(([d]) => d)])].filter((d) => d <= t).sort().reverse();
  const days = dates.map((d) => { const ids = dayList(d, by); return { d, ids, done: ids.filter((id) => doneBy(id, d)).length }; }).filter((x) => x.ids.length);
  const now = days.find((x) => x.d === t) || { ids: [], done: 0 };
  const total = [...by.values()].reduce((a, ids) => a + ids.length, 0);
  const note = (id, d) => { const on = store.get('task:' + id); return `<span class="status ${on ? 'yes' : 'no'}">${!on ? 'Not done' : on === d ? 'Done' : 'Done on ' + niceDate(on)}</span>`; };
  const cards = days.map((x, i) => {
    const show = x.ids.filter((id) => filter === 'all' || (filter === 'done') === isDone(id));
    if (!show.length) return '';
    const pct = Math.round((100 * x.done) / x.ids.length);
    return `<details class="card day-card" data-day="${x.d}" ${opened.get(x.d) ?? i < 7 ? 'open' : ''}><summary><span class="day-name">${x.d === t ? 'Today, ' : ''}${niceDate(x.d, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span><span class="day-count">${x.done} of ${x.ids.length} done · ${pct}%</span><span class="progress-track"><i style="width:${pct}%"></i></span></summary><ul class="tasks">${show.map((id) => taskRow(id, { note: note(id, x.d) })).join('')}</ul></details>`;
  }).join('');
  return `<div class="head"><h1>Progress</h1><p>What you finished on each day. Tap a circle to tick or untick a task.</p></div>
  <div class="row"><a class="btn ghost" href="#/review">Scores and weak topics</a></div>
  ${dayProgress(now.done, now.ids.length, "Today's progress")}
  <section class="tiles"><div class="tile"><b>${total}</b><span>${total === 1 ? 'task' : 'tasks'} completed</span></div><div class="tile"><b>${by.size}</b><span>${by.size === 1 ? 'day' : 'days'} with completed tasks</span></div><div class="tile"><b>${plural(streak(), 'day')}</b><span>current study streak</span></div></section>
  <div class="pick" role="group" aria-label="Show tasks">${FILTERS.map(([k, n]) => `<button data-act="boardfilter" data-f="${esc(k)}" aria-pressed="${k === filter}">${n}</button>`).join('')}</div>
  <section class="stack">${cards || '<div class="card"><p style="margin:0">Nothing to show here yet. <a href="#/today">Go to today’s tasks</a>.</p></div>'}</section>`;
}
