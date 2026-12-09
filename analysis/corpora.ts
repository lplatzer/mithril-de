// How much do results depend on the corpus? Scores the main candidates on every corpus
// in analysis/data and shows how far apart the corpora are.
// Run: node analysis/corpora.ts   (needs fetch-data.ts and build-code-corpus.ts first)
import { existsSync, readdirSync } from "node:fs";
import { candidates, nativeUmlaut, final } from "./layouts.ts";
import { corpus, assignFrom, evaluate, N, SPACE, type Corpus } from "./engine.ts";

const groups: [string, string[]][] = [
  ["German", ["deu_web_1m", "deu_wiki_1m", "deu_mixed_1m", "oxey_german", "irc_neo"]],
  ["English", ["eng_web_1m", "eng_wiki_1m", "eng_news_typical_1m", "eng_shai", "oxey_english"]],
  // code_public, plus any private code_* corpora copied into analysis/data for comparison.
  ["Code", readdirSync(`${import.meta.dirname}/data`).filter(d => d.startsWith("code_")).sort()],
];
const have = (c: string) => existsSync(`${import.meta.dirname}/data/${c}/2-grams.txt`);
const pick = ["EnDeu-Y (recommended)", "AdNW native", "KOY native", "Canary", "Enthium", "HD Promethium", "Your layer 8 (z for j)", "Graphite", "Colemak-DH", "QWERTY"];
const all = [...candidates, ...nativeUmlaut, final];
const lay = pick.map(n => ({ n: n.replace(" (recommended)", "").replace(" (z for j)", ""), a: assignFrom(all.find(x => x.name === n)!.rows, all.find(x => x.name === n)!.thumb) }));
// Every non-thumb layout, for the rank of EnDeu-Y among layouts a normal board can type.
const field = all.filter(g => !g.thumb && g.name !== "QWERTY").map(g => ({ n: g.name, a: assignFrom(g.rows) }));

// Distance between two corpora: half the L1 distance of their letter-pair distributions (0 = same, 1 = disjoint).
const letterPairs = (c: Corpus) => {
  const v = new Float64Array(N * N); let t = 0;
  for (let i = 0; i < N * N; i++) if (Math.floor(i / N) !== SPACE && i % N !== SPACE) { v[i] = c.bi[i]; t += c.bi[i]; }
  return v.map(x => x / t);
};
const dist = (a: Corpus, b: Corpus) => { const x = letterPairs(a), y = letterPairs(b); let d = 0; for (let i = 0; i < x.length; i++) d += Math.abs(x[i] - y[i]); return d / 2; };

const w = 7;
console.log("score (lower is better) and SFB % per corpus\n");
for (const [g, list] of groups) {
  const cs = list.filter(have);
  console.log(`${g}:`.padEnd(14), cs.map(c => c.replace(/_1m$/, "").slice(0, 12).padStart(13)).join(""));
  for (const { n, a } of lay) {
    const cells = cs.map(c => { const e = evaluate(a, corpus(c)); return `${e.score.toFixed(0).padStart(4)} ${e.sfb.toFixed(2).padStart(w)}`.padStart(13); });
    console.log(n.padEnd(14), cells.join(""));
  }
  const ranks = cs.map(c => {
    const s = field.map(f => ({ n: f.n, s: evaluate(f.a, corpus(c)).score })).sort((p, q) => p.s - q.s);
    return `${s.findIndex(x => x.n === "EnDeu-Y (recommended)") + 1}/${s.length}`.padStart(13);
  });
  console.log("EnDeu-Y rank".padEnd(14), ranks.join(""));
  console.log("best non-thumb".padEnd(14), cs.map(c => field.map(f => ({ n: f.n, s: evaluate(f.a, corpus(c)).score })).sort((p, q) => p.s - q.s)[0].n.replace(" (recommended)", "").slice(0, 12).padStart(13)).join(""));
  console.log();
}

const flat = groups.flatMap(([, l]) => l).filter(have);
console.log("distance between corpora (letter pairs, 0 = identical, 100 = nothing shared)\n");
console.log("".padEnd(14), flat.map(c => c.replace(/_1m$/, "").slice(0, 6).padStart(7)).join(""));
for (const a of flat) console.log(a.replace(/_1m$/, "").slice(0, 13).padEnd(14), flat.map(b => (dist(corpus(a), corpus(b)) * 100).toFixed(0).padStart(7)).join(""));
