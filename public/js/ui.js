// Small shared pieces: escaping, dialogs, tooltips and charts.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const plural = (n, one, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
export const hours = (min) => (min < 60 ? `${Math.round(min)} min` : `${Math.floor(Math.round(min) / 60)} h${Math.round(min) % 60 ? ` ${Math.round(min) % 60} min` : ''}`);
export const clock = (s) => { s = Math.max(0, Math.round(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const niceDate = (d, o = { day: 'numeric', month: 'short' }) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { ...o, timeZone: 'UTC' });
export const pc = (x) => (x >= 99 ? x.toFixed(1) : String(Math.round(x)));

export function dayProgress(done, total, title) {
  const pct = total ? Math.round((100 * done) / total) : 0;
  const msg = !total ? 'Nothing is planned today.' : done === total ? 'All done. Well done!' : `${done} of ${total} tasks done, ${total - done} to go`;
  return `<section class="card day-progress ${total && done === total ? 'complete' : ''}"><div class="row between"><h2>${title}</h2><b>${pct}%</b></div><div class="progress-track" role="progressbar" aria-label="${title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><p class="muted">${msg}</p></section>`;
}

let settle = null;
export function ask({ title, body = '', yes, no = 'Cancel', danger = false }) {
  const d = document.getElementById('dialog');
  d.innerHTML = `<form method="dialog"><h2>${title}</h2>${body}<div class="row end">${no ? `<button value="no" class="btn ghost">${no}</button>` : ''}<button value="yes" class="btn ${danger ? 'danger' : ''}" autofocus>${yes}</button></div></form>`;
  settle?.(false); // a newer question replaces one still on screen
  return new Promise((ok) => {
    const done = (yes) => { if (settle !== done) return; settle = null; d.close(); ok(yes); };
    settle = done; d.showModal();
    d.querySelector('form').onsubmit = (e) => { e.preventDefault(); done(e.submitter?.value === 'yes'); };
    d.oncancel = () => done(false);
  });
}

const tip = () => document.getElementById('tip');
function showTip(el, x, y) {
  const t = tip(); t.textContent = ''; el.dataset.tip.split('|').forEach((line, i) => { const p = document.createElement(i ? 'span' : 'b'); p.textContent = line; t.append(p); });
  t.hidden = false; const r = t.getBoundingClientRect();
  t.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x + 12)) + 'px'; t.style.top = (y - r.height - 12 < 4 ? y + 16 : y - r.height - 12) + 'px';
}
document.addEventListener('pointermove', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY); else tip().hidden = true; });
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); showTip(el, r.right, r.top); } else tip().hidden = true; });

const ticks = (max) => { const step = [1, 2, 5, 10, 20, 25, 50, 100].find((s) => max / s <= 5) || 200; return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step); };
// series: [{ name, color, values }], one shared axis. ref: { value, label }
export function lineChart({ labels, series, ref = null, max = null, unit = '', label }) {
  const W = 680, H = 250, L = 40, Rr = 70, T = 16, B = 30, top = max || Math.max(1, ref?.value || 0, ...series.flatMap((s) => s.values.filter((v) => v != null))), tk = ticks(top), hi = tk[tk.length - 1], n = labels.length;
  const x = (i) => (n === 1 ? (L + W - Rr) / 2 : L + ((W - L - Rr) * i) / (n - 1)), lo = Math.min(0, ...series.flatMap((s) => s.values.filter((v) => v != null))), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), every = Math.ceil(n / 8);
  let g = tk.map((v) => `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  g += labels.map((l, i) => (i % every === 0 ? `<text x="${x(i)}" y="${H - 9}" text-anchor="middle">${esc(l)}</text>` : '')).join('');
  if (ref) g += `<line x1="${L}" x2="${W - Rr}" y1="${y(ref.value)}" y2="${y(ref.value)}" class="ref"/><text x="${W - Rr + 6}" y="${y(ref.value) + 4}">${ref.label}</text>`;
  const ends = [];
  for (const s of series) {
    const pts = s.values.map((v, i) => (v == null ? null : [x(i), y(v)])).filter(Boolean);
    if (!pts.length) continue;
    g += `<polyline points="${pts.map((p) => p.map((z) => z.toFixed(1)).join()).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (n <= 12) g += pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.color}" class="ring"/>`).join('');
    const e = pts[pts.length - 1]; if (n > 12) g += `<circle cx="${e[0]}" cy="${e[1]}" r="4" fill="${s.color}" class="ring"/>`;
    ends.push([e, s]);
  }
  const w = (W - L - Rr) / Math.max(1, n - 1);
  g += labels.map((l, i) => `<g class="hit" data-tip="${esc([l, ...series.map((s) => (s.values[i] == null ? null : `${s.name}: ${+s.values[i].toFixed(1)}${unit}`)).filter(Boolean), ...(ref ? [`${ref.label}`] : [])].join('|'))}"><rect x="${x(i) - w / 2}" y="${T}" width="${w}" height="${H - T - B}" fill="transparent"/><line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}"/></g>`).join('');
  const legend = series.length > 1 ? `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>` : '';
  const table = `<details class="as-table"><summary>Show as table</summary><div class="scroll"><table class="data"><thead><tr><th>${'Point'}</th>${series.map((s) => `<th>${s.name}</th>`).join('')}</tr></thead><tbody>${labels.map((l, i) => (n > 40 && i % 7 && i !== n - 1 ? '' : `<tr><th>${esc(l)}</th>${series.map((s) => `<td>${s.values[i] == null ? '–' : +s.values[i].toFixed(1) + unit}</td>`).join('')}</tr>`)).join('')}</tbody></table></div></details>`;
  return `<figure class="chart">${legend}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${g}</svg>${table}</figure>`;
}
