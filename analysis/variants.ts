// EnDeu-Y against the current Hands Down Vibranium variants, scored on every typed character.
// For Vibranium: places umlauts, z, q and punctuation on the free keys, tunes the symbol layer
// (brackets fixed) for each layout. Adaptive keys and letter swaps: proposal.ts. Takes about 5 minutes.
// Run: node analysis/variants.ts
import { build, vimCost, SYM_LAYER, type Spec, type Layout } from "./full.ts";
import { BLENDS, parts, blend, objective, SHIFT, placeItems, tuneSym } from "./search.ts";


// Reiser's grids (moutis/HandsDown layouts/hd/*-config.h), letters as published. "?" marks a key
// that held punctuation or nothing there and is free for umlauts, z, q and punctuation.
// Left outer home stays Backspace. Thumbs: r and the symbol layer on the left, Space and Nav on the right.
const THUMBS: Spec["thumbs"] = ["r", "SYM", "NAV", "␣"];
const HD: Record<string, [string, string, string]> = {
  "Vibranium-vv": ["? x w m g j ? . ? ? b ?", "· s c n t k , a e i h ?", "? v f l d ? ? u o y p ?"],
  "Vibranium-vb": ["? x w m g j ? . ? ? ? ?", "· s c n t k , a e i h ?", "? b p l d v ? u o y f ?"],
  "Vibranium-vf": ["? x w m g j ? . ? ? ? ?", "· s c n t k , a e i h ?", "? f p l d v ? u o y b ?"],
  "Vibranium-vx": ["? v w m g j ? . ? ? ? ?", "· s c n t b , a e i h ?", "? x p l d k ? u o y f ?"],
};
const MUST = ["ä", "ö", "ü", "ß", "z", "q"];
const fmt = (L: Layout) => {
  const p = parts(L), v = vimCost(L);
  return `${BLENDS.map(b => blend(p, b).toFixed(1).padStart(6)).join("")} | ${p.map(m => m.sfb.toFixed(2).padStart(5)).join(" ")} | thumb ${p.map(m => m.thumb.toFixed(2)).join("/")} | layer% ${p.map(m => m.layer.toFixed(1)).join("/")} | vim ${v.cost.toFixed(2)}${v.adaptiveHits.length ? " (adaptive hits " + [...new Set(v.adaptiveHits)].join(",") + ")" : ""}`;
};
const show = (s: Spec) => console.log(s.name.padEnd(40), fmt(build(s)));
const grid = (s: Spec) => s.rows.map(r => "    " + r).join("\n") + `\n    thumbs ${s.thumbs.join(" ")}`;

console.log("score: DE-heavy balanced EN-heavy (lower is better) | same-finger % DE EN code | thumb clashes | keys on a layer or combo | vim\n");
const endeu: Spec = { name: "EnDeu-Y (current)", rows: ["· q . o u ü v d c l f ß", "· h a e i , g t r n s j", "· k ä ö y x b p m w z '"], thumbs: ["␣", "NAV", "SYM", "·"], shift: SHIFT };
show(endeu);
const endeuT = tuneSym({ ...endeu, name: "EnDeu-Y, symbol layer tuned" });
show(endeuT);

// Reiser's punctuation as published, umlauts as combos (the Polyglot approach), for reference.
const reiser: Spec = { name: "Vibranium-vv as published + combos", rows: ["· x w m g j # . ' \" b ·", "· s c n t k , a e i h ·", "z v f l d / - u o y p q"], thumbs: THUMBS, shift: SHIFT, combos: { "ä": "ae", "ü": "uo", "ö": "oy", "ß": "sc" } };
show(reiser);
const placed: Spec[] = [];
for (const [n, rows] of Object.entries(HD)) { const s = placeItems(n + ", umlauts on base", rows, THUMBS, MUST); placed.push(s); show(s); }
const bestV = placed.reduce((p, q) => (objective(build(q)) < objective(build(p)) ? q : p));
console.log(`\nbest Vibranium base: ${bestV.name}\n${grid(bestV)}`);
const vT = tuneSym({ ...bestV, name: bestV.name.replace(", umlauts on base", "") + ", symbol layer tuned" });
show(vT);

for (const s of [endeuT, vT]) {
  console.log(`\n${s.name}:\n${grid(s)}\n    SYM:\n${(s.sym ?? SYM_LAYER).map(r => "    " + r).join("\n")}`);
  const p = parts(build(s));
  ["DE", "EN", "code"].forEach((n, i) => console.log(`    ${n} top same-finger: ${p[i].top.slice(0, 7).map(([k, v]) => JSON.stringify(k) + " " + v.toFixed(2)).join(" ")}`));
}
