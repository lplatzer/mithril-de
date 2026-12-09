// Whole words, weighted by how often people use them: which common words stay on one hand, and
// which contain a same-finger pair, a same-finger skip (same finger with one key between, like h-a-l on
// Mithril's pinky-ring-pinky) or a redirect (one hand changing direction, like index-ring-middle).
// The n-gram scores already weight by real text; this shows the same thing word by word.
// Word lists: hermitdave/FrequencyWords (OpenSubtitles 2018, MIT), so spoken words like "hallo" rank high.
// Run: node analysis/words.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build, id, sameFinger, thumbClash, triOf, handOf, type Layout } from "./full.ts";
import { CANDIDATES } from "./candidates.ts";

const dir = `${import.meta.dirname}/data/words`;
async function words(lang: "de" | "en", top = 10000) {
  const f = `${dir}/${lang}_50k.txt`;
  if (!existsSync(f)) {
    mkdirSync(dir, { recursive: true });
    const r = await fetch(`https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/${lang}/${lang}_50k.txt`);
    if (!r.ok) throw new Error(`${lang}: HTTP ${r.status}`);
    writeFileSync(f, await r.text());
  }
  return readFileSync(f, "utf8").split("\n").map(l => l.split(" ")).filter(([w, c]) => w && /^[a-zäöüß]+$/.test(w) && +c > 0)
    .slice(0, top).map(([w, c]) => ({ w, n: +c }));
}

function analyse(L: Layout, w: string) {
  const ids = [...w].map(id);
  const st = ids.map((c, i) => (i ? L.adapt.get(ids[i - 1] * 74 + c) ?? L.stroke[c] : L.stroke[c])!);
  const hands = new Set(st.map(handOf).filter(h => h >= 0));
  let sfb = false, skip = false, redirect = false, alt = 0;
  for (let i = 1; i < st.length; i++) {
    if (sameFinger(st[i - 1], st[i]) || thumbClash(st[i - 1], st[i])) sfb = true;
    if (handOf(st[i - 1]) >= 0 && handOf(st[i]) >= 0 && handOf(st[i - 1]) !== handOf(st[i])) alt++;
    if (i >= 2) { const t = triOf(st[i - 2], st[i - 1], st[i]); if (t === 5 || t === 6) redirect = true; if (sameFinger(st[i - 2], st[i])) skip = true; }
  }
  return { oneHand: w.length >= 3 && hands.size === 1 && st.every(s => handOf(s) >= 0), sfb, skip, redirect, alt: w.length > 1 ? alt / (w.length - 1) : 0 };
}

const layouts = CANDIDATES.map(build);
for (const lang of ["de", "en"] as const) {
  const list = await words(lang);
  const total = list.reduce((p, x) => p + x.n, 0);
  console.log(`\n${lang === "de" ? "German" : "English"}, top ${list.length} words, share of word use (weighted by frequency)`);
  console.log("".padEnd(18) + "one hand  same finger  finger skip  redirect  hand changes per letter pair");
  for (const L of layouts) {
    let one = 0, sfb = 0, skp = 0, red = 0, alt = 0;
    const bad: { w: string; n: number; why: string }[] = [];
    for (const { w, n } of list) {
      const a = analyse(L, w);
      if (a.oneHand) one += n; if (a.sfb) sfb += n; if (a.skip) skp += n; if (a.redirect) red += n; alt += a.alt * n;
      const why = [a.oneHand && "one hand", a.sfb && "same finger", a.skip && "finger skip", a.redirect && "redirect"].filter(Boolean).join(", ");
      if ((a.sfb || a.skip || a.redirect) && bad.length < 12) bad.push({ w, n, why });
    }
    const pct = (x: number) => `${((100 * x) / total).toFixed(1)}%`.padStart(8);
    void skp;
    console.log(L.spec.name.padEnd(18) + pct(one) + pct(sfb).padStart(13) + pct(skp).padStart(13) + pct(red).padStart(10) + ((alt / total).toFixed(2)).padStart(12));
    console.log("   most used words with any of these: " + bad.map(b => `${b.w} (${b.why})`).join(", "));
  }
  for (const w of lang === "de" ? ["hallo", "und", "nicht", "ich", "das", "jetzt", "schon", "auch", "auf", "haben"] : ["hello", "the", "and", "you", "that", "what", "this", "have", "know", "would"]) {
    console.log(`   ${w.padEnd(7)} ` + layouts.map(L => { const a = analyse(L, w); return `${L.spec.name.split(" ")[0]}: ${[a.oneHand && "one hand", a.sfb && "same finger", a.skip && "finger skip", a.redirect && "redirect"].filter(Boolean).join("+") || "ok"}`; }).join("  |  "));
  }
}
