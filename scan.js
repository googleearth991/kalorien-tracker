// Barcode-Erkennung mit drei Lesern: Handy-eigener Erkenner (falls vorhanden), zxing und der eigene Decoder für unscharfe Bilder (blur.js).
import { cleanEan } from './core.js';
import { tracker } from './blur.js';
export { tracker };

// Unscharf-Maskierung auf Graustufen. r: Radius, k: Stärke
export function sharpen(rgba, W, H, r, k) {
  const g = new Float32Array(W * H);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = rgba[j] * 0.3 + rgba[j + 1] * 0.59 + rgba[j + 2] * 0.11;
  const box = (s, rad) => {
    const t = new Float32Array(s.length), o = new Float32Array(s.length), n = 2 * rad + 1;
    for (let y = 0; y < H; y++) { let a = 0; for (let x = -rad; x < W; x++) { if (x + rad < W) a += s[y * W + x + rad]; if (x > rad) a -= s[y * W + x - rad - 1]; if (x >= 0) t[y * W + x] = a / n; } }
    const sum = new Float32Array(W);
    for (let y = -rad; y < H; y++) for (let x = 0; x < W; x++) { if (y + rad < H) sum[x] += t[(y + rad) * W + x]; if (y > rad) sum[x] -= t[(y - rad - 1) * W + x]; if (y >= 0) o[y * W + x] = sum[x] / n; }
    return o;
  };
  const p = box(g, 1), b = box(p, r), out = new Uint8ClampedArray(W * H * 4);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) { const v = p[i] + k * (p[i] - b[i]); out[j] = out[j + 1] = out[j + 2] = v; out[j + 3] = 255; }
  return out;
}
// Sammelt Lesungen. Erst wenn eine Nummer klar vorne liegt, gilt sie. Geschärfte Bilder zählen weniger, weil sie öfter falsch gelesen werden.
export function voter() {
  const v = new Map();
  return (ean, weight) => {
    if (!ean) return null;
    v.set(ean, (v.get(ean) || 0) + weight);
    const [a, b] = [...v].sort((x, y) => y[1] - x[1]);
    return a[1] >= 2 && a[1] - (b ? b[1] : 0) >= 1.3 ? a[0] : null;
  };
}
const PASSES = [null, [2, 3], null, [3, 5]];
const OPT = { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 1 };
export async function readZxing(Z, img, pass) {
  const p = PASSES[pass % PASSES.length];
  const src = p ? { data: sharpen(img.data, img.width, img.height, ...p), width: img.width, height: img.height } : img;
  for (const r of await Z.readBarcodes(src, OPT)) { const e = cleanEan(r.text); if (e) return [e, (p ? 0.67 : 1) * (e[0] === '0' && e.length === 13 ? 0.2 : 1)]; } // führende 0: hier fast immer ein Lesefehler
  return [null, 0];
}

let zx = null, native;
export function loadZx() {
  return zx ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'vendor/zxing-reader.js'; s.onerror = () => no(new Error('Scanner konnte nicht geladen werden'));
    s.onload = () => { const Z = globalThis.ZXingWASM; Promise.resolve(Z.prepareZXingModule({ overrides: { locateFile: (f) => new URL('vendor/' + f, document.baseURI).href }, fireImmediately: true })).then(() => ok(Z), no); };
    document.head.append(s);
  }).catch((e) => { zx = null; throw e; });
}
async function getNative() {
  if (native !== undefined) return native;
  try {
    const f = (await globalThis.BarcodeDetector?.getSupportedFormats() || []).filter((x) => ['ean_13', 'ean_8', 'upc_a'].includes(x));
    native = f.includes('ean_13') ? new BarcodeDetector({ formats: f }) : null;
  } catch { native = null; }
  return native;
}
async function readNative(cv) {
  const d = await getNative(); if (!d) return null;
  try { for (const r of await d.detect(cv)) { const e = cleanEan(r.rawValue); if (e) return e; } } catch { native = null; }
  return null;
}
// Einzelbild auswerten: liefert [Nummer, Gewicht]-Paare
export async function readFrame(cv, cx, pass) {
  const out = [], n = await readNative(cv); if (n) out.push([n, 1]);
  out.push(await readZxing(await loadZx(), cx.getImageData(0, 0, cv.width, cv.height), pass));
  return out;
}
// Eigener Decoder im Hintergrund: nimmt ein neues Bild, sobald er mit dem letzten fertig ist
export function blurReader() {
  let w = null, idle = false, got = [], own = null;
  const fallback = () => { w?.terminate(); w = null; own ||= tracker(); idle = true; };
  try { w = new Worker(new URL('scan-worker.js', document.baseURI), { type: 'module' }); w.onmessage = ({ data }) => { idle = true; if (data !== 'bereit') got.push(data); }; w.onerror = (e) => { e.preventDefault?.(); fallback(); }; } catch { fallback(); }
  return {
    push(cv, cx) { if (!idle) return; const img = cx.getImageData(0, 0, cv.width, cv.height), m = { data: img.data, width: img.width, height: img.height }; if (w) { idle = false; w.postMessage(m, [img.data.buffer]); } else got.push(own(m)); },
    take() { const l = got; got = []; return l; }, stop() { w?.terminate(); w = null; idle = false; }
  };
}
export async function readPhoto(file) {
  const bmp = await createImageBitmap(file);
  for (const max of [1600, 1000]) {
    const f = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * f); cv.height = Math.round(bmp.height * f);
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    const vote = voter(), read = tracker(), img = cx.getImageData(0, 0, cv.width, cv.height);
    for (let p = 0; p < 3; p++) { const [e, w] = read(img), hit = vote(e, w); if (hit) return hit; }
    for (let p = 0; p < 4; p++) for (const [e, w] of await readFrame(cv, cx, p)) { const hit = vote(e, w); if (hit) return hit; }
  }
  return null;
}
