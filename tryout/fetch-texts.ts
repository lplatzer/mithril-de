// Writes tryout/texts-extra.json (keeping articles from earlier runs): short German and English news articles from
// Wikinews (CC BY 2.5). Rebuild the page afterwards with node tryout/build.ts.
// Usage: node tryout/fetch-texts.ts [articles per language, default 10]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { normalize } from "./core.ts";

const args = process.argv.slice(2);
const perLang = +(args.find(a => /^\d+$/.test(a)) ?? 10);
const typeable = (t: string) => [...normalize(t)].every(ch => /[\x20-\x7e\näöüÄÖÜß]/.test(ch));
type Text = { id: string; lang: string; board: "regular" | "split"; kind: "prose" | "code"; title: string; source: string; license: string; text: string };
// Articles from an earlier run are kept, so a run cut short by rate limits can simply be repeated.
const file = `${import.meta.dirname}/texts-extra.json`;
const out: Text[] = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Text[]).filter(t => t.id.startsWith("wn-")) : [];

// ---------- Wikinews ----------
// Keeps the lead of a random article, cut at a sentence end, and skips ones heavy with numbers.
function clean(lang: string, extract: string) {
  let t = extract.split(/\n==\s*(Quellen|Sources|Themenverwandte Artikel|Related news|Externe Links|External links)/)[0];
  t = t.replace(/\n=+[^=\n]+=+\n/g, "\n");
  if (lang === "en") t = t.replace(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),[^\n]*\n+/, "");
  t = t.replace(/^[^\n–]{0,80}\d{1,2}\.\d{1,2}\.\d{4}\s*[–-]\s*/, ""); // German dateline: "Mainz (Deutschland), 05.08.2018 – "
  t = t.replace(/\s+/g, " ").trim();
  if (t.length < 400) return null;
  const cut = t.slice(0, 900);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  const text = end > 350 ? cut.slice(0, end + 1) : null;
  if (!text || !typeable(text)) return null;
  const digits = [...text].filter(ch => /\d/.test(ch)).length / text.length;
  return digits > 0.03 ? null : text;
}
for (const lang of ["de", "en"]) {
  let got = out.filter(t => t.lang === lang).length;
  for (let tries = 0; got < perLang && tries < perLang * 8; tries++) {
    const url = `https://${lang}.wikinews.org/w/api.php?action=query&generator=random&grnnamespace=0&grnlimit=1&prop=extracts|info&inprop=url&explaintext=1&format=json`;
    // Wikimedia rate-limits bursts: pause between requests and back off on 429.
    let r: Response | null = null;
    for (let wait = 2000; wait <= 16000; wait *= 2) {
      await sleep(600);
      r = await fetch(url, { headers: { "User-Agent": "keyboard-layout-tryout/1.0 (personal typing practice)" } });
      if (r.status !== 429) break;
      await sleep(wait);
    }
    if (!r?.ok) { console.log(`${lang}: HTTP ${r?.status}`); break; }
    const page = Object.values((await r.json()).query?.pages ?? {})[0] as { pageid: number; title: string; extract?: string; fullurl: string } | undefined;
    if (!page?.extract || out.some(t => t.id === `wn-${lang}-${page.pageid}`)) continue;
    const text = clean(lang, page.extract);
    if (!text) continue;
    out.push({ id: `wn-${lang}-${page.pageid}`, lang, board: "regular", kind: "prose", title: `Wikinews: ${page.title}`, source: page.fullurl, license: "Wikinews, CC BY 2.5", text });
    got++;
  }
  console.log(`${lang}: ${got} articles`);
}

writeFileSync(file, JSON.stringify(out, null, 1));
console.log(`wrote tryout/texts-extra.json (${out.length} texts)`);
