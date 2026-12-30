// Gegessenes Gewicht in Tieren. Gewichte in kg sind gerundete Durchschnittswerte ausgewachsener Tiere.
const A = 'var(--accent)', D = 'var(--accent-dark)', K = '#181818', L = '#e8d9c8';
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
// Das Bison wird in Grau und in Orange gezeichnet, Schatten liegen deshalb halb durchsichtig darüber
const FAR = '<path d="M92 90h18l-3 41H95zM134 88h18l-1 43h-13z"', MANE = 'M36 66C36 36 58 12 86 12c14 0 23 7 27 20 5 17 0 34-8 46-1 9-7 13-10 22-5-4-8-3-10 4-5-5-9-5-12 1C52 104 36 88 36 66z', HEAD = 'M18 62c2-15 15-24 30-22 15 2 22 15 20 29-2 16-10 27-20 33-1 8-5 15-10 20-3-6-5-11-6-18C21 102 13 94 13 83c0-8 3-14 5-21z';
const BISON = (c) => `<path d="M182 60c9 9 10 22 7 34" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M186 91h6l1 12h-8z" fill="${c}"/>
${FAR} fill="${c}"/>${FAR} fill="${K}" fill-opacity=".4"/>
<path d="M36 66C36 36 58 12 86 12c24 0 38 17 62 23 24 6 38 16 39 38 0 13-4 22-8 31l2 24c0 2-1 3-3 3h-14c-2 0-3-1-3-3l-5-26c-20 5-42 5-62 1l-3 25c0 2-1 3-3 3H75c-2 0-3-1-3-3l-3-25C49 100 36 86 36 66z" fill="${c}"/>`;
const BISON_TOP = (c) => `<path d="${MANE}" fill="${K}" fill-opacity=".3"/><path d="M50 43c0-8 3-15 10-19 1 9 0 16-3 23z" fill="${L}"/><path d="${HEAD}" fill="${c}"/><path d="${HEAD}" fill="${K}" fill-opacity=".42"/>
<path d="M26 48C16 46 11 38 13 27c5 7 12 10 21 12z" fill="${L}"/><path d="M58 50c6-3 12-1 14 4-5 4-11 4-15 1z" fill="${c}"/><circle cx="34" cy="64" r="3" fill="${K}"/><path d="M14 80c4-4 14-3 17 3 1 7-3 13-9 14-6-3-10-10-8-17z" fill="${K}" fill-opacity=".5"/><circle cx="19" cy="86" r="1.800" fill="${L}"/>
<path d="M78 129v-4M84 129v-4M167 129v-4M173 129v-4" stroke="${K}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`;
// one und many stehen im Akkusativ: „Du hast 1 Feldhasen gegessen“
export const KINDS = {
  hare: { kg: 4, one: 'Feldhasen', many: 'Feldhasen', per: 5, box: '9 0 69 68', art: HARE },
  beaver: { kg: 20, one: 'Biber', many: 'Biber', per: 3, box: '4 4 98 64', art: BEAVER },
  bear: { kg: 200, one: 'Braunbären', many: 'Braunbären', per: 3, box: '1 4 111 72', art: BEAR },
  bison: { kg: 1000, one: 'Bison', many: 'Bisons', per: 1, box: '8 8 188 124', art: BISON(A) + BISON_TOP(A) }
};
export const FOR = { week: 'hare', month: 'beaver', year: 'bear', all: 'bison' };
// Ganze Tiere und zuletzt der angebrochene Rest, z. B. 2,25 -> [1, 1, 0.25]
export const parts = (n) => { const w = Math.floor(n + 1e-9), r = n - w; return [...Array(w).fill(1), ...(r > 0.005 || !w ? [r] : [])]; };
// Ein ganzes Tier als kleines Symbol
export const icon = (kind) => `<svg viewBox="${KINDS[kind].box}" aria-hidden="true">${KINDS[kind].art}</svg>`;
export function herd(kind, n) {
  const k = KINDS[kind], [x, y, w, h] = k.box.split(' ').map(Number);
  return `<div class="herd" style="grid-template-columns:repeat(${k.per},1fr)" aria-hidden="true">${parts(n).map((p, i) => `<svg viewBox="${k.box}">${p < 1 ? `<clipPath id="cut-${kind}-${i}"><rect x="${x}" y="${y}" width="${(w * Math.max(0.12, p)).toFixed(2)}" height="${h}"/></clipPath><g clip-path="url(#cut-${kind}-${i})">${k.art}</g>` : k.art}</svg>`).join('')}</div>`;
}
// Graue Bisons, die sich von links orange füllen. Ist eins voll, beginnt das nächste.
export function bisons(n) {
  const all = parts(n), [x, y, w, h] = KINDS.bison.box.split(' ').map(Number);
  return `<div class="giant" style="grid-template-columns:repeat(${Math.min(2, all.length)},1fr)" role="img" aria-label="${n.toLocaleString('de-DE', { maximumSignificantDigits: 2 })} Bisons">${all.map((p, i) => `<svg viewBox="${KINDS.bison.box}"><clipPath id="ate-${i}"><rect x="${x}" y="${y}" width="${(w * Math.max(0.05, p)).toFixed(2)}" height="${h}"/></clipPath>${BISON('#7a7a7a')}${BISON_TOP('#7a7a7a')}<g clip-path="url(#ate-${i})">${BISON(A)}${BISON_TOP(A)}</g></svg>`).join('')}</div>`;
}
