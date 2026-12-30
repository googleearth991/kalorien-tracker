// Gegessenes Gewicht in Tieren. Gewichte in kg sind gerundete Durchschnittswerte ausgewachsener Tiere.
const A = '#ff7a1a', D = '#a8480a', K = '#181818', L = '#e8d9c8';
const HARE = `<path d="M31 27C22 20 19 9 22 3c1-2 3-2 4 0 4 7 8 14 9 22z" fill="${D}"/><circle cx="70" cy="54" r="6" fill="${L}"/>
<path d="M33 30c-4-9-3-20 2-26 1.500-1.600 3.500-1 4 1 2 8 2 17 0 25z" fill="${A}"/><path d="M35.500 25c-1.500-6-1-12 1-16 1 5 1 11 0 16z" fill="${D}"/>
<path d="M36 34c14 0 32 6 34 22 1 7-3 10-9 10H27c-3 0-4-3-1-4l6-2c-4-8-3-18 4-26z" fill="${A}"/>
<path d="M12 36c1-8 9-13 17-13 9 0 14 6 13 13-1 8-9 12-17 12-8 0-14-5-13-12z" fill="${A}"/>
<path d="M44 63c-4-10 4-19 13-17" fill="none" stroke="${D}" stroke-width="2.200" stroke-linecap="round"/><path d="M42 66c0-3 3-5 7-5h13c4 0 5 5 1 5z" fill="${D}"/>
<circle cx="26" cy="32.500" r="2.600" fill="${K}"/><path d="M11 36.500c0-2 3-3 4.500-1.500L13 38.500z" fill="${K}"/><path d="M14 41c2 1.600 4 1.600 6 .4M20 38l9-1M20 40.500l9 1.500" fill="none" stroke="${K}" stroke-width="1.200" stroke-linecap="round"/>`;
const BEAVER = `<path d="M66 52c10-6 26-8 32-2 4 5 0 12-8 13-10 1-18-1-26-3z" fill="${D}"/><path d="M75 50l7 12M83 48l7 13M91 48l5 9M74 60l8-12M82 62l9-14M91 62l6-9" stroke="${K}" stroke-opacity=".45" stroke-width="1.300"/>
<circle cx="35" cy="11" r="5" fill="${D}"/><path d="M30 28c16-6 40 4 43 24 1 8-3 12-10 12H31c-7 0-9-6-8-14z" fill="${A}"/>
<path d="M8 25C9 14 18 8 28 8c11 0 18 7 18 17 0 9-8 15-19 15S7 34 8 25z" fill="${A}"/><path d="M12 35h7v6.500c0 1-.6 1.500-1.500 1.500h-4c-.9 0-1.500-.5-1.500-1.500z" fill="#fff"/><path d="M15.500 36v7" stroke="${K}" stroke-width=".9"/>
<path d="M6 28c0-5 5-8 11-7 6 0 9 4 8 8-1 5-5 7-10 7s-9-3-9-8z" fill="${L}"/><path d="M6 25c1-4 8-4 9-1 0 3-4 5-6 4z" fill="${K}"/><circle cx="26" cy="19" r="2.500" fill="${K}"/>
<path d="M28 45c-5 0-10 1-13 4M52 62c-5-9 1-18 10-17" fill="none" stroke="${D}" stroke-width="3" stroke-linecap="round"/><path d="M24 66c0-3 3-4 7-4h11c4 0 5 4 1 4zM50 66c0-3 3-4 7-4h9c4 0 5 4 1 4z" fill="${D}"/>`;
const BEAR = `<path d="M46 50h15v24H48zM82 50h14l-1 24H83z" fill="${D}"/><circle cx="19" cy="15" r="5.500" fill="${D}"/>
<path d="M28 20C36 8 50 5 60 10c10 3 26 0 37 7 10 6 13 17 12 29v25c0 2-1 3-3 3H93c-2 0-2-2-1-3l2-15c-12 4-26 4-38 1l-2 14c0 2-1 3-3 3H37c-2 0-2-2-1-3l1-19c-8-5-12-20-9-32z" fill="${A}"/>
<circle cx="35" cy="13" r="6.500" fill="${A}"/><circle cx="35" cy="13" r="3" fill="${D}"/><path d="M12 28c1-10 9-15 18-15 11 0 18 8 17 18s-9 17-19 16c-10 0-17-9-16-19z" fill="${A}"/>
<path d="M4 34c0-6 6-9 13-8 6 0 9 4 9 9 0 6-5 9-11 9S4 40 4 34z" fill="${L}"/><path d="M3 31c1-4 8-5 9-1 0 3-4 5-6 4-2 0-3-1-3-3z" fill="${K}"/><path d="M9 39c3 1.500 6 1 8-1" fill="none" stroke="${K}" stroke-width="1.300" stroke-linecap="round"/><circle cx="25" cy="24" r="2.300" fill="${K}"/>
<path d="M40 74v-3M45 74v-3M96 74v-3M101 74v-3" stroke="${K}" stroke-width="1.300" stroke-linecap="round"/>`;
// Der Elefant wird in Grau und in Orange gezeichnet, Schatten liegen deshalb halb durchsichtig darüber
const ELE = (c) => `<path d="M184 48c8 8 9 22 7 34" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M188 80h6l1 10h-8z" fill="${c}"/>
<path d="M104 84h22v46h-20zM144 84h20v46h-18z" fill="${c}"/><path d="M104 84h22v46h-20zM144 84h20v46h-18z" fill="${K}" fill-opacity=".38"/>
<path d="M66 28c20-14 76-18 100-4 18 10 22 28 21 50v53c0 2-1 3-3 3h-20c-2 0-3-1-3-3l-3-31c-16 5-36 5-50 0l-2 31c0 2-1 3-3 3H83c-2 0-3-1-3-3l-3-42z" fill="${c}"/>
<path d="M28 44c0-18 14-30 32-30 20 0 32 14 32 32S78 78 60 78c-6 0-11-1-15-4-5 10-4 22-7 33-3 12-17 16-26 8-4-4 1-10 6-7 5 2 8 0 9-6 3-18-1-38 1-58z" fill="${c}"/>`;
const ELE_TOP = `<path d="M66 24c16-8 36 0 38 20 1 18-10 36-22 38-11 1-19-13-21-28-1-12-1-25 5-30z" fill="${K}" fill-opacity=".3"/><circle cx="45" cy="42" r="3.200" fill="${K}"/><path d="M46 68c-2 9-10 15-21 14-2 0-2-3 0-3 7-1 11-6 12-13z" fill="#f3ead9"/>
<path d="M29 88h10M28 97h11" stroke="${K}" stroke-opacity=".4" stroke-width="1.800" stroke-linecap="round"/><path d="M85 129v-4M91 129v-4M97 129v-4M168 129v-4M174 129v-4M180 129v-4" stroke="${K}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`;
// one und many stehen im Akkusativ: „Du hast 1 Feldhasen gegessen“
export const KINDS = {
  hare: { kg: 4, one: 'Feldhasen', many: 'Feldhasen', per: 5, box: '9 0 69 68', art: HARE },
  beaver: { kg: 20, one: 'Biber', many: 'Biber', per: 3, box: '4 4 98 64', art: BEAVER },
  bear: { kg: 200, one: 'Braunbären', many: 'Braunbären', per: 3, box: '1 4 111 72', art: BEAR },
  elephant: { kg: 6000, one: 'Elefanten', many: 'Elefanten', per: 1, box: '4 8 194 124', art: ELE(A) + ELE_TOP }
};
export const FOR = { week: 'hare', month: 'beaver', year: 'bear', all: 'elephant' };
// Ganze Tiere und zuletzt der angebrochene Rest, z. B. 2,25 -> [1, 1, 0.25]
export const parts = (n) => { const w = Math.floor(n + 1e-9), r = n - w; return [...Array(w).fill(1), ...(r > 0.005 || !w ? [r] : [])]; };
// Ein ganzes Tier als kleines Symbol
export const icon = (kind) => `<svg viewBox="${KINDS[kind].box}" aria-hidden="true">${KINDS[kind].art}</svg>`;
export function herd(kind, n) {
  const k = KINDS[kind], [x, y, w, h] = k.box.split(' ').map(Number);
  return `<div class="herd" style="grid-template-columns:repeat(${k.per},1fr)" aria-hidden="true">${parts(n).map((p, i) => `<svg viewBox="${k.box}">${p < 1 ? `<clipPath id="cut-${kind}-${i}"><rect x="${x}" y="${y}" width="${(w * Math.max(0.12, p)).toFixed(2)}" height="${h}"/></clipPath><g clip-path="url(#cut-${kind}-${i})">${k.art}</g>` : k.art}</svg>`).join('')}</div>`;
}
// Graue Elefanten, die sich von links orange füllen. Ist einer voll, beginnt der nächste.
export function elephants(n) {
  const all = parts(n), [x, y, w, h] = KINDS.elephant.box.split(' ').map(Number);
  return `<div class="giant" style="grid-template-columns:repeat(${Math.min(2, all.length)},1fr)" role="img" aria-label="${n.toLocaleString('de-DE', { maximumSignificantDigits: 2 })} Elefanten">${all.map((p, i) => `<svg viewBox="${KINDS.elephant.box}"><clipPath id="ate-${i}"><rect x="${x}" y="${y}" width="${(w * Math.max(0.05, p)).toFixed(2)}" height="${h}"/></clipPath>${ELE('#6b6b6b')}<g clip-path="url(#ate-${i})">${ELE(A)}</g>${ELE_TOP}</svg>`).join('')}</div>`;
}
