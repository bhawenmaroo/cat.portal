// The "Ask Claude" panel. It is offered only outside a running exam: on solutions, topic pages and the menu.
import * as store from './store.js';
import { esc } from './ui.js';

const about = new Map(); // button id -> { title, context, quick }
let next = 1, on = null, chat = null, call = null;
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

export function askAboutQuestion(q, ans) {
  const none = ans === undefined || ans === null || ans === '', letter = (k) => 'ABCD'[k];
  const context = [
    q.ctx && `${q.prose ? 'Passage' : 'Data'}: ${plain(q.ctx)}`, `Question: ${plain(q.q)}`,
    q.type === 'mc' && `Options:\n${q.o.map((o, k) => `${letter(k)}. ${plain(o)}`).join('\n')}`,
    `Answer given by the portal: ${q.type === 'mc' ? letter(q.a) : q.a}`, `Portal’s solution: ${plain(q.sol)}`,
    `The student’s answer: ${none ? 'left blank' : q.type === 'mc' ? letter(+ans) : ans}`,
  ].filter(Boolean).join('\n\n');
  return button(remember({ title: 'About this question', context, quick: ['Explain it more simply', none ? 'How should I begin?' : 'Where did I go wrong?', 'Is there a faster way?', 'Give me a similar question'] }), 'Ask Claude');
}
export const askAboutTopic = (t) => button(remember({ title: t.name, context: `Topic: ${t.name} (${t.module}). Subtopics: ${t.subs.join(', ')}.`, quick: ['Teach me the basics', 'What does CAT ask from this topic?', 'Give me a tricky question'] }), 'Ask Claude about this topic');
const GENERAL = { title: 'Any doubt', context: '', quick: ['How do I choose which DILR set to try?', 'How should I review a mock?', 'How can I read faster?'] };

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
  return `<div class="t-log" aria-live="polite">${chat.log.length ? chat.log.map((m) => `<div class="say ${m.role}">${m.role === 'user' ? `<p>${esc(m.text)}</p>` : rich(m.text)}</div>`).join('') : `<p class="muted">${chat.context ? 'Claude can see this one. Ask anything about it.' : 'Ask about any topic, question or study problem.'}</p>`}</div>
  ${chat.log.length ? '' : `<div class="pick">${chat.quick.map((q) => `<button type="button" data-t-quick>${esc(q)}</button>`).join('')}</div>`}
  <p class="err" role="alert"></p>
  <form class="stack"><div class="field"><label for="tq">Your question</label><textarea id="tq" rows="3" maxlength="2000" required></textarea></div><div class="row between"><small class="muted">Claude can be wrong. Check the working.</small><button class="btn">Ask</button></div></form>`;
}
function draw() {
  const d = box(); d.innerHTML = `<div class="row between"><h2>Ask Claude</h2><button type="button" class="btn ghost small" data-t-close>Close</button></div><p class="muted small">${esc(chat.title)}</p>${body()}`;
  const log = d.querySelector('.t-log'); if (log) log.scrollTop = log.scrollHeight;
}
function open(id) {
  const x = about.get(id) || GENERAL; if (chat?.id !== id) chat = { id, ...x, log: [] };
  draw(); if (!box().open) box().showModal(); box().querySelector('textarea')?.focus();
}
function close() { call?.abort(); call = null; if (box().open) box().close(); }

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
  const b = e.target.closest?.('[data-ask]'); if (b) { e.preventDefault(); e.stopPropagation(); return open(b.dataset.ask); }
  if (!e.target.closest?.('#tutor')) return;
  e.stopPropagation(); // the page behind must not react to clicks in here
  if (e.target === box() || e.target.closest('[data-t-close]')) return close();
  const q = e.target.closest('[data-t-quick]'); if (q) send(q.textContent);
}, true);
document.addEventListener('submit', (e) => { if (!e.target.closest('#tutor')) return; e.preventDefault(); e.stopPropagation(); const t = box().querySelector('textarea').value.trim(); if (t) send(t); }, true);
document.addEventListener('keydown', (e) => { if (!e.target.closest?.('#tutor')) return; e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches('textarea')) { e.preventDefault(); e.target.form.requestSubmit(); } }, true);
box().addEventListener('cancel', () => { call?.abort(); call = null; });
