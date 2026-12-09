// Code corpora scored with the symbol and number layers included. engine.ts drops every symbol, so its
// code numbers only cover letter-to-letter pairs. Here ( ) [ ] { } = _ " etc. sit where the EnDeu-Y firmware's SYM layer
// put them, identical for every candidate, so differences come from how each
// alpha layout's letters interact with those fixed symbol keys.
// Run: node analysis/symbols.ts
import { readFileSync, readdirSync } from "node:fs";
import { candidates, nativeUmlaut, final } from "./layouts.ts";
import { corpus, assignFrom, evaluate, keyId, POS, CH, THUMB_R } from "./engine.ts";

// The SYM and NUM layers of the EnDeu-Y firmware, rows 1-3, grid columns 1-10 (SYM matches SYM_LAYER in full.ts).
const SYM = [
  "! < > - ^ $ _ & | \\",
  "' ( [ { = : } ] ) \"",
  "~ + * / ` ? ; # @ %",
];
const NUM = ["· · · · · · 7 8 9 ·", "· · · · · · 4 5 6 ·", "· · · · · 0 1 2 3 ·"];
// code_public, plus any private code_* corpora copied into analysis/data for comparison.
const CODE_DIRS = readdirSync(`${import.meta.dirname}/data`).filter(d => d.startsWith("code_")).sort();
const gridKey = (row: number, c: number) => (c <= 5 ? keyId(0, row, c) : keyId(1, row, 11 - c));
const layerKeys = new Map<string, number>();
[SYM, NUM].forEach(t => t.forEach((r, row) => r.split(" ").forEach((ch, i) => { if (ch !== "·") layerKeys.set(ch, gridKey(row, i + 1)); })));
const THUMB_LAYER = -2; // marker: the right thumb is busy holding SYM (or SYM+NAV for NUM)

type Stroke = { key: number; layer: boolean };
function strokeMap(rows: readonly string[], thumb?: string) {
  const a = assignFrom(rows, thumb);
  const m = new Map<string, Stroke>();
  [...CH].forEach((c, i) => { if (a[i] >= 0 && c !== " ") m.set(c, { key: a[i], layer: false }); });
  // Shift+, = ; and Shift+. = : (key overrides); fall back to the SYM layer when , or . is off-grid.
  if (m.has(",")) m.set(";", m.get(",")!);
  if (m.has(".")) m.set(":", m.get(".")!);
  for (const [c, k] of layerKeys) if (!m.has(c)) m.set(c, { key: k, layer: true });
  return m;
}
const lookup = (m: Map<string, Stroke>, c: string) => m.get(c) ?? m.get(c.toLowerCase());

// Same-finger weight, same formula as engine.ts. A thumb letter next to a layer symbol is a thumb SFB.
function sfbWeight(x: Stroke, y: Stroke): number {
  const tx = x.layer ? THUMB_LAYER : -1, ty = y.layer ? THUMB_LAYER : -1;
  if ((x.key === THUMB_R && ty === THUMB_LAYER) || (y.key === THUMB_R && tx === THUMB_LAYER)) return 1;
  if (x.key === y.key) return 0;
  const a = POS[x.key], b = POS[y.key];
  if (a.hand !== b.hand || a.finger !== b.finger || a.finger === 4) return 0;
  const fm = a.finger === 0 ? 1.6 : a.finger === 1 ? 1.3 : 1;
  return fm * (1 + 0.6 * Math.max(0, Math.abs(a.row - b.row) - 1) + (a.col !== b.col ? 0.4 : 0));
}

const grams = (dir: string, n: number) => readFileSync(`${import.meta.dirname}/data/${dir}/${n}-grams.txt`, "utf8").split("\n").flatMap(l => {
  const i = l.indexOf(" "); if (i < 1) return [];
  const g = [...l.slice(i + 1)]; return g.length === n ? [[+l.slice(0, i), g] as [number, string[]]] : [];
});
const isLetter = (c: string) => /[a-zäöüß,.]/i.test(c);

function score(m: Map<string, Stroke>, dir: string) {
  let tot = 0, sfb = 0, sfbW = 0, sfbSym = 0, skipTot = 0, sfs = 0;
  const top = new Map<string, number>();
  for (const [n, [a, b]] of grams(dir, 2)) {
    const x = lookup(m, a), y = lookup(m, b); if (!x || !y) continue;
    tot += n;
    const w = sfbWeight(x, y); if (!w) continue;
    sfb += n; sfbW += n * w;
    if (!(isLetter(a) && isLetter(b))) sfbSym += n;
    const k = a.toLowerCase() + b.toLowerCase(); top.set(k, (top.get(k) ?? 0) + n);
  }
  for (const [n, [a, mid, b]] of grams(dir, 3)) {
    if (mid === " " || mid === "\n") continue;
    const x = lookup(m, a), y = lookup(m, b); if (!x || !y || !lookup(m, mid)) continue;
    skipTot += n; sfs += n * sfbWeight(x, y);
  }
  const pct = (v: number) => (100 * v) / tot;
  return { sfb: pct(sfb), sfbW: pct(sfbW), sym: pct(sfbSym), sfs: (100 * sfs) / skipTot,
    top: [...top].sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, v]) => `${k} ${pct(v).toFixed(2)}`).join("  ") };
}

// Share of code keystrokes that are symbols, for context.
for (const dir of CODE_DIRS) {
  let l = 0, s = 0;
  for (const [n, [c]] of grams(dir, 1)) { if (c === " " || c === "\n") continue; if (isLetter(c)) l += n; else if (layerKeys.has(c) || c === ";" || c === ":") s += n; }
  console.log(`${dir}: symbols and digits are ${((100 * s) / (l + s)).toFixed(1)}% of keystrokes`);
}

const all = [...candidates, ...nativeUmlaut, final];
const pick = ["EnDeu-Y (recommended)", "AdNW native", "KOY native", "Canary", "Graphite", "Colemak-DH", "Your layer 8 (z for j)", "HD Promethium", "Enthium", "QWERTY"];
for (const dir of CODE_DIRS) {
  console.log(`\n${dir}            letters only | with symbol layer: SFB  weighted  of which symbol  SFS | top same-finger pairs`);
  const rows = all.filter(g => pick.includes(g.name) || (!g.thumb && g.name !== "QWERTY")).map(g => {
    const m = strokeMap(g.rows, g.thumb);
    return { g, old: evaluate(assignFrom(g.rows, g.thumb), corpus(dir)), s: score(m, dir) };
  });
  for (const r of rows.filter(r => pick.includes(r.g.name)).sort((p, q) => p.s.sfbW - q.s.sfbW))
    console.log(r.g.name.replace(" (recommended)", "").replace(" (z for j)", "").padEnd(22), r.old.sfb.toFixed(2).padStart(10), "|", r.s.sfb.toFixed(2).padStart(22), r.s.sfbW.toFixed(2).padStart(9), r.s.sym.toFixed(2).padStart(16), r.s.sfs.toFixed(1).padStart(5), "|", r.s.top);
  const nt = rows.filter(r => !r.g.thumb && r.g.name !== "QWERTY");
  const rankOld = [...nt].sort((p, q) => p.old.sfbW - q.old.sfbW).map(r => r.g.name);
  const rankNew = [...nt].sort((p, q) => p.s.sfbW - q.s.sfbW).map(r => r.g.name);
  const e = "EnDeu-Y (recommended)";
  console.log(`EnDeu-Y rank among ${nt.length} layouts without a thumb letter, by weighted SFB: letters only ${rankOld.indexOf(e) + 1}, with symbols ${rankNew.indexOf(e) + 1}`);
}
