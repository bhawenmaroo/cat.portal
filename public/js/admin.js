// The owner's page: how many people have joined and how far each one has got.
import * as store from './store.js';
import { esc, plural } from './ui.js';
import { ALL } from './syllabus.js';

const day = (ms) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const when = (ms) => (ms ? new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'Nothing yet');
const pct = (n) => Math.min(100, Math.round((100 * n) / ALL.length));

const row = (u) => `<tr><th>${esc(u.name)}<br><small class="muted">${esc(u.username)}</small></th><td>${day(u.joined)}</td><td>${when(u.saved)}</td><td>${u.tasks} (${pct(u.tasks)}%)</td><td>${u.ahead}</td>
  <td>${u.tests ? `<details><summary>${plural(u.tests, 'test')}</summary>${u.recent.map((t) => `<p class="small">${esc(t.title)}: <b>${+t.score.toFixed(1)}</b>${t.ts ? `, ${day(t.ts)}` : ''}</p>`).join('')}</details>` : 'None'}</td>
  <td>${u.owner ? 'You' : `<button type="button" class="btn ghost" data-act="admin-reset" data-id="${esc(u.id)}" data-name="${esc(u.name)}" data-user="${esc(u.username)}">Reset password</button> <button type="button" class="btn ghost" data-act="admin-del" data-id="${esc(u.id)}" data-name="${esc(u.name)}" data-user="${esc(u.username)}">Delete</button>`}</td></tr>`;

export async function adminView() {
  if (!store.user().admin) return '<div class="head"><h1>Only the owner can see this page</h1><p><a href="#/today">Go to today</a></p></div>';
  const d = await store.overview(), week = Date.now() - 7 * 864e5, active = d.users.filter((u) => u.saved > week).length;
  return `<div class="head"><h1>Owner’s page</h1><p>${plural(d.users.length, 'account')}, ${active} active in the past 7 days.</p></div>
  <section class="card stack"><h2>Everyone’s progress</h2><div class="scroll"><table class="list"><thead><tr><th>Name</th><th>Joined</th><th>Last saved</th><th>Tasks ticked</th><th>Done ahead</th><th>Tests (latest five)</th><th>Account</th></tr></thead><tbody>${d.users.map(row).join('')}</tbody></table></div></section>
  <section class="card stack"><h2>Is everything working?</h2><p>Server and database: <b>working</b> (this page was just read from them).</p><p>New sign-ups: <b>${d.signupOpen ? 'open to people with the invite code' : 'no invite code set'}</b></p><p>Ask Claude: <b>${d.ask ? `on, ${plural(d.asked, 'question')} in the current 24 hours` : 'off'}</b></p></section>`;
}
