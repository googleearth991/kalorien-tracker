// Gegessenes Gewicht in Tieren. Gewichte in kg sind gerundete Durchschnittswerte ausgewachsener Tiere.
const A = '#ff7a1a', D = '#a8480a', K = '#181818';
const CAT = `<path d="M47 57c9 1 14-6 11-13-1.500-4-6-3-5 .5 1 4-2 6-7 5" fill="none" stroke="${A}" stroke-width="5" stroke-linecap="round"/>
<path d="M20 34c-6 8-8 17-6 25 .4 1.500 1.500 2 3 2h28c1.500 0 2.600-.5 3-2 2-8 0-17-6-25z" fill="${A}"/>
<path d="M13 27 12.500 7.500c0-2 1.800-2.800 3.300-1.600L26 13.500c4-1 7-1 11 0L47.200 5.900c1.500-1.200 3.300-.4 3.300 1.600L50 27c0 9-8 14.500-18.500 14.500S13 36 13 27z" fill="${A}"/>
<path d="M17 12.500 22.500 17 17.500 20zM46 12.500 40.500 17l5 3z" fill="${D}"/><circle cx="24" cy="26" r="2.600" fill="${K}"/><circle cx="39" cy="26" r="2.600" fill="${K}"/><path d="M29.500 31h4l-2 2.300z" fill="${K}"/>
<path d="M31.500 33.300c-.5 2.400-3.500 2.700-4.500 1M31.500 33.300c.5 2.400 3.500 2.700 4.500 1M9 28l8 1M9 34l8-1.500M54 28l-8 1M54 34l-8-1.500" fill="none" stroke="${K}" stroke-width="1.300" stroke-linecap="round"/><path d="M26 61v-9M37 61v-9" stroke="${D}" stroke-width="1.800" stroke-linecap="round"/>`;
const SHEEP = `<path d="M30 44v15M38 46v13M56 46v13M64 44v15" stroke="${D}" stroke-width="5" stroke-linecap="round"/>
<g fill="${A}"><circle cx="29" cy="27" r="11"/><circle cx="40" cy="19" r="11"/><circle cx="54" cy="18" r="11"/><circle cx="66" cy="26" r="11"/><circle cx="68" cy="37" r="9"/><circle cx="57" cy="42" r="10"/><circle cx="42" cy="43" r="10"/><circle cx="30" cy="38" r="10"/><path d="M28 20h38v24H28z"/></g>
<path d="M38 28c0 4 6 4 6 0M50 34c0 4 6 4 6 0M54 23c0 4 6 4 6 0" fill="none" stroke="${D}" stroke-width="1.800" stroke-linecap="round"/>
<path d="M25 19c5-2 9 0 9 3s-5 4-9 2z" fill="${D}"/><path d="M9 30c2-8 7-13 13-13 5 0 7 4 6 10-1 8-6 14-12 14-5 0-8-5-7-11z" fill="${D}"/><path d="M15 18c1-6 9-8 13-4 3 3 0 7-4 6-4 1-8 1-9-2z" fill="${A}"/><circle cx="18" cy="26.500" r="1.900" fill="#fff"/><path d="M11 35c1.500 1.200 3 1.200 4.500.3" fill="none" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/>`;
const COW = `<path d="M104 24c7 4 5 18 7 27" fill="none" stroke="${A}" stroke-width="3" stroke-linecap="round"/><ellipse cx="111" cy="53" rx="2.800" ry="5" fill="${D}"/>
<path d="M78 55c0 6 3 8 7 8s7-2 7-8z" fill="${D}"/><path d="M40 48h9v24a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2zM54 50h8v22a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2zM88 50h8v22a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2zM98 46h9v26a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z" fill="${A}"/>
<path d="M34 24c4-4 10-5 16-5h46c8 0 12 5 12 13v14c0 7-4 11-11 11H50c-10 0-16-6-17-14z" fill="${A}"/>
<path d="M54 19h17c2 7-2 14-9 14s-10-7-8-14zM84 36c6-5 15-3 16 4s-7 11-13 9-7-9-3-13zM55 57c1-6 9-8 13-3l1 3zM39 72v-3h10v3a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2zM97 72v-3h10v3a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z" fill="${D}"/>
<path d="M17 13c-5-1-7-5-5-9 1 4 4 5 8 5zM31 13c5-1 7-5 5-9-1 4-4 5-8 5z" fill="#e8d9c8"/><path d="M12 16c-5-3-9-1-10 2 3 4 8 4 11 2zM36 16c5-3 9-1 10 2-3 4-8 4-11 2z" fill="${D}"/>
<path d="M13 14c3-6 19-6 22 0 2 5 0 13-2 19-1 6-4 9-9 9s-8-3-9-9c-2-6-4-14-2-19z" fill="${A}"/><ellipse cx="24" cy="36" rx="10.500" ry="7.500" fill="#e8d9c8"/><circle cx="20" cy="35.500" r="1.500" fill="${K}"/><circle cx="28" cy="35.500" r="1.500" fill="${K}"/><path d="M20.500 39.500c2 1.500 5 1.500 7 0" fill="none" stroke="${K}" stroke-width="1.200" stroke-linecap="round"/><circle cx="18.500" cy="21" r="2.200" fill="${K}"/><circle cx="29.500" cy="21" r="2.200" fill="${K}"/>`;
export const KINDS = {
  cat: { kg: 4.5, one: 'Katze', many: 'Katzen', per: 5, box: '7 0 57 64', art: CAT },
  sheep: { kg: 75, one: 'Schaf', many: 'Schafe', per: 3, box: '7 4 74 60', art: SHEEP },
  cow: { kg: 700, one: 'Kuh', many: 'Kühe', per: 2, box: '1 2 115 74', art: COW }
};
export const FOR = { week: 'cat', month: 'sheep', year: 'cow', all: 'cow' };
export const WHALE = 150000; // kg
// Ganze Tiere und zuletzt der angebrochene Rest, z. B. 2,25 -> [1, 1, 0.25]
export const parts = (n) => { const w = Math.floor(n + 1e-9), r = n - w; return [...Array(w).fill(1), ...(r > 0.005 || !w ? [r] : [])]; };
// Ein ganzes Tier als kleines Symbol
export const icon = (kind) => `<svg viewBox="${KINDS[kind].box}" aria-hidden="true">${KINDS[kind].art}</svg>`;
export function herd(kind, n) {
  const k = KINDS[kind], [x, y, w, h] = k.box.split(' ').map(Number);
  return `<div class="herd" style="grid-template-columns:repeat(${k.per},1fr)" aria-hidden="true">${parts(n).map((p, i) => `<svg viewBox="${k.box}">${p < 1 ? `<clipPath id="cut-${kind}-${i}"><rect x="${x}" y="${y}" width="${(w * Math.max(0.12, p)).toFixed(2)}" height="${h}"/></clipPath><g clip-path="url(#cut-${kind}-${i})">${k.art}</g>` : k.art}</svg>`).join('')}</div>`;
}
const BODY = 'M6 62C4 44 26 30 66 26c44-4 92 2 132 14 24 7 44 11 62 11 10-1 18-8 24-19 3-5 9-3 9 3 0 8-2 14-6 19 8 2 15 7 19 14 3 5-1 9-6 7-12-5-24-9-37-9-30 4-52 14-82 22-44 11-104 12-142 0C18 81 8 74 6 62z';
export function whale(share) {
  const w = Math.min(302, Math.max(2.5, 302 * share)); // unter 1 % bleibt ein schmaler Streifen sichtbar
  const shape = (c) => `<path d="${BODY}" fill="${c}"/><path d="M190 46c8-10 15-17 24-17-3 7-1 14 9 24z" fill="${c}"/>`;
  return `<svg class="whale" viewBox="0 14 316 88" role="img" aria-label="Blauwal, zu ${(share * 100).toLocaleString('de-DE', { maximumSignificantDigits: 2 })} Prozent gefüllt"><clipPath id="ate"><rect x="5" y="0" width="${w.toFixed(2)}" height="110"/></clipPath>
  ${shape('#6b6b6b')}<g clip-path="url(#ate)">${shape(A)}</g>
  <path d="M8 64c24 5 50 5 74 1" fill="none" stroke="${K}" stroke-width="2.200" stroke-linecap="round"/><circle cx="84" cy="57" r="3" fill="${K}"/>
  <path d="M18 73c30 5 66 5 98 0M26 80c30 5 62 5 92-1M40 87c24 3 50 3 74-2" fill="none" stroke="${K}" stroke-opacity=".55" stroke-width="1.600" stroke-linecap="round"/>
  <path d="M112 66c8 2 18 12 26 25 2 4-1 6-5 4-13-6-24-16-27-25-1-3 2-5 6-4z" fill="${K}" fill-opacity=".45"/></svg>`;
}
