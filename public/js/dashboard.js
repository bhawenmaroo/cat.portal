// The top of the Today page: greeting, the day's liquid bubble, key numbers and shortcuts.
import { esc } from './ui.js';
import { PAPERS, SOURCES } from './data/papers.js';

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

const LINKS = [['syllabus', 'Learn a chapter', 'A short lesson for everything in CAT', 'VARC'], ['mistakes', 'Fix my mistakes', 'Try again what you got wrong', 'DILR'], ['formulas', 'See all formulas', 'On one page', 'QA'], ['guide', 'How CAT works', 'Marks, dates, tips, common doubts', 'TEST'], ['exam', 'Take a test', 'From 25 minutes to a full mock', 'QA'], ['board', 'See my progress', 'What you finished each day', 'TEST']];
// Everything that is not in the menu, each with a line on what it is for.
const MORE = [['read', 'Essays', 'Short essays for reading practice', 'VARC'], ['formulas', 'Formula sheet', 'Every formula on one page', 'QA'], ['guide', 'How CAT works', 'The exam, dates, scores and tips', 'TEST'], ['review', 'Scores and weak topics', 'How your marks are moving, and what to work on', 'DILR'], ['tests', 'My tests', 'Results so far, chapter tests, your own questions', 'QA'], ['gwpi', 'Interviews and essays', 'For after CAT: group discussion, writing, interview', 'VARC'], ['find', 'Search', 'Look up any concept', 'TEST'], ['settings', 'Settings', 'Dates, daily hours, theme, password', 'DILR']];
const cards = (list, label) => `<nav class="quick" aria-label="${label}">${list.map(([to, title, sub, tone]) => `<a class="${tone}" href="#/${to}"><i aria-hidden="true"></i><b>${title}</b><span>${sub}</span></a>`).join('')}</nav>`;
export const moreView = () => `<div class="head"><h1>More</h1><p>Everything else in the portal.</p></div>${cards(MORE, 'More pages')}`;
export const shortcuts = () => cards(LINKS, 'Shortcuts');

// The exam hall on the dashboard: a full mock, today's short exam, twenty years of formats and where the real papers are.
export const examHall = () => `<section class="card stack hall"><div><h2>Take a test</h2><p class="muted">Timed and marked like the real CAT, with a solution for every question. Friends can join without an account.</p></div>
  <div class="row"><a class="btn" href="#/exam">Choose a test</a></div>
  <details class="stack"><summary>Tests by year, 2007 to 2026</summary><h3>20 years of CAT formats</h3><p class="muted">Each year copies that paper’s sections, time and marking. The questions are original practice questions.</p>
  <nav class="years" aria-label="CAT format by year">${[...PAPERS].reverse().map((p) => `<a href="#/exam/year-${p.year}">${p.year}</a>`).join('')}</nav>
  <h3>Actual past papers, on other sites</h3><nav class="years" aria-label="Past paper sites">${SOURCES.map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer" title="${s.years}">${s.name}</a>`).join('')}</nav></details></section>`;
