// Checks the try-out tables against the current Moonlander layer, and the typing and scoring logic.
// Run: node tryout/check.ts
import { existsSync, readFileSync } from "node:fs";
import { layouts, SHARED_SYM } from "./build.ts";
import { buildRows, duelScore, keyAt, makePlan, matches, normalize, offGrid, Session, type Board, type Plan } from "./core.ts";

const dir = import.meta.dirname;
let failures = 0, checks = 0;
const ok = (cond: boolean, msg: string) => { checks++; if (!cond) { failures++; console.log(`FAIL ${msg}`); } };
const sym = SHARED_SYM;
const extraFile = `${dir}/texts-extra.json`;
const texts: { id: string; lang: string; board: Board; kind: string; text: string }[] = [...JSON.parse(readFileSync(`${dir}/texts.json`, "utf8")), ...(existsSync(extraFile) ? JSON.parse(readFileSync(extraFile, "utf8")) : [])];
const keyduel: Record<string, { w: string; weight: number }[]> = JSON.parse(readFileSync(`${dir}/keyduel.json`, "utf8"));
const endeuy = layouts.find(l => l.name.startsWith("EnDeu-Y"))!; // a candidate without a thumb letter, on the shared Sym layer
const mithril = layouts.find(l => l.name === "Mithril DE")!, vib = layouts.find(l => l.name === "Vibranium-vv DE")!;
const qwerty = layouts.find(l => l.us)!;

// 1. The split table matches the QWERTY layer of the current Moonlander layout.
const old = readFileSync(`${dir}/../oryx/moonlander/keymap.c`, "utf8").match(/\[0\] = LAYOUT_moonlander\(([\s\S]*?)\n\s*\),/)![1].trim().split("\n").map(l => l.trim().split(",").map(s => s.trim()).filter(Boolean));
const OLD: Record<string, string> = { KC_BSLS: "Backslash", KC_BSPC: "Backspace", KC_SCLN: "Semicolon", KC_QUOTE: "Quote", KC_COMMA: "Comma", KC_DOT: "Period", KC_SLASH: "Slash", KC_RIGHT_SHIFT: "ShiftRight", KC_DELETE: "Delete", KC_LEFT_SHIFT: "ShiftLeft" };
const toCode = (k: string) => OLD[k] ?? `Key${k.replace("KC_", "")}`;
[1, 2].forEach(r => { const row = [...old[r].slice(0, 6), ...old[r].slice(8)]; row.forEach((k, c) => ok((keyAt("split", r - 1, c) ?? "") === toCode(k), `split r${r - 1} c${c}: ${k}`)); });
old[3].slice(0, 12).forEach((k, c) => ok((keyAt("split", 2, c) ?? "") === toCode(k), `split r2 c${c}: ${k}`));

// 2. All samples are typeable, and typing each one's own keys gives a clean run.
const clean = (text: string) => [...normalize(text)].filter(ch => !/[\x20-\x7e\näöüÄÖÜß]/.test(ch));
for (const t of texts) ok(clean(t.text).length === 0, `${t.id} has untypeable characters: ${clean(t.text).join("")}`);
for (const [lang, words] of Object.entries(keyduel)) ok(words.length === 100 && clean(words.map(w => w.w).join(" ")).length === 0, `keyduel ${lang}`);
const run = (text: string, plans: Plan[], q: Plan, keepLines: boolean) => {
  const rows = buildRows(text, plans, q, { keepLines });
  const s = new Session(rows, plans.length);
  let now = 0;
  while (!s.done) {
    const p = s.current.press;
    s.type(p.codes[0] ?? "KeyA", p.shift === true, (now += 100));
  }
  return s;
};
for (const board of ["split", "regular", "firmware"] as Board[]) {
  const q = makePlan(qwerty, board, sym);
  for (const l of layouts) {
    const plan = makePlan(l, board, sym);
    for (const t of texts.filter(x => board !== "regular" || x.board === "regular")) {
      const s = run(t.text, [plan], q, t.kind === "code");
      ok(s.stats[0].wrong === 0 && s.stats[0].correct === s.cells.length, `${l.name} ${board} ${t.id}`);
      // The real text survives conversion: cells spell the normalized source.
      const spelled = s.cells.map(c => (c.real === "⏎" ? "\n" : c.real)).join("");
      const want = t.kind === "code" ? normalize(t.text).trim().split("\n").map(x => x.trim().replace(/\s+/g, " ")).filter(Boolean).join("\n") : normalize(t.text).trim().replace(/\s+/g, " ");
      ok(spelled === want, `${l.name} ${board} ${t.id} spells its text`);
    }
    // Two chars never share a key press, or the conversion would be ambiguous.
    const seen = new Map<string, string>();
    for (const ch of "abcdefghijklmnopqrstuvwxyz".split("").filter(c => !offGrid(c, plan).length)) {
      const k = plan.pressFor(ch).codes[0];
      ok(!seen.has(k), `${l.name} ${board}: ${ch} and ${seen.get(k)} share ${k}`);
      seen.set(k, ch);
    }
  }
}

// 2b. Comparing layouts: each one types the real text, in whole, sentence or word turns.
{
  const q = makePlan(qwerty, "split", sym);
  const two = [makePlan(endeuy, "split", sym), makePlan(qwerty, "split", sym)];
  const sample = "Der Hund bellt. Die Katze schläft! Und dann?";
  const spell = (cells: { real: string }[]) => cells.map(c => (c.real === "⏎" ? "\n" : c.real)).join("").trim();
  const turns = (cells: { layout: number }[]) => cells.filter((c, i) => i === 0 || cells[i - 1].layout !== c.layout).length;
  for (const [compare, wantTurns] of [["text", 2], ["sentence", 6], ["word", 16]] as const) {
    const cells = buildRows(sample, two, q, { keepLines: false, compare }).flat();
    ok(turns(cells) === wantTurns, `${compare}: ${turns(cells)} turns, want ${wantTurns}`);
    if (compare !== "word") for (const li of [0, 1]) ok(spell(cells.filter(c => c.layout === li)) === sample, `${compare}: layout ${li} types the real text`);
  }
  const code = "const a = 1;\nreturn a;";
  const cells = buildRows(code, two, q, { keepLines: true, compare: "text" }).flat();
  for (const li of [0, 1]) ok(spell(cells.filter(c => c.layout === li)) === code, `code text: layout ${li} keeps its line breaks`);
  const one = buildRows(sample, [two[0]], q, { keepLines: false, repeats: 3 }).flat();
  ok(spell(one) === [sample, sample, sample].join(" "), "repeats on one layout repeat the chunk");
}

// 2c. The scored candidates: left-thumb r, outer columns, Shift pairs, adaptive au, firmware board.
{
  const m = makePlan(mithril, "split", sym), mr = makePlan(mithril, "regular", sym);
  ok(m.pressFor("r").codes[0] === "Space" && mr.pressFor("r").codes[0] === "MetaLeft" && makePlan(mithril, "regular", sym, "F13").pressFor("r").codes[0] === "F13", "Mithril r on the left thumb key");
  ok(m.pressFor("x").codes[0] === "Delete" && m.pressFor("q").codes[0] === "ShiftLeft" && m.pressFor("'").codes[0] === "ShiftRight" && mr.pressFor("x").codes[0] === "Tab", "Mithril outer columns");
  ok(m.caseFree && m.pressFor("H").shift === null && !mr.caseFree && mr.pressFor("H").shift === true, "capitals without Shift only when both Shifts are letters");
  ok(m.pressFor("_").codes[0] === m.pressFor("-").codes[0] && mr.pressFor("_").shift === true && mr.pressFor("?").codes[0] === mr.pressFor("/").codes[0], "Shift+- is _ and Shift+/ is ?");
  ok(m.pressFor(" ").codes.join() === "Enter" && m.pressFor("\n").codes.join() === "Enter", "split: r on Space moves space to Enter");
  const mt = makePlan(mithril, "split", sym, "Tab");
  ok(mt.pressFor(" ").codes.join() === "Space" && mt.pressFor("\n").codes[0] === "Enter", "space stays on Space when the thumb letter is on Tab");
  ok(makePlan(endeuy, "split", sym, "Space").pressFor(" ").codes.join() === "Space", "layouts without a thumb letter keep Space");
  const ms = (ch: string) => m.pressFor(ch);
  ok(ms("(").kind === "sym" && ms("(").codes[0] === "KeyS" && ms("}").codes[0] === "KeyJ" && ms("<").codes[0] === "KeyI" && ms("*").codes[0] === "Semicolon" && m.sym !== sym, "Mithril uses its own symbol layer, brackets where QWERTY's has them");
  const v = makePlan(vib, "split", sym);
  const au = buildRows("Haus", [v], makePlan(qwerty, "split", sym), { keepLines: false }).flat();
  ok(au[2].press.kind === "adaptive" && au[2].press.codes[0] === v.pressFor("ö").codes[0] && v.pressFor("u").codes[0] !== v.pressFor("ö").codes[0], "Vibranium: u after a is typed on the ö key");
  const f = makePlan(mithril, "firmware", sym);
  ok(matches(f.pressFor("ä"), "=ä", false) && !matches(f.pressFor("ä"), "=a", false) && matches(f.pressFor("A"), "=A", true), "firmware board compares characters");
}

// 3. Wrong keys are noticed, shift matters, and scoring follows KeyDuel's formula.
const sp = makePlan(endeuy, "split", sym), reg = makePlan(endeuy, "regular", sym);
for (const [low, up] of [["ä", "Ä"], ["ö", "Ö"], ["ü", "Ü"]]) ok(reg.pressFor(up).shift === true && reg.pressFor(low).shift === false, `capital ${up}`);
ok(sp.pressFor("h").codes[0] === "KeyA" && sp.pressFor("t").codes[0] === "KeyJ" && sp.pressFor("ß").codes[0] === "Backslash" && sp.pressFor("'").codes[0] === "ShiftRight", "EnDeu-Y split spots");
ok(reg.pressFor("k").codes.includes("Backquote") && reg.pressFor("'").codes[0] === "KeyB", "EnDeu-Y regular spots");
ok(sp.pressFor(";").codes[0] === "KeyG" && sp.pressFor(";").shift === true && sp.pressFor(":").codes[0] === "KeyW", "Shift+, and Shift+.");
ok(sp.pressFor("(").kind === "sym" && sp.pressFor("(").codes[0] === "KeyS", "( on Sym");
ok(!matches(sp.pressFor("H"), "KeyA", false) && matches(sp.pressFor("H"), "KeyA", true) && !matches(sp.pressFor("h"), "KeyS", false), "matching");
const d = duelScore([2, -1, null, 0], [1, 0.6, 1, 0.1]);
ok(Math.abs(d.weighted - (2 - 0.6) / (2 * 1.7)) < 1e-9 && d.n === 3 && Math.abs(d.raw - 1 / 6) < 1e-9, "duel score");

console.log(failures ? `${failures} of ${checks} checks failed` : `all ${checks} checks passed`);
for (const l of layouts) { const miss = offGrid("abcdefghijklmnopqrstuvwxyz.,", makePlan(l, "split", sym)); if (miss.length) console.log(`  no key: ${l.name}: ${miss.join(" ")}`); }
process.exit(failures ? 1 : 0);
