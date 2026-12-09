import { candidates, nativeUmlaut, final } from "./layouts.ts";
import { corpus, mix, assignFrom, evaluate, topSFB, idxOf, type Assign } from "./engine.ts";
import { vimCost } from "./vim.ts";
const de = mix([[corpus("deu_web_1m"), .5], [corpus("deu_wiki_1m"), .25], [corpus("deu_mixed_1m"), .25]]);
const en = mix([[corpus("eng_web_1m"), .5], [corpus("eng_wiki_1m"), .25], [corpus("eng_news_typical_1m"), .25]]);
const code = corpus("code_public");
const blends: [string, any][] = [["50/50", mix([[de, .5], [en, .5]])], ["40/60", mix([[de, .4], [en, .6]])], ["60/40", mix([[de, .6], [en, .4]])], ["40/35/25code", mix([[de, .4], [en, .35], [code, .25]])]];
const pick = ["EnDeu-Y (recommended)", "EnDeu native", "AdNW native", "KOY native", "Noted native", "Your layer 8 (z for j)", "HD Promethium", "Enthium", "Graphite", "Gallium", "Canary", "Colemak-DH", "QWERTY"];
const all = [...candidates, ...nativeUmlaut, final];
const rows = pick.map(n => { const g = all.find(x => x.name === n)!; return { n, g, a: assignFrom(g.rows, g.thumb) }; });
console.log("name".padEnd(26), blends.map(b => b[0].padStart(12)).join(""), "  DEsfb ENsfb codeSfb | DEpinky ENpinky | LSB  SFS | rollIn alt redir | vim");
for (const { n, a } of rows) {
  const d = evaluate(a, de), e = evaluate(a, en), c = evaluate(a, code), v = vimCost(a), b = evaluate(a, blends[0][1]);
  console.log(n.padEnd(26), blends.map(([, x]) => evaluate(a, x).score.toFixed(1).padStart(12)).join(""), d.sfb.toFixed(2).padStart(7), e.sfb.toFixed(2).padStart(5), c.sfb.toFixed(2).padStart(6), "|", (d.fingers[0] + d.fingers[8]).toFixed(1).padStart(6), (e.fingers[0] + e.fingers[8]).toFixed(1).padStart(6), "|", b.lsb.toFixed(2), b.sfs.toFixed(1), "|", b.rollIn.toFixed(0).padStart(3), b.alt.toFixed(0).padStart(3), b.redirect.toFixed(1).padStart(4), "|", v.cost.toFixed(2));
}
// Rank stability: does the top non-thumb choice survive different scoring weights?
import { WEIGHTS } from "./engine.ts";
const base = { ...WEIGHTS };
const nonThumb = all.filter(g => !g.thumb && g.name !== "QWERTY");
const variants: [string, Partial<typeof WEIGHTS>][] = [["default", {}], ["sfb×1.5", { sfb: 15 }], ["sfb×0.6", { sfb: 6 }], ["sfs×2", { sfs: 4.4 }], ["lsb×2", { lsb: 6 }], ["effort×1.5", { effort: 10.5 }], ["no load cap", { load: 0 }], ["rolls×3", { roll: -.75 }]];
for (const [label, w] of variants) {
  Object.assign(WEIGHTS, base, w);
  const b = blends[0][1];
  const ranked = nonThumb.map(g => ({ n: g.name, s: evaluate(assignFrom(g.rows), b).score })).sort((x, y) => x.s - y.s);
  console.log(label.padEnd(12), ranked.slice(0, 5).map(r => r.n.replace(" (recommended)", "") + " " + r.s.toFixed(0)).join(", "));
}
Object.assign(WEIGHTS, base);
const fa = assignFrom(final.rows);
console.log("\nDE SFB:", topSFB(fa, de, 8).map(([k, v]) => k + " " + v.toFixed(2)).join(" "));
console.log("EN SFB:", topSFB(fa, en, 8).map(([k, v]) => k + " " + v.toFixed(2)).join(" "));
console.log("code SFB:", topSFB(fa, code, 8).map(([k, v]) => k + " " + v.toFixed(2)).join(" "));
console.log("fingers DE", evaluate(fa, de).fingers.join(" "), "\nfingers EN", evaluate(fa, en).fingers.join(" "));
// Vibranium with its au problem removed by a firmware adaptive key.
const v = assignFrom(["xwmg· ·.·zb", "scntk ,aeih", "vpld· -uoyf"], "r");
const au = (de.bi[idxOf("a") * 33 + idxOf("u")] + de.bi[idxOf("u") * 33 + idxOf("a")]) * 100;
console.log("\nLayer 8 DE SFB", evaluate(v, de).sfb.toFixed(2), "of which au/ua", au.toFixed(2), "→ with adaptive au", (evaluate(v, de).sfb - au).toFixed(2));
