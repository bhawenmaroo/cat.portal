// The top of the Today page: greeting, the day's liquid bubble, key numbers and shortcuts.
import { esc } from './ui.js';

let shown = 0; // where the liquid stood last time, so a new tick rises from there

const greeting = (h = new Date().getHours()) => (h < 5 ? 'Burning the midnight oil' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
const cheer = (pct, total) => (!total ? 'A free day. Rest well.' : pct === 100 ? 'Every bubble filled. Brilliant!' : pct >= 50 ? 'Past halfway. Keep it flowing.' : pct > 0 ? 'Good start. One more?' : 'Tick your first task to start filling.');

export function hero({ name, title, lead, done, total, stats }) {
  const pct = total ? Math.round((100 * done) / total) : 0, from = shown; shown = pct;
  return `<section class="hero">
  <div class="hero-text"><p class="hello">${greeting()}, ${esc(name.split(' ')[0])}</p><h1>${title}</h1><p>${lead}</p>
  <ul class="chips">${stats.map(([value, label]) => `<li><b>${value}</b><span>${label}</span></li>`).join('')}</ul></div>
  <div class="orb-wrap"><div class="orb ${pct === 100 ? 'full' : ''}" role="progressbar" aria-label="Today's progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" style="--from:${from};--p:${pct}"><i class="water"></i><span><b>${pct}%</b><small>${done} of ${total} done</small></span></div><p>${cheer(pct, total)}</p></div></section>`;
}

const LINKS = [['exam', 'Today’s exam', '12 questions, 25 minutes', 'QA'], ['board', 'Progress board', 'What you finished, day by day', 'TEST'], ['mistakes', 'Mistakes', 'Win back the marks you lost', 'DILR'], ['syllabus', 'Syllabus', 'Notes and practice by topic', 'VARC']];
export const shortcuts = () => `<nav class="quick" aria-label="Shortcuts">${LINKS.map(([to, title, sub, tone]) => `<a class="${tone}" href="#/${to}"><i aria-hidden="true"></i><b>${title}</b><span>${sub}</span></a>`).join('')}</nav>`;
