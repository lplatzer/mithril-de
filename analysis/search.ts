// Optimisers shared by variants.ts and families.ts.
import { build, evaluate, vimCost, DE, EN, CODE, SYM_LAYER, type Spec, type Layout } from "./full.ts";

const de = DE(), en = EN(), code = CODE();
export const BLENDS: [string, number, number, number][] = [["DE-heavy", .6, .2, .2], ["balanced", .4, .35, .25], ["EN-heavy", .2, .6, .2]];
export const parts = (L: Layout) => [de, en, code].map(c => evaluate(L, c));
export const blend = (p: ReturnType<typeof parts>, [, d, e, c]: (typeof BLENDS)[number]) => d * p[0].score + e * p[1].score + c * p[2].score;
export const objective = (L: Layout) => blend(parts(L), BLENDS[1]) + 2 * vimCost(L).cost;
// Shift on a base key gives the US shifted character; , and . use the firmware's key overrides.
export const SHIFT = { ",": ";", ".": ":", "'": "\"", "-": "_", "/": "?" };
export const OPTIONAL = ["'", "-", "/", "#", "\""];
export const fill = (rows: [string, string, string], items: string[]) => { let i = 0; return rows.map(r => r.split(" ").map(c => (c === "?" ? items[i++] ?? "·" : c)).join(" ")) as [string, string, string]; };
export const slots = (rows: string[]) => rows.join(" ").split(" ").filter(c => c === "?").length;

// Simulated annealing over which item sits in which free key. Unplaced punctuation stays on the symbol layer.
export function placeItems(name: string, rows: [string, string, string], thumbs: Spec["thumbs"], MUST: string[], extra: Partial<Spec> = {}, iters = 2500, seeds = [3, 11, 29]) {
  const n = slots(rows), pool = [...MUST, ...OPTIONAL, ...Array(Math.max(0, n - MUST.length - OPTIONAL.length)).fill("·")];
  const spec = (st: string[]): Spec => ({ name, rows: fill(rows, st.slice(0, n)), thumbs, shift: SHIFT, ...extra });
  const cost = (st: string[]) => (MUST.every(m => st.slice(0, n).includes(m)) ? objective(build(spec(st))) : Infinity);
  let best: string[] = [], bestV = Infinity;
  for (const seed of seeds) {
    let s = seed; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    let cur = [...MUST, ...pool.filter(p => !MUST.includes(p))]; // musts first so the start is valid
    for (let i = cur.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); if (j < n && i < n) [cur[i], cur[j]] = [cur[j], cur[i]]; }
    let cv = cost(cur);
    for (let it = 0; it < iters; it++) {
      const i = Math.floor(rnd() * n), j = Math.floor(rnd() * cur.length); if (i === j) continue;
      const nx = [...cur]; [nx[i], nx[j]] = [nx[j], nx[i]];
      const v = cost(nx), T = 1.5 * (1 - it / iters) + 0.01;
      if (v < cv || rnd() < Math.exp((cv - v) / T)) { cur = nx; cv = v; if (v < bestV) { bestV = v; best = [...nx]; } }
    }
  }
  return spec(best);
}

// Symbol layer tuning: brackets stay put, everything else on the layer may move.
export const FIXED = new Set(["(", "[", "{", "}", "]", ")"]);
export function tuneSym(spec: Spec, iters = 3000): Spec {
  const grid = (spec.sym ?? SYM_LAYER).map(r => r.split(" "));
  const movable: [number, number][] = [];
  grid.forEach((r, i) => r.forEach((c, j) => { if (j >= 1 && j <= 10 && !FIXED.has(c)) movable.push([i, j]); }));
  const toSpec = (g: string[][]): Spec => ({ ...spec, sym: g.map(r => r.join(" ")) as [string, string, string] });
  let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let cur = grid.map(r => [...r]), cv = objective(build(toSpec(cur))), best = cur, bv = cv;
  for (let it = 0; it < iters; it++) {
    const [a, b] = [movable[Math.floor(rnd() * movable.length)], movable[Math.floor(rnd() * movable.length)]];
    const nx = cur.map(r => [...r]); [nx[a[0]][a[1]], nx[b[0]][b[1]]] = [nx[b[0]][b[1]], nx[a[0]][a[1]]];
    const v = objective(build(toSpec(nx))), T = 0.6 * (1 - it / iters) + 0.005;
    if (v < cv || rnd() < Math.exp((cv - v) / T)) { cur = nx; cv = v; if (v < bv) { bv = v; best = nx; } }
  }
  return toSpec(best);
}

