// Mithril DE for the Moonlander and Voyager, with Oryx as the place where the layout lives.
//
// The intended layout is built here: QWERTY, its Windows bottom row and the system layer as they are in Oryx, plus
// Mithril DE from analysis/candidates.ts and the shared symbol, nav and window layers. The Voyager gets the same
// layout folded onto its 52 keys. cheatsheet/index.html shows every key as you enter it in Oryx, and marks the ones
// Oryx doesn't have yet.
//
// Per board, once Mithril is in that board's Oryx layout, the firmware is Oryx's source as it is, plus what
// Oryx can't express (FIRMWARE_ONLY below). Until then the firmware is generated from the intended layout.
// Usage: node generator/mithril.ts [--compile] [--board moonlander|voyager] [--rev reva|revb]
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { MITHRIL, MITHRIL_SYM } from "../analysis/candidates.ts";
import { klcSplit, keylayout, xkbSymbols } from "./os-layouts.ts";

const root = `${import.meta.dirname}/..`;
const KM = "mithril";
const T = "KC_TRANSPARENT";
const fail = (m: string): never => { throw new Error(`check failed: ${m}`); };
const warnings: string[] = [];
// Prints "user.qmk_home=<path> (config)".
const QMK = spawnSync("qmk", ["config", "user.qmk_home"], { encoding: "utf8" }).stdout?.trim().match(/=(.*?)(?: \(\w+\))?$/)?.[1]
  ?? fail("qmk_home is not set: qmk config user.qmk_home=<path to zsa/qmk_firmware>");

// ---------- Oryx sources ----------
const splitArgs = (s: string) => {
  const out: string[] = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};
const OPEN = "const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {";
const parseLayers = (c: string, macro: string) => {
  const m = new Map<string, string[]>();
  for (const x of c.matchAll(new RegExp(`\\[(\\w+)\\] = ${macro}\\(([\\s\\S]*?)\\n\\s*\\),?`, "g"))) m.set(x[1], splitArgs(x[2]));
  return m;
};
type Source = { dir: string; src: string; revision: string; layers: Map<string, string[]>; kStart: number; kEnd: number };
function readOryx(geometry: string, macro: string, keys: number): Source | null {
  const dir = `${root}/oryx/${geometry}`;
  if (!existsSync(`${dir}/keymap.c`)) return null;
  const src = readFileSync(`${dir}/keymap.c`, "utf8");
  const kStart = src.indexOf(OPEN), kEnd = src.indexOf("\n};", kStart);
  if (kStart < 0 || kEnd < 0) fail(`keymaps[] not found in oryx/${geometry}/keymap.c`);
  const layers = parseLayers(src.slice(kStart, kEnd), macro);
  for (const [n, k] of layers) if (k.length !== keys) fail(`oryx/${geometry} layer ${n} has ${k.length} keys, expected ${keys}`);
  return { dir, src, revision: readFileSync(`${dir}/REVISION`, "utf8").trim(), layers, kStart, kEnd };
}
const oryxMoon = readOryx("moonlander", "LAYOUT_moonlander", 72) ?? fail("oryx/moonlander missing: run node generator/fetch-oryx.ts");
const oryxVoy = readOryx("voyager", "LAYOUT_voyager", 52);

// ---------- Moonlander positions ----------
// Rows 0-2 have 7 keys per hand (the 7th is the inner column), rows 3-4 have 6, then 3 thumb keys per hand.
// Grid row r (0-2) is the Q, A and Z row; grid column c (0-11) skips the inner columns.
const ROW = [0, 14, 28, 42, 54];
const at = (moonRow: number, c: number) => ROW[moonRow] + (moonRow <= 2 && c >= 6 ? c + 2 : c);
const grid = (r: number, c: number) => at(r + 1, c);
// Thumbs in Oryx order: left near, left middle, left far, right far, right middle, right near.
const TH = { LN: 66, LM: 67, LF: 68, RF: 69, RM: 70, RN: 71 };

const KC: Record<string, string> = {
  ...Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map(c => [c, `KC_${c.toUpperCase()}`])),
  "ä": "UM_AE", "ö": "UM_OE", "ü": "UM_UE", "ß": "UM_SS",
  ",": "KC_COMM", ".": "KC_DOT", "#": "KC_HASH", "/": "KC_SLSH", "-": "KC_MINS", "'": "KC_QUOT", "\"": "KC_DQUO",
  "(": "KC_LPRN", ")": "KC_RPRN", "[": "KC_LBRC", "]": "KC_RBRC", "{": "KC_LCBR", "}": "KC_RCBR",
  ";": "KC_SCLN", ":": "KC_COLN", "_": "KC_UNDS", "?": "KC_QUES", "`": "KC_GRV", "$": "KC_DLR", ">": "KC_RABK",
  "<": "KC_LABK", "@": "KC_AT", "\\": "KC_BSLS", "*": "KC_ASTR", "%": "KC_PERC", "~": "KC_TILD", "+": "KC_PLUS",
  "&": "KC_AMPR", "|": "KC_PIPE", "^": "KC_CIRC", "!": "KC_EXLM", "=": "KC_EQL", "§": "US_SECT",
};
const kc = (ch: string) => KC[ch] ?? fail(`no keycode for ${JSON.stringify(ch)}`);
const cells = (row: string) => { const c = row.split(" "); if (c.length !== 12) fail(`row needs 12 cells: ${row}`); return c; };
// Home row mods Ctrl Alt Cmd Shift | Shift Cmd Alt Ctrl (pinky to index and back): the Mac's bottom-row order,
// with Cmd, the most used modifier on macOS, on the middle finger. A Windows variant would swap Ctrl and Cmd.
// Chordal Hold lets a mod fire only with a key of the other hand, and Flow Tap types them as letters mid-word.
// Right Alt stays free for the umlauts.
const HRM: Record<number, string> = { 1: "LCTL_T", 2: "LALT_T", 3: "LGUI_T", 4: "LSFT_T", 7: "RSFT_T", 8: "RGUI_T", 9: "LALT_T", 10: "RCTL_T" };
// Esc: press w and p together (top row, ring and middle finger). An Oryx combo; it matches keycodes, so on QWERTY
// it needs w and p, which are far apart there. Neither order of the pair occurs in the corpora (code: 0.02 %).
const ESC_COMBO = ["w", "p"];
const modTap = (c: number, k: string) => (/^KC_\w+$/.test(k) ? `${HRM[c]}(${k})` : fail(`home row mod on ${k} needs a basic keycode`));

// ---------- layer numbers ----------
// Moonlander, as in Oryx: 0 QWERTY, 1 Windows bottom row (TG(1)), 2 Mithril, 3 symbols, 4 nav and numbers,
// 5 window, 6 system. Symbols, nav and window sit above Mithril, so QWERTY and Mithril share them: a layer below
// Mithril would type Mithril letters wherever Mithril has a key. System comes last so the nav layer can open it
// one-shot (Oryx only offers one-shot keys for higher layers).
const MOON_NUMS: Record<string, number> = { MITHRIL: 2, MSYM: 3, NAVNUM: 4, WINDOW: 5, SYSTEM: 6 };
const LAYER_NAMES = ["MITHRIL", "MSYM", "NAVNUM", "WINDOW", "SYSTEM"];
const at4 = (r: number, c: number) => at(r, c); // r = 0 number row ... 3 bottom letter row
for (let i = 0; i <= MOON_NUMS.SYSTEM; i++) if (!oryxMoon.layers.has(String(i))) fail(`Oryx Moonlander layer ${i} missing`);
for (const n of oryxMoon.layers.keys()) if (+n > MOON_NUMS.SYSTEM) warnings.push(`Moonlander: Oryx has a layer ${n} the generator doesn't know; it is kept as it is`);
// Oryx writes layer numbers; the generator uses names.
const MOON_NAME: Record<string, string> = Object.fromEntries(Object.entries(MOON_NUMS).map(([n, v]) => [String(v), n]));
const named = (k: string) => k.replace(/^(MO|OSL|TG|TT|LT|TO)\((\d+)/, (m, fn, n) => (MOON_NAME[n] ? `${fn}(${MOON_NAME[n]}` : m));

// ---------- layers 0, 1 and system: as they are in Oryx ----------
// The generator only checks the keys it relies on.
const qwerty = oryxMoon.layers.get("0")!.map(named);
for (const k of ["TG(MITHRIL)", "MO(NAVNUM)", "MO(WINDOW)", "OSL(SYSTEM)"]) if (!qwerty.includes(k)) fail(`QWERTY in Oryx lacks ${k}`);
if (!qwerty.some(k => /^(MO|LT)\(MSYM\b/.test(k))) fail("QWERTY in Oryx has no key for the symbol layer");
const winBottom = oryxMoon.layers.get("1")!.map(named);
const system = oryxMoon.layers.get(String(MOON_NUMS.SYSTEM))!.map(named);
if (!system.includes("QK_BOOT")) fail(`Oryx layer ${MOON_NUMS.SYSTEM} (system) has no QK_BOOT`);

// ---------- layer 2: Mithril DE ----------
const mithril = Array(72).fill(T);
MITHRIL.rows.forEach((row, r) => cells(row).forEach((ch, c) => {
  if (ch === "·") return;
  mithril[grid(r, c)] = r === 1 && HRM[c] ? modTap(c, kc(ch)) : kc(ch);
}));
// Spec thumbs are [left near, left far, right far, right near] on a two-thumb-key board.
const THUMB: Record<string, string> = { SYM: "LT(MSYM, KC_TAB)", NAV: "LT(NAVNUM, KC_ENTER)", "␣": "KC_SPACE" };
const thumbKey = (t: string) => THUMB[t] ?? kc(t);
const [tLN, tLF, tRF, tRN] = MITHRIL.thumbs;
mithril[TH.LN] = thumbKey(tLN);  // r, where QWERTY has Space
mithril[TH.LM] = thumbKey(tLF);  // Sym, tap Tab (QWERTY's Tab key)
mithril[TH.LF] = "MO(NAVNUM)";   // same as QWERTY
mithril[TH.RF] = "MO(WINDOW)";   // same as QWERTY
mithril[TH.RM] = thumbKey(tRF);  // Nav, tap Enter (QWERTY's symbol key)
mithril[TH.RN] = thumbKey(tRN);  // Space, where QWERTY has Enter

// ---------- layer 3: symbols, shared ----------
// F1-F11 on the number row and F12 at the end of the row below, as on QWERTY's old symbol layer; the symbols are the
// re-sorted Mithril layer, with § on the right outer home key (Mithril's ß key).
const msym = Array(72).fill(T);
for (let c = 1; c <= 11; c++) msym[at4(0, c)] = `KC_F${c}`;
msym[grid(0, 11)] = "KC_F12";
MITHRIL_SYM.forEach((row, r) => cells(row).forEach((ch, c) => {
  if (ch === "·") return;
  const i = grid(r, c);
  if (msym[i] !== T) fail(`symbol ${ch} collides with ${msym[i]}`);
  msym[i] = kc(ch);
}));

// ---------- layer 4: nav and numbers, shared ----------
// Left hand: QWERTY's nav layer (3) where it had keys, with word and line jumps (macOS) beside the arrows.
// Right hand: its numpad, with , . and 0 in the inner column. Number row, left: media keys in the order of the
// Mac's F7-F12 (on a held layer, so volume repeats). Caps Word sits on the right outer home key; the system layer
// is one-shot from the inner right key. Edge keys: Delete, Backspace and Shift for selecting. Anything else is
// blocked, so no letter slips through while navigating. Cmd+Space is a home row Cmd plus the Space thumb.
const NAV_GRID: string[][] = [
  ["KC_MEDIA_PREV_TRACK", "KC_MEDIA_PLAY_PAUSE", "KC_MEDIA_NEXT_TRACK", "KC_AUDIO_MUTE", "KC_AUDIO_VOL_DOWN", "KC_AUDIO_VOL_UP", "OSL(SYSTEM)", T, "KC_SLASH", "KC_ASTR", "KC_MINUS", "KC_DLR"],
  ["KC_DELETE", "LGUI(KC_LEFT)", "KC_HOME", "KC_UP", "KC_PAGE_UP", "LGUI(KC_RIGHT)", "KC_COMMA", "KC_7", "KC_8", "KC_9", "KC_PLUS", "US_EURO"],
  ["KC_BSPC", "LALT(KC_LEFT)", "KC_LEFT", "KC_DOWN", "KC_RIGHT", "LALT(KC_RIGHT)", "KC_DOT", "KC_4", "KC_5", "KC_6", "KC_TAB", "CW_TOGG"],
  ["KC_LEFT_SHIFT", "LALT(KC_BSPC)", "KC_END", "LGUI(KC_UP)", "KC_PGDN", "LGUI(KC_DOWN)", "KC_0", "KC_1", "KC_2", "KC_3", "KC_ENTER", "KC_RIGHT_SHIFT"],
];
const navnum = Array(72).fill(T);
NAV_GRID.forEach((row, r) => row.forEach((k, c) => { navnum[at4(r, c)] = k; }));
navnum[ROW[4] + 8] = "KC_0"; // Moonlander bottom row under 2, where layer 3 has it

// ---------- layer 5: window management, shared ----------
// Every letter, digit and punctuation key sends Ctrl+Alt+Cmd plus the QWERTY key at that spot, on QWERTY and
// Mithril alike, so whatever window manager binds that modifier (AeroSpace, Raycast, ...) works
// without changing Oryx again. Shift (outer keys) adds the fourth modifier. Hold the window key (Moonlander right
// far thumb) or Sym and Nav together, then the key: two keys, as for any shortcut.
// ~/.aerospace.toml is only read to check that every key it binds is here.
const WM_NAME: Record<string, string> = { enter: "KC_ENTER", space: "KC_SPACE", tab: "KC_TAB", slash: "KC_SLASH", minus: "KC_MINUS", equal: "KC_EQUAL", semicolon: "KC_SCLN", comma: "KC_COMMA", period: "KC_DOT", backspace: "KC_BSPC", esc: "KC_ESCAPE" };
const wmKeycode = (name: string) => WM_NAME[name] ?? (/^[a-z0-9]$/.test(name) ? `KC_${name.toUpperCase()}` : null);
const wmBound = new Set<string>();
for (const [file, re] of [[`${homedir()}/.aerospace.toml`, /^\s*cmd-alt-ctrl-(?:shift-)?([a-z0-9]+)\s*=/gm]] as const) {
  if (!existsSync(file)) continue;
  for (const m of readFileSync(file, "utf8").matchAll(re)) { const k = wmKeycode(m[1]); if (k) wmBound.add(k); }
}
const WM_KEY = /^KC_([A-Z0-9]|MINUS|BSLS|SCLN|QUOTE|COMMA|DOT|SLASH)$/;
const window_ = qwerty.map((k, i) => {
  if (i >= TH.LN || i >= ROW[4]) return T;              // thumbs (below) and Moonlander bottom row (modifiers stay)
  if (k === "KC_LEFT_SHIFT" || k === "KC_RIGHT_SHIFT") return k;
  return WM_KEY.test(k) ? `LCAG(${k})` : T;
});
// Keys QWERTY has elsewhere: Tab where Delete is, = under - (where \ is), Space and Enter on their thumbs.
for (const [k, i] of [["KC_TAB", grid(0, 0)], ["KC_EQUAL", grid(0, 11)], ["KC_SPACE", TH.LN], ["KC_ENTER", TH.RN]] as const) window_[i] = `LCAG(${k})`;
const wmMissing = [...wmBound].filter(k => !window_.includes(`LCAG(${k})`));
if (wmMissing.length) fail(`window layer has no spot for ${wmMissing.join(", ")}`);

const MNAMES = LAYER_NAMES;
const mNums: Record<string, number> = MOON_NUMS;
const mLayers = new Map<string, string[]>([
  ["0", qwerty], ["1", winBottom], ["MITHRIL", mithril], ["MSYM", msym], ["NAVNUM", navnum], ["WINDOW", window_], ["SYSTEM", system],
]);

// ---------- Voyager ----------
// 52 keys: rows 0-3 without the inner columns, no bottom row, two thumb keys per hand (near and middle).
// Layers: 0 QWERTY, 1 Mithril, 2 symbols, 3 nav/numbers, 4 window, 5 system (the Moonlander's numbers minus its
// Windows bottom-row layer).
// What doesn't fit the Moonlander's way:
//  - Ctrl, Alt and Cmd (Moonlander bottom row): home row mods on QWERTY too, the same keys as on Mithril.
//  - Nav (left far thumb): the right middle thumb, as on Mithril; QWERTY's symbols stay on hold-Enter, and the
//    left middle thumb (Tab) also holds them, so Sym + Nav works with both thumbs as on Mithril.
//  - TG(1), the Windows bottom row: there is no bottom row.
//  - Window layer (right far thumb): hold Sym and Nav together (firmware), or one-shot from the nav number row.
//  - Caps Word and the system layer: the nav layer, as on the Moonlander. Spotlight and hyper: home row mods.
//  - System layer: QK_BOOT top right, lock screen next to it, TG(Mithril) top left; the Moonlander's system layer
//    has the first two on keys the Voyager lacks, and TG(Mithril) is on its inner column.
const VOY_NUMS: Record<string, number> = { MITHRIL: 1, MSYM: 2, NAVNUM: 3, WINDOW: 4, SYSTEM: 5 };
const vgRow = (k: string[], r: number) => (r <= 2 ? [...k.slice(ROW[r], ROW[r] + 6), ...k.slice(ROW[r] + 8, ROW[r] + 14)] : k.slice(ROW[3], ROW[3] + 12));
const toVoyager = (k: string[]) => [...vgRow(k, 0), ...vgRow(k, 1), ...vgRow(k, 2), ...vgRow(k, 3), k[TH.LN], k[TH.LM], k[TH.RM], k[TH.RN]];
const V = (moonRow: number, c: number) => moonRow * 12 + c;
const VT = { LN: 48, LM: 49, RM: 50, RN: 51 };
// Keys use layer names; a numbered one would point at a Moonlander-only layer.
const vRef = (k: string) => (/^(MO|OSL|TG|TT|LT|TO)\(\d+/.test(k) ? fail(`Voyager key ${k} points at a Moonlander-only layer`) : k);
const toV = (k: string[]) => toVoyager(k).map(vRef);
const vq = toV(qwerty);
for (const c of Object.keys(HRM).map(Number)) vq[V(2, c)] = modTap(c, vq[V(2, c)]);
if (vq[VT.LM] !== "KC_TAB" || vq[VT.RM] !== "MO(MSYM)") fail(`Voyager: expected Tab and MO(MSYM) on QWERTY's middle thumbs, found ${vq[VT.LM]}, ${vq[VT.RM]}`);
vq[VT.LM] = "LT(MSYM, KC_TAB)";
vq[VT.RM] = "MO(NAVNUM)";
const vsys = Array(52).fill(T);
vsys[V(0, 11)] = "QK_BOOT";
vsys[V(0, 10)] = "LGUI(KC_L)";
vsys[V(0, 0)] = "TG(MITHRIL)"; // the Moonlander has it on the inner column
const vwin = toV(window_);
vwin[VT.LN] = window_[TH.LN]; vwin[VT.RN] = window_[TH.RN];
const vLayers = new Map<string, string[]>([
  ["0", vq], ["MITHRIL", toV(mithril)], ["MSYM", toV(msym)],
  ["NAVNUM", toV(navnum)], ["WINDOW", vwin], ["SYSTEM", vsys],
]);
const vNums: Record<string, number> = VOY_NUMS;
// Every function reachable on the Moonlander must have a place on the Voyager, apart from these.
{
  const SAME: Record<string, string> = { "MO(MSYM)": "LT(MSYM, KC_TAB)" };
  // TG(1) only swaps Moonlander bottom-row keys; Ctrl/Alt/Cmd are home row mods, so Cmd+Space and Ctrl+Alt+Cmd are
  // too; MO(WINDOW) and OSL(WINDOW) are the Sym+Nav chord.
  const DROPPED = new Set(["TG(1)", "KC_LEFT_CTRL", "KC_LEFT_ALT", "KC_LEFT_GUI", "MO(WINDOW)", "OSL(WINDOW)", "LGUI(KC_SPACE)", "LALT(LCTL(KC_LEFT_GUI))"]);
  const reach = (ls: Map<string, string[]>, skip: string[]) => new Set([...ls].filter(([n]) => !skip.includes(n)).flatMap(([, k]) => k));
  const vHas = reach(vLayers, []);
  const lost = [...reach(mLayers, ["1"])]
    .filter(k => k !== T && !vHas.has(k) && !vHas.has(SAME[k] ?? "") && !DROPPED.has(k) && ![...vHas].some(x => x.endsWith(`(${k})`)));
  if (lost.length) fail(`Voyager lacks ${lost.join(", ")}`);
  if (!vHas.has("KC_ESCAPE")) fail("Voyager lacks Esc");
}

// ---------- keycode values ----------
// Oryx writes keycodes its own way (MT(MOD_LGUI, KC_C) for LGUI_T(KC_C), KC_COMMA for KC_COMM, Alt+A for the
// umlauts). The host C compiler evaluates both forms with QMK's own headers, so comparing them is exact.
const UMLAUT: Record<string, string> = { A: "UM_AE", O: "UM_OE", U: "UM_UE", S: "UM_SS" };
const norm = (k: string) => k.replace(/\s+/g, "").replace(/^(LALT|RALT|ALGR|LOPT|ROPT|A)\(KC_([AOUS])\)$/, (_, _m, l) => UMLAUT[l]);
function keycodeValues(exprs: string[], nums: Record<string, number>, i18n: string | null) {
  const uniq = [...new Set(exprs.map(norm))];
  const opaque = new Set<string>();
  const dir = mkdtempSync(`${tmpdir()}/kc-`);
  try {
    for (let pass = 0; pass < 6; pass++) {
      const list = uniq.filter(e => !opaque.has(e));
      const head = `#include <stdio.h>
#include <stdint.h>
#include <stdbool.h>
#include "modifiers.h"
#include "keycodes.h"
#include "quantum_keycodes.h"
#include "keymap_us.h"
${i18n ? `#include "${i18n}"` : ""}
${Object.entries(nums).map(([n, v]) => `#define ${n} ${v}`).join("\n")}
#define UM_AE RALT(KC_A)
#define UM_OE RALT(KC_O)
#define UM_UE RALT(KC_U)
#define UM_SS RALT(KC_S)
int main(void) {
`;
      const first = head.split("\n").length; // line number of the first printf
      writeFileSync(`${dir}/k.c`, head + list.map(e => `  printf("%u\\n", (unsigned)(${e}));`).join("\n") + "\n}\n");
      const q = `${QMK}/quantum`;
      const r = spawnSync("cc", ["-w", `-I${q}`, `-I${q}/keymap_extras`, `-I${q}/sequencer`, `-I${QMK}/platforms`, "-o", `${dir}/k`, `${dir}/k.c`], { encoding: "utf8" });
      if (r.status === 0) {
        const out = spawnSync(`${dir}/k`, { encoding: "utf8" }).stdout.trim().split("\n").map(Number);
        const m = new Map<string, number | null>(uniq.map(e => [e, null]));
        list.forEach((e, i) => m.set(e, out[i]));
        return (e: string) => m.get(norm(e)) ?? null;
      }
      // Custom keycodes (tap dances, Oryx macros) aren't in QMK's headers; those compare as text.
      const bad = [...r.stderr.matchAll(/k\.c:(\d+):\d+: error/g)].map(x => list[+x[1] - first]).filter(Boolean);
      if (!bad.length) fail(`keycode evaluation failed:\n${r.stderr.slice(0, 600)}`);
      bad.forEach(e => opaque.add(e));
    }
    return fail("keycode evaluation: too many unknown keycodes");
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// ---------- boards ----------
type Board = {
  name: "moonlander" | "voyager"; title: string; macro: string; rows: number[];
  intended: Map<string, string[]>; nums: Record<string, number>; oryx: Source | null; geometry: "moonlander" | "voyager";
  pos: (r: number, c: number) => number; thumbs: number[]; chordal: string; leds: number | null; kb: (rev: string) => string;
};
// Thumb keys count for both hands ('*'), as Oryx's "Exclude thumb keys from Chordal Hold" does; on the Moonlander
// that includes the red keys at the inner end of the bottom row (the last row given with red = true).
const chordal = (macro: string, rows: number[], thumbs: number, red = false) => `const char chordal_hold_layout[MATRIX_ROWS][MATRIX_COLS] PROGMEM = ${macro}(
${rows.map((n, r) => "  " + [...Array(n).fill("'L'"), ...Array(n).fill("'R'")].map((h, i) => (red && r === rows.length - 1 && (i === n - 1 || i === n) ? "'*'" : h)).join(", ")).join(",\n")},
  ${Array(thumbs).fill("'*'").join(", ")}
);`;
const BOARDS: Board[] = [
  { name: "moonlander", title: "Moonlander", macro: "LAYOUT_moonlander", rows: [14, 14, 14, 12, 12, 6], intended: mLayers, nums: mNums,
    oryx: oryxMoon, geometry: "moonlander", pos: grid, thumbs: Object.values(TH), chordal: chordal("LAYOUT_moonlander", [7, 7, 7, 6, 6], 6, true), leds: null, kb: rev => `zsa/moonlander/${rev}` },
  { name: "voyager", title: "Voyager", macro: "LAYOUT_voyager", rows: [12, 12, 12, 12, 4], intended: vLayers, nums: vNums,
    oryx: oryxVoy, geometry: "voyager", pos: (r, c) => V(r + 1, c), thumbs: Object.values(VT), chordal: chordal("LAYOUT_voyager", [6, 6, 6, 6], 4), leds: 52, kb: () => "zsa/voyager" },
];
const numOf = (b: Board, n: string) => String(b.nums[n] ?? n);

// ---------- C source ----------
// Oryx can't do these, so the firmware adds them to the Oryx source.
const FIRMWARE_ONLY = [
  "Shift+, types ; and Shift+. types : on Mithril (key overrides). Oryx shows the plain , and .",
  "Chordal Hold's thumb exclusion, until Oryx's \"Exclude thumb keys from Chordal Hold\" is on (then Oryx's is used)",
  "Permissive Hold for the home row mods and Mithril's layer thumbs only, unless you turn Permissive Hold on in Oryx",
  "Caps Word capitalises ä ö ü (ß stays ß, since Shift+Right Alt+S is §)",
  "Holding Sym and Nav together opens the window layer (the Voyager's way in; the Moonlander also has its right far thumb)",
];
const logic = (b: Board, opts: { chordal: boolean; permissive: boolean; capsWord: boolean; oryxLayerHook: boolean }) => `

// ---------- Mithril DE, added by generator/mithril.ts (what Oryx can't express) ----------
// Shift+, = ; and Shift+. = : on Mithril only, so QWERTY keeps < and >.
const key_override_t mithril_semicolon = ko_make_with_layers(MOD_MASK_SHIFT, KC_COMM, KC_SCLN, 1 << MITHRIL);
const key_override_t mithril_colon = ko_make_with_layers(MOD_MASK_SHIFT, KC_DOT, KC_COLN, 1 << MITHRIL);
const key_override_t *key_overrides[] = { &mithril_semicolon, &mithril_colon };

// Hold Sym and Nav together for the window layer, on QWERTY and Mithril (the Voyager has no spare thumb for it).
static bool window_chord = false;
layer_state_t layer_state_set_user(layer_state_t state) {
  bool both = layer_state_cmp(state, NAVNUM) && layer_state_cmp(state, MSYM);
  if (both) { state |= (layer_state_t)1 << WINDOW; window_chord = true; }
  else if (window_chord) { state &= ~((layer_state_t)1 << WINDOW); window_chord = false; }
  return ${opts.oryxLayerHook ? "layer_state_set_oryx(state)" : "state"};
}
${opts.chordal ? `
// Chordal Hold: a home row mod only fires together with a key of the other hand. Thumbs count for both
// hands, so the layer thumbs work with either hand.
${b.chordal}
` : ""}${opts.permissive ? `
// Permissive Hold for the home row mods and the layer thumbs of both bases (all lead to layers above Mithril).
bool get_permissive_hold(uint16_t keycode, keyrecord_t *record) {
  return IS_QK_MOD_TAP(keycode) || (IS_QK_LAYER_TAP(keycode) && QK_LAYER_TAP_GET_LAYER(keycode) > MITHRIL);
}
` : ""}${opts.capsWord ? `
// Caps Word capitalises ä ö ü too (Alt+a/o/u with either Alt). ß stays ß and keeps the word going: Shift+Alt+s is §.
bool caps_word_press_user(uint16_t keycode) {
  switch (keycode) {
    case KC_A ... KC_Z:
    case KC_MINS:
    case LALT(KC_A): case RALT(KC_A):
    case LALT(KC_O): case RALT(KC_O):
    case LALT(KC_U): case RALT(KC_U):
      add_weak_mods(MOD_BIT(KC_LSFT));
      return true;
    case LALT(KC_S): case RALT(KC_S):
    case KC_1 ... KC_0:
    case KC_BSPC:
    case KC_DEL:
    case KC_UNDS:
      return true;
    default:
      return false;
  }
}
` : ""}`;
const fmtLayer = (macro: string, n: string, keys: string[], rows: number[]) => {
  const lines: string[][] = []; let i = 0;
  for (const len of rows) { lines.push(keys.slice(i, i + len)); i += len; }
  return `  [${n}] = ${macro}(\n${lines.map(r => "    " + r.map(k => (k + ",").padEnd(16)).join("")).join("\n").replace(/,\s*$/, "")}\n  ),`;
};
// Oryx's layer colours are one colour per layer, so they fit any LED count.
const ledmapFor = (c: string, count: number | null) => count === null ? c : c.replace(/(const uint8_t PROGMEM ledmap\[\]\[RGB_MATRIX_LED_COUNT\]\[3\] = \{)([\s\S]*?)(\n\};)/, (_, a, body: string, z) => a + body.replace(/\[(\d+)\] = \{([^\n]*)\}/g, (_m, n, cols: string) => {
  const hsv = [...new Set(cols.match(/\{\d+,\d+,\d+\}/g))];
  if (hsv.length !== 1) fail(`ledmap layer ${n} has more than one colour; map it per LED for this board`);
  return `[${n}] = { ${Array(count).fill(hsv[0]).join(", ")} }`;
}) + z);

// Oryx's Chordal Hold table and combos, found in its source.
const ownChordal = /(?:__attribute__\(\(weak\)\)\s*)?const char chordal_hold_layout\[MATRIX_ROWS\]\[MATRIX_COLS\] PROGMEM = \w+\([\s\S]*?\);/;
const oryxCombos = /const uint16_t PROGMEM \w+\[\] = \{[^}]*COMBO_END\s*\};\s*|combo_t key_combos\[[^\]]*\] = \{[\s\S]*?\n\};\s*/g;
type Build = { mode: "oryx" | "generated"; keymap: string; config: string; rules: string; dir: string; todo: Map<string, boolean[]>; comboTodo: boolean };
const ESC_KEYS = ESC_COMBO.map(kc);
const comboC = `

// Esc: ${ESC_COMBO.join(" and ")} together. Added by generator/mithril.ts until the combo is in Oryx.
const uint16_t PROGMEM mithril_esc_combo[] = { ${ESC_KEYS.join(", ")}, COMBO_END };
combo_t key_combos[] = { COMBO(mithril_esc_combo, KC_ESCAPE) };
`;
const comboRules = (r: string) => (/COMBO_ENABLE\s*=\s*yes/.test(r) ? r : r.trimEnd() + "\n\n# Mithril DE, added by generator/mithril.ts: the Esc combo.\nCOMBO_ENABLE = yes\n");
function build(b: Board): Build {
  // Compare every intended key with the board's Oryx layout.
  const o = b.oryx;
  const exprs = [...b.intended.values()].flat().concat(o ? [...o.layers.values()].flat() : []);
  const value = keycodeValues(exprs, b.nums, o && existsSync(`${o.dir}/i18n.h`) ? `${o.dir}/i18n.h` : `${oryxMoon.dir}/i18n.h`);
  const same = (a: string, z: string | undefined) => z !== undefined && (value(a) !== null && value(z) !== null ? value(a) === value(z) : norm(a) === norm(z));
  // A layer Oryx doesn't have yet starts out transparent when you add it.
  const oryxKey = (n: string, i: number) => o?.layers.get(numOf(b, n))?.[i] ?? T;
  const todo = new Map([...b.intended].map(([n, keys]) => [n, keys.map((k, i) => !same(k, oryxKey(n, i)))]));
  // Mithril counts as entered in Oryx once its letters are there (some keys may differ on purpose).
  const mi = numOf(b, "MITHRIL");
  const letterPos = MITHRIL.rows.flatMap((row, r) => cells(row).map((ch, c) => (ch === "·" ? -1 : b.pos(r, c)))).filter(i => i >= 0).concat([b.thumbs[0]]);
  const entered = !!o?.layers.get(mi) && letterPos.filter(i => !todo.get("MITHRIL")![i]).length >= letterPos.length - 3;
  const rulesBase = readFileSync(`${(entered ? o! : oryxMoon).dir}/rules.mk`, "utf8").trimEnd();
  const rules = rulesBase + (/KEY_OVERRIDE_ENABLE\s*=\s*yes/.test(rulesBase) ? "\n" : `\n\n# Mithril DE, added by generator/mithril.ts: Shift+, and Shift+. on Mithril.\nKEY_OVERRIDE_ENABLE = yes\n`);
  const tail = (cfg: string) => `

// ---------- Mithril DE, added by generator/mithril.ts ----------
// Chordal Hold with the thumbs exempt (keymap.c) and Permissive Hold for the home row mods. Tapping term,
// Flow Tap and per-key timings come from Oryx.
#ifndef CHORDAL_HOLD
#define CHORDAL_HOLD
#endif
${/#define PERMISSIVE_HOLD\b/.test(cfg) ? "" : "#define PERMISSIVE_HOLD_PER_KEY\n"}`;
  const header = (src: string) => `// GENERATED by generator/mithril.ts for the ${b.title} from ${src}. Edit Oryx or the generator, not this file.\n`;

  if (entered) {
    // Oryx has Mithril: its source is the layout; only what Oryx can't express is added.
    const s = o!.src, cfg = readFileSync(`${o!.dir}/config.h`, "utf8").trimEnd();
    const defs = `\n// ---------- Mithril DE, added by generator/mithril.ts: layer numbers as in the cheat sheet ----------\n${Object.entries(b.nums).map(([n, v]) => `#define ${n} ${v}`).join("\n")}\n`;
    const has = (id: string) => new RegExp(`\\b${id}\\b`).test(s);
    for (const id of ["key_overrides", "caps_word_press_user", "get_permissive_hold"]) if (has(id)) warnings.push(`${b.title}: the Oryx source already defines ${id}; the generator's version is left out`);
    let src = s.slice(0, o!.kStart).trimEnd() + "\n" + defs + "\n" + s.slice(o!.kStart);
    // Chordal Hold's hand table: Oryx's own if it marks the thumbs for both hands ("Exclude thumb keys from Chordal
    // Hold"), otherwise the generator's.
    const hands = (c: string) => [...c.matchAll(/'(.)'/g)].map(x => x[1]).join("");
    const oryxTable = src.match(ownChordal)?.[0];
    let chordalFromOryx = false;
    if (oryxTable && hands(oryxTable) === hands(b.chordal)) chordalFromOryx = true;
    else if (oryxTable) { src = src.replace(ownChordal, b.chordal); warnings.push(`${b.title}: Oryx's Chordal Hold hand table differs from the generator's (thumbs not excluded?); the generator's is used`); }
    else if (has("get_chordal_hold")) { chordalFromOryx = true; warnings.push(`${b.title}: Oryx handles Chordal Hold with get_chordal_hold; check that the thumb keys are excluded`); }
    const replaced = !!oryxTable || chordalFromOryx;
    // Oryx's own layer_state_set_user (if any) keeps running, called from the chord's.
    const hook = has("layer_state_set_user");
    if (hook) src = src.replace(/\blayer_state_set_user\b/, "layer_state_set_oryx");
    // The Esc combo: Oryx's own if it has one, else the generator's (unless Oryx has other combos).
    const arrays = new Map([...src.matchAll(/(\w+)\[\]\s*=\s*\{([^}]*?),?\s*COMBO_END\s*\}/g)].map(m => [m[1], m[2].split(",").map(x => x.trim()).filter(Boolean)]));
    const hasEsc = [...src.matchAll(/COMBO\(\s*(\w+)\s*,\s*(\w+)\s*\)/g)].some(m => value(m[2]) === value("KC_ESCAPE")
      && arrays.get(m[1])?.length === ESC_KEYS.length && ESC_KEYS.every(k => arrays.get(m[1])!.some(x => value(x) === value(k))));
    const addCombo = !hasEsc && !has("key_combos");
    if (!hasEsc) warnings.push(`${b.title}: Oryx has no ${ESC_COMBO.join(" + ")} = Esc combo${addCombo ? "; the firmware adds it for now" : " and defines other combos, so Esc has no combo"}`);
    src = src.trimEnd() + (addCombo ? comboC : "") + logic(b, { chordal: !replaced, permissive: !/#define PERMISSIVE_HOLD\b/.test(cfg) && !has("get_permissive_hold"), capsWord: !has("caps_word_press_user"), oryxLayerHook: hook }) + "\n";
    const ml = o!.layers.get(mi)!;
    if (!ml.some(k => value(k) === value("KC_COMM")) || !ml.some(k => value(k) === value("KC_DOT"))) warnings.push(`${b.title}: Mithril in Oryx has no , or . key, so the Shift overrides do nothing`);
    return { mode: "oryx", keymap: header(`the Oryx layout in oryx/${b.geometry} (${o!.revision})`) + src, config: cfg + tail(cfg) + "\n", rules: addCombo ? comboRules(rules) : rules, dir: o!.dir, todo, comboTodo: !hasEsc };
  }

  // Not in Oryx yet: generate the whole keymap from the intended layers, on Oryx's Moonlander boilerplate.
  const s = oryxMoon.src;
  const enumDefs = `
// ---------- Mithril DE, generated by generator/mithril.ts ----------
enum mithril_layers { ${Object.entries(b.nums).map(([n, v]) => `${n} = ${v}`).join(", ")} };
// € and § by their US-International names (US_EURO, US_SECT), as Oryx's i18n.h defines them.
#include "i18n.h"
// Umlauts send Option + letter; the macOS input source lplatzer-layout turns that into ä ö ü ß (Shift: Ä Ö Ü; Shift+ß is §).
#define UM_AE RALT(KC_A)
#define UM_OE RALT(KC_O)
#define UM_UE RALT(KC_U)
#define UM_SS RALT(KC_S)
`;
  const body = [...b.intended].map(([n, k]) => fmtLayer(b.macro, n, k, b.rows)).join("\n");
  const keymap = header(`the Oryx Moonlander layout in oryx/moonlander (${oryxMoon.revision}) and analysis/candidates.ts`)
    + s.slice(0, oryxMoon.kStart).trimEnd() + "\n" + enumDefs + "\n" + OPEN + "\n" + body
    // The Moonlander's own Chordal Hold table and combos stay out: this board gets its own.
    + ledmapFor(s.slice(oryxMoon.kEnd), b.leds).replace(ownChordal, "").replace(oryxCombos, "").trimEnd() + comboC + logic(b, { chordal: true, permissive: true, capsWord: true, oryxLayerHook: false }) + "\n";
  const cfg0 = readFileSync(`${oryxMoon.dir}/config.h`, "utf8").trimEnd();
  // Keymapp and typ.ing draw the Oryx revision named by SERIAL_NUMBER. Until Mithril is in that board's Oryx
  // layout the drawing would be wrong (or another board's), so it is left out.
  const cfg = cfg0.replace(/^#define SERIAL_NUMBER .*$/m, "// SERIAL_NUMBER left out until Mithril is in this board's Oryx layout: Keymapp would draw the wrong layout.")
    .replace(/^#define COMBO_COUNT .*\n?/m, "");
  return { mode: "generated", keymap, config: cfg + tail(cfg) + "\n", rules: comboRules(rules), dir: oryxMoon.dir, todo, comboTodo: true };
}
const builds = new Map(BOARDS.map(b => [b.name, build(b)]));

// ---------- checks ----------
const back = new Map(Object.entries(KC).map(([ch, k]) => [k, ch]));
const base = (k: string) => back.get(k.replace(/^\w+_T\((\w+)\)$/, "$1"));
for (const b of BOARDS) {
  const m = b.intended.get("MITHRIL")!, s = b.intended.get("MSYM")!;
  MITHRIL.rows.forEach((row, r) => cells(row).forEach((ch, c) => { if (ch !== "·" && base(m[b.pos(r, c)]) !== ch) fail(`${b.name}: Mithril ${ch} at row ${r} col ${c}`); }));
  MITHRIL_SYM.forEach((row, r) => cells(row).forEach((ch, c) => { if (ch !== "·" && back.get(s[b.pos(r, c)]) !== ch) fail(`${b.name}: symbol ${ch} at row ${r} col ${c}`); }));
  for (const n of ["MSYM", "NAVNUM", "SYSTEM"]) for (const i of b.thumbs) if (b.intended.has(n)) if (b.intended.get(n)![i] !== T) fail(`${b.name}: ${n} thumb ${i} must be transparent`);
  if (![...b.intended.values()].some(k => k.some(x => /^TG\((MITHRIL|8)\)$/.test(x)))) fail(`${b.name}: no way to toggle Mithril`);
  if (!ESC_KEYS.every(k => m.includes(k))) fail(`${b.name}: the Esc combo keys ${ESC_KEYS.join(", ")} must be plain keys on Mithril`);
  const out = builds.get(b.name)!;
  if (out.mode === "generated") {
    const again = parseLayers(out.keymap, b.macro);
    for (const [n, k] of b.intended) if (again.get(n)?.join() !== k.join()) fail(`${b.name}: layer ${n} not written as built`);
  }
}
// No letter may slip through the nav/numbers or window layer while either base is active.
for (const [n, k] of [["NAVNUM", navnum]] as const) k.forEach((x, i) => {
  if (x === T && i < ROW[4] && ![6, 7, 20, 21, 34, 35].includes(i) && (mithril[i] !== T || /^KC_[A-Z]$/.test(qwerty[i]))) fail(`${n} key ${i} lets a letter through`);
});
for (const i of [6, 7, 21]) if (mithril[i] !== T || msym[i] !== T) fail(`Moonlander: inner column key ${i} must stay transparent so TG(8) works`);
const typed = [...MITHRIL.rows.join(" ").replace(/[·\s]/g, ""), "r"];
for (const ch of "abcdefghijklmnopqrstuvwxyzäöüß") if (typed.filter(x => x === ch).length !== 1) fail(`letter ${ch} must be on layer 8 exactly once`);
for (const ch of "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~") if (!MITHRIL_SYM.join(" ").includes(ch) && !typed.includes(ch) && !Object.values(MITHRIL.shift ?? {}).includes(ch)) fail(`symbol ${ch} unreachable`);

// ---------- write ----------
for (const b of BOARDS) {
  const out = builds.get(b.name)!, dir = `${root}/firmware/${b.name}-mithril`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/keymap.c`, out.keymap);
  writeFileSync(`${dir}/config.h`, out.config);
  writeFileSync(`${dir}/rules.mk`, out.rules);
  for (const f of ["keymap.json", "i18n.h"]) if (existsSync(`${out.dir}/${f}`)) copyFileSync(`${out.dir}/${f}`, `${dir}/${f}`);
  const todo = [...out.todo.values()].flat().filter(Boolean).length;
  console.log(out.mode === "oryx"
    ? `firmware/${b.name}-mithril: Oryx layout as is, plus the firmware-only parts${todo ? ` (${todo} keys differ from the cheat sheet)` : ""}`
    : `firmware/${b.name}-mithril: generated; Mithril isn't in ${b.oryx ? "this board's Oryx layout" : "an Oryx layout for this board"} yet (${todo} keys to enter, see cheatsheet/index.html)`);
}
writeFileSync(`${root}/os/windows/lplatzer-us-umlaut.klc`, klcSplit());
writeFileSync(`${root}/os/macos/lplatzer-layout.keylayout`, keylayout());
mkdirSync(`${root}/os/linux`, { recursive: true });
writeFileSync(`${root}/os/linux/lplatzer-us-umlaut`, xkbSymbols());
console.log("os/windows/lplatzer-us-umlaut.klc, os/macos/lplatzer-layout.keylayout and os/linux/lplatzer-us-umlaut written");
for (const w of warnings) console.log(`warning: ${w}`);

// ---------- cheat sheet ----------
// [symbol, short name for the key, full Oryx name]
const MODS: Record<string, [string, string, string]> = {
  LGUI: ["⌘", "L Cmd", "Left Cmd"], RGUI: ["⌘", "R Cmd", "Right Cmd"], LALT: ["⌥", "L Alt", "Left Alt"], RALT: ["⌥", "R Alt", "Right Alt"],
  LCTL: ["⌃", "L Ctrl", "Left Ctrl"], RCTL: ["⌃", "R Ctrl", "Right Ctrl"], LSFT: ["⇧", "L Shift", "Left Shift"], RSFT: ["⇧", "R Shift", "Right Shift"],
};
// [label on the key, name in Oryx]
const NAMED: Record<string, [string, string]> = {
  KC_ESCAPE: ["Esc", "Escape"], KC_DELETE: ["Del", "Delete"], KC_BSPC: ["⌫", "Backspace"], KC_TAB: ["Tab", "Tab"], KC_ENTER: ["⏎", "Enter"],
  KC_SPACE: ["␣", "Space"], KC_LEFT_SHIFT: ["⇧", "Left Shift"], KC_RIGHT_SHIFT: ["⇧", "Right Shift"], KC_LEFT_CTRL: ["⌃", "Left Ctrl"],
  KC_LEFT_ALT: ["⌥", "Left Alt"], KC_LEFT_GUI: ["⌘", "Left Cmd"], KC_RIGHT_CTRL: ["⌃", "Right Ctrl"],
  KC_HOME: ["Home", "Home"], KC_END: ["End", "End"], KC_PAGE_UP: ["PgUp", "Page Up"], KC_PGUP: ["PgUp", "Page Up"],
  KC_PGDN: ["PgDn", "Page Down"], KC_PAGE_DOWN: ["PgDn", "Page Down"], KC_UP: ["↑", "Up"], KC_DOWN: ["↓", "Down"], KC_LEFT: ["←", "Left"],
  KC_RIGHT: ["→", "Right"], CW_TOGG: ["Caps", "Caps Word"], QK_BOOT: ["Boot", "Reset / bootloader"], US_EURO: ["€", "€ (Euro, sends Right Alt+5)"], 
  KC_SLASH: ["/", "/"], KC_MINUS: ["-", "-"], KC_COMMA: [",", ","], KC_QUOTE: ["'", "'"], KC_EQUAL: ["=", "="], KC_GRAVE: ["`", "`"], US_SECT: ["§", "S + Shift + R Alt"],
  KC_SCLN: [";", ";"], KC_BSLS: ["\\", "\\"], KC_DOT: [".", "."],
  KC_MEDIA_PREV_TRACK: ["⏮", "Previous track"], KC_MEDIA_PLAY_PAUSE: ["⏯", "Play/Pause"], KC_MEDIA_NEXT_TRACK: ["⏭", "Next track"],
  KC_AUDIO_MUTE: ["🔇", "Mute"], KC_AUDIO_VOL_DOWN: ["🔉", "Volume down"], KC_AUDIO_VOL_UP: ["🔊", "Volume up"],
};
const LAYER_TITLE: Record<string, Record<string, string>> = {
  moonlander: { "0": "QWERTY", "1": "Windows bottom row" },
  voyager: { "0": "QWERTY" },
};
const MTITLE: Record<string, string> = { MITHRIL: "Mithril DE", MSYM: "Symbols (QWERTY and Mithril)", NAVNUM: "Nav and numbers (QWERTY and Mithril)", WINDOW: "Window management (QWERTY and Mithril)", SYSTEM: "System" };
const titleOf = (b: Board, n: string) => MTITLE[n]
  ?? LAYER_TITLE[b.name][numOf(b, n)] ?? `Layer ${n}`;
const nameOfNum = (b: Board, l: string) => Object.entries(b.nums).find(([, v]) => String(v) === l)?.[0] ?? l;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// main: big label, hold: corner mark, hint: small line on the key, oryx: the full Oryx setting (tooltip).
type Label = { main: string; hold?: string; hint: string; oryx: string; kind: string };
function label(b: Board, k: string): Label {
  const n = norm(k);
  if (n === T) return { main: "", hint: "", oryx: "Transparent", kind: "trans" };
  if (n === "KC_NO") return { main: "✕", hint: "None", oryx: "None (blocks the key)", kind: "none" };
  const um = Object.entries(UMLAUT).find(([, v]) => v === n);
  if (um) return { main: back.get(n)!, hint: `${um[0]} + R Alt`, oryx: `${um[0]} with Right Alt (AltGr on Windows; on macOS either Alt works)`, kind: "letter" };
  if (/^KC_[A-Z]$/.test(n)) return { main: n.slice(3).toLowerCase(), hint: "", oryx: n.slice(3), kind: "letter" };
  if (NAMED[n]) return { main: NAMED[n][0], hint: NAMED[n][0] === NAMED[n][1] ? "" : NAMED[n][1], oryx: NAMED[n][1], kind: "key" };
  if (back.has(n)) return { main: back.get(n)!, hint: "", oryx: back.get(n)!, kind: "key" };
  let m = n.match(/^KC_(F\d+|\d)$/);
  if (m) return { main: m[1], hint: "", oryx: m[1], kind: "key" };
  m = n.match(/^(L|R)(GUI|ALT|CTL|SFT)_T\((\w+)\)$/) ?? n.match(/^MT\(MOD_(L|R)(GUI|ALT|CTL|SFT),(\w+)\)$/);
  if (m) { const t = label(b, m[3]), [sym, short, long] = MODS[m[1] + m[2]]; return { main: t.main, hold: sym, hint: `hold ${short}`, oryx: `Tap ${t.oryx} · Hold ${long}`, kind: "hrm" }; }
  m = n.match(/^LT\((\w+),(\w+)\)$/);
  if (m) { const l = numOf(b, m[1]), t = label(b, m[2]); return { main: t.main, hold: `L${l}`, hint: `hold layer ${l}`, oryx: `Tap ${t.oryx} · Hold layer ${l} (${titleOf(b, nameOfNum(b, l))})`, kind: "layer" }; }
  m = n.match(/^(MO|TG|OSL)\((\w+)\)$/);
  if (m) {
    const l = numOf(b, m[2]), how = ({ MO: "Momentary", TG: "Toggle", OSL: "One-shot" } as Record<string, string>)[m[1]];
    return { main: `L${l}`, hint: how.toLowerCase(), oryx: `${how} layer ${l} (${titleOf(b, nameOfNum(b, l))})`, kind: "layer" };
  }
  m = n.match(/^LCAG\((\w+)\)$/);
  if (m) { const t = label(b, m[1]); return { main: t.main, hold: "⌃⌥⌘", hint: "+ Ctrl Alt Cmd", oryx: `${t.oryx} with Ctrl, Alt and Cmd`, kind: "wm" }; }
  m = n.match(/^HYPR\((\w+)\)$/);
  if (m) { const t = label(b, m[1]); return { main: `✦${t.main}`, hint: `${t.oryx} + Hyper`, oryx: `${t.oryx} with Hyper (Ctrl+Alt+Shift+Cmd)`, kind: "key" }; }
  // Modifier combos, possibly nested: LALT(LCTL(KC_LEFT_GUI)) is Left Cmd with Ctrl and Alt.
  const mods: string[] = []; let inner = n;
  while ((m = inner.match(/^(LGUI|LALT|LCTL|LSFT|RALT)\((.+)\)$/))) { mods.push(m[1]); inner = m[2]; }
  if (mods.length) {
    const t = label(b, inner);
    return { main: mods.map(x => MODS[x][0]).join("") + t.main, hint: [t.oryx, ...mods.map(x => MODS[x][1])].join(" + "), oryx: `${t.oryx} with ${mods.map(x => MODS[x][2]).join(" and ")}`, kind: "key" };
  }
  return { main: k, hint: "", oryx: k, kind: "key" };
}
// Rows of [left keys, right keys] for drawing, 7 columns per half on the Moonlander (6 on the Voyager); -1 is a gap.
// Moonlander: rows 0-2 include the inner column, row 4 ends in the red key, thumbs sit under the inner columns.
const drawRows = (b: Board): [number[], number[]][] => {
  const span = (s: number, n: number) => [...Array(n).keys()].map(i => s + i), gap = (n: number) => Array(n).fill(-1);
  return b.name === "moonlander"
    ? [
      ...[0, 14, 28].map(s => [span(s, 7), span(s + 7, 7)] as [number[], number[]]),
      [[...span(42, 6), -1], [-1, ...span(48, 6)]],
      [[...span(54, 5), -1, 59], [60, -1, ...span(61, 5)]],
      [[...gap(4), 66, 67, 68], [69, 70, 71, ...gap(4)]],
    ]
    : [...[0, 12, 24, 36].map(s => [span(s, 6), span(s + 6, 6)] as [number[], number[]]), [[...gap(4), 48, 49], [50, 51, ...gap(4)]]];
};
// What each layer is for, shown above its keys.
const ABOUT: Record<string, string> = {
  "0": "As in Oryx. Thumbs: Space, Tab, Nav | Window, Sym, Sym (tap Enter). Inner column: Windows bottom row, Mithril toggle, window layer once. Bottom right: system layer once.",
  "1": "Toggled by the top-left inner-column key: swaps Ctrl and Cmd on QWERTY's bottom row for Windows.",
  MITHRIL: "Toggle with the inner-column key (Moonlander) or the system layer (Voyager). Thumbs: r, Sym (tap Tab), Nav, Window | Nav (tap Enter), Space. Home row mods, pinky to index: Ctrl Alt Cmd Shift. Esc: press w and p together (a combo, see the steps above).",
  MSYM: "Shared by QWERTY and Mithril. Hold Sym: Mithril's left middle thumb (tap Tab), QWERTY's right middle thumb or Enter thumb. ( [ { and } ] ) as on QWERTY's old symbol layer. § sits on the right outer home key, Mithril's ß key: in Oryx, S with Shift and Right Alt. F1-F12 on the number row.",
  NAVNUM: "Shared by QWERTY and Mithril. Left: arrows with ⌥ word and ⌘ line jumps beside them, ⌥⌫ deletes a word, Shift on the outer key selects. Right: numbers, with , . 0 in the inner column; Caps Word on the outer home key. Number row: media keys in the Mac's F7-F12 order (previous, play, next, mute, volume down, up). The inner right key opens the system layer once. Cmd+Space: a home row Cmd plus Space.",
  WINDOW: "Shared by QWERTY and Mithril. Every letter, digit and punctuation key sends ⌃⌥⌘ plus the QWERTY key at that spot, so any window manager works without changing Oryx again: hold the window key (Moonlander right far thumb) or Sym and Nav together, then the key. Tab sits where Delete is, = under -, Space and Enter on their thumbs. Add Shift (outer keys) for ⇧⌃⌥⌘. With your current AeroSpace config: h j k l focus, digits switch workspace, q close, f fullscreen, / layout, - = resize, z x c v b width 1/4 1/3 1/2 2/3 3/4 of the screen, e even sizes, t stack toggle, a re-sort workspaces 1-3 by role (Shift+A everything), m next monitor, Tab back and forth, Enter terminal; with Shift, move, send to workspace or monitor, and - = resize the other axis.",
  SYSTEM: "Reset into the bootloader and lock screen (on the Voyager also the Mithril toggle, top left). Open it once from the nav layer's number row, or QWERTY's bottom-right key on the Moonlander. It is the last layer, because Oryx only offers one-shot keys for higher layers.",
};
function layerCard(b: Board, n: string, keys: string[]) {
  const todo = builds.get(b.name)!.todo.get(n)!;
  const left = todo.filter(Boolean).length;
  const key = (i: number) => {
    if (i < 0) return `<div class="k gap"></div>`;
    const l = label(b, keys[i]);
    const cls = ["k", l.kind, todo[i] ? "todo" : "done"].join(" ");
    return `<div class="${cls}" title="${esc(l.oryx)}"><b>${esc(l.main)}</b>${l.hold ? `<i>${esc(l.hold)}</i>` : ""}<small>${esc(l.hint)}</small></div>`;
  };
  const rows = drawRows(b).map(([L, R], ri, all) => `<div class="row${ri === all.length - 1 ? " thumbs" : ""}"><div class="half">${L.map(key).join("")}</div><div class="half">${R.map(key).join("")}</div></div>`).join("");
  const about = ABOUT[n] ?? "";
  return `<section class="layer"><h3>Layer ${numOf(b, n)} · ${esc(titleOf(b, n))}<span class="count ${left ? "" : "ok"}">${left ? `${left} to enter` : "in Oryx"}</span></h3>${about ? `<p class="hint">${esc(about)}</p>` : ""}<div class="board ${b.name}">${rows}</div></section>`;
}
const boardSection = (b: Board) => {
  const out = builds.get(b.name)!;
  const shown = [...b.intended];
  const state = out.mode === "oryx" ? "Mithril is in this Oryx layout; the firmware builds from it." : b.oryx ? "Mithril isn't in this Oryx layout yet." : "There is no Oryx layout for this board yet.";
  const steps = b.name === "moonlander"
    ? `<ol><li>Everything lives in Oryx layout PYL6L: change keys there. Combos (next to Swap keys in edit mode): ${esc(ESC_COMBO.join(" + "))} = Escape; Oryx combos match keys, not layers, so it fires wherever w and p are pressed together.</li><li>Compile in Oryx (that creates the revision the script fetches), run <code>node generator/fetch-oryx.ts &amp;&amp; node generator/mithril.ts --compile</code>, and flash <code>firmware/moonlander-mithril/*.bin</code> with Keymapp.</li></ol>`
    : `<ol><li>In Oryx, create a new Voyager layout with these ${b.intended.size} layers, in this order, and the combo ${esc(ESC_COMBO.join(" + "))} = Escape.</li><li>Copy its id from the URL (configure.zsa.io/voyager/layouts/<b>id</b>/…) and run <code>node generator/fetch-oryx.ts &lt;id&gt; voyager</code> once.</li><li>From then on, compile in Oryx, fetch and compile here, as for the Moonlander.</li></ol>`;
  return `<section class="boardsec"><h2>${b.title}</h2><p class="state">${state}</p>${steps}${shown.map(([n, k]) => layerCard(b, n, k)).join("")}</section>`;
};
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mithril cheat sheet</title>
<style>
:root { --bg: #fbfaf7; --fg: #1d1d1f; --dim: #6b6b70; --line: #d9d6cf; --key: #ffffff; --letter: #1d1d1f; --hrm: #6b4fd8; --layer: #0b7a75;
  --todo: #d9480f; --trans: #f1efe9; --none: #ececec; --changed: #c2185b; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #161618; --fg: #ececee; --dim: #9a9aa2; --line: #34343a; --key: #202024;
  --letter: #f3f3f5; --hrm: #a993ff; --layer: #4fd1c5; --todo: #ff8a50; --trans: #1b1b1e; --none: #26262a; --changed: #f48fb1; } }
:root[data-theme="dark"] { --bg: #161618; --fg: #ececee; --dim: #9a9aa2; --line: #34343a; --key: #202024; --letter: #f3f3f5; --hrm: #a993ff;
  --layer: #4fd1c5; --todo: #ff8a50; --trans: #1b1b1e; --none: #26262a; --changed: #f48fb1; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--fg); font: 14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
main { max-width: 1180px; margin: 0 auto; padding: 24px 16px 64px; }
h1 { font-size: 26px; margin: 0 0 4px; } h2 { font-size: 21px; margin: 40px 0 6px; border-bottom: 1px solid var(--line); padding-bottom: 6px; }
h3 { font-size: 15px; margin: 22px 0 8px; display: flex; flex-wrap: wrap; gap: 10px; align-items: baseline; }
.lead, .state, .hint { color: var(--dim); } .hint { margin: -4px 0 8px; font-size: 12.5px; }
code { font: 12.5px ui-monospace, SFMono-Regular, Menlo, monospace; background: var(--trans); padding: 1px 5px; border-radius: 4px; }
.count { font-size: 12px; font-weight: 600; color: var(--todo); } .count.ok { color: var(--layer); }
.grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
.box { border: 1px solid var(--line); border-radius: 10px; padding: 12px 16px; background: var(--key); }
.box h3 { margin-top: 4px; } .box ul { margin: 0; padding-left: 18px; } .box li { margin-bottom: 4px; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--dim); margin: 10px 0 0; }
.legend span::before { content: ""; display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; background: var(--c); }
.board { overflow-x: auto; padding-bottom: 4px; max-width: 100%; }
.row { display: flex; gap: 28px; margin-bottom: 4px; width: max-content; } .row.thumbs { margin-top: 8px; }
.k.gap { visibility: hidden; }
.half { display: flex; gap: 4px; }
.k { position: relative; width: 62px; height: 58px; border: 1px solid var(--line); border-radius: 7px; background: var(--key); padding: 4px 5px;
  display: flex; flex-direction: column; overflow: hidden; }
.k b { font-size: 16px; font-weight: 600; color: var(--letter); line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.k.key b, .k.layer b { font-size: 12px; } .k.layer b { color: var(--layer); }
.k i { position: absolute; top: 4px; right: 5px; font-style: normal; font-size: 12px; color: var(--hrm); font-weight: 600; }
.k.layer i { color: var(--layer); font-size: 10px; }
.k.wm i { color: var(--hrm); font-size: 9px; }
.k small { margin-top: auto; font-size: 9px; line-height: 1.15; color: var(--dim); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.k.trans { background: var(--trans); border-style: dashed; } .k.trans small { color: transparent; }
.k.none { background: var(--none); } .k.none b { color: var(--dim); }
.k.todo { box-shadow: inset 0 0 0 2px var(--todo); }
.k.changed::after { content: ""; position: absolute; left: 5px; top: 6px; width: 5px; height: 5px; border-radius: 50%; background: var(--changed); }
.k.changed b { padding-left: 8px; }
@media print { body { background: #fff; } .k.todo { box-shadow: none; } h2 { break-before: page; } .layer { break-inside: avoid; } }
@media (max-width: 600px) { h1 { font-size: 22px; } }
</style></head>
<body><main>
<h1>Mithril DE cheat sheet</h1>
<p class="lead">Every key as you enter it in Oryx. <code>node generator/mithril.ts</code> builds this page from analysis/candidates.ts and your Oryx layouts. Run it again after saving in Oryx, and the keys you entered lose their orange frame. Hover a key for the full Oryx setting.</p>
<div class="legend"><span style="--c: var(--todo)">not in Oryx yet (orange frame)</span><span style="--c: var(--hrm)">hold: modifier</span><span style="--c: var(--layer)">layer key</span><span style="--c: var(--trans)">transparent</span></div>
<div class="grid2" style="margin-top:18px">
<div class="box"><h3>Set in Oryx</h3><ul>
<li><b>Umlauts:</b> the letter with Right Alt (A with Right Alt = ä). On macOS, lplatzer-layout turns Option+a/o/u/s into ä ö ü ß, and Shift gives the capital. Right Alt is AltGr on Windows, which lplatzer-us-umlaut uses the same way. If Oryx only offers plain Alt, that works on macOS.</li>
<li><b>€:</b> Oryx's € key, which sends Right Alt+5: € on your macOS and Windows layouts and on Linux's EurKEY.</li>
<li><b>§:</b> S with Shift and Right Alt (Oryx lists a § key only for US International; this is the same keycode). § on your macOS and Windows layouts and on EurKEY.</li>
<li><b>Window layer keys:</b> the QWERTY key with Ctrl, Alt and Cmd (not Hyper, which adds Shift).</li>
<li><b>Home row mods:</b> a dual-function key, tap the letter, hold the modifier. Pinky to index: Ctrl, Alt, Cmd, Shift on both hands (Right Alt stays free for the umlauts, so the right ring finger holds Left Alt).</li>
<li><b>Esc combo:</b> ${esc(ESC_COMBO.join(" + "))} = Escape under Combos. Combo term (Advanced settings): start at 40-50 ms.</li>
<li><b>Sym and Nav thumbs:</b> tap Tab or Enter, hold the layer.</li>
<li><b>One-shot keys</b> (window layer, system layer): Oryx's one-shot layer.</li>
<li><b>Timing:</b> tapping term, per-key tapping terms and Flow Tap (150 ms now). Start at 200 ms, then raise single keys (often the pinkies) that turn into modifiers while you type.</li>
<li><b>Chordal Hold:</b> turn on "Enable chordal hold" and "Exclude thumb keys from Chordal Hold". Thumbs then count for both hands, so Sym and Nav work with keys on either hand.</li>
<li><b>Permissive Hold:</b> leave it off unless you want it on every tap-hold key. The firmware turns it on for the home row mods and Mithril's thumbs only.</li>
</ul></div>
<div class="box"><h3>Only in the firmware</h3><ul>${FIRMWARE_ONLY.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
<p class="hint" style="margin-top:8px">Mithril's Shift pairs: , → ; &nbsp; . → : &nbsp; ' → " &nbsp; - → _ &nbsp; / → ?</p></div>
</div>
${BOARDS.map(boardSection).join("\n")}
</main></body></html>
`;
mkdirSync(`${root}/cheatsheet`, { recursive: true });
writeFileSync(`${root}/cheatsheet/index.html`, html);
console.log("cheatsheet/index.html written");

// ---------- compile ----------
const args = process.argv.slice(2);
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
if (args.includes("--compile")) {
  const rev = opt("--rev") ?? "reva"; // your Moonlander reports rev A (USB PID 0x1969)
  for (const b of BOARDS) {
    if (opt("--board") && opt("--board") !== b.name) continue;
    const kb = b.kb(rev), dir = `${root}/firmware/${b.name}-mithril`;
    const dest = `${QMK}/keyboards/${b.name === "moonlander" ? "zsa/moonlander" : kb}/keymaps/${KM}`;
    rmSync(dest, { recursive: true, force: true });
    mkdirSync(dest, { recursive: true });
    for (const f of ["keymap.c", "config.h", "rules.mk", "keymap.json", "i18n.h"]) if (existsSync(`${dir}/${f}`)) copyFileSync(`${dir}/${f}`, `${dest}/${f}`);
    const r = spawnSync("qmk", ["compile", "-kb", kb, "-km", KM], { cwd: QMK, encoding: "utf8" });
    const log = (r.stdout ?? "") + (r.stderr ?? "");
    if (r.status !== 0) { console.log(log.split("\n").filter(l => !/\[OK\]/.test(l)).join("\n")); process.exit(r.status ?? 1); }
    const issues = log.split("\n").filter(l => /warning:|error:/i.test(l));
    const bin = `${kb.replace(/\//g, "_")}_${KM}.bin`;
    copyFileSync(`${QMK}/${bin}`, `${dir}/${bin}`);
    // QMK also leaves a copy in its own folder; flash the one here.
    rmSync(`${QMK}/${bin}`, { force: true });
    console.log(`firmware/${b.name}-mithril/${bin}: built${issues.length ? ` with ${issues.length} warnings:\n${issues.join("\n")}` : ""}; flash this file with Keymapp`);
  }
}
if (args.includes("--todo")) for (const b of BOARDS) {
  for (const [n, t] of builds.get(b.name)!.todo) {
    const left = t.filter(Boolean).length;
    console.log(`${b.name} layer ${numOf(b, n)} (${n}): ${left} to enter`);
    // A few differences: list them (key index, row/col, what the cheat sheet wants, what Oryx has).
    if (left && left <= 12) t.forEach((d, i) => { if (d) console.log(`    key ${i}: want ${b.intended.get(n)![i]}, Oryx has ${b.oryx?.layers.get(numOf(b, n))?.[i] ?? "nothing"}`); });
  }
  console.log(`${b.name} combo ${ESC_COMBO.join(" + ")} = Esc: ${builds.get(b.name)!.comboTodo ? "to enter" : "in Oryx"}`);
}
