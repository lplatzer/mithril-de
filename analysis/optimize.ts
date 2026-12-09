// Simulated annealing over key positions, starting from existing layouts. Reports how far
// each result sits from its seed, since every extra moved key costs relearning.
import { corpus, mix, assignFrom, evaluate, keyId, gridOf, N, SPACE, CH, topSFB, idxOf, type Assign } from "./engine.ts";
import { vimCost } from "./vim.ts";
const de = mix([[corpus("deu_web_1m"), .5], [corpus("deu_wiki_1m"), .25], [corpus("deu_mixed_1m"), .25]]);
const en = mix([[corpus("eng_web_1m"), .5], [corpus("eng_wiki_1m"), .25], [corpus("eng_news_typical_1m"), .25]]);
const code = corpus("code_public");
const VIM_W = 2.0;
const objective = (a: Assign) => {
  const d = evaluate(a, de).score, e = evaluate(a, en).score, c = evaluate(a, code).score;
  return 0.4 * d + 0.4 * e + 0.2 * c + 0.5 * Math.abs(d - e) + VIM_W * vimCost(a).cost;
};
// Keys: 3×5 per hand + right outer pinky top/home (exists on Moonlander, Voyager, and ISO boards).
const keys: number[] = [];
for (const h of [0, 1]) for (let r = 0; r < 3; r++) for (let c = 1; c <= 5; c++) keys.push(keyId(h, r, c));
keys.push(keyId(1, 0, 0), keyId(1, 1, 0));
const seeds: Record<string, string[]> = {
  EnDeu: ["q.ouy vdclfß", "haei, gtrnsj", "käöüx bpmwz"],
  AdNW: ["kuü.ä vgcljf", "hieao dtrnsß", "xyö,q bpwmz"],
  KOY: ["k.o,y vgclßz", "haeiu dtrnsf", "xqäüö bpwmj"],
  KOU: ["k.ouä qgclfj", "haeiy btrnsß", "zx,üö pdwmv"],
};
function run(name: string, rows: string[], iters: number, maxMoved: number, T0: number, seedRand: number) {
  let s = seedRand; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const a = assignFrom(rows);
  // native umlauts must keep their own key in the search; give unplaced chars free keys.
  const used = new Set<number>();
  const chars = [...CH].map((_, i) => i).filter(i => i !== SPACE);
  const placed = new Map<number, number>();
  for (const i of chars) if (a[i] >= 0 && keys.includes(a[i]) && !used.has(a[i])) { used.add(a[i]); placed.set(i, a[i]); }
  for (const i of chars) if (!placed.has(i)) { const f = keys.find(k => !used.has(k))!; used.add(f); placed.set(i, f); a[i] = f; }
  const orig = Int32Array.from(a);
  const moved = (x: Assign) => chars.filter(i => x[i] !== orig[i]).length;
  let cur = objective(a), best = cur, bestA = Int32Array.from(a);
  for (let it = 0; it < iters; it++) {
    const T = T0 * (1 - it / iters) + 1e-3;
    const i = chars[Math.floor(rnd() * chars.length)], j = chars[Math.floor(rnd() * chars.length)];
    if (i === j) continue;
    [a[i], a[j]] = [a[j], a[i]];
    const v = moved(a) > maxMoved ? Infinity : objective(a);
    if (v < cur || rnd() < Math.exp((cur - v) / T)) { cur = v; if (v < best) { best = v; bestA = Int32Array.from(a); } }
    else [a[i], a[j]] = [a[j], a[i]];
  }
  return { name, a: bestA, score: best, moved: chars.filter(i => bestA[i] !== orig[i]).length, seedScore: objective(orig) };
}
const iters = +(process.argv[2] ?? 12000);
for (const [name, rows] of Object.entries(seeds)) {
  for (const maxMoved of [4, 8, 14]) {
    let best: ReturnType<typeof run> | null = null;
    for (const seed of [1, 7, 42]) { const r = run(name, rows, iters, maxMoved, maxMoved > 50 ? 4 : 2, seed); if (!best || r.score < best.score) best = r; }
    const b = best!, d = evaluate(b.a, de), e = evaluate(b.a, en), c = evaluate(b.a, code), v = vimCost(b.a);
    console.log(`\n${name} max${maxMoved}: obj ${b.seedScore.toFixed(1)} → ${b.score.toFixed(1)}, moved ${b.moved} | SFB de ${d.sfb.toFixed(2)} en ${e.sfb.toFixed(2)} code ${c.sfb.toFixed(2)} | vim ${v.cost.toFixed(2)} sfb ${v.sfbPct.toFixed(1)} pinky ${v.pinkyPct.toFixed(0)}%`);
    console.log(gridOf(b.a).join("\n"));
  }
}
