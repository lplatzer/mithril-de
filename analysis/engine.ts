// Layout scorer. One finger model and one corpus treatment for every candidate.
import { readFileSync } from "node:fs";
export const ALPHA = "abcdefghijklmnopqrstuvwxyz,.";
export const UMLAUTS = "äöüß";
export const CH = ALPHA + UMLAUTS + " ";
export const SPACE = CH.length - 1;
export const N = CH.length;
const idx = new Map<string, number>([...CH].map((c, i) => [c, i]));
// Umlauts are typed as layer+vowel, so they land on the vowel's key. ß lands on s.
const fold: Record<string, string> = { "ẞ": "ß" };
const norm = (c: string) => { const l = c.toLowerCase(); return idx.get(fold[l] ?? l) ?? -1; };

export type Corpus = { uni: Float64Array; bi: Float64Array; skip: Float64Array; tri: [number, number, number, number][] };
function load(dir: string, topTri = 12000): Corpus {
  const parse = (n: number) => readFileSync(`${import.meta.dirname}/data/${dir}/${n}-grams.txt`, "utf8").split("\n").flatMap(l => {
    const i = l.indexOf(" "); if (i < 1) return [];
    const c = +l.slice(0, i), g = [...l.slice(i + 1)];
    return g.length === n && c > 0 ? [[c, g] as [number, string[]]] : [];
  });
  const uni = new Float64Array(N), bi = new Float64Array(N * N), skip = new Float64Array(N * N);
  for (const [c, [a]] of parse(1)) { const x = norm(a); if (x >= 0) uni[x] += c; }
  for (const [c, [a, b]] of parse(2)) { const x = norm(a), y = norm(b); if (x >= 0 && y >= 0) bi[x * N + y] += c; }
  const t = new Map<number, number>();
  for (const [c, [a, m, b]] of parse(3)) {
    const x = norm(a), y = norm(m), z = norm(b);
    if (x < 0 || y < 0 || z < 0) continue;
    if (x !== SPACE && z !== SPACE && y !== SPACE) skip[x * N + z] += c; // no skip-gram across a word break
    if (x === SPACE || y === SPACE || z === SPACE) continue;
    const k = (x * N + y) * N + z; t.set(k, (t.get(k) ?? 0) + c);
  }
  const sum = (a: Float64Array) => a.reduce((p, v) => p + v, 0);
  // Letters-only denominators: space is on a thumb and never causes finger conflicts,
  // so percentages read like "of letter pairs" (matches how analyzers quote SFB).
  const uTot = sum(uni) - uni[SPACE];
  let bTot = 0, sTot = 0;
  for (let i = 0; i < N * N; i++) {
    const a = Math.floor(i / N), b = i % N;
    if (a !== SPACE && b !== SPACE) bTot += bi[i];
    sTot += skip[i];
  }
  for (let i = 0; i < N; i++) uni[i] /= uTot;
  for (let i = 0; i < N * N; i++) { bi[i] /= bTot; skip[i] /= sTot; }
  const triAll = [...t].sort((p, q) => q[1] - p[1]);
  const tTot = triAll.reduce((p, v) => p + v[1], 0);
  const tri = triAll.slice(0, topTri).map(([k, c]) => [Math.floor(k / (N * N)), Math.floor(k / N) % N, k % N, c / tTot] as [number, number, number, number]);
  return { uni, bi, skip, tri };
}
const cache = new Map<string, Corpus>();
export const corpus = (d: string) => { if (!cache.has(d)) cache.set(d, load(d)); return cache.get(d)!; };
export function mix(parts: [Corpus, number][]): Corpus {
  const w = parts.reduce((p, [, x]) => p + x, 0);
  const uni = new Float64Array(N), bi = new Float64Array(N * N), skip = new Float64Array(N * N);
  const t = new Map<number, number>();
  for (const [c, x0] of parts) {
    const x = x0 / w;
    for (let i = 0; i < N; i++) uni[i] += c.uni[i] * x;
    for (let i = 0; i < N * N; i++) { bi[i] += c.bi[i] * x; skip[i] += c.skip[i] * x; }
    for (const [a, b, d, v] of c.tri) { const k = (a * N + b) * N + d; t.set(k, (t.get(k) ?? 0) + v * x); }
  }
  const tri = [...t].map(([k, v]) => [Math.floor(k / (N * N)), Math.floor(k / N) % N, k % N, v] as [number, number, number, number]);
  return { uni, bi, skip, tri };
}

// --- geometry: 3×5 per hand + outer pinky column + right thumb -----------------------
export type Pos = { hand: 0 | 1; finger: 0 | 1 | 2 | 3 | 4; col: number; row: number; eff: number };
const eff = [ // [row][col], col 0 = outer pinky … 5 = inner index. Columnar stagger.
  [3.0, 2.2, 1.5, 1.2, 1.4, 2.0],
  [2.4, 1.3, 1.1, 1.0, 1.0, 1.7],
  [3.2, 2.2, 1.9, 1.5, 1.3, 2.2],
];
const fingerOf = [0, 0, 1, 2, 3, 3] as const;
export const POS: Pos[] = [];
export const keyId = (hand: number, row: number, col: number) => hand * 18 + row * 6 + col;
for (const hand of [0, 1] as const) for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++)
  POS[keyId(hand, row, col)] = { hand, finger: fingerOf[col], col, row, eff: eff[row][col] };
export const THUMB_R = 36, THUMB_SPACE = 37;
POS[THUMB_R] = { hand: 1, finger: 4, col: 6, row: 3, eff: 1.15 };
POS[THUMB_SPACE] = { hand: 0, finger: 4, col: 6, row: 3, eff: 1.0 };
export const NKEYS = POS.length;

export type Assign = Int32Array; // char id → key id, -1 = off-grid
export function assignFrom(rows: readonly string[], thumb?: string): Assign {
  const a = new Int32Array(N).fill(-1);
  a[SPACE] = THUMB_SPACE;
  if (thumb) a[idx.get(thumb)!] = THUMB_R;
  rows.forEach((r, row) => {
    const [l, rr = ""] = r.split(" ");
    const lc = [...l], rc = [...rr];
    // left: 5 chars = col 1..5; 6 chars = col 0..5
    lc.forEach((c, i) => { const k = keyId(0, row, lc.length === 6 ? i : i + 1); const id = idx.get(c); if (id !== undefined && a[id] < 0) a[id] = k; });
    // right: inner index first; 6th char = outer pinky
    rc.forEach((c, i) => { const k = keyId(1, row, 5 - i); const id = idx.get(c); if (id !== undefined && a[id] < 0) a[id] = k; });
  });
  for (const [u, v] of [["ä", "a"], ["ö", "o"], ["ü", "u"], ["ß", "s"]]) if (a[idx.get(u)!] < 0) a[idx.get(u)!] = a[idx.get(v)!];
  return a;
}

// --- pair and triple classification, precomputed per key pair ------------------------
const P = NKEYS;
const sfbW = new Float64Array(P * P), sfb = new Uint8Array(P * P), lsb = new Uint8Array(P * P), fsb = new Float64Array(P * P), hsb = new Float64Array(P * P);
for (let i = 0; i < P; i++) for (let j = 0; j < P; j++) {
  const a = POS[i], b = POS[j], k = i * P + j;
  if (i === j || a.hand !== b.hand || a.finger === 4 || b.finger === 4) continue;
  const dr = Math.abs(a.row - b.row), dc = Math.abs(a.col - b.col);
  if (a.finger === b.finger) {
    sfb[k] = 1;
    const fm = a.finger === 0 ? 1.6 : a.finger === 1 ? 1.3 : 1;
    sfbW[k] = fm * (1 + 0.6 * Math.max(0, dr - 1) + (dc ? 0.4 : 0));
    continue;
  }
  if (Math.abs(a.finger - b.finger) === 1) {
    const inner = a.col === 5 || b.col === 5, outer = a.col === 0 || b.col === 0;
    if ((inner && dc >= 2) || (outer && dc >= 2)) lsb[k] = 1;
    if (dr === 2) fsb[k] = a.finger + b.finger === 1 ? 1.5 : a.finger + b.finger === 3 ? 1.2 : 1;
    if (dr === 1) {
      // The longer finger reaching up while the shorter curls is fine; the reverse is the "half scissor".
      const [lo, hi] = a.row < b.row ? [a, b] : [b, a]; // lo is the higher key on the board
      const len = [0, 2, 3, 1]; // pinky<index<ring<middle
      if (len[lo.finger] < len[hi.finger]) hsb[k] = lo.finger === 0 ? 1.4 : 1;
    }
  }
}
export const WEIGHTS = { sfb: 10, sfs: 2.2, lsb: 3, fsb: 4, hsb: 1, redirect: 0.8, badRedirect: 2, effort: 7, load: 1.2, offgrid: 10, roll: -0.25 };
const CAP = [8.5, 12, 18, 21, 8.5]; // % of letter strokes per finger before a penalty applies
const tkey = (a: number, b: number, c: number) => (a * P + b) * P + c;
const triClass = new Uint8Array(P * P * P); // 1 alt, 2 roll-in, 3 roll-out, 4 onehand-roll, 5 redirect, 6 bad redirect, 0 other
for (let a = 0; a < P; a++) for (let b = 0; b < P; b++) for (let c = 0; c < P; c++) {
  const x = POS[a], y = POS[b], z = POS[c];
  if (!x || !y || !z) continue;
  const k = tkey(a, b, c);
  if (x.hand !== y.hand && y.hand !== z.hand) { triClass[k] = 1; continue; }
  if (x.hand === y.hand && y.hand !== z.hand) { if (x.finger !== y.finger) triClass[k] = y.finger > x.finger ? 2 : 3; continue; }
  if (x.hand !== y.hand && y.hand === z.hand) { if (y.finger !== z.finger) triClass[k] = z.finger > y.finger ? 2 : 3; continue; }
  if (x.finger === y.finger || y.finger === z.finger || x.finger === z.finger) continue;
  const d1 = y.finger - x.finger, d2 = z.finger - y.finger;
  if (Math.sign(d1) === Math.sign(d2)) triClass[k] = 4;
  else triClass[k] = (x.finger !== 3 && y.finger !== 3 && z.finger !== 3 && x.finger !== 4 && y.finger !== 4 && z.finger !== 4) ? 6 : 5;
}
export type Metrics = { sfb: number; sfbW: number; sfs: number; lsb: number; fsb: number; hsb: number; alt: number; rollIn: number; rollOut: number; roll3: number; redirect: number; bad: number; effort: number; home: number; offgrid: number; fingers: number[]; left: number; thumbLetter: number; score: number; };
export function evaluate(a: Assign, c: Corpus): Metrics {
  let vSfb = 0, vSfbW = 0, vLsb = 0, vFsb = 0, vHsb = 0, vSfs = 0, vEff = 0, vHome = 0, off = 0, left = 0, thumb = 0;
  const fingers = new Array(10).fill(0);
  for (let i = 0; i < N; i++) {
    if (i === SPACE) continue;
    const k = a[i]; const f = c.uni[i];
    if (k < 0) { off += f; continue; }
    const p = POS[k];
    vEff += f * p.eff;
    if (p.row === 1) vHome += f;
    if (p.hand === 0) left += f;
    if (p.finger === 4) { thumb += f; fingers[9] += f; } else fingers[p.hand === 0 ? p.finger : 8 - p.finger] += f;
  }
  for (let i = 0; i < N; i++) { const ki = a[i]; if (ki < 0 || i === SPACE) continue;
    for (let j = 0; j < N; j++) { const kj = a[j]; if (kj < 0 || j === SPACE) continue;
      const pk = ki * P + kj, f = c.bi[i * N + j];
      if (f) { if (sfb[pk]) { vSfb += f; vSfbW += f * sfbW[pk]; } if (lsb[pk]) vLsb += f; vFsb += f * fsb[pk]; vHsb += f * hsb[pk]; }
      const s = c.skip[i * N + j];
      if (s && sfb[pk]) vSfs += s * sfbW[pk];
    }
  }
  let alt = 0, rIn = 0, rOut = 0, r3 = 0, red = 0, bad = 0;
  for (const t of c.tri) {
    const x = a[t[0]], y = a[t[1]], z = a[t[2]]; if (x < 0 || y < 0 || z < 0) continue;
    switch (triClass[tkey(x, y, z)]) {
      case 1: alt += t[3]; break; case 2: rIn += t[3]; break; case 3: rOut += t[3]; break;
      case 4: r3 += t[3]; break; case 5: red += t[3]; break; case 6: bad += t[3]; break;
    }
  }
  let over = 0;
  for (let f = 0; f < 8; f++) {
    const fi = f < 4 ? f : 7 - f; const pct = fingers[f < 4 ? f : f + 1] * 100; // fingers[] = 0..3 left, 5..8 right (8-f mirrored)
    const cap = CAP[fi]; if (pct > cap) over += (pct - cap) ** 2;
  }
  const w = WEIGHTS;
  const pc = 100;
  const score = w.sfb * vSfbW * pc + w.sfs * vSfs * pc + w.lsb * vLsb * pc + w.fsb * vFsb * pc + w.hsb * vHsb * pc
    + w.redirect * red * pc + w.badRedirect * bad * pc + w.effort * vEff + w.load * over + w.offgrid * off * pc + w.roll * rIn * pc;
  return { sfb: vSfb * pc, sfbW: vSfbW * pc, sfs: vSfs * pc, lsb: vLsb * pc, fsb: vFsb * pc, hsb: vHsb * pc, alt: alt * pc, rollIn: rIn * pc, rollOut: rOut * pc, roll3: r3 * pc, redirect: red * pc, bad: bad * pc, effort: vEff, home: vHome * pc, offgrid: off * pc, fingers: fingers.map(f => +(f * pc).toFixed(1)), left: left * pc, thumbLetter: thumb * pc, score };
}
export const gridOf = (a: Assign) => {
  const out: string[][] = [[], [], []];
  for (let row = 0; row < 3; row++) {
    const cell = (k: number) => { const i = a.findIndex(v => v === k); return i >= 0 ? CH[i] : "·"; };
    out[row].push([1, 2, 3, 4, 5].map(c => cell(keyId(0, row, c))).join(""));
    out[row].push([5, 4, 3, 2, 1, 0].map(c => cell(keyId(1, row, c))).join(""));
  }
  return out.map(r => r.join(" "));
};
export const topSFB = (a: Assign, c: Corpus, n = 8) => {
  const o: [string, number][] = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    if (a[i] < 0 || a[j] < 0 || i === SPACE || j === SPACE) continue;
    if (sfb[a[i] * P + a[j]]) o.push([CH[i] + CH[j], (c.bi[i * N + j] + c.bi[j * N + i]) * 100]);
  }
  return o.sort((x, y) => y[1] - x[1]).slice(0, n);
};
export const idxOf = (s: string) => idx.get(s)!;
