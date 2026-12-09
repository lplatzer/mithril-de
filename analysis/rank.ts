import { candidates, nativeUmlaut } from "./layouts.ts";
import { corpus, mix, assignFrom, evaluate, topSFB, N, ALPHA, idxOf } from "./engine.ts";
const de = mix([[corpus("deu_web_1m"), 0.5], [corpus("deu_wiki_1m"), 0.25], [corpus("deu_mixed_1m"), 0.25]]);
const en = mix([[corpus("eng_web_1m"), 0.5], [corpus("eng_wiki_1m"), 0.25], [corpus("eng_news_typical_1m"), 0.25]]);
const code = corpus("code_public");
const both = mix([[de, 0.5], [en, 0.5]]);
const f = (x: number, d = 2) => x.toFixed(d).padStart(d + 3);
const rows = [...candidates, ...nativeUmlaut].map(g => {
  const a = assignFrom(g.rows, g.thumb);
  const missing = [...ALPHA].filter(c => /[a-z]/.test(c) && a[idxOf(c)] < 0).join("");
  return { g, a, missing, b: evaluate(a, both), d: evaluate(a, de), e: evaluate(a, en), c: evaluate(a, code) };
}).sort((p, q) => p.b.score - q.b.score);
console.log("name                          score  worst | SFB:de  en  code | SFS   LSB  FSB  HSB | alt  rollIn redir bad | home  pinky  L%   | off");
for (const r of rows) {
  const pk = r.b.fingers[0] + r.b.fingers[8];
  console.log(r.g.name.padEnd(28), f(r.b.score, 0), f(Math.max(r.d.score, r.e.score), 0), "|", f(r.d.sfb), f(r.e.sfb), f(r.c.sfb), "|", f(r.b.sfs), f(r.b.lsb), f(r.b.fsb), f(r.b.hsb), "|", f(r.b.alt, 0), f(r.b.rollIn, 0), f(r.b.redirect, 1), f(r.b.bad, 1), "|", f(r.b.home, 0), f(pk, 1), f(r.b.left, 0), "|", r.missing);
}
console.log();
for (const r of rows.slice(0, 8)) console.log(r.g.name.padEnd(28), "DE top SFB:", topSFB(r.a, de, 6).map(([k, v]) => k + " " + v.toFixed(2)).join("  "));
