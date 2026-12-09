// Layout conversion and typing logic, with no DOM so tryout/check.ts can run it directly.
// Keys are matched by physical position (KeyboardEvent.code), so the active OS input source doesn't matter.
// The "firmware" board is for a keyboard that already sends the layout's letters: there the typed
// character (KeyboardEvent.key) is compared instead, as in any typing test.

export type Board = "split" | "regular" | "firmware";
export type Kind = "base" | "thumb" | "umlaut" | "sym" | "offgrid" | "space" | "enter" | "adaptive";
export interface Layout {
  name: string; family: string; rows: string[]; note?: string; us?: boolean;
  thumb?: string; thumbSide?: "left" | "right";   // a letter on a thumb key (default: right thumb)
  shift?: Record<string, string>;                 // typed character → base character it is the Shift of
  adaptive?: [string, string, string][];          // [previous, pressed, typed]: after `previous`, the key of `pressed` types `typed`
  sym?: SymTable;                                 // the layout's own symbol layer (default: the shared one)
}
export type SymTable = (string | null)[][]; // 3 rows x 12 columns, same grid as a layout
export interface Press {
  codes: string[];
  shift: boolean | null; // null: either state counts
  kind: Kind;
  label: string; // what to press, shown as it would appear on QWERTY
  char?: string; // firmware board: the character the keyboard sends
}
export interface Cell { real: string; press: Press; layout: number }

// code, unshifted label, shifted label
const US: [string, string, string][] = [
  ["Backquote", "`", "~"], ["Digit1", "1", "!"], ["Digit2", "2", "@"], ["Digit3", "3", "#"], ["Digit4", "4", "$"], ["Digit5", "5", "%"], ["Digit6", "6", "^"], ["Digit7", "7", "&"], ["Digit8", "8", "*"], ["Digit9", "9", "("], ["Digit0", "0", ")"], ["Minus", "-", "_"], ["Equal", "=", "+"],
  ...[..."qwertyuiopasdfghjklzxcvbnm"].map(c => [`Key${c.toUpperCase()}`, c, c.toUpperCase()] as [string, string, string]),
  ["BracketLeft", "[", "{"], ["BracketRight", "]", "}"], ["Backslash", "\\", "|"], ["Semicolon", ";", ":"], ["Quote", "'", '"'], ["Comma", ",", "<"], ["Period", ".", ">"], ["Slash", "/", "?"],
];
const LABEL = new Map(US.map(([code, a, b]) => [code, [a, b]]));
LABEL.set("IntlBackslash", ["<", ">"]);
for (const [code, l] of [["ShiftRight", "⇧"], ["ShiftLeft", "⇧"], ["Backspace", "⌫"], ["Delete", "⌦"], ["Tab", "⇥"], ["Enter", "⏎"], ["MetaLeft", "⌘"], ["MetaRight", "⌘"], ["AltLeft", "⌥"], ["AltRight", "⌥"], ["F13", "F13"], ["Space", "␣"]]) LABEL.set(code, [l, l]);
// Keys a thumb letter can sit on. On split boards a left-thumb letter takes Space, the big left thumb key of the
// QWERTY layer, and space moves to Enter, the big right one, matching the layouts' thumbs. Command catches fast rolls as shortcuts, so F13 (left ⌘ remapped
// with tryout/thumb-key.sh) is the safe way to use that position.
export const THUMB_KEYS: [string, string][] = [["Space", "Space (space moves to Enter)"], ["Tab", "Tab"], ["MetaLeft", "left ⌘"], ["F13", "F13 (left ⌘ remapped)"], ["AltLeft", "left ⌥"], ["Enter", "Enter"], ["AltRight", "right ⌥"]];
export const defaultThumb = (board: Board, side: "left" | "right" = "right") =>
  side === "left" ? (board === "regular" ? "MetaLeft" : "Space") : (board === "regular" ? "AltRight" : "Enter");
const US_CHAR = new Map<string, { code: string; shift: boolean }>();
for (const [code, a, b] of US) { US_CHAR.set(a, { code, shift: false }); US_CHAR.set(b, { code, shift: true }); }

// Grid position to physical key. Split follows the QWERTY layer of the Moonlander layout PYL6L, whose
// outer left column is Delete, Backspace and Shift. Regular is the ISO angle mod:
// the bottom left row moves one key left. A layout's letter on a Shift key makes that Shift a letter key.
const K = (s: string) => [...s].map(c => `Key${c.toUpperCase()}`);
const GRID: Record<Board, (string | null)[][]> = {
  split: [
    ["Delete", ...K("qwertyuiop"), "Backslash"],
    ["Backspace", ...K("asdfghjkl"), "Semicolon", "Quote"],
    ["ShiftLeft", ...K("zxcvbnm"), "Comma", "Period", "Slash", "ShiftRight"],
  ],
  regular: [
    ["Tab", ...K("qwertyuiop"), "BracketLeft"],
    [null, ...K("asdfghjkl"), "Semicolon", "Quote"],
    ["ShiftLeft", "IntlBackslash", ...K("zxcvnm"), "Comma", "Period", "Slash", "KeyB"],
  ],
};
// Chrome on macOS reports the key left of Z on ISO boards as Backquote, not IntlBackslash.
const codesFor = (code: string) => (code === "IntlBackslash" ? ["IntlBackslash", "Backquote"] : [code]);
const gridFor = (board: Board) => GRID[board === "regular" ? "regular" : "split"];
export const keyAt = (board: Board, r: number, c: number) => gridFor(board)[r]?.[c] ?? null;
export const keyLabel = (code: string | null, shift = false) => (code ? LABEL.get(code)?.[shift ? 1 : 0] ?? "" : "");

// Accepts the analysis format ("q.ouü vdclfß") and the try-out site's format ("q . o u ü  v d c l f ß").
export function parseRow(row: string): string[] {
  const parts = row.trim().includes("  ")
    ? row.trim().split(/\s{2,}/).map(p => p.replace(/\s/g, ""))
    : row.trim().split(" ");
  const [l = "", rr = ""] = parts;
  const cells: string[] = Array(12).fill("·");
  const left = [...l], right = [...rr];
  left.forEach((ch, i) => { cells[left.length >= 6 ? i : i + 1] = ch; });
  right.forEach((ch, i) => { if (i < 6) cells[6 + i] = ch; });
  return cells;
}
export const gridOf = (layout: Layout) => layout.rows.map(parseRow);

export interface Plan {
  pressFor(ch: string): Press;
  pressAfter(prev: string | null, ch: string): Press; // with the layout's adaptive keys
  rightShiftIsKey: boolean; leftShiftIsKey: boolean;
  caseFree: boolean; // both Shift keys are letters, so capitals are typed without Shift
  thumbCode: string; keys: Set<string>; layout: Layout; sym: SymTable;
}

const FALLBACK: Record<string, string> = { "ä": "a", "ö": "o", "ü": "u", "ß": "s" };
const SHIFTED_PUNCT: Record<string, string> = { ";": ",", ":": "." };

export function makePlan(layout: Layout, board: Board, shared: SymTable, thumbCode = defaultThumb(board, layout.thumbSide)): Plan {
  if (board === "firmware") return firmwarePlan(layout, shared, thumbCode);
  const sym = layout.sym ?? shared;
  const shiftCell = (code: string) => gridFor(board).flatMap((row, r) => row.map((k, c) => (k === code ? gridOf(layout)[r][c] : "·"))).some(ch => ch !== "·" && ch !== undefined);
  const leftShiftIsKey = shiftCell("ShiftLeft"), rightShiftIsKey = shiftCell("ShiftRight");
  const caseFree = leftShiftIsKey && rightShiftIsKey;
  const pos = new Map<string, [number, number]>();
  gridOf(layout).forEach((row, r) => row.forEach((ch, c) => { if (ch !== "·" && !pos.has(ch)) pos.set(ch, [r, c]); }));
  const symPos = new Map<string, [number, number]>();
  sym.forEach((row, r) => row.forEach((ch, c) => { if (ch && !symPos.has(ch)) symPos.set(ch, [r, c]); }));

  const baseKey = (ch: string, shift0: boolean, kind: Kind): Press | null => {
    const shift = caseFree ? null : shift0;
    if (layout.thumb === ch) return { codes: [thumbCode], shift, kind: "thumb", label: keyLabel(thumbCode) };
    const p = pos.get(ch);
    const code = p && keyAt(board, p[0], p[1]);
    return code ? { codes: codesFor(code), shift, kind, label: keyLabel(code, shift) } : null;
  };
  const usKey = (ch: string): Press | null => {
    const k = US_CHAR.get(ch);
    return k ? { codes: [k.code], shift: k.shift, kind: "base", label: ch } : null;
  };

  const thumbOnSpace = !!layout.thumb && thumbCode === "Space";
  const pressFor = (ch: string): Press => {
    if (ch === " ") return thumbOnSpace ? { codes: ["Enter"], shift: null, kind: "space", label: " " } : { codes: ["Space"], shift: null, kind: "space", label: " " };
    if (ch === "\n") return thumbOnSpace ? { codes: ["Enter"], shift: null, kind: "enter", label: "⏎" } : layout.thumb && thumbCode === "Enter"
      ? { codes: ["Space"], shift: null, kind: "enter", label: "␣" } // Enter is the thumb letter here
      : { codes: ["Enter", "Space"], shift: null, kind: "enter", label: "⏎" };

    const lower = ch.toLowerCase();
    const upper = lower !== ch;
    if (layout.us) {
      const us = usKey(ch);
      if (us) return us;
    } else {
      const base = baseKey(lower, upper, "base");
      if (base) return base;
      if (/[0-9]/.test(ch)) return usKey(ch)!;
    }
    if (FALLBACK[lower]) {
      const vowel = layout.us ? usKey(FALLBACK[lower]) : baseKey(FALLBACK[lower], upper, "umlaut");
      if (vowel) return { ...vowel, shift: upper, kind: "umlaut", label: upper ? vowel.label.toUpperCase() : vowel.label };
    }
    const punct = (layout.shift ?? SHIFTED_PUNCT)[ch];
    if (punct && pos.has(punct)) {
      const k = baseKey(punct, true, "base");
      if (k) return k;
    }
    const s = symPos.get(ch);
    const code = s && keyAt(board, s[0], s[1]);
    if (code) return { codes: codesFor(code), shift: null, kind: "sym", label: keyLabel(code) };
    return { codes: [], shift: null, kind: "offgrid", label: "□" };
  };

  const pressAfter = (prev: string | null, ch: string): Press => {
    const rule = prev ? layout.adaptive?.find(([p, , t]) => p === prev.toLowerCase() && t === ch.toLowerCase()) : undefined;
    if (!rule) return pressFor(ch);
    const k = pressFor(ch === ch.toLowerCase() ? rule[1] : rule[1].toUpperCase());
    return { ...k, kind: "adaptive" };
  };
  const keys = new Set([...gridFor(board).flat().filter((c): c is string => !!c), thumbCode]);
  return { pressFor, pressAfter, rightShiftIsKey, leftShiftIsKey, caseFree, thumbCode, keys, layout, sym };
}

// The keyboard already types the layout, so each press is checked by the character it sends.
function firmwarePlan(layout: Layout, sym: SymTable, thumbCode: string): Plan {
  const inner = makePlan(layout, "split", sym, thumbCode);
  const pressFor = (ch: string): Press => {
    if (ch === "\n") return { codes: ["=\n"], shift: null, kind: "enter", label: "⏎", char: "\n" };
    const kind = inner.pressFor(ch).kind;
    return { codes: [`=${ch}`], shift: null, kind: kind === "offgrid" || kind === "umlaut" ? "base" : kind, label: ch, char: ch };
  };
  return { ...inner, pressFor, pressAfter: (_prev, ch) => pressFor(ch), rightShiftIsKey: false, leftShiftIsKey: false, caseFree: false, keys: new Set() };
}

export const matches = (p: Press, code: string, shift: boolean) =>
  p.kind === "offgrid" || (p.codes.includes(code) && (p.shift === null || p.shift === shift));

// Letters with other accents lose them, and typographic punctuation becomes what the layouts can type.
const SUBST: Record<string, string> = { "„": '"', "“": '"', "”": '"', "»": '"', "«": '"', "‚": "'", "‘": "'", "’": "'", "‹": "'", "›": "'", "–": "-", "—": "-", "−": "-", "…": "...", "€": "EUR", " ": " ", " ": " ", " ": " " };
export function normalize(text: string): string {
  return [...text.replace(/\r/g, "")].map(ch => {
    if ("äöüÄÖÜß".includes(ch)) return ch;
    if (SUBST[ch] !== undefined) return SUBST[ch];
    return ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
  }).join("");
}

export interface BuildOptions {
  keepLines: boolean;
  width?: number;
  omit?: "none" | "qwerty" | "layouts";
  shuffle?: boolean;
  repeats?: number;
  // With several layouts: type the whole text on each in turn, alternate per sentence (or code line), or per word.
  compare?: Compare;
  random?: () => number;
}
export type Compare = "text" | "sentence" | "word";
const signature = (word: string, plan: Plan) => [...word].map(ch => { const p = plan.pressFor(ch); return `${p.codes[0]}:${p.shift}`; }).join(" ");
const endsSentence = (word: string) => /[.!?]["'»“”)\]]*$/.test(word);

// Turns a text into rows of cells. Each chunk of words (the whole text, a sentence, or a word)
// is typed once per layout in turn, and `repeats` times per layout.
export function buildRows(text: string, plans: Plan[], qwerty: Plan, opts: BuildOptions): Cell[][] {
  const { keepLines, width = 52, omit = "none", shuffle = false, repeats = 1, compare = "text", random = Math.random } = opts;
  const clean = normalize(text).trim();
  const lines = keepLines
    ? clean.split("\n").map(l => l.trim()).filter(Boolean)
    : [clean.replace(/\s+/g, " ")];
  let words: { word: string; endOfLine: boolean }[] = lines.flatMap(l => {
    const ws = l.split(/\s+/);
    return ws.map((word, i) => ({ word, endOfLine: keepLines && i === ws.length - 1 }));
  });
  if (omit === "qwerty") words = words.filter(w => plans.some(p => signature(w.word, p) !== signature(w.word, qwerty)));
  if (omit === "layouts") words = words.filter(w => new Set(plans.map(p => signature(w.word, p))).size > 1);
  if (shuffle) for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [words[i], words[j]] = [words[j], words[i]];
  }

  const chunks: (typeof words)[] = [];
  if (compare === "word") for (const w of words) chunks.push([w]);
  else if (compare === "text") { if (words.length) chunks.push(words); }
  else {
    let cur: typeof words = [];
    for (const w of words) {
      cur.push(w);
      if (w.endOfLine || endsSentence(w.word)) { chunks.push(cur); cur = []; }
    }
    if (cur.length) chunks.push(cur);
  }

  const rows: Cell[][] = [];
  let row: Cell[] = [];
  const flush = () => { if (row.length) rows.push(row); row = []; };
  // A word on its own keeps the old flow; longer chunks start each layout's turn on a fresh row.
  const freshRow = compare !== "word" && plans.length > 1;
  chunks.forEach((chunk, ci) => {
    plans.forEach((plan, layout) => {
      for (let n = 0; n < repeats; n++) {
        const lastTurn = layout === plans.length - 1 && n === repeats - 1;
        if (freshRow) flush();
        chunk.forEach(({ word, endOfLine }, wi) => {
          const size = [...word].length;
          if (row.length && row.length + size > width) flush();
          let prev: string | null = null;
          for (const ch of word) { row.push({ real: ch, press: plan.pressAfter(prev, ch), layout }); prev = ch; }
          const lastWord = wi === chunk.length - 1;
          if (ci === chunks.length - 1 && lastTurn && lastWord) return;
          // In word mode only the last layout ends the line; in longer chunks every layout types its own line breaks.
          if (endOfLine && (compare !== "word" || lastTurn)) {
            row.push({ real: "⏎", press: plan.pressFor("\n"), layout });
            flush();
          } else {
            row.push({ real: " ", press: plan.pressFor(" "), layout });
          }
        });
      }
    });
  });
  flush();
  return rows;
}

// Characters a layout can't reach on the grid, for the warning under the layout picker.
export function offGrid(text: string, plan: Plan): string[] {
  const out = new Set<string>();
  for (const ch of normalize(text)) if (!/\s/.test(ch) && plan.pressFor(ch).kind === "offgrid") out.add(ch);
  return [...out];
}

export interface LayoutStats { correct: number; wrong: number; ms: number }
const IDLE_MS = 3000; // A longer pause isn't typing, so it doesn't count against speed.

export class Session {
  readonly rows: Cell[][];
  readonly cells: (Cell & { row: number })[];
  readonly marks: Uint8Array; // 0 not typed, 1 correct, 2 wrong
  pos = 0;
  readonly stats: LayoutStats[];
  private lastAt: number | null = null;
  constructor(rows: Cell[][], layouts: number) {
    this.rows = rows;
    this.cells = rows.flatMap((r, row) => r.map(c => ({ ...c, row })));
    this.marks = new Uint8Array(this.cells.length);
    this.stats = Array.from({ length: layouts }, () => ({ correct: 0, wrong: 0, ms: 0 }));
  }
  get done() { return this.pos >= this.cells.length; }
  get current() { return this.cells[this.pos]; }
  type(code: string, shift: boolean, now: number): boolean {
    if (this.done) return false;
    const cell = this.current;
    const ok = matches(cell.press, code, shift);
    const s = this.stats[cell.layout];
    if (this.lastAt !== null && now - this.lastAt < IDLE_MS) s.ms += now - this.lastAt;
    this.lastAt = now;
    if (ok) s.correct++; else s.wrong++;
    this.marks[this.pos++] = ok ? 1 : 2;
    return ok;
  }
  back(word = false) {
    if (this.pos === 0) return;
    this.marks[--this.pos] = 0;
    if (word) {
      while (this.pos > 0 && this.cells[this.pos - 1].real !== " " && this.cells[this.pos - 1].real !== "⏎") this.marks[--this.pos] = 0;
    }
    this.lastAt = null;
  }
}
export const wpm = (s: LayoutStats) => (s.ms > 2000 ? (s.correct / 5) / (s.ms / 60000) : 0);
export const accuracy = (s: LayoutStats) => (s.correct + s.wrong ? s.correct / (s.correct + s.wrong) : 1);

// KeyDuel's score: sum(rating * weight) / (2 * sum(weight)), from -1 to +1. Positive favours layout A.
export function duelScore(ratings: (number | null)[], weights: number[]) {
  let weighted = 0, weightSum = 0, raw = 0, n = 0;
  ratings.forEach((r, i) => {
    if (r === null || r === undefined) return;
    weighted += r * weights[i]; weightSum += weights[i]; raw += r; n++;
  });
  return { n, raw: n ? raw / (2 * n) : 0, weighted: weightSum ? weighted / (2 * weightSum) : 0 };
}
