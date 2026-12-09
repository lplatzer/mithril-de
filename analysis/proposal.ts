// Follow-up to variants.ts and families.ts, starting from their best results (pasted below so this runs in under a minute):
// fair adaptive keys for both layouts, small letter swaps for Vibranium, and how much of the
// symbol-layer gain one targeted move gets compared with a fully re-sorted layer.
// Run: node analysis/proposal.ts
import { build, evaluate, vimCost, DE, EN, CODE, SYM_LAYER, KEYS, id, chr, N, SP, sameFinger, type Spec, type Layout } from "./full.ts";
import { MITHRIL_SYM } from "./candidates.ts";

const de = DE(), en = EN(), code = CODE();
const parts = (L: Layout) => [de, en, code].map(c => evaluate(L, c));
const W: [string, number, number, number][] = [["DE-heavy", .6, .2, .2], ["balanced", .4, .35, .25], ["EN-heavy", .2, .6, .2]];
const blend = (p: ReturnType<typeof parts>, w: (typeof W)[number]) => w[1] * p[0].score + w[2] * p[1].score + w[3] * p[2].score;
const objective = (L: Layout) => blend(parts(L), W[1]) + 2 * vimCost(L).cost;
const SHIFT = { ",": ";", ".": ":", "'": "\"", "-": "_", "/": "?" };
const swapSym = (a: string, b: string, t = SYM_LAYER) => t.map(r => r.split(" ").map(c => (c === a ? b : c === b ? a : c)).join(" ")) as [string, string, string];

const endeu: Spec = { name: "EnDeu-Y", rows: ["· q . o u ü v d c l f ß", "· h a e i , g t r n s j", "· k ä ö y x b p m w z '"], thumbs: ["␣", "NAV", "SYM", "·"], shift: SHIFT };
// variants.ts: best placement on Vibranium-vv (umlauts, z, ß, q and punctuation on the free keys).
const vib: Spec = { name: "Vibranium-vv", rows: ["z x w m g j ü . ö - b #", "· s c n t k , a e i h '", "ß v f l d q ä u o y p /"], thumbs: ["r", "SYM", "NAV", "␣"], shift: SHIFT };

const line = (s: Spec) => {
  const L = build(s), p = parts(L), v = vimCost(L);
  return `${s.name.padEnd(46)}${W.map(w => blend(p, w).toFixed(1).padStart(6)).join("")} | ${p.map(m => m.score.toFixed(1).padStart(6)).join("")} | ${p.map(m => m.sfb.toFixed(2).padStart(5)).join(" ")} | vim ${v.cost.toFixed(2)}${v.adaptiveHits.length ? " hits " + [...new Set(v.adaptiveHits)].join(",") : ""}`;
};
const head = () => console.log("".padEnd(46) + "DE-heavy balanced EN-heavy | score DE EN code | same-finger % DE EN code | vim");

// --- symbol layer: one targeted move vs a fully re-sorted layer (from variants.ts) ---
console.log("SYMBOL LAYER");
head();
console.log(line(endeu));
for (const o of ["|", "&", "<", "+"]) console.log(line({ ...endeu, name: `EnDeu-Y, _ swapped with ${o}`, sym: swapSym("_", o) }));
console.log(line({ ...endeu, name: "EnDeu-Y, layer fully re-sorted", sym: ["· ' - ! > & ^ * = @ # ·", "· \" ( [ { | % } ] ) / ·", "· _ : ` ? \\ ; $ < ~ + ·"] }));
console.log(line(vib));
for (const o of ["|", "&", "<", "+", "$"]) console.log(line({ ...vib, name: `Vibranium, _ swapped with ${o}`, sym: swapSym("_", o) }));
console.log(line({ ...vib, name: "Vibranium, layer fully re-sorted", sym: ["· # + $ > - ~ ? \\ : ` ·", "· / ( [ { * | } ] ) \" ·", "· % < ! ^ ; _ = & @ ' ·"] }));

// --- letter swaps on Vibranium ---
// Frequent letters may not move to weak keys (outer column, or pinky off home), as in swaps.ts.
const weakKey = (k: number) => k < 36 && (KEYS[k].col === 0 || (KEYS[k].col === 1 && KEYS[k].row !== 1));
const freq = new Map<string, number>();
for (const c of [de, en]) for (const [a, b, f] of c.bi) if (b !== SP) freq.set(chr(b), (freq.get(chr(b)) ?? 0) + f * 50);
function swaps(spec: Spec, label: string, n = 8) {
  const cellsOf = (s: Spec) => s.rows.map(r => r.split(" "));
  const chars = cellsOf(spec).flat().filter(c => c !== "·");
  const base = objective(build(spec)), out: [string, number, Spec][] = [];
  for (let i = 0; i < chars.length; i++) for (let j = i + 1; j < chars.length; j++) {
    const [a, b] = [chars[i], chars[j]];
    const rows = cellsOf(spec).map(r => r.map(c => (c === a ? b : c === b ? a : c)).join(" ")) as [string, string, string];
    const s: Spec = { ...spec, rows, name: `${label} ${a}↔${b}` }; const L = build(s);
    if ([a, b].some(c => (freq.get(c) ?? 0) > 2.1 && weakKey(L.stroke[id(c)]!.keys[0]))) continue;
    out.push([`${a}↔${b}`, objective(L) - base, s]);
  }
  return out.sort((p, q) => p[1] - q[1]).slice(0, n);
}
console.log("\nVIBRANIUM LETTER SWAPS (objective change, lower is better)");
const sw = swaps(vib, "Vibranium");
for (const [k, d] of sw) console.log(`  ${k.padEnd(6)} ${d.toFixed(2)}`);

// --- adaptive keys, same search for both layouts ---
// For a frequent same-finger pair XY, find a comfortable key K (home or top/bottom row, not the outer
// column, not the same finger as X) so that X then K types XY. The pair X+K's own letter becomes
// untypable at speed, so it has to be rare in every corpus.
const pf = (c: typeof de, a: number, b: number) => 100 * (c.bi.find(([x, y]) => x === a && y === b)?.[2] ?? 0);
function adaptive(spec: Spec, top = 14) {
  const L = build(spec), sf = new Map<string, number[]>();
  for (const c of [de, en, code]) for (const [a, b] of c.bi) {
    if (!/[a-zäöüß]/.test(chr(a) + chr(b)) || !/^[a-zäöüß]{2}$/.test(chr(a) + chr(b))) continue;
    const x = L.stroke[a], y = L.stroke[b]; if (!x || !y || !sameFinger(x, y)) continue;
    const k = chr(a) + chr(b); if (!sf.has(k)) sf.set(k, [de, en, code].map(cc => pf(cc, a, b)));
  }
  const res: { xy: string; gain: number[]; opts: { k: string; loss: number[] }[] }[] = [];
  for (const [xy, gain] of [...sf].sort((p, q) => q[1].reduce((s, v) => s + v) - p[1].reduce((s, v) => s + v)).slice(0, top)) {
    const [a, b] = [...xy].map(id), opts: { k: string; loss: number[] }[] = [];
    for (let k = 0; k < N; k++) {
      const s = L.stroke[k]; if (!s || k === a || k === b || s.holds.length || s.keys.length > 1 || !/[a-zäöüß,.']/.test(chr(k))) continue;
      const key = KEYS[s.keys[0]]; if (key.finger === 4 || key.col === 0 || key.eff > 1.7) continue;
      if (sameFinger(L.stroke[a]!, s)) continue;
      const loss = [de, en, code].map(c => pf(c, a, k)); if (Math.max(...loss) > 0.01) continue;
      opts.push({ k: chr(k), loss });
    }
    opts.sort((p, q) => Math.max(...p.loss) - Math.max(...q.loss));
    res.push({ xy, gain, opts: opts.slice(0, 3) });
  }
  return res;
}
for (const s of [endeu, vib]) {
  console.log(`\nADAPTIVE CANDIDATES, ${s.name} (pair: removes DE/EN/code % → options: X+key, and how often X+key's own letter occurs DE/EN/code %)`);
  for (const r of adaptive(s)) console.log(`  ${r.xy}  ${r.gain.map(g => g.toFixed(2)).join("/").padEnd(16)} ${r.opts.length ? r.opts.map(o => `${r.xy[0]}+${o.k} (${o.loss.map(l => l.toFixed(3)).join("/")})`).join("   ") : "no safe key"}`);
}

// Rule sets picked from the candidates above: high gain, near-zero clashes. "aöu" = after a, the ö key types u.
const R = (xs: string[]) => xs.map(x => [...x] as [string, string, string]);
const SYM_E: [string, string, string] = ["· ' - ! > & ^ * = @ # ·", "· \" ( [ { | % } ] ) / ·", "· _ : ` ? \\ ; $ < ~ + ·"];
const SYM_V: [string, string, string] = ["· # + $ > - ~ ? \\ : ` ·", "· / ( [ { * | } ] ) \" ·", "· % < ! ^ ; _ = & @ ' ·"];
const SYM_M = MITHRIL_SYM; // now kept in candidates.ts
const vibAI: Spec = { ...vib, rows: ["z x w m g j ü . ö - b #", "· s c n t k , i e a h '", "ß v f l d q ä u o y p /"] };
const finals: Spec[] = [
  endeu,
  { ...endeu, name: "EnDeu-Y + symbol layer re-sorted", sym: SYM_E },
  { ...endeu, name: "  + adaptive gt pt cr dt (all via the ö key)", sym: SYM_E, adaptive: R(["göt", "pöt", "cör", "döt"]) },
  vib,
  { ...vib, name: "Vibranium-vv + symbol layer re-sorted", sym: SYM_V },
  { ...vib, name: "  + adaptive au (a then ö key)", sym: SYM_V, adaptive: R(["aöu"]) },
  { ...vib, name: "  + adaptive au, gt, ua", sym: SYM_V, adaptive: R(["aöu", "göt", "uwa"]) },
  { ...vibAI, name: "Vibranium-vv a↔i + symbol layer re-sorted", sym: SYM_V },
  { ...vibAI, name: "  + adaptive gt", sym: SYM_V, adaptive: R(["göt"]) },
  // Mithril (moutis/HandsDown mi-config.h), umlauts placed by families.ts, symbol layer re-sorted, then z↔j.
  { name: "Mithril + symbol layer re-sorted", rows: ["x w p g d z ö . # ä j /", "· c n s t k , i e a h ß", "q y b f m v ü u o - l '"], thumbs: ["r", "SYM", "NAV", "␣"], shift: SHIFT, sym: SYM_M },
  { name: "  + z↔j (no adaptive keys)", rows: ["x w p g d j ö . # ä z /", "· c n s t k , i e a h ß", "q y b f m v ü u o - l '"], thumbs: ["r", "SYM", "NAV", "␣"], shift: SHIFT, sym: SYM_M },
];
console.log("\nFINAL");
head();
for (const s of finals) console.log(line(s));
for (const i of [2, 6, 10]) { const s = finals[i], p = parts(build(s)); ["DE", "EN", "code"].forEach((n, j) => console.log(`  ${s.name.trim().slice(0, 28).padEnd(28)} ${n.padEnd(4)} top: ${p[j].top.slice(0, 6).map(([k, v]) => JSON.stringify(k) + " " + v.toFixed(2)).join(" ")}`)); }
for (const i of [1, 4, 10]) { const p = parts(build(finals[i])); console.log(`  ${finals[i].name.padEnd(44)} DE/EN/code: rollIn ${p.map(m => m.rollIn.toFixed(0)).join("/")} redirect ${p.map(m => m.redirect.toFixed(1)).join("/")} pinky ${p.map(m => m.pinky.toFixed(1)).join("/")} effort ${p.map(m => m.effort.toFixed(2)).join("/")} thumb ${p.map(m => m.thumb.toFixed(2)).join("/")}`); }
