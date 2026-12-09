// The other Hands Down families, scored like Vibranium in variants.ts: Reiser's letters as published,
// umlauts, ß and any letters he leaves to combos placed on the free keys by search.
// Grids from moutis/HandsDown layouts/hd/*-config.h, except where marked (transcribed from his site).
// Run: node analysis/families.ts   (about 10 minutes)
import { build, vimCost, type Spec } from "./full.ts";
import { BLENDS, parts, blend, placeItems } from "./search.ts";

// [name, rows with "?" on free keys, thumb letter]. Left outer home stays Backspace.
const F: [string, [string, string, string], string][] = [
  ["Vibranium-vv", ["? x w m g j ? . ? ? b ?", "· s c n t k , a e i h ?", "? v f l d ? ? u o y p ?"], "r"],
  ["Titanium (layouts.ts)", ["? j g m p v ? . ? ? ? ?", "· s c n t k , a e i h ?", "? x f l d w ? u o y b ?"], "r"],
  ["Rhodium", ["? ? b h g ? ? . ? j x ?", "· c s n t k , a e i m ?", "? p f l d ? ? u o y w ?"], "r"],
  ["Promethium", ["? v w g m j ? . ? ? ? ?", "· s n t h k , a e i c ?", "? f p d l x ? u o y b ?"], "r"],
  ["Mithril", ["? w p g d z ? . ? ? j ?", "· c n s t k , i e a h ?", "? y b f m v ? u o ? l ?"], "r"],
  ["Gold", ["? j g m p v ? . ? ? ? ?", "· r s n d b , a e i h ?", "? x f l c w ? u o y k ?"], "t"],
  ["Chromium", ["? x b m g j ? . ? ? ? ?", "· r s n t k , a e i h ?", "? w p l d v ? u o y f ?"], "c"],
  ["Cesium", ["? x b g m j ? . ? ? ? ?", "· r n t h k , a e i s ?", "? w p d l v ? u o y f ?"], "c"],
  ["Silver (site)", ["? j f m p v ? . ? ? ? ?", "· r s h t b , a e c i ?", "? x g l d k ? u o w y ?"], "n"],
  ["Bronze (site)", ["? j g m p v ? . ? ? ? ?", "· r s n t b , a e c i ?", "? x f l d k ? u o w y ?"], "h"],
  ["Dash (site)", ["? j g m p v ? . ? ? ? ?", "· r s n t b , h a o i ?", "? x c l d w ? f u k y ?"], "e"],
  ["Platinum (site)", ["? j g h p v ? . ? ? ? ?", "· r s n t b , a e c i ?", "? x f m d k ? u o w y ?"], "l"],
];
console.log("".padEnd(24) + "DE-heavy balanced EN-heavy | score DE EN code | same-finger % DE EN code | vim | placed");
for (const [name, rows, t] of F) {
  const letters = new Set([...rows.join(" ").replace(/[?·,. ]/g, ""), t]);
  const must = ["ä", "ö", "ü", "ß", ..."abcdefghijklmnopqrstuvwxyz"].filter(c => !letters.has(c));
  const s: Spec = placeItems(name, rows, [t, "SYM", "NAV", "␣"], must, {}, 1500, [3, 11]);
  const L = build(s), p = parts(L);
  console.log(name.padEnd(24) + BLENDS.map(b => blend(p, b).toFixed(1).padStart(6)).join("") + " | " + p.map(m => m.score.toFixed(1).padStart(6)).join("") + " | " + p.map(m => m.sfb.toFixed(2).padStart(5)).join(" ") + ` | ${vimCost(L).cost.toFixed(2)} | ${s.rows.join(" / ")}`);
}
