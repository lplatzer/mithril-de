// Downloads the n-gram corpora (Leipzig web/wiki/news aggregates, published with
// dariogoetz/keyboard_layout_optimizer) into analysis/data/. Plain data only.
import { mkdirSync, writeFileSync } from "node:fs";
const base = "https://raw.githubusercontent.com/dariogoetz/keyboard_layout_optimizer/master/ngrams";
// The last four are only used by corpora.ts to check how much results depend on the corpus:
// eng_shai (books, news, chat), oxey_english/oxey_german (Oxey's analyzer corpora),
// irc_neo (German IRC chat). arne_basis is skipped: common pairs like "ck" are filtered out of it.
const corpora = ["deu_web_1m", "eng_web_1m", "deu_wiki_1m", "eng_wiki_1m", "deu_mixed_1m", "eng_news_typical_1m", "eng_shai", "oxey_english", "oxey_german", "irc_neo"];
for (const c of corpora) {
  mkdirSync(`${import.meta.dirname}/data/${c}`, { recursive: true });
  for (const n of [1, 2, 3]) {
    const r = await fetch(`${base}/${c}/${n}-grams.txt`);
    if (!r.ok) throw new Error(`${c}/${n}: HTTP ${r.status}`);
    writeFileSync(`${import.meta.dirname}/data/${c}/${n}-grams.txt`, await r.text());
  }
  console.log("ok", c);
}
