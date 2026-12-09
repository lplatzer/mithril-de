// Exhaustive 1- and 2-swap neighbourhood around a seed, with sanity guards the raw score misses:
// frequent letters may not sit on weak pinky reaches, regardless of what the formula prefers.
import { corpus, mix, assignFrom, evaluate, keyId, gridOf, SPACE, CH, idxOf, type Assign, POS, topSFB } from "./engine.ts";
import { vimCost } from "./vim.ts";
const de = mix([[corpus("deu_web_1m"), .5], [corpus("deu_wiki_1m"), .25], [corpus("deu_mixed_1m"), .25]]);
const en = mix([[corpus("eng_web_1m"), .5], [corpus("eng_wiki_1m"), .25], [corpus("eng_news_typical_1m"), .25]]);
const code = corpus("code_public");
const seed = process.argv[2]?.split("/") ?? ["q.ouy vdclfß", "haei, gtrnsj", "käöüx bpmwz"];
const obj = (a: Assign) => { const d = evaluate(a, de).score, e = evaluate(a, en).score, c = evaluate(a, code).score; return 0.4 * d + 0.4 * e + 0.2 * c + 0.5 * Math.abs(d - e) + 2 * vimCost(a).cost; };
const both = mix([[de, .5], [en, .5]]);
const freqPct = (ch: number) => both.uni[ch] * 100;
const weak = (k: number) => { const p = POS[k]; return p.col === 0 || (p.col === 1 && p.row !== 1) || (p.col === 5 && p.row === 2 && false); };
const legal = (a: Assign) => { for (let i = 0; i < CH.length; i++) { if (i === SPACE || a[i] < 0) continue; if (weak(a[i]) && freqPct(i) > 2.1) return false; } return true; };
const a0 = assignFrom(seed);
const chars = [...CH].map((_, i) => i).filter(i => i !== SPACE);
const base = obj(a0);
const report = (name: string, a: Assign, s: number) => { const d = evaluate(a, de), e = evaluate(a, en), c = evaluate(a, code), v = vimCost(a); console.log(`${name.padEnd(14)} obj ${s.toFixed(1)} | SFB de ${d.sfb.toFixed(2)} en ${e.sfb.toFixed(2)} code ${c.sfb.toFixed(2)} | SFS ${((d.sfs + e.sfs) / 2).toFixed(1)} LSB ${((d.lsb + e.lsb) / 2).toFixed(2)} | pinky ${(((d.fingers[0] + d.fingers[8]) + (e.fingers[0] + e.fingers[8])) / 2).toFixed(1)} | vim ${v.cost.toFixed(2)} sfb ${v.sfbPct.toFixed(1)} pk ${v.pinkyPct.toFixed(0)}`); };
report("SEED", a0, base); console.log(gridOf(a0).join("\n"));
const res: { s: string; v: number; a: Assign }[] = [];
for (const i of chars) for (const j of chars) { if (j <= i) continue; const a = Int32Array.from(a0); [a[i], a[j]] = [a[j], a[i]]; if (!legal(a)) continue; res.push({ s: CH[i] + "↔" + CH[j], v: obj(a), a }); }
res.sort((p, q) => p.v - q.v);
console.log("\nbest single swaps:"); for (const r of res.slice(0, 10)) report(r.s, r.a, r.v);
const two: typeof res = [];
for (const r of res.slice(0, 30)) for (const i of chars) for (const j of chars) { if (j <= i) continue; const a = Int32Array.from(r.a); [a[i], a[j]] = [a[j], a[i]]; if (!legal(a)) continue; two.push({ s: r.s + " " + CH[i] + "↔" + CH[j], v: obj(a), a }); }
two.sort((p, q) => p.v - q.v);
const seen = new Set<string>();
console.log("\nbest double swaps:"); let n = 0; for (const r of two) { const key = gridOf(r.a).join("/"); if (seen.has(key)) continue; seen.add(key); report(r.s, r.a, r.v); console.log("   ", gridOf(r.a).join(" / ")); if (++n >= 8) break; }
console.log("\nDE SFB seed:", topSFB(a0, de, 10).map(([k, v]) => k + " " + v.toFixed(2)).join(" "));
console.log("EN SFB seed:", topSFB(a0, en, 10).map(([k, v]) => k + " " + v.toFixed(2)).join(" "));
