// Full-keymap scorer. engine.ts sees letters plus , and . only. This one sees every typed character:
// punctuation, umlauts, the symbol and number layers, thumb keys, combos and adaptive keys.
// Same finger model and penalty weights as engine.ts, so scores land on a similar scale.
import { readFileSync } from "node:fs";
import { POS as GRID, keyId, WEIGHTS } from "./engine.ts";
import { VIM } from "./vim.ts";

export const ALPHABET = "abcdefghijklmnopqrstuvwxyzäöüß,.;:-_'\"/\\()[]{}<>=+*&|!?#$%^~`@ ";
const CHARS = [...ALPHABET];
export const N = CHARS.length;
const ID = new Map(CHARS.map((c, i) => [c, i]));
export const SP = ID.get(" ")!;
export const id = (c: string) => ID.get(c) ?? -1;
export const chr = (i: number) => CHARS[i];
// Typographic variants are typed with the plain key.
const FOLD: Record<string, string> = { "„": '"', "“": '"', "”": '"', "«": '"', "»": '"', "‚": "'", "‘": "'", "’": "'", "–": "-", "—": "-", "−": "-", "ẞ": "ß", "\t": " ", " ": " " };
const norm = (c: string) => { const f = FOLD[c] ?? c; return ID.get(f) ?? ID.get(f.toLowerCase()) ?? -1; };

// ---------- keys: engine's 3×6 grid per hand plus four thumb keys ----------
type Key = { hand: number; finger: number; col: number; row: number; eff: number };
export const KEYS: Key[] = GRID.slice(0, 36).map(p => ({ hand: p.hand, finger: p.finger, col: p.col, row: p.row, eff: p.eff }));
export const TH = { LN: 36, LF: 37, RF: 38, RN: 39 }; // left near/far, right far/near
KEYS.push({ hand: 0, finger: 4, col: 6, row: 3, eff: 1.0 }, { hand: 0, finger: 4, col: 7, row: 3, eff: 1.15 },
  { hand: 1, finger: 4, col: 7, row: 3, eff: 1.15 }, { hand: 1, finger: 4, col: 6, row: 3, eff: 1.0 });
const K = KEYS.length;
// Grid column 0 = left outer pinky … 5 = left inner index | 6 = right inner index … 11 = right outer pinky.
export const gridKey = (row: number, c: number) => (c <= 5 ? keyId(0, row, c) : keyId(1, row, 11 - c));

// Pair and triple classes, same definitions as engine.ts.
const sfbW = new Float64Array(K * K), lsb = new Uint8Array(K * K), fsb = new Float64Array(K * K), hsb = new Float64Array(K * K);
for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) {
  const a = KEYS[i], b = KEYS[j], k = i * K + j;
  if (i === j || a.hand !== b.hand || a.finger === 4 || b.finger === 4) continue;
  const dr = Math.abs(a.row - b.row), dc = Math.abs(a.col - b.col);
  if (a.finger === b.finger) { sfbW[k] = (a.finger === 0 ? 1.6 : a.finger === 1 ? 1.3 : 1) * (1 + 0.6 * Math.max(0, dr - 1) + (dc ? 0.4 : 0)); continue; }
  if (Math.abs(a.finger - b.finger) === 1) {
    if (((a.col === 5 || b.col === 5) && dc >= 2) || ((a.col === 0 || b.col === 0) && dc >= 2)) lsb[k] = 1;
    if (dr === 2) fsb[k] = a.finger + b.finger === 1 ? 1.5 : a.finger + b.finger === 3 ? 1.2 : 1;
    if (dr === 1) { const [lo, hi] = a.row < b.row ? [a, b] : [b, a]; const len = [0, 2, 3, 1]; if (len[lo.finger] < len[hi.finger]) hsb[k] = lo.finger === 0 ? 1.4 : 1; }
  }
}
const triClass = new Uint8Array(K * K * K); // 1 alt, 2 roll-in, 3 roll-out, 4 one-hand roll, 5 redirect, 6 bad redirect
for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) for (let c = 0; c < K; c++) {
  const x = KEYS[a], y = KEYS[b], z = KEYS[c], k = (a * K + b) * K + c;
  if (x.hand !== y.hand && y.hand !== z.hand) { triClass[k] = 1; continue; }
  if (x.hand === y.hand && y.hand !== z.hand) { if (x.finger !== y.finger) triClass[k] = y.finger > x.finger ? 2 : 3; continue; }
  if (x.hand !== y.hand && y.hand === z.hand) { if (y.finger !== z.finger) triClass[k] = z.finger > y.finger ? 2 : 3; continue; }
  if (x.finger === y.finger || y.finger === z.finger || x.finger === z.finger) continue;
  if (Math.sign(y.finger - x.finger) === Math.sign(z.finger - y.finger)) triClass[k] = 4;
  else triClass[k] = [x, y, z].some(p => p.finger >= 3) ? 5 : 6;
}

// ---------- layouts ----------
export type Spec = {
  name: string;
  rows: [string, string, string];            // 12 space-separated cells per row, grid columns 0-11, "·" = empty
  thumbs: [string, string, string, string];  // L-near, L-far, R-far, R-near: a character, "␣", "SYM", "NAV" or "·"
  shift?: Record<string, string>;            // base character → what Shift on that key types
  sym?: [string, string, string];            // symbol layer, same format (default SYM_LAYER)
  combos?: Record<string, string>;           // character → the two base characters pressed together
  adaptive?: [string, string, string][];     // [previous, pressed, typed]: after `previous`, the key of `pressed` types `typed`
};
// The symbol layer of the EnDeu-Y firmware (its generator is gone; Mithril has its own in candidates.ts). Column 11 held F-keys there.
export const SYM_LAYER: [string, string, string] = ["· ! < > - ^ $ _ & | \\ ·", "· ' ( [ { = : } ] ) \" ·", "· ~ + * / ` ? ; # @ % ·"];
// Digits are left out: NUM needs both thumbs on every layout, so they add the same cost everywhere.
const NUM_LAYER: string[] = [];
const cells = (rows: readonly string[]) => rows.flatMap((r, row) => r.trim().split(/\s+/).map((ch, c) => ({ ch, key: gridKey(row, c) }))).filter(x => x.ch !== "·");

export type Stroke = { keys: number[]; holds: number[] };
const HOLD = 0.5, COMBO = 0.3;
export const strokeEff = (s: Stroke) => s.keys.reduce((p, k) => p + KEYS[k].eff, 0) + HOLD * s.holds.length + (s.keys.length > 1 ? COMBO : 0);
export type Layout = { spec: Spec; stroke: (Stroke | null)[]; adapt: Map<number, Stroke>; collide: Set<number> };

export function build(spec: Spec): Layout {
  const thumbKey = (t: string) => { const i = spec.thumbs.indexOf(t); return i < 0 ? -1 : [TH.LN, TH.LF, TH.RF, TH.RN][i]; };
  const sym = thumbKey("SYM"), nav = thumbKey("NAV");
  const cand: Stroke[][] = CHARS.map(() => []);
  const add = (ch: string, s: Stroke) => { const i = norm(ch); if (i >= 0) cand[i].push(s); };
  const base = new Map<string, number>();
  for (const { ch, key } of cells(spec.rows)) { base.set(ch, key); add(ch, { keys: [key], holds: [] }); }
  spec.thumbs.forEach((t, i) => { const k = [TH.LN, TH.LF, TH.RF, TH.RN][i]; if (t === "␣") add(" ", { keys: [k], holds: [] }); else if (t.length === 1 && t !== "·") { base.set(t, k); add(t, { keys: [k], holds: [] }); } });
  for (const [b, s] of Object.entries(spec.shift ?? {})) if (base.has(b)) add(s, { keys: [base.get(b)!], holds: [] });
  for (const [ch, two] of Object.entries(spec.combos ?? {})) { const [a, b] = [...two].map(x => base.get(x)!); add(ch, { keys: [a, b], holds: [] }); }
  if (sym >= 0) for (const { ch, key } of cells(spec.sym ?? SYM_LAYER)) add(ch, { keys: [key], holds: [sym] });
  if (sym >= 0 && nav >= 0) for (const { ch, key } of cells(NUM_LAYER)) add(ch, { keys: [key], holds: [sym, nav] });
  // Where a character is reachable more than one way, assume the typist uses the cheapest.
  const stroke = cand.map(c => (c.length ? c.reduce((p, q) => (strokeEff(q) < strokeEff(p) ? q : p)) : null));
  const adapt = new Map<number, Stroke>(), collide = new Set<number>();
  for (const [prev, pressed, typed] of spec.adaptive ?? []) {
    adapt.set(id(prev) * N + id(typed), stroke[id(pressed)]!);
    collide.add(id(prev) * N + id(pressed)); // that pair can no longer be typed directly
  }
  return { spec, stroke, adapt, collide };
}

// ---------- corpora ----------
export type Corpus = { bi: [number, number, number][]; tri: [number, number, number, number][] };
function load(dir: string, topTri = 15000): Corpus {
  const parse = (n: number) => readFileSync(`${import.meta.dirname}/data/${dir}/${n}-grams.txt`, "utf8").split("\n").flatMap(l => {
    const i = l.indexOf(" "); if (i < 1) return [];
    const g = [...l.slice(i + 1)]; if (g.length !== n) return [];
    const ids = g.map(norm); return ids.every(x => x >= 0) ? [[+l.slice(0, i), ids] as [number, number[]]] : [];
  });
  const bm = new Map<number, number>(); let bTot = 0;
  for (const [c, [a, b]] of parse(2)) { if (a === SP && b === SP) continue; bm.set(a * N + b, (bm.get(a * N + b) ?? 0) + c); if (a !== SP && b !== SP) bTot += c; }
  const tm = new Map<number, number>();
  for (const [c, [a, b, d]] of parse(3)) { if (a === SP || b === SP || d === SP) continue; const k = (a * N + b) * N + d; tm.set(k, (tm.get(k) ?? 0) + c); }
  const tAll = [...tm].sort((p, q) => q[1] - p[1]).slice(0, topTri); const tTot = tAll.reduce((p, v) => p + v[1], 0);
  return {
    bi: [...bm].map(([k, c]) => [Math.floor(k / N), k % N, c / bTot] as [number, number, number]),
    tri: tAll.map(([k, c]) => [Math.floor(k / (N * N)), Math.floor(k / N) % N, k % N, c / tTot] as [number, number, number, number]),
  };
}
const cache = new Map<string, Corpus>();
export const corpus = (d: string) => { if (!cache.has(d)) cache.set(d, load(d)); return cache.get(d)!; };
export function mix(parts: [Corpus, number][]): Corpus {
  const w = parts.reduce((p, [, x]) => p + x, 0), bm = new Map<number, number>(), tm = new Map<number, number>();
  for (const [c, x] of parts) {
    for (const [a, b, f] of c.bi) bm.set(a * N + b, (bm.get(a * N + b) ?? 0) + (f * x) / w);
    for (const [a, b, d, f] of c.tri) { const k = (a * N + b) * N + d; tm.set(k, (tm.get(k) ?? 0) + (f * x) / w); }
  }
  return { bi: [...bm].map(([k, f]) => [Math.floor(k / N), k % N, f]), tri: [...tm].map(([k, f]) => [Math.floor(k / (N * N)), Math.floor(k / N) % N, k % N, f]) };
}
export const DE = () => mix([[corpus("deu_web_1m"), .5], [corpus("deu_wiki_1m"), .25], [corpus("deu_mixed_1m"), .25]]);
export const EN = () => mix([[corpus("eng_web_1m"), .5], [corpus("eng_wiki_1m"), .25], [corpus("eng_news_typical_1m"), .25]]);
export const CODE = () => corpus("code_public");

// ---------- scoring ----------
const fingerKeys = (s: Stroke) => s.keys.filter(k => KEYS[k].finger !== 4);
const thumbUses = (s: Stroke) => [...s.keys.filter(k => KEYS[k].finger === 4), ...s.holds];
export function sameFinger(x: Stroke, y: Stroke) {
  let w = 0;
  for (const a of fingerKeys(x)) for (const b of fingerKeys(y)) w = Math.max(w, sfbW[a * K + b]);
  return w;
}
// The same thumb pressing two different keys back to back (a thumb letter next to a layer hold, say).
export function thumbClash(x: Stroke, y: Stroke) {
  for (const a of thumbUses(x)) for (const b of thumbUses(y)) if (a !== b && KEYS[a].hand === KEYS[b].hand) return 1;
  return 0;
}
// Trigram class of three strokes: 1 alternation, 2 roll in, 3 roll out, 4 one-hand roll, 5 redirect, 6 bad redirect, 0 other.
export const triOf = (x: Stroke, y: Stroke, z: Stroke) => triClass[(x.keys[0] * K + y.keys[0]) * K + z.keys[0]];
export const handOf = (s: Stroke) => (KEYS[s.keys[0]].finger === 4 ? -1 : KEYS[s.keys[0]].hand);
const CAP = [8.5, 12, 18, 21];
export type Metrics = { sfb: number; sfbW: number; thumb: number; sfs: number; lsb: number; fsb: number; hsb: number; rollIn: number; alt: number; redirect: number; bad: number; effort: number; pinky: number; layer: number; collide: number; score: number; top: [string, number][] };
export function evaluate(L: Layout, c: Corpus): Metrics {
  const st = (prev: number, cur: number) => L.adapt.get(prev * N + cur) ?? L.stroke[cur];
  let sfb = 0, sfbWv = 0, thumb = 0, vl = 0, vf = 0, vh = 0, eff = 0, effN = 0, layer = 0, collide = 0;
  const finger = new Float64Array(10); const top = new Map<string, number>();
  for (const [a, b, f] of c.bi) {
    const x = L.stroke[a], y = st(a, b); if (!x || !y) continue;
    if (b !== SP) { eff += f * strokeEff(y); effN += f; if (y.holds.length || y.keys.length > 1) layer += f; for (const k of y.keys) if (KEYS[k].finger !== 4) finger[KEYS[k].hand * 5 + KEYS[k].finger] += f; }
    if (L.collide.has(a * N + b)) collide += f;
    const w = sameFinger(x, y), t = thumbClash(x, y);
    if (w || t) { sfb += f; sfbWv += f * (w || t); if (t && !w) thumb += f; const n = chr(a) + chr(b); top.set(n, (top.get(n) ?? 0) + f); }
    const p = x.keys[0], q = y.keys[0];
    if (KEYS[p].finger !== 4 && KEYS[q].finger !== 4) { const k = p * K + q; vl += f * lsb[k]; vf += f * fsb[k]; vh += f * hsb[k]; }
  }
  let sfs = 0, rIn = 0, alt = 0, red = 0, bad = 0;
  for (const [a, b, d, f] of c.tri) {
    const x = L.stroke[a], y = st(a, b), z = st(b, d); if (!x || !y || !z) continue;
    sfs += f * sameFinger(x, z);
    switch (triClass[(x.keys[0] * K + y.keys[0]) * K + z.keys[0]]) { case 1: alt += f; break; case 2: rIn += f; break; case 5: red += f; break; case 6: bad += f; break; }
  }
  const fsum = finger.reduce((p, v) => p + v, 0); let over = 0;
  for (let i = 0; i < 10; i++) { if (i % 5 === 4) continue; const pct = (100 * finger[i]) / fsum, cap = CAP[i % 5]; if (pct > cap) over += (pct - cap) ** 2; }
  const pc = 100, w = WEIGHTS, effort = eff / effN;
  const score = w.sfb * sfbWv * pc + w.sfs * sfs * pc + w.lsb * vl * pc + w.fsb * vf * pc + w.hsb * vh * pc + w.redirect * red * pc + w.badRedirect * bad * pc
    + w.effort * effort + w.load * over + w.roll * rIn * pc + 20 * collide * pc;
  return { sfb: sfb * pc, sfbW: sfbWv * pc, thumb: thumb * pc, sfs: sfs * pc, lsb: vl * pc, fsb: vf * pc, hsb: vh * pc, rollIn: rIn * pc, alt: alt * pc, redirect: red * pc, bad: bad * pc,
    effort, pinky: ((finger[0] + finger[5]) / fsum) * pc, layer: layer * pc, collide: collide * pc, score,
    top: [...top].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, v]) => [k, v * pc]) };
}

// ---------- Vim ----------
// vim.ts covers letter commands; these add the symbol commands and LazyVim leader chords (space = leader).
// Weights are estimates, like vim.ts.
export const VIM_FULL: [string, number][] = [...VIM,
  [".", 20], [":", 10], ["/", 10], ["*", 3], ["#", 1], ["$", 6], ["^", 3], ["%", 3], [";", 3], [",", 2],
  ["]d", 2], ["[d", 2], ["]h", 2], ["[h", 1], ["]]", 2], ["[[", 1], ["{", 2], ["}", 2], [">>", 2], ["<<", 1], ["==", 1],
  ["\"+y", 1], ["'", 1], ["~", 1], ["@q", 1], ["-", 2], [" ff", 4], [" sg", 3], [" e", 4], [" gg", 3], [" ca", 2], [" cr", 2], [" /", 2], [" bd", 2]];
export function vimCost(L: Layout) {
  let cost = 0, weight = 0; const hits: string[] = [];
  for (const [seq, w] of VIM_FULL) {
    if (!w) continue;
    const ids = [...seq].map(norm); const ss = ids.map(i => L.stroke[i]);
    if (ss.some(s => !s)) { cost += 6 * w * seq.length; weight += w; continue; }
    let c = 0;
    ss.forEach((s, i) => { c += strokeEff(s!); if (i) { if (sameFinger(ss[i - 1]!, s!) || thumbClash(ss[i - 1]!, s!)) c += 2.5; if (L.collide.has(ids[i - 1] * N + ids[i])) { c += 4; hits.push(seq.trim()); } } });
    cost += w * c; weight += w;
  }
  return { cost: cost / weight, adaptiveHits: hits };
}
