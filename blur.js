// Eigener EAN-Decoder für unscharfe Bilder. Er sucht keine Strichkanten, sondern vergleicht den Helligkeitsverlauf jeder Ziffer
// mit unscharf gerechneten Mustern. Die Abweichungen werden über mehrere Zeilen und Bilder gesammelt, die Prüfziffer grenzt mit ein.
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const PAR = [0, 11, 13, 14, 19, 25, 28, 21, 22, 26]; // Bit = Ziffer steht im Satz G, höchstes Bit = erste Stelle links
const S = 4, WIN = 8 * S, SIG = [0.35, 0.6, 0.8, 1, 1.2];
const KINDS = [{ n: 95, k: 6 }, { n: 67, k: 4 }].map((t) => ({ ...t, at: [...Array.from({ length: t.k }, (_, i) => 3 + 7 * i), ...Array.from({ length: t.k }, (_, i) => 8 + 7 * (t.k + i))], mid: 3 + 7 * t.k }));
const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
// Muster (1 = Strich) unscharf abtasten, ohne Mittelwert und auf Länge 1 gebracht. a, b: Farbe links und rechts davon
function shape(bits, sig, a, b, from, count, rate = S) {
  const v = new Float32Array(count), m = [a, a, a, a, ...bits, b, b, b, b].map(Number); let mean = 0, len = 0;
  for (let i = 0; i < count; i++) { const x = from + (i + 0.5) / rate; let s = 0; for (let j = 0; j < m.length; j++) if (m[j]) { const p = j - 4; s += 0.5 * (erf((p + 1 - x) / sig / Math.SQRT2) - erf((p - x) / sig / Math.SQRT2)); } v[i] = s; mean += s / count; }
  for (let i = 0; i < count; i++) { v[i] -= mean; len += v[i] * v[i]; }
  for (let i = 0; i < count; i++) v[i] /= Math.sqrt(len);
  return v;
}
// Nachbarn einer linken Ziffer: links endet ein Strich (…01), rechts beginnt eine Lücke, die danach unbekannt weitergeht (0,5)
const digit = (bits, sig) => shape(['.5', 1, ...bits, 0, '.5'], sig, 0.5, 0.5, 0.5 + 1, WIN);
const T = SIG.map((s) => ({ d: [...L, ...L.map((x) => [...x].map((c) => 1 - c).reverse().join(''))].map((b) => digit([...b], s)),
  start: shape([1, 0, 1, 0], s, 0, 0.5, -3, 7 * S), end: shape([0, 1, 0, 1], s, 0.5, 0, 0, 7 * S), mid: shape([0, 1, 0, 1, 0], s, 0.5, 0.5, 0, 5 * S) }));

export function gray({ data, width, height }) { const g = new Float32Array(width * height); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 255 - (data[j] * 0.3 + data[j + 1] * 0.59 + data[j + 2] * 0.11); return g; }
// Bereiche mit vielen gleich gerichteten Kanten finden: [{ x, y, ang, tall }]
export function locate(g, W, H) {
  const B = 20, bw = Math.floor(W / B), bh = Math.floor(H / B), n = bw * bh, xx = new Float32Array(n), yy = new Float32Array(n), xy = new Float32Array(n), ab = new Float32Array(n);
  const w2 = W >> 1, h2 = H >> 1, s = new Float32Array(w2 * h2); // halbe Auflösung: weniger Rauschen, weniger Arbeit
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const i = 2 * y * W + 2 * x; s[y * w2 + x] = g[i] + g[i + 1] + g[i + W] + g[i + W + 1]; }
  for (let y = 1; y < Math.min(h2 - 1, bh * B / 2); y++) for (let x = 1; x < Math.min(w2 - 1, bw * B / 2); x++) {
    const i = y * w2 + x, p = s[i + w2 + 1] - s[i - w2 - 1], q = s[i - w2 + 1] - s[i + w2 - 1], dx = p + q + 1.4 * (s[i + 1] - s[i - 1]), dy = p - q + 1.4 * (s[i + w2] - s[i - w2]), b = Math.floor(2 * y / B) * bw + Math.floor(2 * x / B);
    xx[b] += dx * dx; yy[b] += dy * dy; xy[b] += dx * dy; ab[b] += Math.sqrt(dx * dx + dy * dy);
  }
  const sum = (a, x, y, r) => { let s = 0; for (let j = Math.max(0, y - r); j <= Math.min(bh - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(bw - 1, x + r); i++) s += a[j * bw + i]; return s; };
  const sc = new Float32Array(n), an = new Float32Array(n), found = [];
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const a = sum(xx, x, y, 1), b = sum(yy, x, y, 1), c = sum(xy, x, y, 1), i = y * bw + x, e = a + b + 1; sc[i] = sum(ab, x, y, 1) ** 2 / e * Math.sqrt(e) * (((a - b) ** 2 + 4 * c * c) / e / e) ** 1.5; an[i] = 0.5 * Math.atan2(2 * c, a - b); }
  const wide = sc.map((_, i) => sum(sc, i % bw, Math.floor(i / bw), 2)), used = new Uint8Array(n);
  while (found.length < 2) {
    let p = -1; for (let i = 0; i < n; i++) if (!used[i] && (p < 0 || wide[i] > wide[p])) p = i;
    if (p < 0) break;
    // zusammenhängende Blöcke mit ähnlicher Richtung
    const todo = [p], a0 = an[p]; let A = 0, C = 0, D = 0, w = 0, mx = 0, my = 0; used[p] = 1; const hit = [];
    while (todo.length) { const i = todo.pop(), x = i % bw, y = Math.floor(i / bw); hit.push([x, y, sc[i]]); A += xx[i]; C += yy[i]; D += xy[i]; w += sc[i]; mx += sc[i] * x; my += sc[i] * y;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const X = x + ox, Y = y + oy, j = Y * bw + X; if (X < 0 || Y < 0 || X >= bw || Y >= bh || used[j] || sc[j] < sc[p] * 0.3 || Math.abs(Math.sin(an[j] - a0)) > 0.25) continue; used[j] = 1; todo.push(j); } }
    if (hit.length < 12) { if (found.miss > 6) break; found.miss = (found.miss || 0) + 1; continue; }
    const ang = 0.5 * Math.atan2(2 * D, A - C), cx = mx / w, cy = my / w, off = hit.map(([x, y]) => -(x - cx) * Math.sin(ang) + (y - cy) * Math.cos(ang)).sort((a, b) => a - b);
    found.push({ x: (cx + 0.5) * B, y: (cy + 0.5) * B, ang, tall: (off[Math.floor(off.length * 0.95)] - off[Math.floor(off.length * 0.05)]) * B });
  }
  return found;
}
// Helligkeit entlang einer Linie, quer dazu über einige Pixel gemittelt
function profile(g, W, H, x, y, ang, R = 4) {
  const c = Math.cos(ang), s = Math.sin(ang), M = Math.ceil(Math.hypot(W, H) / 2), v = new Float32Array(2 * M + 1); let a = -1, b = -1;
  for (let t = -M; t <= M; t++) { let sum = 0, n = 0;
    for (let k = -R; k <= R; k += 2) { const X = x + t * c - k * s, Y = y + t * s + k * c, i = Math.floor(X), j = Math.floor(Y); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) continue; const fx = X - i, fy = Y - j, p = j * W + i; sum += (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + W] * (1 - fx) + g[p + W + 1] * fx) * fy; n++; }
    if (n) { v[t + M] = sum / n; if (a < 0) a = t + M; b = t + M; } }
  return a < 0 ? null : v.subarray(a, b + 1).length > 150 ? { v: v.slice(a, b + 1), mid: M - a } : null;
}
// Grobe Suche über die ganze Linie: Für jede Strichbreite wird der Verlauf mit 2 Werten je Strich abgetastet und mit allen Ziffern verglichen.
// Danach sucht ein Viterbi-Lauf die beste Kette Anfang, Ziffern, Mitte, Ziffern, Ende. Die Strichbreite darf sich dabei langsam ändern (Wölbung).
const WS = Array.from({ length: 27 }, (_, i) => 2.6 * 1.055 ** i), CS = 0.75;
const CT = { d: [...L, ...L.map((x) => [...x].map((c) => 1 - c).reverse().join(''))].map((b) => shape(['.5', 1, ...b, 0, '.5'], CS, 0.5, 0.5, 1.5, 16, 2)), start: shape([1, 0, 1, 0], CS, 0, 0.5, -3, 14, 2), end: shape([0, 1, 0, 1], CS, 0.5, 0, 0, 14, 2), mid: shape([0, 1, 0, 1, 0], CS, 0.5, 0.5, 0, 10, 2) };
function chains(v) {
  const cum = new Float64Array(v.length + 1); for (let i = 0; i < v.length; i++) cum[i + 1] = cum[i] + v[i];
  const tab = WS.map((w) => {
    const st = w / 2, n = Math.floor((v.length - 1) / st), s = new Float32Array(n + 40), ci = (x) => { const q = Math.max(0, Math.min(v.length - 0.001, x)), k = Math.floor(q); return cum[k] + v[k] * (q - k); };
    for (let i = 0; i < n + 40; i++) { const a = Math.max(0, Math.min(v.length - 3, (i - 20) * st - st * 0.25)), b = a + st * 1.5; s[i] = (ci(b) - ci(a)) / (Math.min(b, v.length) - a); }
    // Index 0 entspricht Position -20 halben Strichen
    const N = n + 20, o = { st, N, l: new Float32Array(N), g: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N), m: new Float32Array(N), e: new Float32Array(N), lg: new Float32Array(N) };
    const std = (i, c) => { let a = 0, b = 0; for (let k = 0; k < c; k++) { a += s[i + k]; b += s[i + k] * s[i + k]; } return Math.sqrt(Math.max(0, b - a * a / c)) + 3; };
    const dt = (tpl, i) => { let a = 0; for (let k = 0; k < tpl.length; k++) a += tpl[k] * s[i + k]; return a; }, cst = (r) => 1 - r * Math.abs(r);
    for (let i = 7; i < N; i++) {
      const z = std(i - 1, 16); let hi = -9, lo = 9, hg = -9;
      for (let d = 0; d < 10; d++) { const a = dt(CT.d[d], i - 1), b = dt(CT.d[d + 10], i - 1); if (a > hi) hi = a; if (a < lo) lo = a; if (b > hg) hg = b; }
      o.l[i] = cst(hi / z); o.g[i] = cst(hg / z); o.lg[i] = Math.min(o.l[i], o.g[i]); o.r[i] = cst(-lo / z); o.a[i] = cst(dt(CT.start, i - 6) / std(i - 6, 14)); o.m[i] = cst(dt(CT.mid, i) / std(i, 10)); o.e[i] = cst(dt(CT.end, i - 2) / std(i - 2, 14));
    }
    return o;
  });
  const off = [0]; for (const o of tab) off.push(off.at(-1) + o.N); // alle Breiten hintereinander in einem Feld
  return KINDS.map(({ k, n: total }) => {
    const seq = [['a', 6], ...Array(k).fill(['l', 14]), ['m', 10], ...Array(k).fill(['r', 14]), ['e', 0]], back = [];
    let cur = new Float32Array(off.at(-1)).fill(99), live = [], left = total + 3;
    tab.forEach((o, w) => { const last = o.N - Math.ceil(left * 2 * 0.8); for (let i = 7; i < last; i++) if (o.a[i] < 0.8) { cur[off[w] + i] = o.a[i]; live.push(w * 4096 + i); } });
    for (let j = 1; j < seq.length; j++) {
      const hop = seq[j - 1][1], f = seq[j][0], nx = new Float32Array(off.at(-1)).fill(99), bk = new Int32Array(off.at(-1)), out = [], lim = 0.3 * (j + 1) + 0.5; left -= hop / 2;
      for (const id of live) {
        const w = id >> 12, i = id & 4095, c0 = cur[off[w] + i], px = (i - 20 + hop) * tab[w].st;
        for (let x = Math.max(0, w - 2); x <= Math.min(WS.length - 1, w + 2); x++) {
          const o = tab[x], c1 = c0 + Math.abs(x - w) * 0.025, pos = Math.round(px / o.st) + 20; if (pos + left * 1.4 > o.N + 6) continue;
          const F = f === 'l' && k === 6 && j > 1 ? o.lg : o[f];
          for (let y = pos - 1; y <= pos + 1; y++) { if (y < 7 || y >= o.N) continue; const q = off[x] + y, e = c1 + (y === pos ? 0 : 0.02) + F[y]; if (e < nx[q] && e < lim) { if (nx[q] === 99) out.push(x * 4096 + y); nx[q] = e; bk[q] = id; } }
        }
      }
      cur = nx; live = out; back.push(bk);
    }
    const best = []; // bis zu drei verschiedene Ketten
    while (best.length < 3) {
      let q = 99, id = 0; for (const x of live) { const c = cur[off[x >> 12] + (x & 4095)]; if (c < q) { q = c; id = x; } }
      if (q / seq.length > 0.42) break;
      const at = (x) => ((x & 4095) - 20) * tab[x >> 12].st, end = at(id), size = tab[id >> 12].st * 2; for (const x of live) if (Math.abs((x >> 12) - (id >> 12)) < 4 && Math.abs(at(x) - end) < 1.5 * size) cur[off[x >> 12] + (x & 4095)] = 99;
      const xs = []; for (let j = seq.length - 1; ; j--) { xs[j] = at(id); if (!j) break; id = back[j - 1][off[id >> 12] + (id & 4095)]; }
      best.push({ q: q / seq.length, xs });
    }
    return best;
  });
}
// Aus den gefundenen Stellen die Lage bestimmen: [Anfang, Ende, Biegung, Wölbung]
function place({ n, at, mid }, { xs }) {
  const k = at.length / 2, m = [0, ...at.slice(0, k), mid, ...at.slice(k), n - 3], x0 = xs[0], x1 = xs.at(-1) + 3 * (xs.at(-1) - xs.at(-2)) / 7, h = (x1 - x0) / 2; let a = 0, b = 0, c = 0, d = 0, e = 0;
  m.forEach((x, i) => { const u = x / n * 2 - 1, r = (xs[i] - x0) / h - 1 - u, p = 1 - u * u, q = u - u * u * u; a += p * p; b += p * q; c += q * q; d += p * r; e += q * r; });
  const D = a * c - b * b; return [x0, x1, (d * c - e * b) / D, (e * a - d * b) / D];
}
const buf = new Float32Array(WIN), LEFT = 0, RIGHT = 1;
// Fenster ab Modul m abtasten. p: [Anfang, Ende, Biegung, Wölbung]. Liefert die Streuung.
function take(v, n, p, m, count) {
  const [x0, x1, b, c] = p, h = (x1 - x0) / 2, mid = (x0 + x1) / 2; let mean = 0, len = 0;
  for (let i = 0; i < count; i++) { const u = (m + (i + 0.5) / S) / n * 2 - 1, q = mid + h * (u + b * (1 - u * u) + c * (u - u * u * u)), k = Math.floor(q); buf[i] = k < 0 ? v[0] : k >= v.length - 1 ? v[v.length - 1] : v[k] + (v[k + 1] - v[k]) * (q - k); mean += buf[i]; }
  mean /= count; for (let i = 0; i < count; i++) { buf[i] -= mean; len += buf[i] * buf[i]; }
  return Math.sqrt(len) + 1e-3;
}
const dot = (t, count) => { let s = 0; for (let i = 0; i < count; i++) s += t[i] * buf[i]; return s; };
// Abweichung einer Linie bei gegebener Lage. out: Tabelle Stelle × 20 (links L und G, rechts nur 10) mit den Einzelwerten
function cost(v, K, p, t, out) {
  let sum = 0; const { n, at, mid, k } = K;
  for (const [tpl, m, c] of [[t.start, -3, 7 * S], [t.mid, mid, 5 * S], [t.end, n - 4, 7 * S]]) { const l = take(v, n, p, m, c), r = dot(tpl, c) / l; sum += 1 - r * Math.abs(r); }
  for (let i = 0; i < 2 * k; i++) {
    const l = take(v, n, p, at[i] - 0.5, WIN), side = i < k ? LEFT : RIGHT, cnt = side === LEFT && k === 6 ? 20 : 10; let best = 9;
    for (let d = 0; d < cnt; d++) { let r = dot(t.d[d], WIN) / l; if (side) r = -r; const e = 1 - r * Math.abs(r); if (out) out[i * 20 + d] = e; if (e < best) best = e; }
    sum += best;
  }
  return sum / (2 * k + 3);
}
function fit(v, K, p0, s0, wide) {
  let best = 9, p = p0, si = s0; const n = K.n, m = (p0[1] - p0[0]) / n;
  const go = (q, s) => { const c = cost(v, K, q, T[s]); if (c < best) { best = c; p = q; si = s; return true; } return false; };
  go(p0, s0); if (wide) for (let i = -5; i <= 5; i++) if (i) go([p0[0] + i * m * 0.5, p0[1] + i * m * 0.5, p0[2], p0[3]], s0);
  for (const step of wide ? [0.25, 0.1] : [0.4, 0.2, 0.1]) for (let round = 0, more = true; more && round < 6; round++) {
    more = false;
    for (const s of [si - 1, si + 1]) if (T[s]) more = go(p, s) || more;
    for (const d of [[1, 1, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]) for (const z of [-step, step]) more = go(p.map((x, i) => x + d[i] * z * (i < 2 ? m : 2 / n)), si) || more;
  }
  return { q: best, p, si };
}
// Beste und zweitbeste gültige Nummer aus den gesammelten Abweichungen (Prüfziffer eingerechnet)
export function decode(acc, k) {
  const len = 2 * k, top = [];
  for (let first = 0; first < (k === 6 ? 10 : 1); first++) {
    let st = Array.from({ length: 10 }, () => []); st[k === 6 ? first : 0] = [[k === 6 && first === 0 ? 0.6 : 0, k === 6 ? String(first) : '']]; // führende 0 ist hier selten
    for (let i = 0; i < len; i++) {
      const w = (len - i) % 2 ? 1 : 3, off = k === 6 && i < 6 && (PAR[first] >> (5 - i) & 1) ? 10 : 0, nx = Array.from({ length: 10 }, () => []);
      for (let r = 0; r < 10; r++) for (const [c, s] of st[r]) for (let d = 0; d < 10; d++) nx[(r + w * d) % 10].push([c + acc[i * 20 + off + d], s + d]);
      st = nx.map((l) => l.sort((a, b) => a[0] - b[0]).slice(0, 2));
    }
    top.push(...st[0]);
  }
  top.sort((a, b) => a[0] - b[0]);
  return { ean: top[0][1], margin: top[1][0] - top[0][0], cost: top[0][0] };
}
// Sammelt über die Bilder einer Aufnahme. Aufruf mit einem Bild, Ergebnis [Nummer, Gewicht]
export function tracker(opt = {}) {
  const { lines = 7, maxQ = 0.18 } = opt, acc = KINDS.map((K) => new Float64Array(K.k * 40)), wt = [0, 0], out = new Float32Array(240);
  let turn = 0;
  const run = (img) => {
    const { width: W, height: H } = img, g = gray(img); let seen = false, tries = 3;
    for (const t of [0, 1]) { wt[t] *= 0.85; for (let i = 0; i < acc[t].length; i++) acc[t][i] *= 0.85; }
    for (const c of locate(g, W, H)) {
      let seed = null, good = 0;
      for (let l = 0; l < lines; l++) {
        const o = (l % 2 ? 1 : -1) * Math.ceil(l / 2) / lines * Math.min(c.tall, 260) * 0.8 + (turn % 3 - 1) * 3, pr = profile(g, W, H, c.x - o * Math.sin(c.ang), c.y + o * Math.cos(c.ang), c.ang); if (!pr) continue;
        const M = pr.v.length - 1, rev = Float32Array.from(pr.v).reverse(); let best = null;
        if (seed) { const v = seed.f ? rev : pr.v, off = seed.f ? M - pr.mid : pr.mid; best = { ...fit(v, KINDS[seed.t], [seed.p[0] + off, seed.p[1] + off, seed.p[2], seed.p[3]], seed.si, true), t: seed.t, f: seed.f }; }
        else if (tries-- > 0) for (const f of [0, 1]) { const v = f ? rev : pr.v; chains(v).forEach((l, t) => l.forEach((c) => { const r = fit(v, KINDS[t], place(KINDS[t], c), 2); if (!best || r.q < best.q) best = { ...r, t, f }; })); }
        if (!best) continue;
        if (best.q > maxQ) continue;
        const K = KINDS[best.t]; cost(best.f ? rev : pr.v, K, best.p, T[best.si], out);
        const w = 0.05 / (best.q + 0.02); for (let i = 0; i < K.k * 40; i++) acc[best.t][i] += w * out[i]; wt[best.t] += w; good++; seen = true;
        const off = best.f ? M - pr.mid : pr.mid; seed = { ...best, p: [best.p[0] - off, best.p[1] - off, best.p[2], best.p[3]] };
      }
      if (good > 1) break;
    }
    turn++;
    if (!seen) return [null, 0];
    const t = wt[0] >= wt[1] ? 0 : 1, r = decode(acc[t], KINDS[t].k); run.last = { ...r, wt: wt[t], t };
    // Grenzen aus tools/scan-bench.mjs: darunter kam bei Tausenden Testbildern keine Fehllesung durch
    const err = r.cost / wt[t] / (2 * KINDS[t].k); run.last.err = err;
    if (t) return r.margin > 3 && err < 0.1 ? [r.ean, 0.67] : [null, 0]; // 8 Stellen passen eher zufällig, deshalb strenger und drei Treffer nötig
    return r.margin > 1.3 && err < 0.13 ? [r.ean, 1] : [null, 0];
  };
  return run;
}
