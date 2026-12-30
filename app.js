import { FOODS } from './foods.js';
import * as C from './core.js';

const VERSION = '0.1.0';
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
const S = { products: new Map(), entries: new Map(), goals: null, profile: null, tab: 'log', page: null, date: dayKey(new Date()) };

function dayKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const dayDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const shift = (k, n) => { const d = dayDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
const today = () => dayKey(new Date());
function dayName(k) {
  if (k === today()) return 'Heute';
  if (k === shift(today(), -1)) return 'Gestern';
  return dayDate(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
}
const goals = () => S.goals || C.DEFAULT_GOALS;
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
const LBL = { kcal: 'Kalorien', p: 'Protein', f: 'Fett', c: 'Kohlenhydrate', s: 'Zucker' };
const bar = (v, g, thin) => `<div class="track ${thin ? 'thin' : ''}"><i style="width:${Math.min(100, pct(v, g))}%"></i></div>`;
function entryRow(e, act) {
  const x = C.scale(e.n, e.amount);
  return `<button class="item" data-act="${act}" data-v="${esc(e.id)}"><div class="grow"><b>${esc(e.name)}</b><span>${n1(e.amount)} ${e.unit}${e.brand ? ' · ' + esc(e.brand) : ''}</span></div>
  <div class="r"><b>${n0(x.kcal)} kcal</b><span>${n1(x.p)} g Protein</span></div></button>`;
}
function viewLog() {
  const es = dayEntries(), t = C.sum(es), g = goals(), rest = g.kcal - t.kcal;
  return dayBar() + `<section class="card"><div class="row between" style="align-items:flex-end"><div><div class="big">${n0(Math.abs(rest))}</div><div class="sub">${rest >= 0 ? 'kcal übrig' : 'kcal über dem Ziel'}</div></div>
  <div class="sub small" style="text-align:right">${n0(t.kcal)} gegessen<br>${n0(g.kcal)} Ziel</div></div><div style="margin-top:14px">${bar(t.kcal, g.kcal)}</div>
  <div class="macros">${[['p', 'Protein'], ['c', 'Kohlenh.'], ['f', 'Fett'], ['s', 'Zucker']].map(([k, l]) => `<div><b>${n0(t[k])}<small class="muted"> /${n0(g[k])}</small></b><span>${l}</span>${bar(t[k], g[k], 1)}</div>`).join('')}</div></section>
  ${S.goals ? '' : `<button class="banner" data-act="page" data-v="goals"><div class="grow"><b>Eigene Tagesziele festlegen</b><span>Bis dahin gelten die EU-Referenzmengen (2.000 kcal).</span></div>${chev}</button>`}
  <div class="acts"><button class="btn primary" data-act="scan">${I.scan}Barcode scannen</button><button class="btn" data-act="search">${I.search}Suchen</button><button class="btn" data-act="new">${I.plus}Neues Produkt</button></div>
  ${C.MEALS.map(([m, name]) => { const l = es.filter((e) => e.meal === m); return `<section class="meal"><div class="row between"><h2>${name}</h2><div class="row">${l.length ? `<span class="sub">${n0(C.sum(l).kcal)} kcal</span>` : ''}<button class="icon-btn" data-act="search" data-meal="${m}" aria-label="Zu ${name} hinzufügen">${I.plus}</button></div></div>
  ${l.length ? `<div class="list">${l.map((e) => entryRow(e, 'entry')).join('')}</div>` : '<p class="none">Noch nichts eingetragen</p>'}</section>`; }).join('')}`;
}
function radar(t, g) {
  const cx = 180, cy = 165, R = 105, ax = C.NUTS;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r]; };
  const poly = (f) => ax.map((k, i) => pt(i, f(k)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const val = (k) => Math.min(1.12, pct(t[k], g[k]) / 100);
  const pos = [[180, 26, 'middle'], [286, 118, 'start'], [246, 276, 'start'], [114, 276, 'end'], [74, 118, 'end']];
  const alt = ax.map((k) => `${LBL[k]} ${n0(pct(t[k], g[k]))} Prozent`).join(', ');
  return `<div class="card radar"><svg viewBox="-20 0 400 318" role="img" aria-label="Anteil am Tagesziel: ${alt}">
  ${[.25, .5, .75, 1].map((r) => `<polygon points="${poly(() => r)}" fill="${r === 1 ? '#242424' : 'none'}" stroke="${r === 1 ? '#6a6a6a' : '#3e3e3e'}"/>`).reverse().join('')}
  ${ax.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 1)[0]}" y2="${pt(i, 1)[1]}" stroke="#3e3e3e"/>`).join('')}
  <polygon points="${poly(val)}" fill="rgba(255,122,26,.22)" stroke="#ff7a1a" stroke-width="3" stroke-linejoin="round"/>
  ${ax.map((k, i) => { const [x, y] = pt(i, val(k)); return `<circle cx="${x}" cy="${y}" r="4" fill="#ff7a1a"/>`; }).join('')}
  ${ax.map((k, i) => { const [x, y, a] = pos[i]; return `<text x="${x}" y="${y}" text-anchor="${a}" fill="#fff" font-size="13" font-weight="700">${LBL[k] === 'Kohlenhydrate' ? 'Kohlenh.' : LBL[k]}<tspan x="${x}" dy="16" fill="#b3b3b3" font-weight="500">${n0(pct(t[k], g[k]))} %</tspan></text>`; }).join('')}
  </svg></div>`;
}
function viewStats() {
  const es = dayEntries(), t = C.sum(es), g = goals();
  return dayBar() + radar(t, g) + `<p class="muted small" style="margin:8px 2px 0">Äußerer Ring = 100 % vom Tagesziel. Bei Zucker ist das eine Obergrenze.</p>
  <h2 class="h-sec">Nährwerte</h2><div class="list">${C.NUTS.map((k) => `<div class="item" style="cursor:default"><div class="grow"><b>${LBL[k]}</b></div><div class="r"><b>${n0(t[k])} / ${n0(g[k])} ${k === 'kcal' ? 'kcal' : 'g'}</b></div></div>`).join('')}</div>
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
    <section class="card"><h3>Wie Tagesziele berechnet werden</h3><p>Grundumsatz nach Mifflin-St. Jeor mal Aktivität. Abnehmen −400 kcal, Aufbauen +250 kcal. Protein 1,8 g und Fett bis 0,9 g pro kg Körpergewicht, der Rest sind Kohlenhydrate. Das ist eine Schätzung, kein medizinischer Rat.</p></section></div>`;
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
  <form class="card" id="goals"><h3>Deine Ziele pro Tag</h3><div class="grid2" style="margin-top:12px">${C.NUTS.map((k) => `<label class="field ${k === 'kcal' ? 'span2' : ''}">${LBL[k]} in ${k === 'kcal' ? 'kcal' : 'g'}${k === 's' ? ' (höchstens)' : ''}<input class="inp" name="${k}" inputmode="numeric" value="${g[k]}"></label>`).join('')}</div>
  <button class="btn primary full" style="margin-top:14px">Ziele speichern</button></form></div>`;
}
function productList(q) {
  const l = rank([...S.products.values()], q).slice(0, 100);
  return l.length ? `<div class="list">${l.map((p) => prodRow(p, 'edit')).join('')}</div>` : `<p class="none" style="margin-top:14px">${S.products.size ? 'Kein Treffer' : 'Noch keine Produkte. Gescannte und selbst angelegte Produkte erscheinen hier.'}</p>`;
}
const prodRow = (p, act) => `<button class="item" data-act="${act}" data-v="${esc(p.id)}"><div class="grow"><b>${esc(p.name)}</b><span>${p.brand ? esc(p.brand) + ' · ' : ''}${n1(p.n.p)} g Protein</span></div><div class="r"><b>${n0(p.n.kcal)} kcal</b><span>pro 100 ${p.unit}</span></div></button>`;
function rank(list, q) {
  const w = C.norm(q).split(' ').filter(Boolean);
  if (!w.length) return list.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return list.map((p) => { const n = C.norm(p.name), all = n + ' ' + C.norm(p.brand) + ' ' + (p.ean || ''); return w.every((x) => all.includes(x)) ? [p, (n.startsWith(w[0]) ? 0 : n.includes(' ' + w[0]) ? 1 : 2) + n.length / 1000] : null; })
    .filter(Boolean).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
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
  sheet(head('Lebensmittel suchen') + `<input class="inp" id="q" type="search" placeholder="z. B. Banane, Skyr, Reis" aria-label="Lebensmittel suchen" autocomplete="off" enterkeyhint="search">
  <div class="scroll" id="hits"></div><div class="two" style="margin-top:12px"><button class="btn" data-act="scan" data-keep="1">${I.scan}Scannen</button><button class="btn" data-act="new" data-keep="1">${I.plus}Neu</button></div>`, { tall: true });
  hits(''); $('#q').focus();
}
function hits(q) {
  let l, cap = '';
  if (!C.norm(q)) {
    const seen = new Set(); l = [];
    for (const e of [...S.entries.values()].sort((a, b) => b.at - a.at)) { if (seen.has(e.pid)) continue; seen.add(e.pid); const p = getProduct(e.pid); if (p) l.push(p); if (l.length >= 25) break; }
    cap = l.length ? 'Zuletzt gegessen' : 'Tippe einen Namen ein. Häufiges erscheint später hier.';
  } else l = rank([...S.products.values(), ...FOODS], q).slice(0, 40);
  $('#hits').innerHTML = (cap ? `<p class="sub small">${cap}</p>` : '') + (l.length ? `<div class="list">${l.map((p) => prodRow(p, 'pick')).join('')}</div>` : cap ? '' : '<p class="none">Kein Treffer. Scanne den Barcode oder lege ein neues Produkt an.</p>');
}
let cur = null; // geöffnete Menge: { product, entry, meal }
function openAmount(product, entry) {
  const last = [...S.entries.values()].filter((e) => e.pid === product.id).sort((a, b) => b.at - a.at)[0];
  const amount = entry ? entry.amount : last ? last.amount : product.portion || 100;
  cur = { product, entry, meal: entry ? entry.meal : ctx.meal || defMeal() };
  const ch = []; if (product.portion) for (const f of [1, 2, 0.5]) ch.push([product.portion * f, f === 1 ? `${product.portionName} (${n1(product.portion)} ${product.unit})` : f === 2 ? 'doppelt' : 'halb']);
  if (product.portion !== 100) ch.push([100, '100 ' + product.unit]);
  sheet(head(product.name, `${product.brand ? esc(product.brand) + ' · ' : ''}${n0(product.n.kcal)} kcal pro 100 ${product.unit}${entry ? '' : ' · ' + dayName(S.date)}`) + `
  <div class="amount"><button data-act="step" data-v="-10" aria-label="10 weniger">−</button><label><input id="amt" inputmode="decimal" value="${String(amount).replace('.', ',')}" aria-label="Menge in ${product.unit}"><span>${product.unit}</span></label><button data-act="step" data-v="10" aria-label="10 mehr">+</button></div>
  <div class="chips">${ch.map(([v, l]) => `<button class="chip" data-act="amt" data-v="${v}">${esc(l)}</button>`).join('')}</div>
  <div class="card" style="background:var(--bg2)"><div class="five" id="five"></div></div>
  ${product.n.s === null ? '<p class="note">Zucker ist bei diesem Produkt nicht bekannt und fehlt in der Summe.</p>' : ''}
  <div class="chips" role="group" aria-label="Mahlzeit">${C.MEALS.map(([k, l]) => `<button class="chip" data-act="meal" data-v="${k}" aria-pressed="${k === cur.meal}">${l}</button>`).join('')}</div>
  <button class="btn primary full" data-act="save-entry" id="saveE">${entry ? 'Änderung speichern' : 'Hinzufügen'}</button>
  ${entry ? '<button class="btn ghost danger full" data-act="del-entry">Eintrag löschen</button>' : S.products.has(product.id) ? `<button class="btn ghost full" data-act="edit" data-v="${esc(product.id)}">Nährwerte korrigieren</button>` : ''}`);
  five();
}
const amt = () => { const v = C.num($('#amt').value); return v > 0 && v <= 10000 ? v : null; };
function five() {
  const a = amt(), x = C.scale(cur.product.n, a || 0);
  $('#five').innerHTML = [['kcal', 'kcal'], ['p', 'Protein'], ['f', 'Fett'], ['c', 'Kohlenh.'], ['s', 'Zucker']].map(([k, l]) => `<div><b>${k === 's' && cur.product.n.s === null ? '–' : k === 'kcal' ? n0(x[k]) : n1(x[k])}</b><span>${l}</span></div>`).join('');
  $('#saveE').disabled = !a;
}
async function saveEntry() {
  const a = amt(); if (!a) return;
  const { product: p, entry, meal } = cur;
  const e = entry ? { ...entry, amount: a, meal } : { id: uid(), date: S.date, meal, pid: p.id, name: p.name, brand: p.brand, unit: p.unit, amount: a, n: { ...p.n }, at: Date.now() };
  const store = !entry && p.src !== 'base' && !S.products.has(p.id); // gescanntes Produkt lokal merken
  $('#saveE').disabled = true;
  try { await write((ps, es) => { es.put(e); if (store) ps.put(p); }); } catch (err) { $('#saveE').disabled = false; return fail(err); }
  S.entries.set(e.id, e); if (store) S.products.set(p.id, p);
  navigator.storage?.persist?.().catch(() => {});
  render(); closeSheet(); toast(entry ? 'Geändert' : `${p.name} eingetragen`);
}
async function delEntry() {
  const e = cur.entry;
  try { await write((_, es) => es.delete(e.id)); } catch (err) { return fail(err); }
  S.entries.delete(e.id); render(); closeSheet();
  toast('Eintrag gelöscht', 'Rückgängig', async () => { try { await write((_, es) => es.put(e)); S.entries.set(e.id, e); render(); } catch (err) { fail(err); } });
}

/* ---------- Scanner ---------- */
let zx = null;
function loadZx() {
  return zx ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'vendor/zxing-reader.js'; s.onerror = () => no(new Error('Scanner konnte nicht geladen werden'));
    s.onload = () => { const Z = globalThis.ZXingWASM; Promise.resolve(Z.prepareZXingModule({ overrides: { locateFile: (f) => new URL('vendor/' + f, document.baseURI).href }, fireImmediately: true })).then(() => ok(Z), no); };
    document.head.append(s);
  }).catch((e) => { zx = null; throw e; });
}
async function decode(img) {
  const Z = await loadZx();
  for (const r of await Z.readBarcodes(img, { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 1 })) { const e = C.cleanEan(r.text); if (e) return e; }
  return null;
}
async function openScan() {
  let on = true, stream = null;
  sheet(head('Barcode scannen') + `<div class="cam off" id="cam"><video playsinline muted></video><div class="msg" id="camMsg">Kamera startet …</div></div>
  <form class="row" id="eanForm"><input class="inp grow" id="ean" inputmode="numeric" placeholder="Oder Nummer eintippen" aria-label="Barcode-Nummer" autocomplete="off"><button class="btn">Suchen</button></form>
  <div class="two"><button class="btn" data-act="scan-photo">Foto wählen</button><button class="btn" data-act="torch" id="torch" hidden>${I.torch}Licht</button></div>`,
  { onclose: () => { on = false; stream?.getTracks().forEach((t) => t.stop()); } });
  const v = $('#cam video'), msg = $('#camMsg'), cam = $('#cam');
  const say = (t) => { if (on) { msg.hidden = false; msg.textContent = t; cam.classList.add('off'); } };
  if (!navigator.mediaDevices?.getUserMedia) return say('Hier ist keine Kamera verfügbar. Tippe die Nummer ein oder wähle ein Foto.');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } } });
    if (!on) return stream.getTracks().forEach((t) => t.stop());
    v.srcObject = stream; await v.play(); await loadZx();
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    return say(e.name === 'NotAllowedError' ? 'Die Kamera ist nicht freigegeben. Erlaube sie in den Browser-Einstellungen oder tippe die Nummer ein.' : 'Die Kamera lässt sich nicht starten. Tippe die Nummer ein oder wähle ein Foto.');
  }
  if (!on) return;
  msg.hidden = true; cam.classList.remove('off');
  const track = stream.getVideoTracks()[0];
  if (track.getCapabilities?.().torch) { const b = $('#torch'); let lit = false; b.hidden = false; b.onclick = () => { lit = !lit; track.applyConstraints({ advanced: [{ torch: lit }] }).catch(() => {}); }; }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let prev = null;
  while (on) {
    if (v.videoWidth) {
      cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0);
      let e = null; try { e = await decode(cx.getImageData(0, 0, cv.width, cv.height)); } catch (err) { return say(err.message); }
      if (!on) return;
      if (e && e === prev) { navigator.vibrate?.(60); return lookup(e); } // zweimal gleich gelesen
      prev = e;
    }
    await new Promise((r) => setTimeout(r, 120));
  }
}
const ERR = { offline: 'Keine Verbindung. Bekannte Produkte funktionieren auch offline, neue brauchen Internet.', server: 'Open Food Facts antwortet gerade nicht. Versuche es gleich noch einmal.' };
async function lookup(ean) {
  const own = S.products.get('e:' + ean); if (own) return openAmount(own);
  let alive = true;
  sheet(head('Produkt wird gesucht', ean) + '<p class="sub">Frage Open Food Facts …</p>', { onclose: () => { alive = false; } });
  let off = null, err = null;
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name,product_name_de,brands,quantity,serving_quantity,nutriments`, { signal: AbortSignal.timeout(10000) });
    if (r.ok) { const j = await r.json(); if (j.product) off = C.fromOff(j.product, ean); } else if (r.status !== 404) err = 'server';
  } catch (e) { err = navigator.onLine && e.name === 'TimeoutError' ? 'server' : 'offline'; }
  if (!alive) return;
  if (err) return sheet(head('Nicht nachgeschlagen', ean) + `<p class="note warn">${ERR[err]}</p><button class="btn primary full" data-act="lookup" data-v="${ean}">Erneut versuchen</button><button class="btn full" data-act="new" data-ean="${ean}" data-keep="1">Produkt selbst anlegen</button>`);
  if (off) {
    const { product, errors } = C.cleanProduct(off);
    if (!errors.length) return openAmount(product);
    return openForm(off, { title: 'Angaben ergänzen', info: 'Open Food Facts kennt das Produkt, aber nicht alle Werte. Bitte von der Packung übernehmen.' });
  }
  sheet(head('Unbekanntes Produkt', ean) + `<p class="sub">Dieser Barcode steht noch nicht in der Datenbank. Lege das Produkt einmal an, danach erkennt die App es immer.</p><button class="btn primary full" data-act="new" data-ean="${ean}" data-keep="1">${I.plus}Produkt hinzufügen</button><button class="btn full" data-act="scan" data-keep="1">Nochmal scannen</button>`);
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
function openForm(raw, { title, info, warn, edit } = {}) {
  const { product: p, warnings } = C.cleanProduct({ name: '', ...raw });
  form = { edit, src: p.src, from: draft.from, at: p.at };
  const v = (x) => x === null || x === undefined ? '' : esc(String(x).replace('.', ','));
  const w = [warn, ...warnings.filter((x) => raw.name)].filter(Boolean).map(esc);
  sheet(head(title || 'Neues Produkt', info) + (w.length ? `<p class="note warn">${w.join('<br>')}</p>` : '') + `<form id="pform" class="grid2">
  <label class="field span2">Name<input class="inp" name="name" value="${esc(p.name)}" maxlength="80"></label>
  <label class="field">Marke<input class="inp" name="brand" value="${esc(p.brand)}" maxlength="60"></label>
  <label class="field">Barcode<input class="inp" name="ean" inputmode="numeric" value="${esc(p.ean)}" placeholder="freiwillig"></label>
  <label class="field span2">Einheit<select class="inp" name="unit">${opts([['g', 'Gramm (g)'], ['ml', 'Milliliter (ml)']], p.unit)}</select></label>
  <b class="span2">Pro 100 g oder ml</b>
  ${C.NUTS.map((k) => `<label class="field ${k === 'kcal' ? 'span2' : ''}">${LBL[k]} in ${k === 'kcal' ? 'kcal' : 'g'}<input class="inp" name="${k}" inputmode="decimal" value="${v(p.n[k])}"></label>`).join('')}
  <b class="span2">Portion (freiwillig)</b>
  <label class="field">Bezeichnung<input class="inp" name="portionName" value="${esc(p.portionName)}" placeholder="z. B. 1 Riegel" maxlength="30"></label>
  <label class="field">Menge<input class="inp" name="portion" inputmode="decimal" value="${v(p.portion)}"></label>
  <p class="note bad span2" id="pErr" hidden role="alert"></p>
  <button class="btn primary span2">Produkt speichern</button></form>${edit ? '<button class="btn ghost danger full" data-act="del-product">Produkt löschen</button>' : ''}`);
}
async function saveForm(f) {
  const d = Object.fromEntries(new FormData(f)), e = $('#pErr'), bad = (t) => { e.hidden = false; e.textContent = t; e.scrollIntoView({ block: 'nearest' }); };
  const { product, errors } = C.cleanProduct({ name: d.name, brand: d.brand, ean: d.ean.trim() || null, unit: d.unit, portion: d.portion, portionName: d.portionName, n: Object.fromEntries(C.NUTS.map((k) => [k, d[k]])), src: form.src, at: form.at });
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
  if (kind === 'all') Object.assign(o, { eintraege: [...S.entries.values()], ziele: S.goals, profil: S.profile });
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
  if (!S.goals && j.ziele) { const c = Object.fromEntries(C.NUTS.map((k) => [k, C.num(j.ziele[k])])); if (C.NUTS.every((k) => c[k] > 0 && c[k] <= 20000)) g = c; }
  if (!S.profile && j.profil) prof = cleanProfile(j.profil);
  try { await write((ps, es, me) => { m.add.forEach((p) => ps.put(p)); newE.forEach((e) => es.put(e)); if (g) me.put(g, 'goals'); if (prof) me.put(prof, 'profile'); }); } catch (err) { return fail(err); }
  m.add.forEach((p) => S.products.set(p.id, p)); newE.forEach((e) => S.entries.set(e.id, e)); if (g) S.goals = g; if (prof) S.profile = prof;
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
  day(b) { const d = shift(S.date, Number(b.dataset.v)); if (d <= today()) { S.date = d; render(); } }, today() { S.date = today(); render(); },
  search(b) { ctx.meal = b.dataset.meal || null; openSearch(); },
  scan(b) { if (!b.dataset.keep) ctx.meal = null; openScan(); },
  new(b) { if (!b.dataset.keep) ctx.meal = null; openNew(b.dataset.ean, b.dataset.v); },
  pick(b) { openAmount(getProduct(b.dataset.v)); },
  entry(b) { const e = S.entries.get(b.dataset.v); openAmount({ id: e.pid, name: e.name, brand: e.brand, unit: e.unit, n: e.n, portion: getProduct(e.pid)?.portion || null, portionName: getProduct(e.pid)?.portionName || '' }, e); },
  step(b) { $('#amt').value = String(Math.max(1, Math.round(((C.num($('#amt').value) || 0) + Number(b.dataset.v)) * 10) / 10)).replace('.', ','); five(); },
  amt(b) { $('#amt').value = b.dataset.v.replace('.', ','); five(); },
  meal(b) { cur.meal = b.dataset.v; b.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b)); },
  'save-entry': saveEntry, 'del-entry': delEntry,
  lookup(b) { lookup(b.dataset.v); },
  'scan-photo'() { pickFile('image/*', async (f) => { try { const e = await decode(f); if (e) lookup(e); else toast('Kein Barcode auf dem Foto erkannt'); } catch (err) { console.error(err); toast('Das Foto ist nicht lesbar'); } }); },
  async 'copy-prompt'() { toast(await copy(C.buildPrompt(draft.ean)) ? 'Prompt kopiert. Jetzt in deine KI einfügen.' : 'Kopieren wurde vom Browser blockiert'); },
  'use-reply': useReply, manual() { openForm({ ean: draft.ean }, {}); },
  edit(b) { openForm(S.products.get(b.dataset.v), { title: 'Produkt bearbeiten', info: 'Frühere Tagebuch-Einträge bleiben unverändert.', edit: b.dataset.v }); },
  'del-product': delProduct,
  export(b) { openExport(b.dataset.v); }, download(b) { download(b.dataset.v); },
  share() { navigator.share({ files: [$('#panel').shareFile] }).then(closeSheet, (e) => { if (e.name !== 'AbortError') toast('Teilen hat nicht geklappt. Nutze „Datei speichern“.'); }); },
  import() { pickFile('.json,.txt,application/json,text/plain', importFile); }
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act]) A[b.dataset.act](b); });
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'q') hits(t.value); else if (t.id === 'amt') five(); else if (t.id === 'pq') $('#plist').innerHTML = productList(t.value); });
document.addEventListener('focusin', (e) => { if (e.target.id === 'amt') e.target.select(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); if (e.key === 'Enter' && e.target.id === 'amt') saveEntry(); });
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'eanForm') { const c = C.cleanEan($('#ean').value); return c ? lookup(c) : toast('Die Nummer ist kein gültiger Barcode. Prüfe die Ziffern.'); }
  if (f.id === 'pform') return saveForm(f);
  const d = Object.fromEntries(new FormData(f));
  if (f.id === 'calc') {
    const p = cleanProfile(d), o = $('#tdee');
    if (!p) { o.className = 'small note bad'; o.textContent = 'Bitte Alter (18–100), Größe (120–230 cm) und Gewicht (35–300 kg) prüfen.'; return; }
    const r = C.calcGoals(p); for (const k of C.NUTS) $(`#goals [name=${k}]`).value = r.goals[k];
    o.className = 'small sub'; o.textContent = `Geschätzter Verbrauch: ${n0(r.tdee)} kcal am Tag. Der Vorschlag steht unten, passe ihn bei Bedarf an und speichere.`;
    try { await write((_, __, me) => me.put(p, 'profile')); S.profile = p; } catch (err) { fail(err); }
  }
  if (f.id === 'goals') {
    const g = Object.fromEntries(C.NUTS.map((k) => [k, C.num(d[k])]));
    if (!C.NUTS.every((k) => g[k] > 0 && g[k] <= (k === 'kcal' ? 10000 : 1500))) return toast('Bitte alle Ziele als Zahl über 0 eintragen');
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
    const [ps, es, g, p] = await Promise.all([readAll('products'), readAll('entries'), readMeta('goals'), readMeta('profile')]);
    ps.forEach((x) => S.products.set(x.id, x)); es.forEach((x) => S.entries.set(x.id, x)); S.goals = g || null; S.profile = p || null;
    render();
  } catch (e) { console.error(e); $('#view').innerHTML = '<p class="note bad">Der lokale Speicher lässt sich nicht öffnen. Im privaten Modus funktioniert die App nicht.</p>'; }
  navigator.serviceWorker?.register('sw.js').catch((e) => console.error('Service Worker', e));
})();
