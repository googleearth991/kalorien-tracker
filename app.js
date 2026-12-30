import { FOODS } from './foods.js';
import * as C from './core.js';
import * as T from './stats.js';
import * as Z from './animals.js';
import { matchScore } from './search.js';
import { loadZx, readFrame, readPhoto, voter, blurReader } from './scan.js';

const VERSION = '0.12.0';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const n0 = (x) => nf0.format(x), n1 = (x) => nf1.format(x);
const uid = () => crypto.randomUUID();
const svg = (d, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  scan: svg('<path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10.500 8v8M13.500 8v8M17 8v8"/>'),
  search: svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>', 2.2),
  left: svg('<path d="M15 5l-7 7 7 7"/>', 2.2), right: svg('<path d="M9 5l7 7-7 7"/>', 2.2), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  goal: svg('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>'), box: svg('<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>'),
  data: svg('<path d="M7 20V5M3.500 8.500L7 5l3.500 3.500M17 4v15M13.500 15.500L17 19l3.500-3.500"/>'), info: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>'),
  settings: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'),
  bars: svg('<path d="M4 6h12M4 12h16M4 18h8"/>', 2.4), net: svg('<path d="M12 3l9 6.500-3.400 10.500H6.400L3 9.500z"/><path d="M12 8l4.500 3-2 5-5.500-.5-1.500-4z"/>'), drop: svg('<path d="M12 3.500s6.500 6.600 6.500 11a6.500 6.500 0 0 1-13 0c0-4.400 6.500-11 6.500-11z"/>'), check: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 3),
  reload: svg('<path d="M20 11a8 8 0 1 0-2.300 5.700M20 4v7h-7"/>'),
  chip: svg('<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6M4.500 12c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3"/>'), legend: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>'), copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'), torch: svg('<path d="M8 3h8v4l-2 3v11h-4V10L8 7z"/>')
};
const chev = I.right.replace('<svg', '<svg class="chev"');

/* ---------- Speicher (IndexedDB, nur auf diesem Gerät) ---------- */
let idb;
const openDb = () => new Promise((ok, no) => {
  const r = indexedDB.open('kalorien-tracker', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('products', { keyPath: 'id' }); r.result.createObjectStore('entries', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error);
});
const readAll = (store) => new Promise((ok, no) => { const r = idb.transaction(store).objectStore(store).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const readMeta = (k) => new Promise((ok, no) => { const r = idb.transaction('meta').objectStore('meta').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
// Schreibt alles in einer Transaktion: entweder ganz oder gar nicht.
function write(fn) {
  return new Promise((ok, no) => {
    const t = idb.transaction(['products', 'entries', 'meta'], 'readwrite');
    t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error || new Error('Speichern abgebrochen'));
    fn(t.objectStore('products'), t.objectStore('entries'), t.objectStore('meta'));
  });
}
const S = { products: new Map(), entries: new Map(), goals: null, profile: null, portions: {}, settings: null, tab: 'log', page: null, date: dayKey(new Date()) };

function dayKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const dayDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const shift = (k, n) => { const d = dayDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
const today = () => dayKey(new Date());
function dayName(k) {
  if (k === today()) return 'Heute';
  if (k === shift(today(), -1)) return 'Gestern';
  return dayDate(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
}
const goals = () => { const g = S.goals || C.DEFAULT_GOALS; return { ...C.moreGoals(g.kcal), ...g }; };
const dayEntries = (k = S.date) => [...S.entries.values()].filter((e) => e.date === k).sort((a, b) => a.at - b.at);
const defMeal = () => { const h = new Date().getHours(); return h < 4 ? 'sn' : h < 11 ? 'fr' : h < 15 ? 'mi' : h >= 17 && h < 22 ? 'ab' : 'sn'; };
const baseMap = new Map(FOODS.map((f) => [f.id, f]));
const getProduct = (id) => S.products.get(id) || baseMap.get(id);

/* ---------- Ansichten ---------- */
function dayBar() {
  return `<div class="day"><button class="icon-btn" data-act="day" data-v="-1" aria-label="Vorheriger Tag">${I.left}</button>
  <button class="d" data-act="today" aria-label="${dayName(S.date)}, zu heute springen">${dayName(S.date)}</button>
  <button class="icon-btn" data-act="day" data-v="1" aria-label="Nächster Tag" ${S.date >= today() ? 'disabled' : ''}>${I.right}</button></div>`;
}
const pct = (v, g) => g > 0 ? v / g * 100 : 0;
const LBL = { pmin: 'Protein mindestens', kcal: 'Kalorien', p: 'Protein', f: 'Fett', c: 'Kohlenhydrate', s: 'Zucker', fb: 'Ballaststoffe', sf: 'Gesättigte Fette', sa: 'Salz' };
const LIMIT = ['s', 'sf', 'sa']; // hier ist das Ziel eine Obergrenze
const openMeals = new Set();     // nur im Speicher: nach jedem Neustart ist alles zugeklappt
// Ältere Einträge kennen Ballaststoffe & Co. noch nicht, dann gelten die Werte des Produkts.
const nOf = (e) => { const b = getProduct(e.pid)?.n || {}, n = { ...e.n }; for (const k of C.MORE) n[k] ??= b[k] ?? null; return n; };
const total = (es) => C.sum(es.map((e) => ({ ...e, n: nOf(e) })));
const fmt = (k, x) => k === 'sa' ? n1(x) : n0(x);
// Kalorienbalken: bis 90 % grün, bis zum Ziel orange, darüber rot
const bar = (v, g) => `<div class="track"><i class="${v > g ? 'over' : pct(v, g) >= 90 ? 'near' : ''}" style="width:${Math.min(100, pct(v, g))}%"></i></div>`;
// Einstellungen: S.settings enthält nur, was geändert wurde, alles andere hat hier seinen Standard.
const VALUES = ['kcal', ...C.BARS], COLORS = { orange: 'Orange', green: 'Grün', blue: 'Blau', violet: 'Violett', pink: 'Pink', teal: 'Türkis' };
function opt(v) {
  const [a, b] = v.split('.'), x = b ? S.settings?.[a]?.[b] : S.settings?.[a];
  if (typeof x === 'boolean') return x;
  if (v === 'bars.kcal') return S.settings?.hide?.kcal !== true; // bis 0.10.0 hieß das „Kalorien ausblenden“
  return v === 'dyn' || (a === 'web' && b !== 'kcal');
}
const shown = (group) => VALUES.filter((k) => opt(`${group}.${k}`));
const color = () => Object.hasOwn(COLORS, S.settings?.color ?? '') ? S.settings.color : 'orange';
function applyTheme() { document.documentElement.dataset.color = color(); document.documentElement.classList.toggle('plain', !opt('dyn')); }
async function saveSettings(next) {
  const old = S.settings; S.settings = next; applyTheme();
  try { await write((_, __, me) => me.put(next, 'settings')); return true; } catch (err) { S.settings = old; applyTheme(); fail(err); return false; }
}
function nutRow(k, v, g) {
  const b = C.nutBar(k, v, g), zone = b.min !== null, short = { under: `noch ${fmt(k, b.diff)} g bis Min.`, left: `noch ${fmt(k, b.diff)} g bis Max.`, in: b.max === null ? 'Minimum erreicht' : 'im Zielbereich', over: `${fmt(k, b.diff)} g über Max.` }[b.say];
  return `<div class="nut" role="img" aria-label="${LBL[k]} ${fmt(k, v)} g, ${short.replace('Min.', 'zum Minimum').replace('bis Max.', 'bis zum Maximum').replace('über Max.', 'über dem Maximum')}. ${[zone && `Minimum ${fmt(k, b.min)} g`, b.max !== null && `Maximum ${fmt(k, b.max)} g`].filter(Boolean).join(', ')}"><div class="row between"><span><b>${fmt(k, v)} g</b> ${LBL[k]}</span><span class="small sub">${short}</span></div>
  <div class="pbar"><div class="track">${zone ? `<u style="left:${b.from}%;width:${b.to - b.from}%"></u>` : ''}<i class="${b.color}" style="width:${b.at}%"></i></div>${zone ? `<s style="left:${b.from}%"></s>` : ''}${zone ? '' : `<s style="left:${b.to}%"></s>`}</div>
  <div class="plab">${zone ? `<span style="right:${100 - b.from}%">Min. ${fmt(k, b.min)}</span>` : ''}${zone ? '' : `<span style="left:${b.to}%">Max. ${fmt(k, b.max)}</span>`}</div></div>`;
}
function entryRow(e, act) {
  const x = C.scale(e.n, e.amount);
  return `<button class="item" data-act="${act}" data-v="${esc(e.id)}"><div class="grow"><b>${esc(e.name)}</b><span>${e.count ? n1(e.count) + ' ' + esc(C.plural(e.piece, e.count)) + ' · ' : ''}${n1(e.amount)} ${e.unit}${e.brand ? ' · ' + esc(e.brand) : ''}</span></div>
  <div class="r"><b>${n0(x.kcal)} kcal</b><span>${n1(x.p)} g Protein</span></div></button>`;
}
function viewLog() {
  const es = dayEntries(), t = total(es), g = goals(), rest = g.kcal - t.kcal;
  const list = opt('hide.bars') ? [] : shown('bars'), kc = list.includes('kcal'), bars = list.filter((k) => k !== 'kcal'), ax = shown('web'), wb = !opt('hide.web') && ax.length > 2;
  const head = kc ? `<div class="kcal"><div class="row between" style="align-items:flex-end"><div class="left"><b class="big">${n0(Math.abs(rest))}</b><span class="sub">${rest >= 0 ? 'kcal übrig' : 'kcal über dem Ziel'}</span></div>
  <div class="sub small" style="text-align:right">${n0(t.kcal)} gegessen<br>${n0(g.kcal)} Ziel</div></div><div style="margin-top:10px">${bar(t.kcal, g.kcal)}</div></div>` : '';
  return dayBar() + (kc || wb || bars.length ? `<section class="card sum" style="--used:${bars.length * 70 + (kc ? (bars.length ? 23 : 0) : -90)}px">${head}${bars.map((k) => nutRow(k, t[k] ?? 0, g)).join('')}${wb ? web(t, g, ax) : ''}</section>` : '') + `
  <div class="acts"><button class="btn primary" data-act="scan">${I.scan}Barcode scannen</button><button class="btn" data-act="search">${I.search}Suchen</button><button class="btn" data-act="new">${I.plus}Neues Produkt</button></div>
  ${S.goals ? '' : `<button class="banner" data-act="page" data-v="goals"><div class="grow"><b>Eigene Tagesziele festlegen</b><span>Bis dahin gelten WHO-Richtwerte (2.000 kcal).</span></div>${chev}</button>`}
  <div class="meals">${C.MEALS.map(([m, name]) => {
    const l = es.filter((e) => e.meal === m), on = openMeals.has(m) && l.length > 0, x = C.sum(l);
    return `<section class="meal ${on ? 'on' : ''}"><div class="mhead"><button class="mtog" data-act="fold" data-v="${m}" aria-expanded="${on}" ${l.length ? '' : 'disabled'}><span class="fold">${l.length ? I.right : ''}</span><span class="grow"><b>${name}</b><small>${l.length ? `${l.length} ${l.length === 1 ? 'Eintrag' : 'Einträge'} · ${n0(x.p)} g Protein` : 'Noch nichts eingetragen'}</small></span>${l.length ? `<b class="kc">${n0(x.kcal)} kcal</b>` : ''}</button><button class="icon-btn" data-act="search" data-meal="${m}" aria-label="Zu ${name} hinzufügen">${I.plus}</button></div>
    ${on ? `<div class="mlist">${l.map((e) => entryRow(e, 'entry')).join('')}</div>` : ''}</section>`; }).join('')}</div>`;
}
// Netzdiagramm der Erfassen-Seite: 3 bis 8 Werte in Prozent vom Tagesziel, das erste steht oben
function web(t, g, on) {
  const ax = ['kcal', 'p', 'c', 's', 'fb', 'sa', 'sf', 'f'].filter((k) => on.includes(k)), n = ax.length, cx = 180, cy = 136, R = 98;
  const at = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const poly = (f) => ax.map((k, i) => at(i, R * f(k)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const q = (k) => pct(t[k], g[k]), val = (k) => Math.min(1.06, q(k) / 100);
  let half = 180; // Breite Beschriftungen links und rechts brauchen je nach Auswahl mehr Platz
  const text = ax.map((k, i) => {
    const name = k === 'sf' ? 'Ges. Fette' : LBL[k], [x, y] = at(i, R + 13), a = i === 0 || Math.abs(x - cx) < 20 ? 'middle' : x > cx ? 'start' : 'end', dy = i === 0 ? -17 : y > cy + 50 ? 8 : -6;
    if (a !== 'middle') half = Math.max(half, Math.abs(x - cx) + name.length * 7);
    return `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${a}" fill="#b3b3b3" font-size="13" font-weight="600">${name}<tspan x="${x.toFixed(1)}" dy="18" fill="${LIMIT.includes(k) && q(k) > 100 ? 'var(--c-num)' : '#fff'}" font-size="17" font-weight="800">${n0(q(k))} %</tspan></text>`;
  }).join('');
  return `<div class="web"><svg viewBox="${(cx - half).toFixed(1)} -8 ${(half * 2).toFixed(1)} ${n % 2 ? 280 : 288}" role="img" aria-label="Anteil am Tagesziel: ${ax.map((k) => `${LBL[k]} ${n0(q(k))} Prozent`).join(', ')}">
  ${[1, .75, .5, .25].map((r) => `<polygon points="${poly(() => r)}" fill="${r === 1 ? '#242424' : 'none'}" stroke="${r === 1 ? '#6a6a6a' : '#3e3e3e'}"/>`).join('')}
  ${ax.map((_, i) => { const [x, y] = at(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3e3e3e"/>`; }).join('')}
  <polygon points="${poly(val)}" fill="var(--accent)" fill-opacity=".22" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>
  ${ax.map((k, i) => { const [x, y] = at(i, R * val(k)); return `<circle cx="${x}" cy="${y}" r="4" fill="var(--accent)"/>`; }).join('')}${text}</svg></div>`;
}
/* Statistik: Zeitraum wählen, darunter ein Liniendiagramm pro Nährwert */
const ST = { range: 'week', at: null }; let stat = null;
const unit = (k) => k === 'kcal' ? 'kcal' : 'g';
function viewStats() {
  const by = new Map(), g = goals(), who = C.whoRange(g.kcal);
  for (const e of S.entries.values()) by.has(e.date) ? by.get(e.date).push(e) : by.set(e.date, [e]);
  const p = T.period(new Map([...by].map(([k, es]) => [k, total(es)])), ST.range, ST.at || today(), today(), C.ALL);
  const nav = ST.range === 'all' ? `<div class="day"><span class="d">${p.title}<small>${p.sub}</small></span></div>` : `<div class="day"><button class="icon-btn" data-act="st-move" data-v="-1" aria-label="Zurück" ${p.prev ? '' : 'disabled'}>${I.left}</button><button class="d" data-act="st-now" aria-label="${p.title}, zum aktuellen Zeitraum springen">${p.title}${p.sub ? `<small>${p.sub}</small>` : ''}</button><button class="icon-btn" data-act="st-move" data-v="1" aria-label="Vor" ${p.next ? '' : 'disabled'}>${I.right}</button></div>`;
  const top = `<div class="pills" role="group" aria-label="Zeitraum">${T.RANGES.map(([k, l]) => `<button data-act="st-range" data-v="${k}" aria-pressed="${k === ST.range}">${l}</button>`).join('')}</div>${nav}`;
  stat = { p, c: {} };
  if (!p.inside.length) return top + '<p class="none" style="text-align:center;padding:40px 0">In diesem Zeitraum ist nichts eingetragen.</p>';
  const rng = (k) => ` · WHO ${n0(who[k][0])}–${n0(who[k][1])} g`;
  const DEF = [['kcal', 'over', g.kcal, 'Ziel'], ['p', 'under', g.pmin, 'Mindestens', ` · Ziel ${n0(g.p)} g`], ['c', 'over', g.c, 'Ziel', rng('c')], ['f', 'over', g.f, 'Ziel', rng('f')], ['s', 'over', g.s, 'Höchstens'], ['sa', 'over', g.sa, 'Höchstens'], ['sf', 'over', g.sf, 'Höchstens'], ['fb', 'under', g.fb, 'Mindestens']];
  const kg = p.inside.reduce((a, d) => a + by.get(d).reduce((x, e) => x + e.amount, 0), 0) / 1000, z = eaten(kg);
  return top + `<button class="teaser" data-act="zoo">${Z.icon(z.id)}<span><b>${z.num} ${z.name}</b> gegessen.</span>${chev}</button><div class="charts">${DEF.map(([k, bad, ref, word, more = '']) => {
    const max = T.top(Math.max(ref * 1.25, k === 'p' ? g.p * 1.1 : 0, ...p.points.map((x) => x.v ? x.v[k] : 0)), k);
    stat.c[k] = { max, bad, ref };
    return `<section class="card ch"><div class="row between"><h2>${LBL[k]}</h2><b class="cv" id="v-${k}"></b></div><div class="row between sub small"><span>${word} ${fmt(k, ref)} ${unit(k)}${more}</span><span id="l-${k}"></span></div>
    ${T.chart(k, p.points, p.ticks, { ref, bad, max, fmt: n1, name: LBL[k] })}</section>`; }).join('')}</div>${zoo(p, kg)}`;
}
const eaten = (kg) => { const id = Z.FOR[ST.range], k = Z.KINDS[id], n = kg / k.kg, num = n < 0.1 ? n.toLocaleString('de-DE', { maximumSignificantDigits: 2 }) : n1(n); return { id, k, num, name: num === '1' ? k.one : k.many }; };
// Gegessenes Gewicht in Tieren, darunter der Anteil an einem Bison. Bei Gesamt stehen nur Bisons.
function zoo(p, kg) {
  const { id, k, num } = eaten(kg), n = kg / k.kg, sig = (x) => x.toLocaleString('de-DE', { maximumSignificantDigits: 2 }), pct = (x) => x < 100 ? sig(x) : n0(x);
  const now = p.to >= today();
  const when = ST.range === 'all' ? 'insgesamt' : ST.range === 'week' ? (now ? 'diese Woche' : p.title.startsWith('Letzte') ? 'letzte Woche' : `in ${p.title}`) : ST.range === 'month' ? (now ? 'diesen Monat' : `im ${p.title}`) : now ? 'dieses Jahr' : `im Jahr ${p.title}`;
  return `<section class="card zoo" id="zoo"><h2>Du hast ${when} ${num} ${num === '1' ? k.one : k.many} gegessen.</h2><p class="small">${kg < 10 ? n1(kg) : n0(kg)} kg Essen und Trinken${id === 'bison' && n < 1 ? `, das sind ${sig(n * 100)} % von einem Bison.` : ''}</p>${id === 'bison' ? '' : `${Z.herd(id, n)}
  <h2>Das entspricht ${pct(kg / Z.KINDS.bison.kg * 100)} % von einem Bison.</h2>`}${Z.bisons(kg / Z.KINDS.bison.kg)}</section>`;
}
// Wert ablesen: i = Punkt, null = Durchschnitt
function readout(k, i) {
  const { p, c } = stat, x = i === null ? p.avg : p.points[i], g = $(`.line[data-k=${k}] .cross`), v = x.v[k], { max, bad, ref } = c[k];
  $('#v-' + k).textContent = `${fmt(k, v)} ${unit(k)}`;
  $('#l-' + k).textContent = i === null ? 'Ø pro Tag' : p.monthly ? 'Ø ' + x.label : x.label;
  g.setAttribute('visibility', i === null ? 'hidden' : 'visible'); g.parentNode.dataset.i = i ?? '';
  if (i === null) return;
  const X = T.xAt(i, p.points.length), [l, o] = g.children;
  l.setAttribute('x1', X); l.setAttribute('x2', X); o.setAttribute('cx', X); o.setAttribute('cy', T.place(v, max));
  o.setAttribute('fill', !bad ? T.PLAIN : (bad === 'over' ? v > ref : v < ref) ? T.RED : T.GREEN);
}
const readAllCharts = (not) => Object.keys(stat?.c || {}).forEach((k) => k !== not && $('#v-' + k) && readout(k, null));
function point(e) {
  const el = e.target.closest?.('.line'); if (!el) { if (e.type === 'pointerdown' && S.tab === 'stats') readAllCharts(); return; }
  if (e.type === 'pointermove' && e.pointerType === 'mouse' ? false : e.type === 'pointermove' && !e.buttons) return;
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 328, ps = stat.p.points; let best = null, d = 1e9;
  ps.forEach((q, i) => { const z = Math.abs(T.xAt(i, ps.length) - x); if (q.v && z < d) { d = z; best = i; } });
  if (e.type === 'pointerdown') readAllCharts(el.dataset.k);
  if (best !== null) readout(el.dataset.k, best);
}
const hubRow = (page, ico, t, s) => `<button class="item" data-act="page" data-v="${page}"><div class="ico">${ico}</div><div class="grow"><b>${t}</b><span>${s}</span></div>${chev}</button>`;
const hubHead = (t) => `<div class="hub-head"><button class="icon-btn" data-act="back" aria-label="Zurück">${I.left}</button><h1 class="h1">${t}</h1></div>`;
const names = (group) => { const l = shown(group); return l.length > 2 ? `${l.length} von ${VALUES.length} Werten` : l.map((k) => LBL[k]).join(', ') || 'Nichts ausgewählt'; };
const sw = (v, name, sub, multi) => `<button class="item" role="switch" aria-checked="${opt(v)}" data-act="set-view" data-v="${v}"><div class="grow ${multi ? 'multi' : ''}"><b>${name}</b><span>${sub}</span></div><span class="switch" aria-hidden="true"></span></button>`;
function viewHub() {
  if (S.page === 'goals') return hubHead('Tagesziele') + goalsPage();
  if (S.page === 'products') return hubHead('Meine Produkte') + `<input class="inp" id="pq" type="search" placeholder="Produkte durchsuchen" aria-label="Produkte durchsuchen"><button class="btn full" style="margin-top:10px" data-act="new" data-v="hub">${I.plus}Neues Produkt</button><div id="plist">${productList('')}</div>`;
  if (S.page === 'data') return hubHead('Import und Export') + `<div class="stack">
    <section class="card"><h3>Produkt-Datenbank</h3><p>${n0(S.products.size)} gespeicherte Produkte. Zum Teilen mit anderen, ohne dein Tagebuch. Beim Import werden bekannte Produkte übersprungen und neue ergänzt.</p><div class="two"><button class="btn" data-act="export" data-v="products">Exportieren</button><button class="btn" data-act="import">Importieren</button></div></section>
    <section class="card"><h3>Meine Daten</h3><p>${n0(S.entries.size)} Tagebuch-Einträge, dazu Ziele und Produkte. Als Sicherung oder für ein neues Handy. Vorhandenes wird beim Import nie überschrieben.</p><div class="two"><button class="btn" data-act="export" data-v="all">Exportieren</button><button class="btn" data-act="import">Importieren</button></div></section>
    <p class="note">Alles liegt nur auf diesem Gerät. Löschst du die Browserdaten oder verlierst das Handy, ist es ohne Export weg.</p></div>`;
  if (S.page === 'settings') return hubHead('Einstellungen') + `<div class="list">
    ${hubRow('set-bars', I.bars, 'Balkendiagramm', opt('hide.bars') ? 'Ausgeblendet' : names('bars'))}
    ${hubRow('set-web', I.net, 'Netzdiagramm', opt('hide.web') ? 'Ausgeblendet' : names('web'))}
    ${hubRow('set-color', I.drop, 'Farben', `${COLORS[color()]}, dynamische Farben ${opt('dyn') ? 'an' : 'aus'}`)}</div>`;
  if (S.page === 'set-bars') {
    const g = goals(), sub = (k) => { if (k === 'kcal') return `Ziel ${n0(g.kcal)} kcal`; const [lo, hi] = C.barRange(k, g); return hi === null ? `Mindestens ${fmt(k, lo)} g` : lo === null ? `Höchstens ${fmt(k, hi)} g` : `Zielbereich ${fmt(k, lo)} bis ${fmt(k, hi)} g`; };
    return hubHead('Balkendiagramm') + `<p class="sub small" style="margin-bottom:10px">Diese Werte stehen beim Erfassen als Balken untereinander.</p><div class="list">${VALUES.map((k) => sw('bars.' + k, LBL[k], sub(k))).join('')}</div>
    <div class="list" style="margin-top:14px">${sw('hide.bars', 'Balkendiagramm ausblenden', 'Blendet alle Balken aus')}</div><p class="foot">Die Werte richten sich nach deinen Tageszielen.</p>`;
  }
  if (S.page === 'set-web') return hubHead('Netzdiagramm') + `<p class="sub small" style="margin-bottom:10px">Diese Werte bilden die Ecken des Netzes. Es braucht mindestens drei.</p><div class="list">${VALUES.map((k) => sw('web.' + k, LBL[k], `100 % sind ${fmt(k, goals()[k])} ${unit(k)}`)).join('')}</div>
    <div class="list" style="margin-top:14px">${sw('hide.web', 'Netzdiagramm ausblenden', 'Blendet das ganze Netz aus')}</div>`;
  if (S.page === 'set-color') return hubHead('Farben') + `<div class="list">${sw('dyn', 'Dynamische Farben', 'Grün, Gelb und Rot zeigen dir, wie du zum Ziel stehst. Aus: alles in der App-Farbe.', true)}
    <button class="item" data-act="color-open"><div class="grow"><b>App-Farbe</b><span>${COLORS[color()]}</span></div><span class="swatch" data-color="${color()}" aria-hidden="true"></span>${chev}</button></div>
    <p class="foot">Das Symbol auf deinem Startbildschirm bleibt orange.</p>`;
  if (S.page === 'legend') return hubHead('Legende') + legend();
  if (S.page === 'nerds') return hubHead('Statistiken für Nerds') + nerds();
  if (S.page?.startsWith('db-')) { const d = DBS()[S.page.slice(3)]; return hubHead(d.name) + `<p class="sub small" style="margin-bottom:10px">${d.info} Tippe einen Eintrag an, um die Rohdaten zu sehen.</p>${d.rows.length > 10 ? '<input class="inp" id="dq" type="search" placeholder="Durchsuchen" aria-label="Datenbank durchsuchen">' : ''}<div id="dlist">${dbList('')}</div>`; }
  if (S.page === 'about') return hubHead('Über die App') + `<div class="stack"><section class="card"><h3>Version ${VERSION}</h3><p>Prototyp. Keine Anmeldung, keine Cloud, kein Tracking.</p></section>
    <section class="card"><h3>Woher die Werte kommen</h3><p>Gescannte Produkte: Open Food Facts (openfoodfacts.org), Lizenz ODbL. Die Angaben stammen von Freiwilligen und können Fehler enthalten. Beim Nachschlagen wird nur der Barcode übertragen.</p><p style="margin-top:8px">Grundliste: gerundete Durchschnittswerte.</p></section>
    <section class="card"><h3>Wie Tagesziele berechnet werden</h3><p>Grundumsatz nach Mifflin-St. Jeor mal Aktivität: von 1,2 ohne Sport bis 1,9 bei mehr als 7 Aktivitäten pro Woche, gleichmäßig verteilt. Gemeint ist ein Alltag, in dem du überwiegend sitzt. Abnehmen −400 kcal, Muskelaufbau +300 kcal. Protein 1,8 g (Muskelaufbau 2 g) und Fett bis 0,9 g pro kg Körpergewicht, der Rest sind Kohlenhydrate.</p><p style="margin-top:8px">Defi-Phase: −400 kcal, 2 g Protein und mindestens 1,6 g pro kg Körpergewicht, damit beim Fettabbau möglichst viel Muskelmasse bleibt. Bei starkem Übergewicht zählt das Gewicht nur bis BMI 30. Voraussetzung ist Krafttraining. Grundlage: Pasiakos 2013, Hector und Phillips 2018, Murphy und Koehler 2021, Refalo 2025.</p><p style="margin-top:8px">Grenzen nach WHO (Healthy diet, Januar 2026): Fett 15–30 % der Energie, gesättigte Fette und zugesetzter Zucker je höchstens 10 %, Salz unter 5 g, Ballaststoffe ab 25 g, Protein ab 10 %. Beim Protein liegt der Vorschlag bewusst höher, passend für Sport. Das ist eine Schätzung, kein medizinischer Rat.</p></section></div>`;
  return `<h1 class="h1" style="margin:4px 0 14px">Zentrale</h1><div class="list">
  ${hubRow('goals', I.goal, 'Tagesziele', S.goals ? `${n0(S.goals.kcal)} kcal · ${n0(S.goals.p)} g Protein` : 'Noch nicht festgelegt')}
  ${hubRow('settings', I.settings, 'Einstellungen', 'Diagramme und Farben')}
  ${hubRow('products', I.box, 'Meine Produkte', `${n0(S.products.size)} gespeichert`)}
  ${hubRow('data', I.data, 'Import und Export', 'Datenbank teilen, Daten sichern')}
  ${hubRow('legend', I.legend, 'Legende', 'Farben und Zeichen erklärt')}
  ${hubRow('nerds', I.chip, 'Statistiken für Nerds', 'Speicherplatz und Datenbanken')}
  ${hubRow('about', I.info, 'Über die App', 'Version ' + VERSION)}
  <button class="item" data-act="reload"><div class="ico">${I.reload}</div><div class="grow"><b>Neue Version laden</b><span>Holt sofort die neueste Version</span></div></button></div>
  <p class="foot">Hinweis: Daten werden lokal auf dem Handy gespeichert, nicht in der Cloud.</p>`;
}
/* Statistiken für Nerds: Datenbanken und Speicherplatz */
const DBS = () => ({
  products: { name: 'Meine Produkte', info: 'Gescannte und selbst angelegte Produkte.', rows: [...S.products.values()].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((p) => [p.name, [p.brand, p.ean].filter(Boolean).join(' · '), p]) },
  entries: { name: 'Tagebuch', info: 'Alles, was du eingetragen hast, Neuestes zuerst.', rows: [...S.entries.values()].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at).map((e) => [e.name, `${dayDate(e.date).toLocaleDateString('de-DE')} · ${n1(e.amount)} ${e.unit}`, e]) },
  meta: { name: 'Einstellungen', info: 'Ziele, Körperdaten, Anzeige und eigene Stückgewichte.', rows: [['Tagesziele', 'goals', S.goals], ['Körperdaten', 'profile', S.profile], ['Anzeige', 'settings', S.settings], ['Stückgewichte', 'portions', Object.keys(S.portions).length ? S.portions : null]].filter((r) => r[2]) },
  base: { name: 'Grundliste', info: 'Fest eingebaute Lebensmittel mit Durchschnittswerten.', rows: FOODS.map((p) => [p.name, `${n0(p.n.kcal)} kcal pro 100 ${p.unit}`, p]) }
});
let dbRows = [];
function dbList(q) {
  const l = DBS()[S.page.slice(3)].rows, t = C.norm(q), hit = t ? l.filter((r) => C.norm(r[0] + ' ' + r[1]).includes(t)) : l; dbRows = hit.slice(0, 100);
  return hit.length ? `<p class="muted small" style="margin:10px 2px 0">${n0(hit.length)} ${hit.length === 1 ? 'Eintrag' : 'Einträge'}${hit.length > 100 ? ', die ersten 100 werden gezeigt' : ''}</p><div class="list">${dbRows.map((r, i) => `<button class="item" data-act="raw" data-v="${i}"><div class="grow"><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>${chev}</button>`).join('')}</div>` : `<p class="none" style="margin-top:14px">${l.length ? 'Kein Treffer' : 'Diese Datenbank ist noch leer.'}</p>`;
}
const size = (b) => b < 1024 ? `${n0(b)} B` : b < 1048576 ? `${n0(b / 1024)} KB` : `${n1(b / 1048576)} MB`;
const cell = (t, id, s = '') => `<div class="item" style="cursor:default"><div class="grow"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div><div class="r"><b id="${id}">…</b></div></div>`;
function nerds() {
  const d = DBS(), row = (k) => `<button class="item" data-act="page" data-v="db-${k}"><div class="grow"><b>${d[k].name}</b><span>${n0(d[k].rows.length)} ${d[k].rows.length === 1 ? 'Eintrag' : 'Einträge'}</span></div>${chev}</button>`;
  measure();
  return `<h2 class="h-sec" style="margin-top:0">Speicherplatz</h2><div class="list">${cell('App-Dateien', 'n-app', 'Damit sie offline startet')}${cell('Deine Daten', 'n-data', 'Ungefähr')}${cell('App Gesamt', 'n-sum', 'App-Dateien und deine Daten')}${cell('Vor Aufräumen geschützt', 'n-safe', 'Sonst löscht der Browser bei Platznot')}</div>
  <h2 class="h-sec">5 Datenbanken</h2><p class="sub small" style="margin-top:4px">4 auf dem Handy, 1 online</p>
  <div class="list">${['products', 'entries', 'meta', 'base'].map(row).join('')}</div>
  <div class="list"><a class="item" href="https://de.openfoodfacts.org/" target="_blank" rel="noopener noreferrer"><div class="grow"><b>Open Food Facts</b><span>Online, für gescannte Barcodes</span></div><span class="sub small">Öffnen ↗</span></a></div>`;
}
async function measure() {
  const put = (id, t) => { const e = $('#' + id); if (e) e.textContent = t; };
  // Nur eigene Caches: Alle Apps dieser Adresse teilen sich den Speicher
  let app = 0; try { for (const c of (await caches.keys()).filter((x) => x.startsWith('kalorien-'))) { const o = await caches.open(c); for (const r of await o.keys()) app += (await (await o.match(r)).blob()).size; } } catch (e) { console.warn('Caches', e); app = null; }
  const data = new Blob([JSON.stringify([[...S.products.values()], [...S.entries.values()], S.goals, S.profile, S.portions, S.settings])]).size, safe = await navigator.storage?.persisted?.().catch(() => null);
  put('n-app', app === null ? 'unbekannt' : size(app)); put('n-data', size(data)); put('n-sum', app === null ? 'unbekannt' : size(app + data));
  put('n-safe', safe === null || safe === undefined ? 'unbekannt' : safe ? 'Ja' : 'Nein');
}
const legend = () => {
  const li = (sym, t, d) => `<li><span class="sym">${sym}</span><div><b>${t}</b><p>${d}</p></div></li>`, num = (c, t) => `<b style="color:${c}">${t}</b>`;
  const line = (c, dash = '') => `<svg viewBox="0 0 36 12"><path d="M2 6h32" stroke="${c}" stroke-width="3" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/></svg>`, dot = (a, b) => `<svg viewBox="0 0 36 12"><circle cx="18" cy="6" r="4.5" fill="${a}" stroke="${b}" stroke-width="2"/></svg>`;
  return `<div class="stack fixed">${opt('dyn') ? '' : '<section class="card"><h3>Dynamische Farben sind aus</h3><p>Gerade ist alles in deiner App-Farbe. Grün, Gelb und Rot siehst du erst wieder, wenn du sie unter Einstellungen, Farben einschaltest.</p></section>'}<section class="card"><h3>Kalorienbalken</h3><ul class="leg">
  ${li(line(T.GREEN), 'Grün', 'Unter 90 % deines Kalorienziels.')}${li(line('#ff7a1a'), 'Orange', '90 bis 100 %, du bist fast am Ziel.')}${li(line(T.RED), 'Rot', 'Über deinem Kalorienziel.')}</ul></section>
  <section class="card"><h3>Protein-Leiste</h3><ul class="leg">
  ${li(line(T.RED), 'Rot', 'Unter 70 % des Minimums.')}${li(line('#f5c451'), 'Gelb', 'Ab 70 % des Minimums, oder über dem Maximum.')}${li(line(T.GREEN), 'Grün', 'Im Zielbereich.')}
  ${li(line('#b3b3b3', '4 6'), 'Gestrichelter Strich', 'Dein Minimum, also „Protein mindestens“ aus den Tageszielen. Beim Maximum, deinem Protein-Ziel, ist der Balken voll.')}</ul></section>
  <section class="card"><h3>Leisten für Kohlenhydrate, Fett, Zucker, gesättigte Fette und Salz</h3><ul class="leg">
  ${li(line(T.GREEN), 'Grün', 'Unter 90 % des Maximums.')}${li(line('#f5c451'), 'Gelb', '90 bis 100 % des Maximums.')}${li(line(T.RED), 'Rot', 'Über dem Maximum.')}
  ${li(line('#b3b3b3', '4 6'), 'Gestrichelter Strich', 'Das Maximum, also dein Tagesziel.')}</ul>
  </section>
  <section class="card"><h3>Ballaststoff-Leiste</h3><ul class="leg">
  ${li(line(T.RED), 'Rot', 'Unter 70 % des Minimums.')}${li(line('#f5c451'), 'Gelb', 'Ab 70 % des Minimums.')}${li(line(T.GREEN), 'Grün', 'Minimum erreicht. Mehr ist hier gut, ein Maximum gibt es nicht.')}</ul>
  <p style="margin-top:12px">Alle Leisten kannst du unter Einstellungen, Balkendiagramm ein- und ausschalten.</p></section>
  <section class="card"><h3>Netzdiagramm</h3><ul class="leg">
  ${li(num('#fff', '80 %'), 'Weiße Zahl', 'So viel vom Tagesziel hast du erreicht. Der äußere Ring sind 100 %.')}
  ${li(num('#f5c451', '120 %'), 'Gelbe Zahl', 'Du liegst über der Obergrenze. Das gibt es bei Zucker, Salz und gesättigten Fetten.')}</ul></section>
  <section class="card"><h3>Statistik</h3><ul class="leg">
  ${li(line(T.GREEN), 'Grüne Linie', 'Im Zielbereich: höchstens dein Ziel oder deine Obergrenze. Bei Protein und Ballaststoffen mindestens dein Mindestwert.')}
  ${li(line(T.RED), 'Rote Linie', 'Außerhalb: über dem Ziel oder der Obergrenze. Bei Protein und Ballaststoffen unter dem Mindestwert.')}
  ${li(line('#b3b3b3', '4 6'), 'Gestrichelte Linie quer', 'Dein Ziel oder deine Grenze, einstellbar unter Tagesziele.')}
  ${li(line('#6a6a6a', '1 6'), 'Gepunktete Verbindung', 'Dazwischen liegen Tage ohne Einträge. Sie zählen nicht in den Durchschnitt.')}
  ${li(dot('#181818', T.GREEN), 'Hohler Punkt', 'Heute, der Tag läuft noch. Er zählt erst ab morgen in den Durchschnitt.')}</ul>
  <p style="margin-top:12px">Bei Jahr und langen Zeiträumen steht jeder Punkt für den Tagesdurchschnitt eines Monats. Tippe in ein Diagramm, um einzelne Werte abzulesen. Für alle Zeiträume gelten deine aktuellen Ziele.</p></section>
  <section class="card"><h3>Tiere</h3><p>Verglichen wird das Gewicht von allem, was du eingetragen hast, auch Getränke (1 ml zählt als 1 g). Von diesen ungefähren Gewichten geht die App aus:</p><ul class="leg beasts">
  ${li(Z.icon('hare'), 'Feldhase, etwa 4 kg', 'Vergleich für die Woche.')}
  ${li(Z.icon('beaver'), 'Biber, etwa 20 kg', 'Vergleich für den Monat.')}
  ${li(Z.icon('bear'), 'Braunbär, etwa 200 kg', 'Vergleich für das Jahr.')}
  ${li(Z.icon('bison'), 'Amerikanisches Bison, etwa 1 Tonne', 'Große Referenz in jedem Zeitraum, bei Gesamt das einzige Tier.')}
  </ul><p style="margin-top:14px">Sehr kleine Anteile sind etwas breiter gezeichnet, damit du sie siehst. Es gilt die Zahl darüber.</p></section>
  <section class="card"><h3>Fehlende Angaben</h3><p>Bei manchen Produkten fehlen einzelne Werte, oft Ballaststoffe oder Salz. Sie zählen dann nicht mit, deine echte Summe ist also eher höher. Ergänzen kannst du sie unter „Meine Produkte“.</p></section>
  <section class="card"><h3>Zucker</h3><p>Die WHO-Grenze meint zugesetzten Zucker, Honig und Säfte. Die App kennt nur den Gesamtzucker, also auch den aus Obst und Milch. Viel Obst kann die Zahl deshalb gelb machen.</p></section></div>`;
};
const opts = (list, v) => list.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('');
function goalsPage() {
  const p = S.profile || {}, g = goals();
  return `<div class="stack"><form class="card" id="calc"><h3>Berechnen</h3><div class="grid2" style="margin-top:12px">
  <label class="field">Geschlecht<select class="inp" name="sex">${opts([['m', 'Männlich'], ['w', 'Weiblich']], p.sex)}</select></label>
  <label class="field">Alter<input class="inp" name="age" inputmode="numeric" value="${esc(p.age)}" placeholder="Jahre"></label>
  <label class="field">Größe in cm<input class="inp" name="height" inputmode="decimal" value="${esc(p.height)}" placeholder="cm"></label>
  <label class="field">Gewicht in kg<input class="inp" name="weight" inputmode="decimal" value="${esc(p.weight)}" placeholder="kg"></label>
  <div class="field span2 slide"><div class="slide-top"><label for="times">Aktivitäten pro Woche</label><output id="timesOut" for="times">${C.timesText(C.times(p.act))}</output></div>
  <input type="range" id="times" name="times" min="0" max="8" step="1" value="${C.times(p.act)}" aria-valuetext="${C.timesText(C.times(p.act))}" style="--at:${C.times(p.act) / 8}">
  <div class="ticks" aria-hidden="true">${C.ACT.map((_, i) => `<span>${i > 7 ? '7+' : i}</span>`).join('')}</div></div>
  <label class="field span2">Ziel<select class="inp" name="aim">${opts(C.AIMS, p.aim ?? 'keep')}</select></label></div>
  <button class="btn full" style="margin-top:14px">Vorschlag berechnen</button><p class="small" id="tdee" style="margin-top:10px" role="status"></p></form>
  <form class="card" id="goals"><h3>Deine Ziele pro Tag</h3><div class="grid2" style="margin-top:12px">${C.GOALS.map((k) => `<label class="field ${k === 'kcal' ? 'span2' : ''}">${LBL[k]} in ${unit(k)}${LIMIT.includes(k) ? ' (max.)' : ''}<input class="inp" name="${k}" inputmode="decimal" value="${comma(g[k])}"></label>`).join('')}</div>
  <p class="small" style="margin-top:10px">Unter „Protein mindestens“ wird die Linie in der Statistik rot. Zucker, Salz, gesättigte Fette und Ballaststoffe folgen den WHO-Empfehlungen.</p><button class="btn primary full" style="margin-top:14px">Ziele speichern</button></form></div>`;
}
function productList(q) {
  const l = rank([...S.products.values()], q).slice(0, 100);
  return l.length ? `<div class="list">${l.map((p) => prodRow(p, 'edit')).join('')}</div>` : `<p class="none" style="margin-top:14px">${S.products.size ? 'Kein Treffer' : 'Noch keine Produkte. Gescannte und selbst angelegte Produkte erscheinen hier.'}</p>`;
}
const prodRow = (p, act) => `<button class="item" data-act="${act}" data-v="${esc(p.id)}"><div class="grow"><b>${esc(p.name)}</b><span>${p.brand ? esc(p.brand) + ' · ' : ''}${n1(p.n.p)} g Protein</span></div><div class="r"><b>${n0(p.n.kcal)} kcal</b><span>pro 100 ${p.unit}</span></div></button>`;
function rank(list, q) {
  if (!C.norm(q)) return list.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return list.map((p) => [p, matchScore(p, q)]).filter((x) => x[1] !== null).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
}
function render(top) {
  $('#view').innerHTML = S.tab === 'log' ? viewLog() : S.tab === 'stats' ? viewStats() : viewHub();
  document.querySelectorAll('.tab').forEach((b) => b.dataset.v === S.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (S.tab === 'stats') readAllCharts();
  if (top) scrollTo(0, 0);
}

/* ---------- Sheet, Zurück-Taste, Toast ---------- */
let cleanup = null, lastFocus = null;
const sheetOpen = () => !$('#sheet').hidden;
function sheet(html, { tall, onclose } = {}) {
  cleanup?.(); cleanup = onclose || null;
  const p = $('#panel'); p.className = 'sheet-panel' + (tall ? ' tall' : ''); p.innerHTML = html;
  if (!sheetOpen()) { lastFocus = document.activeElement; $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; history.pushState({ sheet: 1 }, ''); }
  p.scrollTop = 0; p.focus({ preventScroll: true });
}
function hideSheet() { cleanup?.(); cleanup = null; $('#sheet').hidden = true; $('#panel').innerHTML = ''; document.body.style.overflow = ''; if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true }); }
const closeSheet = () => { if (sheetOpen()) history.back(); };
addEventListener('popstate', () => { if (sheetOpen()) return hideSheet(); if (S.page) { S.page = S.page.startsWith('db-') ? 'nerds' : S.page.startsWith('set-') ? 'settings' : null; render(true); } });
const head = (t, s = '') => `<div class="sh"><div class="grow"><h2>${esc(t)}</h2>${s ? `<p class="sub small">${s}</p>` : ''}</div><button class="icon-btn" data-act="close" aria-label="Schließen">${I.x}</button></div>`;
let tt;
function toast(msg, label, fn) {
  $('#toastTxt').textContent = msg; const b = $('#toastBtn'); b.hidden = !label; b.textContent = label || ''; b.onclick = () => { $('#toast').hidden = true; fn(); };
  $('#toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => { $('#toast').hidden = true; }, label ? 6000 : 3500);
}
const fail = (e) => { console.error(e); toast('Speichern hat nicht geklappt: ' + (e?.name === 'QuotaExceededError' ? 'Speicher voll' : e?.message || 'unbekannter Fehler')); };

/* ---------- Erfassen ---------- */
let ctx = { meal: null };   // für welche Mahlzeit gerade gesucht oder gescannt wird
function openSearch() {
  sheet(head('Lebensmittel suchen') + `<input class="inp" id="q" type="search" placeholder="z. B. Käse, Banane, cheese" aria-label="Lebensmittel suchen" autocomplete="off" enterkeyhint="search">
  <div class="scroll" id="hits"></div><div class="two" style="margin-top:12px"><button class="btn" data-act="scan" data-keep="1">${I.scan}Scannen</button><button class="btn" data-act="new" data-keep="1">${I.plus}Neu</button></div>`, { tall: true });
  hits(''); $('#q').focus();
}
function hits(q) {
  let l, cap = '';
  if (!C.norm(q)) {
    const seen = new Set(); l = [];
    for (const e of [...S.entries.values()].sort((a, b) => b.at - a.at)) { if (seen.has(e.pid)) continue; seen.add(e.pid); const p = getProduct(e.pid); if (p) l.push(p); if (l.length >= 25) break; }
    cap = l.length ? 'Zuletzt gegessen' : 'Tippe einen Namen ein. Häufiges erscheint später hier.';
  } else l = rank([...S.products.values(), ...FOODS], q).slice(0, 60);
  $('#hits').innerHTML = (cap ? `<p class="sub small">${cap}</p>` : '') + (l.length ? `<div class="list">${l.map((p) => prodRow(p, 'pick')).join('')}</div>` : cap ? '' : '<p class="none">Kein Treffer. Scanne den Barcode oder lege ein neues Produkt an.</p>');
}
let cur = null; // geöffnete Menge: { product, entry, meal, w: Gewicht pro Stück, label, byCount }
const comma = (x) => x === null || x === undefined ? '' : String(Math.round(x * 100) / 100).replace('.', ',');
const pieceLabel = (p) => (p.portionName || '1 Stück').replace(/^1\s+/, '');
const step = (n, act, less, more, input) => `<div class="amount"><button data-act="${act}" data-v="-${n}" aria-label="${less}">−</button>${input}<button data-act="${act}" data-v="${n}" aria-label="${more}">+</button></div>`;
function openAmount(product, entry) {
  const last = [...S.entries.values()].filter((e) => e.pid === product.id).sort((a, b) => b.at - a.at)[0];
  const w = S.portions[product.id] || product.portion || null, label = pieceLabel(product);
  const amount = entry ? entry.amount : last ? last.amount : w || 100;
  cur = { product, entry, meal: entry ? entry.meal : ctx.meal || defMeal(), w, label, byCount: entry ? !!entry.count : !!w };
  sheet(head(product.name, `${product.brand ? esc(product.brand) + ' · ' : ''}${n0(product.n.kcal)} kcal pro 100 ${product.unit}${entry ? '' : ' · ' + dayName(S.date)}`) + `
  <div class="steppers">${step(10, 'step', '10 weniger', '10 mehr', `<label><input id="amt" inputmode="decimal" value="${comma(amount)}" aria-label="Menge in ${product.unit}"><span>${product.unit}</span></label>`)}
  ${step(1, 'count', 'Eins weniger', 'Eins mehr', `<label><input id="cnt" inputmode="decimal" placeholder="–" aria-label="Anzahl ${esc(label)}"><span id="cntL">${esc(label)}</span></label>`)}
  <label class="piece">1 × ${esc(label)} wiegt <input class="inp" id="pw" inputmode="decimal" value="${comma(w)}" placeholder="?"> ${product.unit}</label></div>
  <div class="card" style="background:var(--bg2)"><div class="five" id="five"></div></div>
  ${product.n.s === null ? '<p class="note">Zucker ist bei diesem Produkt nicht bekannt und fehlt in der Summe.</p>' : ''}
  <div class="chips" role="group" aria-label="Mahlzeit">${C.MEALS.map(([k, l]) => `<button class="chip" data-act="meal" data-v="${k}" aria-pressed="${k === cur.meal}">${l}</button>`).join('')}</div>
  <button class="btn primary full" data-act="save-entry" id="saveE">${entry ? 'Änderung speichern' : 'Hinzufügen'}</button>
  ${entry ? '<button class="btn ghost danger full" data-act="del-entry">Eintrag löschen</button>' : S.products.has(product.id) ? `<button class="btn ghost full" data-act="edit" data-v="${esc(product.id)}">Nährwerte korrigieren</button>` : ''}`);
  fromAmount();
}
const val = (id, max = 10000) => { const v = C.num($(id).value); return v > 0 && v <= max ? v : null; };
const amt = () => val('#amt');
const lbl = () => { $('#cntL').textContent = C.plural(cur.label, val('#cnt') || 1); };
function fromAmount() { const a = amt(); $('#cnt').value = a && cur.w ? comma(a / cur.w) : ''; lbl(); five(); }
function fromCount() { const c = val('#cnt', 1000); if (cur.w) $('#amt').value = c ? comma(c * cur.w) : ''; lbl(); five(); }
function fromWeight() { cur.w = val('#pw', 5000); if (cur.w && !$('#cnt').value) { $('#cnt').value = '1'; cur.byCount = true; } if (cur.byCount) fromCount(); else fromAmount(); }
function needWeight() { if (cur.w) return false; toast(`Trage zuerst ein, wie viel 1 × ${cur.label} wiegt`); $('#pw').focus(); return true; }
function five() {
  const a = amt(), x = C.scale(cur.product.n, a || 0);
  $('#five').innerHTML = [['kcal', 'kcal'], ['p', 'Protein'], ['f', 'Fett'], ['c', 'Kohlenh.'], ['s', 'Zucker']].map(([k, l]) => `<div><b>${k === 's' && cur.product.n.s === null ? '–' : k === 'kcal' ? n0(x[k]) : n1(x[k])}</b><span>${l}</span></div>`).join('');
  $('#saveE').disabled = !a;
}
async function saveEntry() {
  const a = amt(); if (!a) return;
  const { product: p, entry, meal, w, label } = cur;
  const count = w && cur.byCount ? Math.round(a / w * 100) / 100 : null;
  const e = { ...(entry || { id: uid(), date: S.date, pid: p.id, name: p.name, brand: p.brand, unit: p.unit, n: { ...p.n }, at: Date.now() }), amount: a, meal, count, piece: count ? label : '' };
  const own = S.products.get(p.id), known = own || baseMap.get(p.id), isBase = baseMap.has(p.id);
  // Gescanntes Produkt merken, geändertes Stückgewicht ebenfalls
  const prod = !isBase && (own || !entry) && (!own || own.portion !== w) ? { ...(own || p), portion: w, portionName: w ? (known || p).portionName || '1 Stück' : '' } : null;
  const portions = isBase && w && w !== (S.portions[p.id] || known.portion) ? { ...S.portions, [p.id]: w } : null;
  $('#saveE').disabled = true;
  try { await write((ps, es, me) => { es.put(e); if (prod) ps.put(prod); if (portions) me.put(portions, 'portions'); }); } catch (err) { $('#saveE').disabled = false; return fail(err); }
  S.entries.set(e.id, e); if (prod) S.products.set(prod.id, prod); if (portions) S.portions = portions;
  navigator.storage?.persist?.().catch(() => {});
  if (!entry) openMeals.delete(e.meal); // Neues bleibt eingeklappt
  render(); closeSheet(); toast(entry ? 'Geändert' : `${p.name} eingetragen`);
}
async function delEntry() {
  const e = cur.entry;
  try { await write((_, es) => es.delete(e.id)); } catch (err) { return fail(err); }
  S.entries.delete(e.id); render(); closeSheet();
  toast('Eintrag gelöscht', 'Rückgängig', async () => { try { await write((_, es) => es.put(e)); S.entries.set(e.id, e); render(); } catch (err) { fail(err); } });
}

/* ---------- Scanner ---------- */
async function openScan() {
  let on = true, stream = null, blur = null;
  sheet(head('Barcode scannen') + `<div class="cam off" id="cam"><video playsinline muted></video><div class="msg" id="camMsg">Kamera startet …</div></div>
  <form class="row" id="eanForm"><input class="inp grow" id="ean" inputmode="numeric" placeholder="Oder Nummer eintippen" aria-label="Barcode-Nummer" autocomplete="off"><button class="btn">Suchen</button></form>
  <div class="two"><button class="btn" data-act="scan-photo">Foto wählen</button><button class="btn" id="torch" hidden>${I.torch}Licht</button><button class="btn" id="zoom" hidden></button></div>
  <p class="muted small" id="camTip">Etwa 15 cm Abstand halten. Der Code muss ganz im Bild sein.</p>`,
  { onclose: () => { on = false; blur?.stop(); stream?.getTracks().forEach((t) => t.stop()); } });
  const v = $('#cam video'), msg = $('#camMsg'), cam = $('#cam');
  const say = (t) => { if (on) { msg.hidden = false; msg.textContent = t; cam.classList.add('off'); } };
  if (!navigator.mediaDevices?.getUserMedia) return say('Hier ist keine Kamera verfügbar. Tippe die Nummer ein oder wähle ein Foto.');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (!on) return stream.getTracks().forEach((t) => t.stop());
    v.srcObject = stream; await v.play(); await loadZx();
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    return say(e.name === 'NotAllowedError' ? 'Die Kamera ist nicht freigegeben. Erlaube sie in den Browser-Einstellungen oder tippe die Nummer ein.' : 'Die Kamera lässt sich nicht starten. Tippe die Nummer ein oder wähle ein Foto.');
  }
  if (!on) return;
  msg.hidden = true; cam.classList.remove('off');
  const track = stream.getVideoTracks()[0], cap = track.getCapabilities?.() || {}, set = (o) => track.applyConstraints({ advanced: [o] }).catch(() => {});
  if (cap.focusMode?.includes('continuous')) await set({ focusMode: 'continuous' });
  if (cap.torch) { const b = $('#torch'); let lit = false; b.hidden = false; b.onclick = () => { lit = !lit; set({ torch: lit }); }; }
  if (cap.zoom?.max >= 2) { // 2-fach: Das Handy darf weiter weg sein, dort stellt es zuverlässiger scharf
    const b = $('#zoom'); let z = 2; const go = () => { set({ zoom: Math.max(z, cap.zoom.min) }); b.textContent = `Zoom ${z}×`; };
    b.hidden = false; b.onclick = () => { z = z === 2 ? (cap.zoom.max >= 3 ? 3 : 1) : z === 3 ? 1 : 2; go(); }; go();
  }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), vote = voter(), t0 = Date.now(); let tip = false; blur = blurReader();
  for (let pass = 0; on; pass++) {
    if (!tip && Date.now() - t0 > 6000) { tip = true; $('#camTip').textContent = 'Klappt es nicht? Halte das Handy etwas weiter weg oder schräger, damit nichts spiegelt, und schalte im Dunkeln das Licht ein.'; }
    const W = v.videoWidth, H = v.videoHeight;
    if (W) {
      // Der sichtbare Bereich (Vorschau ist 4:3 beschnitten), damit auch hochkant liegende Codes ganz drauf sind
      const vw = Math.min(W, H * 4 / 3), vh = Math.min(H, W * 3 / 4), w = Math.round(vw * 0.96), h = Math.round(vh * 0.96), f = Math.min(1, 1280 / w);
      cv.width = Math.round(w * f); cv.height = Math.round(h * f); cx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, cv.width, cv.height);
      blur.push(cv, cx);
      let reads; try { reads = await readFrame(cv, cx, pass); } catch (err) { return say(err.message); }
      if (!on) return;
      for (const [e, weight] of [...reads, ...blur.take()]) { const hit = vote(e, weight); if (hit) { navigator.vibrate?.(60); return lookup(hit); } }
    }
    await new Promise((r) => setTimeout(r, 40));
  }
}
const FIELDS = 'product_name,product_name_de,brands,quantity,serving_quantity,nutriments';
// Früher gescannte Produkte einmalig um Ballaststoffe, gesättigte Fette und Salz ergänzen
async function backfill() {
  for (const p of [...S.products.values()].filter((x) => x.src === 'off' && x.ean && x.n.fb === undefined)) {
    if (!navigator.onLine) return;
    try {
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${p.ean}.json?fields=${FIELDS}`, { signal: AbortSignal.timeout(10000) });
      if (!r.ok && r.status !== 404) return; // überlastet: beim nächsten Start weiter
      const x = r.ok ? C.cleanProduct(C.fromOff((await r.json()).product || {}, p.ean)).product.n : {}, now = S.products.get(p.id);
      if (now && now.n.fb === undefined) { const q = { ...now, n: { ...now.n } }; for (const k of C.MORE) q.n[k] = x[k] ?? null; await write((ps) => ps.put(q)); S.products.set(q.id, q); }
    } catch (e) { console.warn('Nachladen', e); return; }
    if (!sheetOpen() && !S.page) render();
    await new Promise((ok) => setTimeout(ok, 5000));
  }
}
const ERR = { offline: 'Keine Verbindung. Bekannte Produkte funktionieren auch offline, neue brauchen Internet.', server: 'Open Food Facts ist gerade überlastet. Das Produkt kann trotzdem in der Datenbank stehen. Versuche es in einer Minute noch einmal.' };
async function lookup(ean) {
  const own = S.products.get('e:' + ean); if (own) return openAmount(own);
  let alive = true;
  sheet(head('Produkt wird gesucht', ean) + '<p class="sub" id="look" role="status">Frage Open Food Facts …</p>', { onclose: () => { alive = false; } });
  let off = null, err = null;
  for (const wait of [0, 1500, 4000]) { // bei Überlastung (429, 5xx) automatisch erneut versuchen
    if (wait) { $('#look').textContent = 'Open Food Facts ist ausgelastet, neuer Versuch …'; await new Promise((r) => setTimeout(r, wait)); }
    if (!alive) return;
    try {
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=${FIELDS}`, { signal: AbortSignal.timeout(10000) });
      if (r.ok) { const j = await r.json(); if (j.product) off = C.fromOff(j.product, ean); err = null; break; }
      if (r.status === 404) { err = null; break; }
      err = 'server';
    } catch (e) { err = navigator.onLine && e.name === 'TimeoutError' ? 'server' : 'offline'; if (!navigator.onLine) break; }
    if (!alive) return;
  }
  if (!alive) return;
  if (err) return sheet(head('Nicht nachgeschlagen', ean) + `<p class="note warn">${ERR[err]}</p><button class="btn primary full" data-act="lookup" data-v="${ean}">Erneut versuchen</button><button class="btn full" data-act="new" data-ean="${ean}" data-keep="1">Produkt selbst anlegen</button>`);
  if (off) {
    const { product, errors } = C.cleanProduct(off);
    if (!errors.length) return openAmount(product);
    return openForm(off, { title: 'Angaben ergänzen', info: 'Open Food Facts kennt das Produkt, aber nicht alle Werte. Bitte von der Packung übernehmen.', ai: ean });
  }
  sheet(head('Unbekanntes Produkt', ean) + `<p class="sub">Open Food Facts kennt diese Nummer nicht. <b>Vergleiche sie kurz mit der Packung:</b> Stimmt sie nicht, scanne noch einmal. Stimmt sie, lege das Produkt einmal an, danach erkennt die App es immer.</p><button class="btn primary full" data-act="new" data-ean="${ean}" data-keep="1">${I.plus}Produkt hinzufügen</button><button class="btn full" data-act="scan" data-keep="1">Nochmal scannen</button>`);
}

/* ---------- Produkt anlegen ---------- */
let draft = {}; // { ean, from }
function openNew(ean, from) {
  draft = { ean: ean || null, from };
  sheet(head('Produkt hinzufügen', ean ? 'Barcode ' + ean : 'Mit der KI deiner Wahl, z. B. Claude, ChatGPT oder Gemini') + `<ol class="steps">
  <li><b>Zwei Fotos machen</b><p>Nährwerttabelle und Strichcode, beide scharf und gut lesbar. Steht der Name nicht mit drauf, fragt die KI danach.</p></li>
  <li><b>Prompt kopieren</b><p>Öffne deine KI, füge den Prompt ein, hänge beide Fotos an und sende alles ab.</p><button class="btn full" data-act="copy-prompt">${I.copy}Prompt kopieren</button></li>
  <li><b>Antwort einfügen</b><p>Kopiere die ganze Antwort der KI und füge sie hier ein. Du prüfst die Werte vor dem Speichern.</p><textarea class="inp" id="reply" aria-label="Antwort der KI" placeholder="Antwort der KI hier einfügen"></textarea><p class="note bad" id="replyErr" hidden style="margin-top:8px"></p></li></ol>
  <button class="btn primary full" data-act="use-reply">Antwort übernehmen</button><button class="btn ghost full" data-act="manual">Lieber von Hand eingeben</button>`);
}
async function copy(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* Ersatzweg */ }
  const a = document.createElement('textarea'); a.value = t; $('#panel').append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* */ } a.remove(); return ok;
}
function useReply() {
  const j = C.parseReply($('#reply').value), e = $('#replyErr');
  if (!j) { e.hidden = false; e.textContent = 'Darin steckt kein lesbares Produkt. Kopiere die komplette Antwort, von der ersten { bis zur letzten } Klammer.'; return; }
  const other = C.cleanEan(j.barcode ?? j.ean), raw = { ...j, src: 'ki' };
  let warn = '';
  if (draft.ean) { if (other !== draft.ean && (j.barcode ?? j.ean)) warn = `Die KI hat einen anderen Barcode gelesen (${String(j.barcode ?? j.ean).slice(0, 20)}). Der gescannte bleibt. Ist es das richtige Produkt?`; raw.barcode = draft.ean; delete raw.ean; }
  openForm(raw, { title: 'Werte prüfen', info: 'Vergleiche kurz mit der Packung.', warn });
}
let form = null;
function openForm(raw, { title, info, warn, edit, ai } = {}) {
  const { product: p, warnings } = C.cleanProduct({ name: '', ...raw });
  form = { edit, src: p.src, from: draft.from, at: p.at };
  const v = (x) => x === null || x === undefined ? '' : esc(String(x).replace('.', ','));
  const w = [warn, ...warnings.filter((x) => raw.name)].filter(Boolean).map(esc);
  sheet(head(title || 'Neues Produkt', info) + (w.length ? `<p class="note warn">${w.join('<br>')}</p>` : '') + `${ai ? `<button class="btn full" data-act="new" data-ean="${ai}" data-keep="1">Mit Foto und KI ausfüllen</button>` : ''}<form id="pform" class="grid2">
  <label class="field span2">Name<input class="inp" name="name" value="${esc(p.name)}" maxlength="80"></label>
  <label class="field">Marke<input class="inp" name="brand" value="${esc(p.brand)}" maxlength="60"></label>
  <label class="field">Barcode<input class="inp" name="ean" inputmode="numeric" value="${esc(p.ean)}" placeholder="freiwillig"></label>
  <label class="field span2">Einheit<select class="inp" name="unit">${opts([['g', 'Gramm (g)'], ['ml', 'Milliliter (ml)']], p.unit)}</select></label>
  <b class="span2">Pro 100 g oder ml</b>
  ${C.NUTS.map((k) => `<label class="field ${k === 'kcal' ? 'span2' : ''}">${LBL[k]} in ${k === 'kcal' ? 'kcal' : 'g'}<input class="inp" name="${k}" inputmode="decimal" value="${v(p.n[k])}"></label>`).join('')}
  <b class="span2">Weitere Werte pro 100 (freiwillig)</b>
  ${C.MORE.map((k) => `<label class="field ${k === 'sa' ? 'span2' : ''}">${LBL[k]} in g<input class="inp" name="${k}" inputmode="decimal" value="${v(p.n[k])}"></label>`).join('')}
  <b class="span2">Portion (freiwillig)</b>
  <label class="field">Bezeichnung<input class="inp" name="portionName" value="${esc(p.portionName)}" placeholder="z. B. 1 Riegel" maxlength="30"></label>
  <label class="field">Menge<input class="inp" name="portion" inputmode="decimal" value="${v(p.portion)}"></label>
  <p class="note bad span2" id="pErr" hidden role="alert"></p>
  <button class="btn primary span2">Produkt speichern</button></form>${edit ? '<button class="btn ghost danger full" data-act="del-product">Produkt löschen</button>' : ''}`);
}
async function saveForm(f) {
  const d = Object.fromEntries(new FormData(f)), e = $('#pErr'), bad = (t) => { e.hidden = false; e.textContent = t; e.scrollIntoView({ block: 'nearest' }); };
  const { product, errors } = C.cleanProduct({ name: d.name, brand: d.brand, ean: d.ean.trim() || null, unit: d.unit, portion: d.portion, portionName: d.portionName, n: Object.fromEntries(C.ALL.map((k) => [k, d[k]])), src: form.src, at: form.at });
  if (d.ean.trim() && !product.ean) return bad('Der Barcode ist ungültig. Prüfe die Ziffern oder lasse das Feld leer.');
  if (errors.length) return bad(errors.join('. ') + '.');
  const old = form.edit;
  if (product.id !== old && S.products.has(product.id)) return bad('Dieses Produkt gibt es schon in deiner Datenbank.');
  try { await write((ps) => { if (old && old !== product.id) ps.delete(old); ps.put(product); }); } catch (err) { return fail(err); }
  if (old) S.products.delete(old);
  S.products.set(product.id, product); navigator.storage?.persist?.().catch(() => {});
  render(); toast('Produkt gespeichert');
  if (S.tab === 'hub') closeSheet(); else openAmount(product);
}
async function delProduct() {
  const p = S.products.get(form.edit);
  try { await write((ps) => ps.delete(p.id)); } catch (err) { return fail(err); }
  S.products.delete(p.id); render(); closeSheet();
  toast('Produkt gelöscht', 'Rückgängig', async () => { try { await write((ps) => ps.put(p)); S.products.set(p.id, p); render(); } catch (err) { fail(err); } });
}

/* ---------- Import und Export ---------- */
function exportData(kind) {
  const products = [...S.products.values()].map(({ id, ...p }) => p);
  const o = { app: 'kalorien-tracker', typ: kind === 'all' ? 'daten' : 'produkte', schema: 1, erstellt: new Date().toISOString(), quelle: 'Enthält Daten von Open Food Facts (openfoodfacts.org), Lizenz ODbL', produkte: products };
  if (kind === 'all') Object.assign(o, { eintraege: [...S.entries.values()], ziele: S.goals, profil: S.profile, stueckgewichte: S.portions, einstellungen: S.settings });
  return { name: `kalorien-${o.typ}-${today()}`, text: JSON.stringify(o, null, 1) };
}
function openExport(kind) {
  if (kind === 'products' && !S.products.size) return toast('Noch keine eigenen Produkte vorhanden');
  const x = exportData(kind), f = new File([x.text], x.name + '.txt', { type: 'text/plain' });
  sheet(head(kind === 'all' ? 'Meine Daten exportieren' : 'Produkte exportieren', kind === 'all' ? 'Enthält dein Tagebuch, deine Ziele und Körperdaten. Nur an einem sicheren Ort ablegen.' : 'Enthält nur Produkte, nichts Persönliches.') + `<button class="btn primary full" data-act="download" data-v="${kind}">Datei speichern</button>${navigator.canShare?.({ files: [f] }) ? `<button class="btn full" data-act="share" data-v="${kind}">Teilen</button>` : ''}`);
  $('#panel').shareFile = f;
}
function download(kind) {
  const x = exportData(kind), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([x.text], { type: 'application/json' })); a.download = x.name + '.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000); closeSheet(); toast('Datei gespeichert');
}
function pickFile(accept, fn) { const i = $('#file'); i.value = ''; i.accept = accept; i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); }
async function importFile(file) {
  let j; try { if (file.size > 5e7) throw 0; j = JSON.parse(await file.text()); } catch { return toast('Die Datei ist nicht lesbar'); }
  if (j?.app !== 'kalorien-tracker' || !Array.isArray(j.produkte)) return toast('Das ist keine Datei aus dem Kalorien-Tracker');
  if (j.schema > 1) return toast('Die Datei stammt aus einer neueren Version. Bitte erst die App aktualisieren.');
  const m = C.mergeProducts(S.products.keys(), j.produkte), newE = [], seen = new Set(S.entries.keys());
  let known = 0, badE = 0;
  for (const raw of Array.isArray(j.eintraege) ? j.eintraege : []) { const e = C.cleanEntry(raw); if (!e) badE++; else if (seen.has(e.id)) known++; else { seen.add(e.id); newE.push(e); } }
  let g = null, prof = null;
  if (!S.goals && j.ziele) { const c = Object.fromEntries(C.NUTS.map((k) => [k, C.num(j.ziele[k])])); for (const k of [...C.MORE, 'pmin']) { const v = C.num(j.ziele[k]); if (v > 0 && v <= 1500) c[k] = v; } if (j.ziele.who) c.who = 1; if (C.NUTS.every((k) => c[k] > 0 && c[k] <= 20000)) g = C.whoGoals(c); }
  if (!S.profile && j.profil) prof = cleanProfile(j.profil);
  const je = j.einstellungen, bools = (o, ks) => Object.fromEntries(ks.filter((k) => typeof o?.[k] === 'boolean').map((k) => [k, o[k]]));
  const se = !S.settings && je && typeof je === 'object' ? { bars: bools(je.bars, VALUES), web: bools(je.web, VALUES), hide: bools(je.hide, ['bars', 'web', 'kcal']), ...bools(je, ['dyn']), ...(Object.hasOwn(COLORS, je.color) ? { color: je.color } : {}) } : null;
  const po = { ...S.portions };
  for (const [k, v] of Object.entries(j.stueckgewichte || {})) { const x = C.num(v); if (baseMap.has(k) && !po[k] && x > 0 && x <= 5000) po[k] = x; }
  try { await write((ps, es, me) => { me.put(po, 'portions'); m.add.forEach((p) => ps.put(p)); newE.forEach((e) => es.put(e)); if (g) me.put(g, 'goals'); if (prof) me.put(prof, 'profile'); if (se) me.put(se, 'settings'); }); } catch (err) { return fail(err); }
  m.add.forEach((p) => S.products.set(p.id, p)); newE.forEach((e) => S.entries.set(e.id, e)); if (g) S.goals = g; if (prof) S.profile = prof; if (se) { S.settings = se; applyTheme(); } S.portions = po;
  render();
  const li = (t, v) => `<div class="item" style="cursor:default"><div class="grow"><b>${t}</b></div><div class="r"><b>${n0(v)}</b></div></div>`;
  sheet(head('Import fertig') + `<div class="list">${li('Neue Produkte', m.add.length)}${li('Schon bekannt, übersprungen', m.skipped)}${j.eintraege ? li('Neue Tagebuch-Einträge', newE.length) + li('Einträge schon vorhanden', known) : ''}${m.invalid + badE ? li('Fehlerhaft, nicht übernommen', m.invalid + badE) : ''}</div>${g ? '<p class="sub">Deine Tagesziele wurden übernommen.</p>' : ''}<button class="btn primary full" data-act="close">Fertig</button>`);
}
function cleanProfile(p) {
  const o = { sex: p.sex === 'w' ? 'w' : 'm', age: C.num(p.age), height: C.num(p.height), weight: C.num(p.weight), act: C.ACT[p.times ?? C.times(p.act)] ?? 1.375, aim: C.AIMS.some((a) => a[0] === p.aim) ? p.aim : 'keep' };
  return o.age >= 18 && o.age <= 100 && o.height >= 120 && o.height <= 230 && o.weight >= 35 && o.weight <= 300 ? o : null;
}

/* ---------- Ereignisse ---------- */
const A = {
  tab(b) { const v = b.dataset.v; if (S.page) { const deep = S.page.startsWith('db-'); S.page = null; history.go(deep ? -2 : -1); } S.tab = v; if (S.date > today()) S.date = today(); render(true); },
  page(b) { S.tab = 'hub'; S.page = b.dataset.v; history.pushState({ page: 1 }, ''); render(true); },
  back() { history.back(); }, close: closeSheet,
  day(b) { const d = shift(S.date, Number(b.dataset.v)); if (d <= today()) { S.date = d; openMeals.clear(); render(); } }, today() { S.date = today(); openMeals.clear(); render(); },
  fold(b) { const m = b.dataset.v; openMeals.has(m) ? openMeals.delete(m) : openMeals.add(m); render(); $(`.mtog[data-v=${m}]`).focus({ preventScroll: true }); },
  async 'set-view'(b) {
    const v = b.dataset.v, [a, k] = v.split('.'), on = !opt(v), old = S.settings;
    if (a === 'web' && !on && shown('web').length < 4) return toast('Das Netzdiagramm braucht mindestens drei Werte');
    b.setAttribute('aria-checked', on); // nur umschalten, damit der Knopf sichtbar gleitet
    if (!await saveSettings({ ...old, [a]: k ? { ...old?.[a], [k]: on } : on })) b.setAttribute('aria-checked', !on);
  },
  'color-open'() {
    sheet(head('App-Farbe') + `<div class="colors" role="group" aria-label="App-Farbe">${Object.entries(COLORS).map(([k, l]) => `<button data-act="color" data-v="${k}" aria-pressed="${k === color()}"><span class="swatch" data-color="${k}">${I.check}</span>${l}</button>`).join('')}</div><button class="btn primary full" data-act="close">Fertig</button>`, { onclose: () => render() });
  },
  async color(b) {
    await saveSettings({ ...S.settings, color: b.dataset.v });
    document.querySelectorAll('.colors button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === color()));
  },
  reload() { if (!navigator.onLine) return toast('Dafür brauchst du Internet'); location.reload(); },
  raw(b) { const r = dbRows[b.dataset.v]; sheet(head(r[0], 'Rohdaten') + `<pre class="raw">${esc(JSON.stringify(r[2], null, 2))}</pre>${S.page === 'db-products' ? `<div class="corner"><button class="btn del" data-act="del-raw" data-v="${esc(r[2].id)}">Löschen</button></div>` : ''}`); },
  'del-raw'(b) { b.disabled = true; form = { edit: b.dataset.v }; delProduct(); },
  zoo() { $('#zoo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); },
  'st-range'(b) { ST.range = b.dataset.v; ST.at = null; render(); $(`.pills [data-v=${ST.range}]`).focus({ preventScroll: true }); },
  'st-move'(b) { ST.at = T.move(ST.range, ST.at || today(), Number(b.dataset.v)); render(); }, 'st-now'() { ST.at = null; render(); },
  search(b) { ctx.meal = b.dataset.meal || null; openSearch(); },
  scan(b) { if (!b.dataset.keep) ctx.meal = null; openScan(); },
  new(b) { if (!b.dataset.keep) ctx.meal = null; openNew(b.dataset.ean, b.dataset.v); },
  pick(b) { openAmount(getProduct(b.dataset.v)); },
  entry(b) { const e = S.entries.get(b.dataset.v); openAmount({ id: e.pid, name: e.name, brand: e.brand, unit: e.unit, n: e.n, portion: getProduct(e.pid)?.portion || null, portionName: getProduct(e.pid)?.portionName || '' }, e); },
  step(b) { $('#amt').value = comma(Math.max(1, (C.num($('#amt').value) || 0) + Number(b.dataset.v))); cur.byCount = false; fromAmount(); },
  count(b) { if (needWeight()) return; const c = C.num($('#cnt').value) || 0; $('#cnt').value = comma(b.dataset.v > 0 ? Math.floor(c + 1e-9) + 1 : c > 1 ? Math.max(1, Math.ceil(c - 1e-9) - 1) : c); cur.byCount = true; fromCount(); },
  meal(b) { cur.meal = b.dataset.v; b.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b)); },
  'save-entry': saveEntry, 'del-entry': delEntry,
  lookup(b) { lookup(b.dataset.v); },
  'scan-photo'() { pickFile('image/*', async (f) => { try { const e = await readPhoto(f); if (e) lookup(e); else toast('Kein Barcode auf dem Foto erkannt'); } catch (err) { console.error(err); toast('Das Foto ist nicht lesbar'); } }); },
  async 'copy-prompt'() { toast(await copy(C.buildPrompt(draft.ean)) ? 'Prompt kopiert. Jetzt in deine KI einfügen.' : 'Kopieren wurde vom Browser blockiert'); },
  'use-reply': useReply, manual() { openForm({ ean: draft.ean }, {}); },
  edit(b) { openForm(S.products.get(b.dataset.v), { title: 'Produkt bearbeiten', info: 'Frühere Tagebuch-Einträge bleiben unverändert.', edit: b.dataset.v }); },
  'del-product': delProduct,
  export(b) { openExport(b.dataset.v); }, download(b) { download(b.dataset.v); },
  share() { navigator.share({ files: [$('#panel').shareFile] }).then(closeSheet, (e) => { if (e.name !== 'AbortError') toast('Teilen hat nicht geklappt. Nutze „Datei speichern“.'); }); },
  import() { pickFile('.json,.txt,application/json,text/plain', importFile); }
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act]) A[b.dataset.act](b); });
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'times') { const s = C.timesText(t.value); t.style.setProperty('--at', t.value / 8); t.setAttribute('aria-valuetext', s); $('#timesOut').textContent = s; } else if (t.id === 'q') hits(t.value); else if (t.id === 'amt') { cur.byCount = false; fromAmount(); } else if (t.id === 'cnt') { if (!cur.w && t.value) { t.value = ''; needWeight(); return; } cur.byCount = true; fromCount(); } else if (t.id === 'pw') fromWeight(); else if (t.id === 'dq') $('#dlist').innerHTML = dbList(t.value); else if (t.id === 'pq') $('#plist').innerHTML = productList(t.value); });
document.addEventListener('pointerdown', point); document.addEventListener('pointermove', point);
document.addEventListener('keydown', (e) => {
  const el = e.target.closest?.('.line'), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!el || !d) return; e.preventDefault();
  const l = stat.p.points.map((q, i) => q.v ? i : -1).filter((i) => i >= 0), c = el.dataset.i === '' ? -1 : l.indexOf(Number(el.dataset.i));
  readout(el.dataset.k, l[c < 0 ? l.length - 1 : Math.max(0, Math.min(l.length - 1, c + d))]);
});
// Handy-Tastatur: Der Dialog bleibt im sichtbaren Bereich. Passt der Speichern-Knopf mit dem Feld hinein, rutscht er mit ins Bild.
function reveal() {
  const f = document.activeElement, p = f?.closest?.('.sheet-panel'); if (!p || !f.matches('input,textarea')) return;
  const box = f.closest('.scroll') || p, b = [...p.querySelectorAll('.btn.primary')].find((x) => f.compareDocumentPosition(x) & 4 && x.offsetParent);
  const near = b && b.getBoundingClientRect().bottom - (f.closest('.field') || f).getBoundingClientRect().top < box.clientHeight - 32;
  (near ? b : f).scrollIntoView({ block: 'nearest' });
}
function keyboard() {
  const v = window.visualViewport, st = $('#sheet').style, kb = v.scale > 1.05 ? 0 : innerHeight - v.height - v.offsetTop, open = kb > 80 || (v.offsetTop > 0 && v.scale <= 1.05);
  st.paddingBottom = open ? Math.max(0, kb) + 'px' : ''; st.paddingTop = open ? v.offsetTop + 'px' : '';
}
window.visualViewport?.addEventListener('resize', () => { keyboard(); reveal(); });
window.visualViewport?.addEventListener('scroll', keyboard);
document.addEventListener('focusin', () => setTimeout(reveal, 60));
document.addEventListener('focusin', (e) => { if (['amt', 'cnt', 'pw'].includes(e.target.id)) e.target.select(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); if (e.key === 'Enter' && ['amt', 'cnt', 'pw'].includes(e.target.id)) saveEntry(); });
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'eanForm') { const c = C.cleanEan($('#ean').value); return c ? lookup(c) : toast('Die Nummer ist kein gültiger Barcode. Prüfe die Ziffern.'); }
  if (f.id === 'pform') return saveForm(f);
  const d = Object.fromEntries(new FormData(f));
  if (f.id === 'calc') {
    const p = cleanProfile(d), o = $('#tdee');
    if (!p) { o.className = 'small note bad'; o.textContent = 'Bitte Alter (18–100), Größe (120–230 cm) und Gewicht (35–300 kg) prüfen.'; return; }
    const r = C.calcGoals(p); for (const k of C.GOALS) $(`#goals [name=${k}]`).value = comma(r.goals[k]);
    o.className = 'small sub'; o.textContent = `Geschätzter Verbrauch: ${n0(r.tdee)} kcal am Tag. Der Vorschlag steht unten, passe ihn bei Bedarf an und speichere.`;
    try { await write((_, __, me) => me.put(p, 'profile')); S.profile = p; } catch (err) { fail(err); }
  }
  if (f.id === 'goals') {
    const g = Object.fromEntries(C.GOALS.map((k) => [k, C.num(d[k])]));
    if (!C.GOALS.every((k) => g[k] > 0 && g[k] <= (k === 'kcal' ? 10000 : 1500))) return toast('Bitte alle Ziele als Zahl über 0 eintragen');
    if (g.pmin > g.p) return toast('Das Protein-Minimum darf nicht über dem Protein-Ziel liegen'); g.who = 1;
    try { await write((_, __, me) => me.put(g, 'goals')); } catch (err) { return fail(err); }
    S.goals = g; toast('Ziele gespeichert'); history.back();
  }
});
const net = () => { $('#net').hidden = navigator.onLine; };
addEventListener('online', net); addEventListener('offline', net);
let known = today(); // nach Mitternacht auf den neuen Tag springen
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== known) { if (S.date === known) S.date = today(); known = today(); if (!sheetOpen() && !S.page) render(); } });

/* ---------- Start ---------- */
(async () => {
  net(); history.replaceState(null, '');
  try {
    idb = await openDb();
    const [ps, es, g, p, po, se] = await Promise.all([readAll('products'), readAll('entries'), readMeta('goals'), readMeta('profile'), readMeta('portions'), readMeta('settings')]);
    ps.forEach((x) => S.products.set(x.id, x)); es.forEach((x) => S.entries.set(x.id, x)); S.goals = g || null; S.profile = p || null; S.portions = po || {}; S.settings = se || null; applyTheme();
    if (S.goals && !S.goals.who) { S.goals = C.whoGoals(S.goals); await write((_, __, me) => me.put(S.goals, 'goals')); }
    render(); backfill();
  } catch (e) { console.error(e); $('#view').innerHTML = '<p class="note bad">Der lokale Speicher lässt sich nicht öffnen. Im privaten Modus funktioniert die App nicht.</p>'; }
  navigator.serviceWorker?.register('sw.js').catch((e) => console.error('Service Worker', e));
})();
