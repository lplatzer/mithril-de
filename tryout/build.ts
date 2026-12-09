// Builds tryout/index.html, one self-contained file that opens straight from disk.
// Run: node tryout/build.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { candidates, final, nativeUmlaut } from "../analysis/layouts.ts";
import { MITHRIL, VIBRANIUM } from "../analysis/candidates.ts";
import { SYM_LAYER, type Spec } from "../analysis/full.ts";
import type { Layout, SymTable } from "./core.ts";

const dir = import.meta.dirname;

// QWERTY uses its real keys. Its grid gets the punctuation the analysis grid leaves out.
const qwerty: Layout = { name: "QWERTY", family: "baseline", rows: ["qwert yuiop", "asdfg hjkl;'", "zxcvb nm,./"], us: true };
const FAMILY: Record<string, string> = {
  "de+en": "German and English",
  english: "English first",
  "hands-down": "Hands Down",
  "hands-down thumb": "Right-thumb letter",
  baseline: "Baseline",
};
const pick = ({ name, family, rows, thumb, note }: Layout): Layout => ({ name, family: FAMILY[family] ?? family, rows: [...rows], ...(thumb ? { thumb } : {}), ...(note ? { note } : {}) });
// The scored full-keymap candidates (analysis/candidates.ts), with their thumb letter, Shift pairs and adaptive keys.
function fromSpec(s: Spec, note: string): Layout {
  const rows = s.rows.map(r => { const t = r.split(" "); return `${t.slice(0, 6).join(" ")}  ${t.slice(6).join(" ")}`; });
  const ti = s.thumbs.findIndex(t => [...t].length === 1 && t !== "·" && t !== "␣");
  const shift = Object.fromEntries(Object.entries(s.shift ?? {}).map(([base, typed]) => [typed, base]));
  return { name: s.name, family: "Hands Down with umlauts", rows, note, shift, ...(ti >= 0 ? { thumb: s.thumbs[ti], thumbSide: ti < 2 ? "left" as const : "right" as const } : {}), ...(s.adaptive ? { adaptive: s.adaptive } : {}), ...(s.sym ? { sym: s.sym.map(r => r.split(" ").map(c => (c === "·" ? null : c))) } : {}) };
}
export const layouts: Layout[] = [
  fromSpec(MITHRIL, "Hands Down Mithril with umlauts on the base layer and z↔j. r is on the left thumb. Its own symbol layer, as flashed by generator/mithril.ts."),
  fromSpec(VIBRANIUM, "Hands Down Vibranium-vv with umlauts on the base layer and z↔x. r is on the left thumb; u after a is typed on the ö key."),
  // EnDeu-Y as it was flashed, with the apostrophe on the outer pinky that the scored grid leaves out.
  { ...pick(final), name: "EnDeu-Y", rows: final.rows.map((r, i) => (i === 2 ? r + "'" : r)) },
  pick(nativeUmlaut.find(l => l.name === "EnDeu native")!),
  ...candidates.filter(c => c.name !== "QWERTY" && c.name !== "EnDeu").map(c => pick(c)),
  { ...pick(candidates.find(l => l.name === "EnDeu")!), name: "EnDeu (umlauts on vowels)" },
  ...nativeUmlaut.filter(l => l.name !== "EnDeu native").map(l => pick(l)),
  { ...qwerty, family: "Baseline" },
];

// The Sym layer for every candidate except Mithril, which has its own: the one the analysis scores them with.
export const SHARED_SYM: SymTable = SYM_LAYER.map(r => r.split(" ").map(c => (c === "·" ? null : c)));

if (import.meta.main) {
  // texts-extra.json is written by tryout/fetch-texts.ts (Wikinews articles).
  const extra = `${dir}/texts-extra.json`;
  const texts = [...JSON.parse(readFileSync(`${dir}/texts.json`, "utf8")), ...(existsSync(extra) ? JSON.parse(readFileSync(extra, "utf8")) : [])];
  const keyduel = JSON.parse(readFileSync(`${dir}/keyduel.json`, "utf8"));
  // esbuild is only needed here, so tryout/check.ts (which imports this file) runs without pnpm install.
  const { build } = await import("esbuild");
  const bundle = await build({ entryPoints: [`${dir}/app.ts`], bundle: true, platform: "browser", format: "esm", charset: "utf8", write: false });
  const js = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const data = JSON.stringify({ layouts, sym: SHARED_SYM, texts, keyduel }).replace(/</g, "\\u003c");
  const html = readFileSync(`${dir}/template.html`, "utf8").replace("/*DATA*/", () => data).replace("/*APP*/", () => js);
  writeFileSync(`${dir}/index.html`, html);
  console.log(`tryout/index.html: ${(html.length / 1024).toFixed(0)} KB, ${layouts.length} layouts, ${texts.length} texts`);
}
