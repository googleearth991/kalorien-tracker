import { FOODS } from './foods.js';
import * as C from './core.js';
import { matchScore } from './search.js';
import { loadZx, readFrame, readPhoto, voter } from './scan.js';

const VERSION = '0.3.0';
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
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'), torch: svg('<path d="M8 3h8v4l-2 3v11h-4V10L8 7z"/>')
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
const S = { products: new Map(), entries: new Map(), goals: null, profile: null, portions: {}, tab: 'log', page: null, date: dayKey(new Date()) };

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
const LBL = { kcal: 'Kalorien', p: 'Protein', f: 'Fett', c: 'Kohlenhydrate', s: 'Zucker', fb: 'Ballaststoffe', sf: 'Gesättigte Fette', sa: 'Salz' };
const LIMIT = ['s', 'sf', 'sa']; // hier ist das Ziel eine Obergrenze
const openMeals = new Set();     // nur im Speicher: nach jedem Neustart ist alles zugeklappt
// Ältere Einträge kennen Ballaststoffe & Co. noch nicht, dann gelten die Werte des Produkts.
const nOf = (e) => { const b = getProduct(e.pid)?.n || {}, n = { ...e.n }; for (const k of C.MORE) n[k] ??= b[k] ?? null; return n; };
const total = (es) => C.sum(es.map((e) => ({ ...e, n: nOf(e) })));
const fmt = (k, x) => k === 'sa' ? n1(x) : n0(x);
const bar = (v, g, thin) => `<div class="track ${thin ? 'thin' : ''}"><i style="width:${Math.min(100, pct(v, g))}%"></i></div>`;
function entryRow(e, act) {
  const x = C.scale(e.n, e.amount);
  return `<button class="item" data-act="${act}" data-v="${esc(e.id)}"><div class="grow"><b>${esc(e.name)}</b><span>${e.count ? n1(e.count) + ' ' + esc(C.plural(e.piece, e.count)) + ' · ' : ''}${n1(e.amount)} ${e.unit}${e.brand ? ' · ' + esc(e.brand) : ''}</span></div>
  <div class="r"><b>${n0(x.kcal)} kcal</b><span>${n1(x.p)} g Protein</span></div></button>`;
}
function viewLog() {
  const es = dayEntries(), t = total(es), g = goals(), rest = g.kcal - t.kcal;
  return dayBar() + `<section class="card sum"><div class="row between" style="align-items:flex-end"><div class="left"><b class="big">${n0(Math.abs(rest))}</b><span class="sub">${rest >= 0 ? 'kcal übrig' : 'kcal über dem Ziel'}</span></div>
  <div class="sub small" style="text-align:right">${n0(t.kcal)} gegessen<br>${n0(g.kcal)} Ziel</div></div><div style="margin-top:10px">${bar(t.kcal, g.kcal)}</div>${web(t, g, es)}</section>
  <div class="acts"><button class="btn primary" data-act="scan">${I.scan}Barcode scannen</button><button class="btn" data-act="search">${I.search}Suchen</button><button class="btn" data-act="new">${I.plus}Neues Produkt</button></div>
  ${S.goals ? '' : `<button class="banner" data-act="page" data-v="goals"><div class="grow"><b>Eigene Tagesziele festlegen</b><span>Bis dahin gelten die EU-Referenzmengen (2.000 kcal).</span></div>${chev}</button>`}
  <div class="meals">${C.MEALS.map(([m, name]) => {
    const l = es.filter((e) => e.meal === m), on = openMeals.has(m) && l.length > 0, x = C.sum(l);
    return `<section class="meal ${on ? 'on' : ''}"><div class="mhead"><button class="mtog" data-act="fold" data-v="${m}" aria-expanded="${on}" ${l.length ? '' : 'disabled'}><span class="fold">${l.length ? I.right : ''}</span><span class="grow"><b>${name}</b><small>${l.length ? `${l.length} ${l.length === 1 ? 'Eintrag' : 'Einträge'} · ${n0(x.p)} g Protein` : 'Noch nichts eingetragen'}</small></span>${l.length ? `<b class="kc">${n0(x.kcal)} kcal</b>` : ''}</button><button class="icon-btn" data-act="search" data-meal="${m}" aria-label="Zu ${name} hinzufügen">${I.plus}</button></div>
    ${on ? `<div class="mlist">${l.map((e) => entryRow(e, 'entry')).join('')}</div>` : ''}</section>`; }).join('')}</div>`;
}
// Netzdiagramm der Erfassen-Seite: 7 Werte in Prozent vom Tagesziel
function web(t, g, es) {
  const ax = ['p', 'c', 's', 'fb', 'sa', 'sf', 'f'], cx = 180, cy = 136, R = 98;
  const at = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const poly = (f) => ax.map((k, i) => at(i, R * f(k)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const q = (k) => pct(t[k], g[k]), val = (k) => Math.min(1.06, q(k) / 100);
  const miss = ax.filter((k) => es.some((e) => (nOf(e)[k] ?? null) === null));
  const text = ax.map((k, i) => {
    const [x, y] = at(i, R + 13), a = i === 0 || Math.abs(x - cx) < 20 ? 'middle' : x > cx ? 'start' : 'end', dy = i === 0 ? -17 : y > cy + 50 ? 8 : -6;
    return `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${a}" fill="#b3b3b3" font-size="13" font-weight="600">${k === 'sf' ? 'Ges. Fette' : LBL[k]}<tspan x="${x.toFixed(1)}" dy="18" fill="${LIMIT.includes(k) && q(k) > 100 ? '#f5c451' : '#fff'}" font-size="17" font-weight="800">${n0(q(k))} %${miss.includes(k) ? '*' : ''}</tspan></text>`;
  }).join('');
  return `<div class="web"><svg viewBox="0 4 360 252" role="img" aria-label="Anteil am Tagesziel: ${ax.map((k) => `${LBL[k]} ${n0(q(k))} Prozent`).join(', ')}">
  ${[1, .75, .5, .25].map((r) => `<polygon points="${poly(() => r)}" fill="${r === 1 ? '#242424' : 'none'}" stroke="${r === 1 ? '#6a6a6a' : '#3e3e3e'}"/>`).join('')}
  ${ax.map((_, i) => { const [x, y] = at(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3e3e3e"/>`; }).join('')}
  <polygon points="${poly(val)}" fill="rgba(255,122,26,.22)" stroke="#ff7a1a" stroke-width="3" stroke-linejoin="round"/>
  ${ax.map((k, i) => { const [x, y] = at(i, R * val(k)); return `<circle cx="${x}" cy="${y}" r="4" fill="#ff7a1a"/>`; }).join('')}${text}</svg></div>${miss.length ? '<p class="muted tiny">* Bei einzelnen Produkten fehlt die Angabe, der Wert ist eher höher.</p>' : ''}`;
}
function radar(t, g) {
  const cx = 180, cy = 212, R = 158, ax = C.NUTS;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r]; };
  const poly = (f) => ax.map((k, i) => pt(i, f(k)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const val = (k) => Math.min(1.05, pct(t[k], g[k]) / 100);
  const pos = [[180, 18, 'middle'], [358, 98, 'end'], [274, 372, 'middle'], [86, 372, 'middle'], [2, 98, 'start']];
  const alt = ax.map((k) => `${LBL[k]} ${n0(pct(t[k], g[k]))} Prozent`).join(', ');
  return `<div class="radar"><svg viewBox="0 0 360 400" role="img" aria-label="Anteil am Tagesziel: ${alt}">
  ${[1, .75, .5, .25].map((r) => `<polygon points="${poly(() => r)}" fill="${r === 1 ? '#242424' : 'none'}" stroke="${r === 1 ? '#6a6a6a' : '#3e3e3e'}"/>`).join('')}
  ${ax.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 1)[0]}" y2="${pt(i, 1)[1]}" stroke="#3e3e3e"/>`).join('')}
  <polygon points="${poly(val)}" fill="rgba(255,122,26,.22)" stroke="#ff7a1a" stroke-width="3.500" stroke-linejoin="round"/>
  ${ax.map((k, i) => { const [x, y] = pt(i, val(k)); return `<circle cx="${x}" cy="${y}" r="5" fill="#ff7a1a"/>`; }).join('')}
  ${ax.map((k, i) => { const [x, y, a] = pos[i]; return `<text x="${x}" y="${y}" text-anchor="${a}" fill="#b3b3b3" font-size="15" font-weight="600">${LBL[k]}<tspan x="${x}" dy="22" fill="#fff" font-size="21" font-weight="800">${n0(pct(t[k], g[k]))} %</tspan></text>`; }).join('')}
  </svg></div>`;
}
function viewStats() {
  const es = dayEntries(), t = total(es), g = goals();
  return dayBar() + radar(t, g) + `<p class="muted small" style="margin:8px 2px 0">Äußerer Ring = 100 % vom Tagesziel. Bei Zucker ist das eine Obergrenze.</p>
  <h2 class="h-sec">Nährwerte</h2><div class="list">${C.ALL.map((k) => `<div class="item" style="cursor:default"><div class="grow"><b>${LBL[k]}</b></div><div class="r"><b>${fmt(k, t[k])} / ${fmt(k, g[k])} ${k === 'kcal' ? 'kcal' : 'g'}</b></div></div>`).join('')}</div>
  <h2 class="h-sec">${S.date === today() ? 'Heute gegessen' : 'Gegessen'}</h2>${es.length ? `<div class="list">${es.map((e) => entryRow(e, 'entry')).join('')}</div>` : '<p class="none">Noch nichts eingetragen. Unter „Erfassen“ geht es los.</p>'}`;
}
const hubRow = (page, ico, t, s) => `<button class="item" data-act="page" data-v="${page}"><div class="ico">${ico}</div><div class="grow"><b>${t}</b><span>${s}</span></div>${chev}</button>`;
const hubHead = (t) => `<div class="hub-head"><button class="icon-btn" data-act="back" aria-label="Zurück">${I.left}</button><h1 class="h1">${t}</h1></div>`;
function viewHub() {
  if (S.page === 'goals') return hubHead('Tagesziele') + goalsPage();
  if (S.page === 'products') return hubHead('Meine Produkte') + `<input class="inp" id="pq" type="search" placeholder="Produkte durchsuchen" aria-label="Produkte durchsuchen"><button class="btn full" style="margin-top:10px" data-act="new" data-v="hub">${I.plus}Neues Produkt</button><div id="plist">${productList('')}</div>`;
  if (S.page === 'data') return hubHead('Import und Export') + `<div class="stack">
    <section class="card"><h3>Produkt-Datenbank</h3><p>${n0(S.products.size)} gespeicherte Produkte. Zum Teilen mit anderen, ohne dein Tagebuch. Beim Import werden bekannte Produkte übersprungen und neue ergänzt.</p><div class="two"><button class="btn" data-act="export" data-v="products">Exportieren</button><button class="btn" data-act="import">Importieren</button></div></section>
    <section class="card"><h3>Meine Daten</h3><p>${n0(S.entries.size)} Tagebuch-Einträge, dazu Ziele und Produkte. Als Sicherung oder für ein neues Handy. Vorhandenes wird beim Import nie überschrieben.</p><div class="two"><button class="btn" data-act="export" data-v="all">Exportieren</button><button class="btn" data-act="import">Importieren</button></div></section>
    <p class="note">Alles liegt nur auf diesem Gerät. Löschst du die Browserdaten oder verlierst das Handy, ist es ohne Export weg.</p></div>`;
  if (S.page === 'about') return hubHead('Über die App') + `<div class="stack"><section class="card"><h3>Version ${VERSION}</h3><p>Prototyp. Keine Anmeldung, keine Cloud, kein Tracking.</p></section>
    <section class="card"><h3>Woher die Werte kommen</h3><p>Gescannte Produkte: Open Food Facts (openfoodfacts.org), Lizenz ODbL. Die Angaben stammen von Freiwilligen und können Fehler enthalten. Beim Nachschlagen wird nur der Barcode übertragen.</p><p style="margin-top:8px">Grundliste: gerundete Durchschnittswerte.</p></section>
    <section class="card"><h3>Wie Tagesziele berechnet werden</h3><p>Grundumsatz nach Mifflin-St. Jeor mal Aktivität. Abnehmen −400 kcal, Muskelaufbau +300 kcal. Protein 1,8 g (Muskelaufbau 2 g) und Fett bis 0,9 g pro kg Körpergewicht, der Rest sind Kohlenhydrate. Ballaststoffe 30 g, Salz höchstens 6 g. Das ist eine Schätzung, kein medizinischer Rat.</p></section></div>`;
  return `<h1 class="h1" style="margin:4px 0 14px">Zentrale</h1><div class="list">
  ${hubRow('goals', I.goal, 'Tagesziele', S.goals ? `${n0(S.goals.kcal)} kcal · ${n0(S.goals.p)} g Protein` : 'Noch nicht festgelegt')}
  ${hubRow('products', I.box, 'Meine Produkte', `${n0(S.products.size)} gespeichert`)}
  ${hubRow('data', I.data, 'Import und Export', 'Datenbank teilen, Daten sichern')}
  ${hubRow('about', I.info, 'Über die App', 'Version ' + VERSION)}</div>`;
}
const opts = (list, v) => list.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('');
function goalsPage() {
  const p = S.profile || {}, g = goals();
  return `<div class="stack"><form class="card" id="calc"><h3>Berechnen</h3><div class="grid2" style="margin-top:12px">
  <label class="field">Geschlecht<select class="inp" name="sex">${opts([['m', 'Männlich'], ['w', 'Weiblich']], p.sex)}</select></label>
  <label class="field">Alter<input class="inp" name="age" inputmode="numeric" value="${esc(p.age)}" placeholder="Jahre"></label>
  <label class="field">Größe in cm<input class="inp" name="height" inputmode="decimal" value="${esc(p.height)}" placeholder="cm"></label>
  <label class="field">Gewicht in kg<input class="inp" name="weight" inputmode="decimal" value="${esc(p.weight)}" placeholder="kg"></label>
  <label class="field span2">Aktivität<select class="inp" name="act">${opts(C.ACT, p.act ?? 1.375)}</select></label>
  <label class="field span2">Ziel<select class="inp" name="aim">${opts(C.AIMS, p.aim ?? 'keep')}</select></label></div>
  <button class="btn full" style="margin-top:14px">Vorschlag berechnen</button><p class="small" id="tdee" style="margin-top:10px" role="status"></p></form>
  <form class="card" id="goals"><h3>Deine Ziele pro Tag</h3><div class="grid2" style="margin-top:12px">${C.ALL.map((k) => `<label class="field ${k === 'kcal' ? 'span2' : ''}">${LBL[k]} in ${k === 'kcal' ? 'kcal' : 'g'}${LIMIT.includes(k) ? ' (max.)' : ''}<input class="inp" name="${k}" inputmode="decimal" value="${comma(g[k])}"></label>`).join('')}</div>
  <button class="btn primary full" style="margin-top:14px">Ziele speichern</button></form></div>`;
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
addEventListener('popstate', () => { if (sheetOpen()) return hideSheet(); if (S.page) { S.page = null; render(true); } });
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
  let on = true, stream = null;
  sheet(head('Barcode scannen') + `<div class="cam off" id="cam"><video playsinline muted></video><div class="msg" id="camMsg">Kamera startet …</div></div>
  <form class="row" id="eanForm"><input class="inp grow" id="ean" inputmode="numeric" placeholder="Oder Nummer eintippen" aria-label="Barcode-Nummer" autocomplete="off"><button class="btn">Suchen</button></form>
  <div class="two"><button class="btn" data-act="scan-photo">Foto wählen</button><button class="btn" id="torch" hidden>${I.torch}Licht</button><button class="btn" id="zoom" hidden></button></div>
  <p class="muted small">Etwa 15 cm Abstand halten, bis der Code scharf ist.</p>`,
  { onclose: () => { on = false; stream?.getTracks().forEach((t) => t.stop()); } });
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
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), vote = voter();
  for (let pass = 0; on; pass++) {
    const W = v.videoWidth, H = v.videoHeight;
    if (W) {
      // Nur der sichtbare Bereich um den Rahmen (Vorschau ist 4:3 beschnitten)
      const vw = Math.min(W, H * 4 / 3), vh = Math.min(H, W * 3 / 4), w = Math.round(vw * 0.96), h = Math.round(vh * 0.7), f = Math.min(1, 1280 / w);
      cv.width = Math.round(w * f); cv.height = Math.round(h * f); cx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, cv.width, cv.height);
      let reads; try { reads = await readFrame(cv, cx, pass); } catch (err) { return say(err.message); }
      if (!on) return;
      for (const [e, weight] of reads) { const hit = vote(e, weight); if (hit) { navigator.vibrate?.(60); return lookup(hit); } }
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
  if (kind === 'all') Object.assign(o, { eintraege: [...S.entries.values()], ziele: S.goals, profil: S.profile, stueckgewichte: S.portions });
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
  if (!S.goals && j.ziele) { const c = Object.fromEntries(C.NUTS.map((k) => [k, C.num(j.ziele[k])])); for (const k of C.MORE) { const v = C.num(j.ziele[k]); if (v > 0 && v <= 1500) c[k] = v; } if (C.NUTS.every((k) => c[k] > 0 && c[k] <= 20000)) g = c; }
  if (!S.profile && j.profil) prof = cleanProfile(j.profil);
  const po = { ...S.portions };
  for (const [k, v] of Object.entries(j.stueckgewichte || {})) { const x = C.num(v); if (baseMap.has(k) && !po[k] && x > 0 && x <= 5000) po[k] = x; }
  try { await write((ps, es, me) => { me.put(po, 'portions'); m.add.forEach((p) => ps.put(p)); newE.forEach((e) => es.put(e)); if (g) me.put(g, 'goals'); if (prof) me.put(prof, 'profile'); }); } catch (err) { return fail(err); }
  m.add.forEach((p) => S.products.set(p.id, p)); newE.forEach((e) => S.entries.set(e.id, e)); if (g) S.goals = g; if (prof) S.profile = prof; S.portions = po;
  render();
  const li = (t, v) => `<div class="item" style="cursor:default"><div class="grow"><b>${t}</b></div><div class="r"><b>${n0(v)}</b></div></div>`;
  sheet(head('Import fertig') + `<div class="list">${li('Neue Produkte', m.add.length)}${li('Schon bekannt, übersprungen', m.skipped)}${j.eintraege ? li('Neue Tagebuch-Einträge', newE.length) + li('Einträge schon vorhanden', known) : ''}${m.invalid + badE ? li('Fehlerhaft, nicht übernommen', m.invalid + badE) : ''}</div>${g ? '<p class="sub">Deine Tagesziele wurden übernommen.</p>' : ''}<button class="btn primary full" data-act="close">Fertig</button>`);
}
function cleanProfile(p) {
  const o = { sex: p.sex === 'w' ? 'w' : 'm', age: C.num(p.age), height: C.num(p.height), weight: C.num(p.weight), act: C.ACT.some((a) => a[0] === Number(p.act)) ? Number(p.act) : 1.375, aim: C.AIMS.some((a) => a[0] === p.aim) ? p.aim : 'keep' };
  return o.age >= 18 && o.age <= 100 && o.height >= 120 && o.height <= 230 && o.weight >= 35 && o.weight <= 300 ? o : null;
}

/* ---------- Ereignisse ---------- */
const A = {
  tab(b) { const v = b.dataset.v; if (S.page) { S.page = null; history.back(); } S.tab = v; if (S.date > today()) S.date = today(); render(true); },
  page(b) { S.tab = 'hub'; S.page = b.dataset.v; history.pushState({ page: 1 }, ''); render(true); },
  back() { history.back(); }, close: closeSheet,
  day(b) { const d = shift(S.date, Number(b.dataset.v)); if (d <= today()) { S.date = d; openMeals.clear(); render(); } }, today() { S.date = today(); openMeals.clear(); render(); },
  fold(b) { const m = b.dataset.v; openMeals.has(m) ? openMeals.delete(m) : openMeals.add(m); render(); $(`.mtog[data-v=${m}]`).focus({ preventScroll: true }); },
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
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'q') hits(t.value); else if (t.id === 'amt') { cur.byCount = false; fromAmount(); } else if (t.id === 'cnt') { if (!cur.w && t.value) { t.value = ''; needWeight(); return; } cur.byCount = true; fromCount(); } else if (t.id === 'pw') fromWeight(); else if (t.id === 'pq') $('#plist').innerHTML = productList(t.value); });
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
    const r = C.calcGoals(p); for (const k of C.ALL) $(`#goals [name=${k}]`).value = comma(r.goals[k]);
    o.className = 'small sub'; o.textContent = `Geschätzter Verbrauch: ${n0(r.tdee)} kcal am Tag. Der Vorschlag steht unten, passe ihn bei Bedarf an und speichere.`;
    try { await write((_, __, me) => me.put(p, 'profile')); S.profile = p; } catch (err) { fail(err); }
  }
  if (f.id === 'goals') {
    const g = Object.fromEntries(C.ALL.map((k) => [k, C.num(d[k])]));
    if (!C.ALL.every((k) => g[k] > 0 && g[k] <= (k === 'kcal' ? 10000 : 1500))) return toast('Bitte alle Ziele als Zahl über 0 eintragen');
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
    const [ps, es, g, p, po] = await Promise.all([readAll('products'), readAll('entries'), readMeta('goals'), readMeta('profile'), readMeta('portions')]);
    ps.forEach((x) => S.products.set(x.id, x)); es.forEach((x) => S.entries.set(x.id, x)); S.goals = g || null; S.profile = p || null; S.portions = po || {};
    render(); backfill();
  } catch (e) { console.error(e); $('#view').innerHTML = '<p class="note bad">Der lokale Speicher lässt sich nicht öffnen. Im privaten Modus funktioniert die App nicht.</p>'; }
  navigator.serviceWorker?.register('sw.js').catch((e) => console.error('Service Worker', e));
})();
