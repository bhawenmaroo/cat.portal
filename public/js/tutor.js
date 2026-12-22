// The "Ask Claude" pop-up: a small window over the page, which stays as it was underneath.
// It is offered in practice, on solutions, topic pages and the menu, but never in a timed exam.
import * as store from './store.js';
import { esc } from './ui.js';

const about = new Map(); // button id -> { title, context, quick }
const chats = new Map(); // one conversation per question, so closing the pop-up loses nothing
let next = 1, on = null, chat = null, call = null, opener = null, back = null;
export const setTutor = (cfg) => { on = !!cfg?.ask; };
const local = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

// Question HTML -> plain text that keeps powers, table cells and list numbers readable.
export function plain(html) {
  const d = new DOMParser().parseFromString(String(html ?? ''), 'text/html').body;
  d.querySelectorAll('sup').forEach((x) => x.replaceWith('^(' + x.textContent + ')'));
  d.querySelectorAll('sub').forEach((x) => x.replaceWith('_(' + x.textContent + ')'));
  d.querySelectorAll('td, th').forEach((x) => x.append(' | '));
  d.querySelectorAll('svg text').forEach((x) => x.append(' ; '));
  d.querySelectorAll('ol').forEach((o) => [...o.children].forEach((li, i) => li.prepend(`${i + 1}. `)));
  d.querySelectorAll('p, li, tr, blockquote, figure, br').forEach((x) => (x.tagName === 'BR' ? x.replaceWith('\n') : x.append('\n')));
  return d.textContent.replace(/[ \t]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();
}
const remember = (x) => { if (about.size > 400) about.clear(); const id = String(next++); about.set(id, x); return id; };
const button = (id, label) => `<button type="button" class="btn ghost small ask" data-ask="${id}">${label}</button>`;

// `fresh` means the student is still working on it, so Claude should give hints before answers.
export function askAboutQuestion(q, ans, fresh = false) {
  const none = ans === undefined || ans === null || ans === '', letter = (k) => 'ABCD'[k];
  const context = [
    q.ctx && `${q.prose ? 'Passage' : 'Data'}: ${plain(q.ctx)}`, `Question: ${plain(q.q)}`,
    q.type === 'mc' && `Options:\n${q.o.map((o, k) => `${letter(k)}. ${plain(o)}`).join('\n')}`,
    `Answer given by the portal: ${q.type === 'mc' ? letter(q.a) : q.a}`, `Portal’s solution: ${plain(q.sol)}`,
    fresh && 'The student is still working on this question and has not seen the answer or the solution.',
    `The student’s answer: ${none ? 'left blank' : q.type === 'mc' ? letter(+ans) : ans}`,
  ].filter(Boolean).join('\n\n');
  return button(remember({ title: 'About this question', about: plain(q.q), context, quick: fresh ? ['Give me a hint', 'What is it asking?', 'How do I begin?'] : ['Explain it simply', none ? 'How do I begin?' : 'Where did I go wrong?', 'Is there a faster way?', 'Give me a similar one'] }), 'Ask Claude');
}
export const askAbout = (x, label = 'Ask Claude') => button(remember(x), label);
export const askAboutTopic = (t) => button(remember({ title: t.name, about: t.name, context: `Topic: ${t.name} (${t.module}). Subtopics: ${t.subs.join(', ')}.`, quick: ['Teach me the basics', 'What does CAT ask from this topic?', 'Give me a tricky question'] }), 'Ask Claude about this topic');
const GENERAL = { title: 'Any doubt', about: '', context: '', quick: ['How do I choose which DILR set to try?', 'How should I review a mock?', 'How can I read faster?'] };

// Claude's reply as safe HTML: everything is escaped, then **bold**, lists and paragraphs are added back.
export function rich(text) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), out = []; let list = null;
  const end = () => { if (list) out.push(`</${list}>`); list = null; };
  for (const line of text.split('\n')) {
    const m = /^\s*(?:([-•*])|(\d+)[.)])\s+(.*)/.exec(line);
    if (m) { const kind = m[1] ? 'ul' : 'ol'; if (list !== kind) { end(); out.push(kind === 'ol' ? `<ol start="${+m[2]}">` : '<ul>'); list = kind; } out.push(`<li>${inline(m[3])}</li>`); }
    else if (line.trim()) { end(); out.push(`<p>${inline(line.replace(/^#+\s*/, ''))}</p>`); }
  }
  end(); return out.join('');
}

const box = () => document.getElementById('tutor');
function body() {
  if (!store.user() || store.user().guest) return '<p>Log in to ask Claude. Each answer costs the owner of this portal a little, so it is kept for people with an account.</p><div class="row"><a class="btn" href="#/login" data-t-close>Log in</a><a class="btn ghost" href="#/signup" data-t-close>Create an account</a></div>';
  if (!on) return `<p>Ask Claude is not switched on yet.</p>${local() ? '<p>Create an API key in the Claude Console. Put it in a file called <code>.dev.vars</code>, beside <code>package.json</code>, as one line:</p><p class="code-box" style="font-size:.85rem">ANTHROPIC_API_KEY=your-key</p><p>Then restart the server and reload this page.</p>' : '<p>The owner of this portal has to add an API key first.</p>'}`;
  const cut = chat.about.length > 110 ? chat.about.slice(0, 110).replace(/\s+\S*$/, '') + '…' : chat.about;
  const hello = chat.about ? `<p>I can see this: <i>${esc(cut)}</i></p><p>What is the doubt? Pick one, or type it below.</p>` : '<p>Ask me about any topic, question or study problem.</p>';
  return `<div class="t-log" aria-live="polite"><div class="say assistant">${hello}</div>${chat.log.map((m) => `<div class="say ${m.role}">${m.role === 'user' ? `<p>${esc(m.text)}</p>` : rich(m.text)}</div>`).join('')}
  ${chat.log.length ? '' : `<div class="pick">${chat.quick.map((q) => `<button type="button" data-t-quick>${esc(q)}</button>`).join('')}</div>`}</div>
  <p class="err" role="alert"></p>
  <form><textarea id="tq" rows="1" maxlength="2000" required aria-label="Your doubt" placeholder="Type your doubt"></textarea><button class="btn small">Ask</button></form><small class="muted">Claude can be wrong. Check the working.</small>`;
}
function draw() {
  const d = box(); d.innerHTML = `<div class="t-head"><h2>Ask Claude</h2><button type="button" class="t-x" data-t-close aria-label="Close">×</button></div>${body()}`;
  const log = d.querySelector('.t-log'); if (log) log.scrollTop = log.scrollHeight;
}
function open(id, from) {
  const x = about.get(id) || GENERAL, key = `${x.title}|${x.about}`; call?.abort(); call = null; opener = from;
  if (!chats.has(key)) chats.set(key, { log: [] });
  chat = Object.assign(chats.get(key), x); draw();
  // An extra history entry makes the Back button close the pop-up and nothing else.
  if (!box().open) { history.scrollRestoration = 'manual'; if (!history.state?.tutor) history.pushState({ tutor: 1 }, ''); box().show(); }
  box().querySelector('textarea, .btn')?.focus({ preventScroll: true });
}
function hide() { call?.abort(); call = null; if (!box().open) return; box().close(); if (opener?.isConnected) opener.focus({ preventScroll: true }); }
function close() { hide(); if (history.state?.tutor) history.back(); }
addEventListener('popstate', () => { if (!history.state?.tutor) hide(); });
// Where to go after logging in from the pop-up: the same page, at the same place.
export const keepReturn = (x) => { back = x; };
export const returnTo = () => { const x = back; back = null; return x; };

async function send(text) {
  const mine = chat, d = box(); if (call) return;
  mine.log.push({ role: 'user', text }); draw();
  const log = d.querySelector('.t-log'), say = document.createElement('div'), btn = d.querySelector('form .btn'); say.className = 'say assistant'; say.innerHTML = '<p class="muted">Thinking…</p>'; log.append(say); log.scrollTop = log.scrollHeight; btn.disabled = true;
  const ctl = (call = new AbortController()); let got = '', problem = '', done = false;
  const line = (s) => { if (!s.trim()) return; const x = JSON.parse(s); if (x.t) got += x.t; if (x.error) problem = x.error; if (x.done) done = true; };
  try {
    const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ context: mine.context, messages: mine.log }), signal: ctl.signal });
    if (!r.ok) problem = (await r.json().catch(() => ({}))).error || 'Something went wrong. Try again.';
    else {
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = '';
      for (;;) {
        const { value, done: end } = await rd.read(); if (end) break;
        const parts = (rest + value).split('\n'); rest = parts.pop(); parts.forEach(line);
        const low = log.scrollHeight - log.scrollTop - log.clientHeight < 60; if (got) say.innerHTML = rich(got); if (low) log.scrollTop = log.scrollHeight;
      }
      line(rest); if (!done && !problem) problem = 'The answer stopped early. Try again.';
    }
  } catch (e) { if (e.name !== 'AbortError') problem = navigator.onLine ? 'The connection was lost. Try again.' : 'You are offline. Ask again when you are connected.'; }
  if (call === ctl) call = null;
  // A question that got no reply goes back into the box, so the conversation stays in question-answer pairs.
  if (got) mine.log.push({ role: 'assistant', text: got }); else mine.log.pop();
  if (chat !== mine || !d.open) return;
  draw(); if (problem) d.querySelector('.err').textContent = problem; const t = d.querySelector('textarea'); if (!got) t.value = text; t.focus();
}

// Runs before the page's own handlers, so it also works on the practice screen.
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-ask]'); if (b) { e.preventDefault(); e.stopPropagation(); return open(b.dataset.ask, b); }
  // Moving to another question closes the one being discussed.
  if (box().open && e.target.closest?.('[data-t="next"], [data-t="prev"], [data-t="go"], [data-t="submit"]')) close();
  if (!e.target.closest?.('#tutor')) return;
  e.stopPropagation(); // the page behind must not react to clicks in here
  const link = e.target.closest('a[data-t-close]'); if (link) { back = { hash: location.hash, y: scrollY }; history.replaceState(null, ''); return hide(); }
  if (e.target.closest('[data-t-close]')) return close();
  const q = e.target.closest('[data-t-quick]'); if (q) send(q.textContent);
}, true);
document.addEventListener('submit', (e) => { if (!e.target.closest('#tutor')) return; e.preventDefault(); e.stopPropagation(); const t = box().querySelector('textarea').value.trim(); if (t) send(t); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box().open && !document.getElementById('dialog').open) { e.preventDefault(); e.stopPropagation(); return close(); } if (!e.target.closest?.('#tutor')) return; e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches('textarea')) { e.preventDefault(); e.target.form.requestSubmit(); } }, true);
