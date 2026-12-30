// Rechenkern ohne Oberfläche: Barcodes, Produktprüfung, KI-Antwort, Import, Ziele.
export const NUTS = ['kcal', 'p', 'f', 'c', 's'];
export const MORE = ['fb', 'sf', 'sa']; // Ballaststoffe, gesättigte Fettsäuren, Salz: dürfen fehlen
export const ALL = [...NUTS, ...MORE];

export function norm(s) {
  return String(s ?? '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
// Zahl aus "12,5 g", "<0,5", 12.5 ... sonst null
export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  let t = v.trim().replace(/^[<≤~]\s*/, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const m = t.match(/^-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}
export function eanOk(d) {
  if (!/^(\d{8}|\d{13})$/.test(d)) return false;
  let sum = 0;
  for (let i = d.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += Number(d[i]) * w;
  return (10 - (sum % 10)) % 10 === Number(d.at(-1));
}
// Einheitliche Schreibweise, UPC-A (12 Stellen) wird zu EAN-13. Ungültig: null
export function cleanEan(v) {
  let d = String(v ?? '').replace(/\D/g, '');
  if (d.length === 12) d = '0' + d;
  if (d.length === 14 && d[0] === '0') d = d.slice(1);
  return eanOk(d) && !/^0+$/.test(d) ? d : null;
}
const text = (v, max) => (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/\s+/g, ' ').trim().slice(0, max) : '';
const r1 = (x) => Math.round(x * 10) / 10;

export const keyOf = (p) => p.ean ? 'e:' + p.ean : 'n:' + norm(p.name) + '|' + norm(p.brand);

// Nimmt das interne Format und das KI-Format an, prüft und vereinheitlicht.
export function cleanProduct(raw) {
  const errors = [], warnings = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { product: null, errors: ['Kein Produkt erkannt'], warnings };
  const src = raw.n || raw.pro_100 || raw.pro100 || {};
  const pick = (...k) => { for (const x of k) if (src[x] !== undefined && src[x] !== null && src[x] !== '') return num(src[x]); return null; };
  const n = {
    kcal: pick('kcal', 'kalorien'), p: pick('p', 'eiweiss', 'eiweiß', 'protein'), f: pick('f', 'fett'),
    c: pick('c', 'kohlenhydrate'), s: pick('s', 'zucker'),
    fb: pick('fb', 'ballaststoffe'), sf: pick('sf', 'gesaettigte_fettsaeuren', 'gesättigte_fettsäuren'), sa: pick('sa', 'salz')
  };
  const name = text(raw.name, 80), brand = text(raw.brand ?? raw.marke, 60);
  const eanRaw = raw.ean ?? raw.barcode, ean = cleanEan(eanRaw);
  if (eanRaw && !ean) warnings.push('Der Barcode ist ungültig (Prüfziffer passt nicht).');
  if (!norm(name)) errors.push('Name fehlt');
  const label = { kcal: 'Kalorien', p: 'Eiweiß', f: 'Fett', c: 'Kohlenhydrate', s: 'Zucker', fb: 'Ballaststoffe', sf: 'Gesättigte Fettsäuren', sa: 'Salz' };
  for (const k of ALL) {
    if (n[k] === null) { if (MORE.includes(k)) continue; if (k === 's') warnings.push('Zucker ist nicht angegeben.'); else errors.push(label[k] + ' fehlt'); continue; }
    if (n[k] < 0 || n[k] > (k === 'kcal' ? 950 : 100)) errors.push(label[k] + ' pro 100 ist unmöglich');
    n[k] = k === 'sa' ? Math.round(n[k] * 100) / 100 : r1(n[k]);
  }
  if (!errors.length) {
    if (n.p + n.f + n.c > 105) errors.push('Eiweiß, Fett und Kohlenhydrate ergeben über 100 g');
    if (n.s !== null && n.s > n.c + 0.5) errors.push('Zucker ist höher als Kohlenhydrate');
    if (n.sf !== null && n.sf > n.f + 0.5) errors.push('Gesättigte Fettsäuren sind höher als Fett');
    const est = 4 * n.p + 4 * n.c + 9 * n.f;
    if (Math.abs(est - n.kcal) > Math.max(40, 0.25 * est)) warnings.push('Kalorien passen nicht gut zu den Nährwerten. Bitte prüfen, ob kcal statt kJ und die Spalte „pro 100“ gemeint ist.');
  }
  const unitRaw = String(raw.unit ?? raw.einheit ?? 'g').toLowerCase();
  let portion = num(raw.portion ?? raw.portion_menge);
  if (!(portion > 0 && portion <= 5000)) portion = null;
  const product = {
    ean, name, brand, unit: unitRaw === 'ml' ? 'ml' : 'g', portion: portion && r1(portion),
    portionName: text(raw.portionName ?? raw.portion_name, 30) || (portion ? '1 Portion' : ''),
    n, src: ['off', 'ki', 'manual'].includes(raw.src) ? raw.src : 'manual', at: num(raw.at) || Date.now()
  };
  product.id = keyOf(product);
  return { product, errors, warnings };
}

// Holt das JSON aus einer KI-Antwort, auch mit Text drumherum.
export function parseReply(t) {
  const s = String(t ?? '').replace(/[“”„‟]/g, '"').replace(/\u00a0/g, ' ');
  const tryParse = (x) => { for (const y of [x, x.replace(/,\s*([}\]])/g, '$1')]) { try { return JSON.parse(y); } catch { /* nächster Versuch */ } } };
  const cand = [];
  for (const m of s.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)) cand.push(m[1]);
  const a = s.search(/[[{]/), b = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (a >= 0 && b > a) cand.push(s.slice(a, b + 1));
  const o = s.indexOf('{'), e = s.lastIndexOf('}');
  if (o >= 0 && e > o) cand.push(s.slice(o, e + 1));
  for (const x of cand) {
    const j = tryParse(x.trim());
    if (j && typeof j === 'object') return Array.isArray(j) ? j[0] : (j.produkt || j);
  }
  return null;
}

export function fromOff(p, ean) {
  const u = p.nutriments || {}, g = (k) => num(u[k + '_100g']);
  let kcal = g('energy-kcal');
  if (kcal === null) { const kj = g('energy-kj') ?? g('energy'); if (kj !== null) kcal = kj / 4.184; }
  const portion = num(p.serving_quantity);
  return {
    ean, name: p.product_name_de || p.product_name || '', brand: String(p.brands || '').split(',')[0],
    unit: /\d\s*(ml|cl|dl|l)\b/i.test(p.quantity || '') ? 'ml' : 'g', portion, portionName: portion ? '1 Portion' : '',
    n: { kcal, p: g('proteins'), f: g('fat'), c: g('carbohydrates'), s: g('sugars'), fb: g('fiber'), sf: g('saturated-fat'), sa: g('salt') }, src: 'off'
  };
}

// Bekannte Produkte überspringen, unbekannte hinzufügen.
export function mergeProducts(existingIds, list) {
  const seen = new Set(existingIds), add = [];
  let skipped = 0, invalid = 0;
  for (const raw of Array.isArray(list) ? list : []) {
    const { product, errors } = cleanProduct(raw);
    if (errors.length) { invalid++; continue; }
    if (seen.has(product.id)) { skipped++; continue; }
    seen.add(product.id); add.push(product);
  }
  return { add, skipped, invalid };
}

export const MEALS = [['fr', 'Frühstück'], ['mi', 'Mittagessen'], ['ab', 'Abendessen'], ['sn', 'Zwischenmahlzeiten']];
export function cleanEntry(e) {
  if (!e || typeof e !== 'object' || !/^[\w-]{4,64}$/.test(e.id) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return null;
  const amount = num(e.amount), name = text(e.name, 80);
  if (!(amount > 0 && amount <= 10000) || !name || !e.n) return null;
  const n = {};
  for (const k of ALL) { const v = num(e.n[k]); if (v === null && !['s', ...MORE].includes(k)) return null; if (v !== null && (v < 0 || v > 950)) return null; n[k] = v; }
  return { id: e.id, date: e.date, meal: MEALS.some((m) => m[0] === e.meal) ? e.meal : 'sn', pid: text(e.pid, 200), name, brand: text(e.brand, 60), amount, unit: e.unit === 'ml' ? 'ml' : 'g', n, at: num(e.at) || 0, count: num(e.count) > 0 ? num(e.count) : null, piece: text(e.piece, 30) };
}
const PL = { Scheibe: 'Scheiben', Portion: 'Portionen', Glas: 'Gläser', Kugel: 'Kugeln', Flasche: 'Flaschen', Dose: 'Dosen', Tasse: 'Tassen', Schale: 'Schalen', Pizza: 'Pizzen', Zehe: 'Zehen', Stange: 'Stangen', Filet: 'Filets', Packung: 'Packungen' };
export const plural = (l, n) => n === 1 ? l : PL[l] || (/^\d/.test(l) ? '× ' + l : l);
export const scale = (n, amount) => Object.fromEntries(ALL.map((k) => [k, (n[k] ?? 0) * amount / 100]));
export function sum(entries) {
  const t = Object.fromEntries(ALL.map((k) => [k, 0]));
  for (const e of entries) { const x = scale(e.n, e.amount); for (const k of ALL) t[k] += x[k]; }
  return t;
}

// Referenzmengen der EU für einen durchschnittlichen Erwachsenen
// Grenzen nach WHO, Healthy diet (Stand 26.01.2026): freier Zucker und gesättigte Fettsäuren je höchstens 10 % der Energie,
// Salz unter 5 g, Ballaststoffe ab 25 g, Fett 15–30 %, Kohlenhydrate 45–75 %, Protein ab 10 %. pmin = Protein-Mindestwert.
export const moreGoals = (kcal) => ({ s: Math.round(kcal * 0.1 / 4), sf: Math.round(kcal * 0.1 / 9), sa: 5, fb: 25, pmin: Math.round(kcal * 0.1 / 4) });
export const whoRange = (kcal) => ({ f: [kcal * 0.15 / 9, kcal * 0.3 / 9].map(Math.round), c: [kcal * 0.45 / 4, kcal * 0.75 / 4].map(Math.round) });
export const GOALS = ['kcal', 'p', 'pmin', 'c', 'f', 's', 'sa', 'sf', 'fb'];
export const DEFAULT_GOALS = { kcal: 2000, p: 50, f: 67, c: 299, ...moreGoals(2000), who: 1 };
// Vor 0.4.0 gespeicherte Ziele einmalig auf die WHO-Grenzen umstellen. Kalorien und Protein bleiben.
export function whoGoals(g) {
  if (g.who) return g;
  const m = moreGoals(g.kcal), cap = whoRange(g.kcal).f[1], o = { ...g, ...m, pmin: Math.min(g.p, m.pmin), who: 1 };
  if (g.f > cap) { o.f = cap; o.c = Math.round(g.c + (g.f - cap) * 9 / 4); }
  return o;
}
// Aktivitäten pro Woche: Stelle 0 bis 7, Stelle 8 heißt „7+“. Gleichmäßig von 1,2 (kein Sport) bis 1,9 (täglich und mehr).
// Die früheren Stufen 1,2 / 1,375 / 1,55 / 1,725 liegen genau auf 0, 2, 4 und 6, alte Profile passen also weiter.
// Leisten auf der Erfassen-Seite, [Minimum, Maximum]: Protein hat beides, Ballaststoffe nur ein Minimum, alle anderen nur ein Maximum.
export const BARS = ['p', 'c', 'f', 'fb', 's', 'sf', 'sa'];
export const barRange = (k, g) => k === 'p' ? [Math.min(g.pmin ?? g.p, g.p), g.p] : k === 'fb' ? [g.fb, null] : [null, g[k]];
// Lage in Prozent der Breite. Protein ist genau beim Maximum voll, sonst bleibt rechts Platz, damit man ein Überschreiten sieht.
export function nutBar(k, v, g) {
  const [min, max] = barRange(k, g), at = (x) => Math.min(100, Math.max(0, x / (k === 'p' ? max : (max ?? min) * 1.3) * 100)), r = (x) => k === 'sa' ? Math.round(x * 10) / 10 : Math.round(x), over = max !== null && r(v) > r(max);
  const color = min === null ? (over ? 'red' : v >= 0.9 * max ? 'yellow' : 'green') : over ? 'yellow' : r(v) >= r(min) ? 'green' : v >= 0.7 * min ? 'yellow' : 'red';
  const say = over ? 'over' : min === null ? 'left' : r(v) >= r(min) ? 'in' : 'under';
  return { min, max, color, say, at: at(v), from: min === null ? null : at(min), to: max === null ? 100 : at(max), diff: Math.abs(r(say === 'under' || max === null ? min : max) - r(v)) };
}
export const ACT = Array.from({ length: 9 }, (_, i) => Math.round((1.2 + 0.0875 * i) * 10000) / 10000);
export const times = (act) => { const i = ACT.indexOf(Number(act)); return i < 0 ? 2 : i; };
export const timesText = (i) => Number(i) === 0 ? 'Kein Sport' : Number(i) > 7 ? '7+ pro Woche' : `${i}× pro Woche`;
export const AIMS = [['cut', 'Abnehmen', -400, 1.8], ['keep', 'Gewicht halten', 0, 1.8], ['bulk', 'Muskelaufbau', 300, 2], ['defi', 'Defi-Phase', -400, 2, 1.6]]; // kcal, Protein g/kg, Protein-Minimum g/kg
// Mifflin-St.-Jeor-Formel, Protein je nach Ziel, Fett 0,9 g/kg innerhalb von 15–30 % der Energie, Rest Kohlenhydrate
export function calcGoals({ sex, weight, height, age, act, aim }) {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === 'm' ? 5 : -161);
  const tdee = bmr * act, [, , delta, prot, least] = AIMS.find((a) => a[0] === aim);
  const floor = sex === 'm' ? 1500 : 1200;
  const kcal = Math.round(Math.max(delta < 0 ? Math.min(floor, tdee) : 0, tdee + delta) / 10) * 10;
  // Defi-Phase: Die Studien gelten für Menschen ohne starkes Übergewicht, deshalb zählt das Gewicht nur bis BMI 30
  const ref = least ? Math.min(weight, 30 * (height / 100) ** 2) : weight;
  const p = Math.round(prot * ref), [lo, hi] = whoRange(kcal).f, f = Math.round(Math.min(hi, Math.max(lo, 0.9 * weight)));
  return { tdee: Math.round(tdee), goals: { kcal, p, f, c: Math.max(0, Math.round((kcal - 4 * p - 9 * f) / 4)), ...moreGoals(kcal), ...(least && { pmin: Math.round(least * ref) }), who: 1 } };
}

export function buildPrompt(ean) {
  return `Ich schicke dir zwei Fotos eines Lebensmittels: 1. die Nährwerttabelle, 2. den Strichcode (Barcode).
Lies die Angaben ab und antworte NUR mit einem JSON-Codeblock in genau diesem Format, ohne weiteren Text:

{
  "barcode": "4001234567890",
  "name": "Produktname",
  "marke": "Hersteller oder leer",
  "einheit": "g",
  "portion_menge": 30,
  "portion_name": "1 Portion",
  "pro_100": { "kcal": 0, "eiweiss": 0, "fett": 0, "gesaettigte_fettsaeuren": 0, "kohlenhydrate": 0, "zucker": 0, "ballaststoffe": 0, "salz": 0 }
}

Regeln:
- Nimm immer die Spalte "pro 100 g" oder "pro 100 ml". Gibt es nur Werte pro Portion, rechne sie auf 100 um.
- Energie in kcal, nicht in kJ.
- "einheit" ist "g", bei Getränken und Flüssigkeiten "ml".
- Zahlen mit Punkt als Dezimaltrennzeichen und ohne Einheit. Bei "<0,5" schreibe 0.5.
- "portion_menge" ist die Portionsgröße der Packung in g oder ml. Steht keine drauf, schreibe null.
- Barcode: alle Ziffern unter den Strichen, auch die erste und letzte.${ean ? ` In der App wurde bereits ${ean} gescannt.` : ''}
- Nichts raten. Ist ein Wert nicht lesbar, schreibe null. Ist der Name nicht zu sehen, frage mich zuerst danach.`;
}
