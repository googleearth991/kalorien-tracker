// Statistik: Zeiträume, Tageswerte und Liniendiagramme. Rechenteil ohne Oberfläche, damit er testbar bleibt.
const pad = (x) => String(x).padStart(2, '0');
export const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const date = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (k, n) => { const d = date(k); d.setDate(d.getDate() + n); return key(d); };
const f = (k, o) => date(k).toLocaleDateString('de-DE', o);
const DM = { day: 'numeric', month: 'short' }, MY = { month: 'long', year: 'numeric' };
export const RANGES = [['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr'], ['all', 'Gesamt']];

// Kalenderwoche nach ISO 8601: Montag bis Sonntag, der Donnerstag bestimmt das Jahr
export function week(k) {
  const d = date(add(start('week', k), 3)), y = d.getFullYear();
  return { kw: 1 + Math.floor(Math.round((d - new Date(y, 0, 1, 12)) / 864e5) / 7), y };
}
export function start(range, k) {
  const d = date(k);
  if (range === 'week') return add(k, -((d.getDay() + 6) % 7));
  return range === 'month' ? k.slice(0, 7) + '-01' : k.slice(0, 4) + '-01-01';
}
export function move(range, k, n) {
  const d = date(start(range, k));
  if (range === 'week') d.setDate(d.getDate() + 7 * n); else if (range === 'month') d.setMonth(d.getMonth() + n); else d.setFullYear(d.getFullYear() + n);
  return key(d);
}
// days: Map Tag -> Summen. Tage ohne Einträge sind Lücken, keine Nullen. Monatswerte sind Tagesdurchschnitte.
// Der laufende Tag zählt nur mit, wenn es sonst keinen gibt: Er würde den Schnitt morgens nach unten ziehen.
export function period(days, range, anchor, today, nuts) {
  const tracked = [...days.keys()].sort(), first = tracked[0] || today;
  let from, to, title, sub = '';
  if (range === 'all') { from = first; to = today; title = 'Gesamt'; sub = `${f(from, { ...DM, year: 'numeric' })} bis heute`; }
  else {
    from = start(range, anchor); to = add(move(range, from, 1), -1);
    if (range === 'week') { const cur = start('week', today), w = week(from); title = from === cur ? `Diese Woche (KW ${w.kw})` : from === move('week', cur, -1) ? `Letzte Woche (KW ${w.kw})` : `Kalenderwoche ${w.kw}${w.y === week(today).y ? '' : ` (${w.y})`}`; }
    else title = range === 'month' ? f(from, MY) : from.slice(0, 4);
  }
  const mean = (ks) => { const done = ks.filter((k) => k !== today), l = done.length ? done : ks; return l.length ? { n: l.length, v: Object.fromEntries(nuts.map((x) => [x, l.reduce((a, k) => a + days.get(k)[x], 0) / l.length])) } : { n: 0, v: null }; };
  const span = Math.round((date(to) - date(from)) / 864e5) + 1, monthly = range === 'year' || span > 92, points = [];
  if (monthly) {
    for (let k = start('month', from); k <= to; k = move('month', k, 1)) points.push({ label: f(k, MY), tick: range === 'year' ? f(k, { month: 'short' }).slice(0, 3) : f(k, { month: 'short', year: '2-digit' }), ...mean(tracked.filter((t) => t.startsWith(k.slice(0, 7)))) });
  } else for (let i = 0; i < span; i++) {
    const k = add(from, i);
    points.push({ label: k === today ? 'Heute, läuft noch' : f(k, { weekday: 'short', ...DM }), tick: range === 'week' ? f(k, { weekday: 'short' }).slice(0, 2) : range === 'month' ? String(i + 1) : f(k, DM), v: days.get(k) || null, n: days.has(k) ? 1 : 0, open: k === today });
  }
  const inside = tracked.filter((k) => k >= from && k <= to), n = points.length;
  const ticks = range === 'week' ? points.map((_, i) => i) : range === 'month' ? [0, 7, 14, 21, 28].filter((i) => i < n) : range === 'year' ? [0, 2, 4, 6, 8, 10] : [...new Set([0, 1, 2, 3].map((i) => Math.round(i * (n - 1) / 3)))].filter((_, i, a) => a.length <= n);
  return { from, to, title, sub, points, ticks, monthly, inside, avg: mean(inside), prev: range !== 'all' && from > first, next: range !== 'all' && to < today };
}
// Runde Obergrenze der Y-Achse
export function top(x, k) {
  if (k === 'kcal') return Math.max(3500, Math.ceil(x / 500) * 500);
  const p = 10 ** Math.floor(Math.log10(Math.max(x, 1e-6)));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((m) => m >= x - 1e-9);
}
const GREEN = 'var(--c-good)', RED = 'var(--c-bad)', PLAIN = 'var(--accent)'; // Farben stehen in style.css
export const X0 = 40, X1 = 320, Y0 = 14, Y1 = 132;
export const xAt = (i, n) => n < 2 ? (X0 + X1) / 2 : X0 + 6 + i * (X1 - X0 - 12) / (n - 1);
// ref: Bezugslinie. bad: 'over' | 'under' | null (ohne Bewertung). max: Ende der Y-Achse
export function chart(k, points, ticks, { ref, bad, max, fmt, name }) {
  const n = points.length, y = (v) => Y1 - v / max * (Y1 - Y0), vals = points.map((p) => p.v ? p.v[k] : null);
  const color = (v) => bad === 'over' ? (v > ref ? RED : GREEN) : bad === 'under' ? (v < ref ? RED : GREEN) : PLAIN;
  const xy = (i) => `${xAt(i, n).toFixed(1)},${y(vals[i]).toFixed(1)}`, idx = vals.map((v, i) => v === null ? -1 : i).filter((i) => i >= 0);
  const runs = []; for (const i of idx) { const r = runs.at(-1); if (r && r.at(-1) === i - 1) r.push(i); else runs.push([i]); }
  const cut = ((y(ref) - Y0) / (Y1 - Y0)).toFixed(4), a = bad === 'over' ? RED : GREEN, b = bad === 'over' ? GREEN : RED;
  const paint = bad ? `url(#g-${k})` : PLAIN;
  const near = (v) => Math.abs(y(ref) - y(v)) < 13;
  return `<svg class="line" data-k="${k}" viewBox="0 0 328 156" tabindex="0" role="img" aria-label="${name}: ${idx.length} Werte. Mit den Pfeiltasten einzeln ablesen.">
  ${bad ? `<defs><linearGradient id="g-${k}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${Y0}" y2="${Y1}"><stop offset="${cut}" stop-color="${a}"/><stop offset="${cut}" stop-color="${b}"/></linearGradient></defs>` : ''}
  <g stroke="#2e2e2e"><line x1="${X0}" x2="${X1}" y1="${Y0}" y2="${Y0}"/><line x1="${X0}" x2="${X1}" y1="${Y1}" y2="${Y1}"/></g>
  <g font-size="11.5" fill="#8f8f8f" text-anchor="end">${near(max) ? '' : `<text x="${X0 - 6}" y="${Y0 + 4}">${fmt(max)}</text>`}${near(0) ? '' : `<text x="${X0 - 6}" y="${Y1 + 4}">0</text>`}<text x="${X0 - 6}" y="${(y(ref) + 4).toFixed(1)}" fill="#fff" font-weight="700">${fmt(ref)}</text></g>
  <g font-size="11.5" fill="#8f8f8f" text-anchor="middle">${ticks.map((i) => `<text x="${Math.min(points[i].tick.length > 3 ? 304 : 328, xAt(i, n)).toFixed(1)}" y="151">${points[i].tick}</text>`).join('')}</g>
  ${runs.filter((r) => r.length > 1).map((r) => `<polygon points="${xAt(r[0], n).toFixed(1)},${Y1} ${r.map(xy).join(' ')} ${xAt(r.at(-1), n).toFixed(1)},${Y1}" fill="${paint}" opacity=".13"/>`).join('')}
  <line x1="${X0}" x2="${X1}" y1="${y(ref).toFixed(1)}" y2="${y(ref).toFixed(1)}" stroke="#b3b3b3" stroke-dasharray="4 4"/>
  ${runs.slice(1).map((r, i) => `<polyline points="${xy(runs[i].at(-1))} ${xy(r[0])}" stroke="#6a6a6a" stroke-width="1.5" stroke-dasharray="2 4" fill="none"/>`).join('')}
  ${runs.filter((r) => r.length > 1).map((r) => `<polyline points="${r.map(xy).join(' ')}" fill="none" stroke="${paint}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
  ${idx.filter((i) => n <= 31 || runs.some((r) => r.length === 1 && r[0] === i)).map((i) => { const c = color(vals[i]), o = points[i].open; return `<circle cx="${xAt(i, n).toFixed(1)}" cy="${y(vals[i]).toFixed(1)}" r="${n <= 12 ? 4.5 : 3}" fill="${o ? '#181818' : c}" stroke="${o ? c : '#181818'}" stroke-width="${o ? 2 : 1.5}"/>`; }).join('')}
  <g class="cross" visibility="hidden"><line y1="${Y0}" y2="${Y1}" stroke="#fff" stroke-opacity=".6"/><circle r="6" stroke="#fff" stroke-width="2"/></g></svg>`;
}
export const place = (v, max) => Y1 - v / max * (Y1 - Y0);
export { GREEN, RED, PLAIN };
