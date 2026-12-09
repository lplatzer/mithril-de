// Page behaviour. Layout and text data come from window.TRYOUT, written by tryout/build.ts.
import { accuracy, buildRows, type Compare, defaultThumb, duelScore, gridOf, keyAt, keyLabel, makePlan, offGrid, Session, THUMB_KEYS, wpm, type Board, type Cell, type Layout, type Plan, type SymTable } from "./core.ts";

interface TextItem { id: string; lang: string; board: Board; kind: "prose" | "code"; title: string; source: string; license: string; text: string }
interface Word { w: string; weight: number }
const DATA = (window as any).TRYOUT as { layouts: Layout[]; sym: SymTable; texts: TextItem[]; keyduel: Record<"en" | "de", Word[]> };
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const COLORS = ["var(--a)", "var(--b)", "var(--c)", "var(--d)"];
const QUICK = 25;

const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ratings then last only for this visit */ } },
};

const state = {
  mode: "text" as "text" | "duel",
  board: "split" as Board,
  picked: ["Mithril DE", "Vibranium-vv DE"] as string[],
  textId: "de-kafka",
  custom: store.get<Layout[]>("tryout.custom", []),
  thumbKey: store.get<string>("tryout.thumbKey", "auto"),
};
const thumbCodeOf = (l: Layout) => (state.thumbKey === "auto" ? defaultThumb(state.board, l.thumbSide) : state.thumbKey);
const thumbName = (code: string) => THUMB_KEYS.find(([c]) => c === code)?.[1] ?? code;
const side = (l: Layout) => (l.thumbSide === "left" ? "Left" : "Right");
const allLayouts = () => [...DATA.layouts, ...state.custom];
const byName = (name: string) => allLayouts().find(l => l.name === name);
const planOf = (l: Layout) => makePlan(l, state.board, DATA.sym, thumbCodeOf(l));
const qwertyPlan = () => planOf(DATA.layouts.find(l => l.us)!);
const pickedLayouts = () => state.picked.map(byName).filter(Boolean) as Layout[];

function readHash() {
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get("mode") === "duel") state.mode = "duel";
    const b = h.get("board"); if (b === "regular" || b === "firmware") state.board = b;
    const picked = h.get("layouts")?.split("|").filter(byName);
    if (picked?.length) state.picked = picked;
    const t = h.get("text");
    if (t && DATA.texts.some(x => x.id === t)) state.textId = t;
  } catch { /* a bad hash just means defaults */ }
}
function writeHash() {
  const h = new URLSearchParams({ mode: state.mode, board: state.board, layouts: state.picked.join("|"), text: state.textId });
  try { history.replaceState(null, "", `#${h}`); } catch { /* some browsers block this on file:// */ }
}

function setSeg(id: string, value: string, on: (v: string) => void) {
  const seg = $(id);
  seg.querySelectorAll("button").forEach(b => {
    b.setAttribute("aria-pressed", String(b.dataset.v === value));
    b.onclick = () => on(b.dataset.v!);
  });
}

function renderChips() {
  const families = new Map<string, Layout[]>();
  for (const l of allLayouts()) (families.get(l.family) ?? families.set(l.family, []).get(l.family)!).push(l);
  const box = $("layoutChips");
  box.textContent = "";
  for (const [family, layouts] of families) {
    const h = document.createElement("div");
    h.className = "family";
    h.textContent = family;
    const chips = document.createElement("div");
    chips.className = "chips";
    for (const l of layouts) {
      const b = document.createElement("button");
      b.className = "chip";
      const i = state.picked.indexOf(l.name);
      b.setAttribute("aria-pressed", String(i >= 0));
      if (i >= 0 && (state.picked.length > 1 || state.mode === "duel")) {
        const o = document.createElement("span");
        o.className = "ord";
        o.textContent = state.mode === "duel" ? "AB"[i] ?? "" : String(i + 1);
        b.append(o);
      }
      b.append(l.name);
      b.title = l.note ?? "";
      b.onclick = () => toggleLayout(l.name);
      chips.append(b);
    }
    box.append(h, chips);
  }
}
function toggleLayout(name: string) {
  const i = state.picked.indexOf(name);
  if (i >= 0) { if (state.picked.length > 1) state.picked.splice(i, 1); }
  else {
    state.picked.push(name);
    if (state.mode === "duel" && state.picked.length > 2) state.picked.shift();
  }
  render();
}

function renderPreviews() {
  const box = $("previews");
  box.textContent = "";
  const shown = pickedLayouts();
  for (const l of shown) {
    const d = document.createElement("div");
    d.className = "preview";
    const h = document.createElement("h3");
    h.textContent = l.name;
    const g = document.createElement("div");
    g.className = "grid";
    gridOf(l).forEach(row => row.forEach((ch, c) => {
      if (c === 6) { const gap = document.createElement("span"); gap.className = "gap"; g.append(gap); }
      const s = document.createElement("span");
      if (ch === "·") s.className = "empty"; else s.textContent = ch;
      g.append(s);
    }));
    d.append(h, g);
    if (l.thumb) {
      const t = document.createElement("div");
      t.className = "thumbline";
      t.textContent = `${side(l)} thumb: ${l.thumb}${state.board === "firmware" ? "" : `, on ${thumbName(thumbCodeOf(l))}`}`;
      d.append(t);
    }
    box.append(d);
  }
}

function renderWarnings() {
  const text = state.mode === "duel" ? DATA.keyduel[$<HTMLSelectElement>("duelLang").value as "en" | "de"].map(w => w.w).join(" ") : $<HTMLTextAreaElement>("textInput").value;
  const out: string[] = [];
  for (const l of pickedLayouts()) {
    const miss = offGrid(text, planOf(l));
    if (miss.length) out.push(`${l.name} has no key for ${miss.join(" ")} (any key counts).`);
    const plan = planOf(l);
    if (l.thumb && state.board !== "firmware" && thumbCodeOf(l).startsWith("Meta")) out.push(`${l.name}: holding ⌘ into the next key sends ⌘+key, so ⌘Space opens Spotlight, ⌘W closes this tab and ⌘Q quits the browser. Run tryout/thumb-key.sh on and pick F13 to keep the ⌘ position without the shortcuts.`);
    if (plan.caseFree) out.push(`${l.name} puts letters on both Shift keys here, so capitals count without Shift. The firmware has Shift on the home row instead.`);
  }
  $("warnings").textContent = out.join(" ");
}

function renderTextSelect() {
  const sel = $<HTMLSelectElement>("textSelect");
  sel.textContent = "";
  const groups: [string, (t: TextItem) => boolean][] = [
    ["German", t => t.lang === "de"],
    ["English", t => t.lang === "en"],
    ["Code", t => t.lang === "code"],
  ];
  const usable = DATA.texts.filter(t => state.board !== "regular" || t.board === "regular");
  for (const [label, test] of groups) {
    const items = usable.filter(test);
    if (!items.length) continue;
    const g = document.createElement("optgroup");
    g.label = label;
    for (const t of items) g.append(new Option(t.title, t.id));
    sel.append(g);
  }
  const own = document.createElement("optgroup");
  own.label = "Your own";
  own.append(new Option("Paste your own text", "own"));
  sel.append(own);
  if (state.textId !== "own" && !usable.some(t => t.id === state.textId)) state.textId = usable[0].id;
  sel.value = state.textId;
}
function applyText() {
  const t = DATA.texts.find(x => x.id === state.textId);
  const src = $("textSource");
  src.textContent = "";
  const input = $<HTMLTextAreaElement>("textInput");
  if (!t) { input.value = store.get("tryout.ownText", ""); src.textContent = "Line breaks are kept and typed with Enter."; return; }
  input.value = t.text;
  if (/^https?:/.test(t.source)) {
    const a = document.createElement("a");
    a.href = t.source; a.textContent = t.source; a.target = "_blank"; a.rel = "noreferrer";
    src.append(a, ` (${t.license})`);
  } else src.textContent = `${t.source} (${t.license})`;
}

const keepLines = () => { const t = DATA.texts.find(x => x.id === state.textId); return t ? t.kind === "code" : true; };

// ---------- typing overlay ----------
let session: Session | null = null;
let plans: Plan[] = [];
let names: string[] = [];
let held = new Set<string>();
let onFinish: (() => void) | null = null;
let restartFn: (() => void) | null = null;

function openOverlay() { $("overlay").classList.add("open"); held.clear(); (document.activeElement as HTMLElement | null)?.blur(); }
function closeOverlay() { $("overlay").classList.remove("open"); session = null; rateFor = null; }

function startSession(rows: Cell[][], usedPlans: Plan[], usedNames: string[], finish: (() => void) | null, restart: () => void) {
  session = new Session(rows, usedPlans.length);
  plans = usedPlans; names = usedNames; onFinish = finish; restartFn = restart; rateFor = null;
  $("rate").classList.remove("open");
  $("result").textContent = "";
  $("typing").hidden = false;
  $("liveBoard").hidden = false;
  $("layerline").hidden = false;
  drawTyping();
  openOverlay();
}

function rowEl(cells: (Cell & { row: number })[], start: number, s: Session, next: boolean) {
  const wrap = document.createElement("div");
  wrap.className = next ? "tr next" : "tr";
  const keys = document.createElement("div");
  keys.className = "keys";
  const real = document.createElement("div");
  real.className = "real";
  cells.forEach((c, i) => {
    const idx = start + i;
    const k = document.createElement("span");
    k.textContent = c.press.label;
    const m = s.marks[idx];
    const cls: string[] = [];
    if (m) { cls.push(`m${m}`); if (c.press.label === " ") cls.push("blank"); }
    else if (c.press.kind !== "base" && c.press.kind !== "space") cls.push(`c-${c.press.kind}`);
    if (idx === s.pos) cls.push("cursor");
    k.className = cls.join(" ");
    if (plans.length > 1 && !m) k.style.borderBottom = `2px solid ${COLORS[c.layout % COLORS.length]}`;
    keys.append(k);
    const r = document.createElement("span");
    r.textContent = c.real;
    if (m) r.className = `m${m}`;
    real.append(r);
  });
  wrap.append(keys, real);
  return wrap;
}

function drawTyping() {
  const s = session;
  if (!s) return;
  const box = $("typing");
  box.textContent = "";
  const curRow = s.done ? s.rows.length - 1 : s.current.row;
  const startOf = (row: number) => s.rows.slice(0, row).reduce((n, r) => n + r.length, 0);
  for (const row of [curRow, curRow + 1]) {
    if (row >= s.rows.length) continue;
    const start = startOf(row);
    box.append(rowEl(s.cells.slice(start, start + s.rows[row].length), start, s, row !== curRow));
  }
  drawBar();
  drawBoard();
}

function drawBar() {
  const s = session!;
  const bar = $("topbar");
  bar.textContent = "";
  const li = s.done ? s.cells[s.cells.length - 1]?.layout ?? 0 : s.current.layout;
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.style.background = COLORS[li % COLORS.length];
  tag.textContent = names[li];
  const pct = document.createElement("span");
  pct.textContent = `${s.pos} / ${s.cells.length}`;
  bar.append(tag, pct);
  if (duel && !s.done) {
    const w = document.createElement("span");
    w.textContent = `Word ${duel.i + 1} of ${duel.words.length}`;
    bar.append(w);
  }
  s.stats.forEach((st, i) => {
    if (s.stats.length === 1 && !st.correct && !st.wrong) return;
    const x = document.createElement("span");
    x.textContent = `${s.stats.length > 1 ? names[i] + ": " : ""}${Math.round(wpm(st))} wpm, ${Math.round(accuracy(st) * 100)}%`;
    bar.append(x);
  });
}

function drawBoard() {
  const s = session!;
  const b = $("liveBoard");
  b.textContent = "";
  const line = $("layerline");
  line.textContent = "";
  if (s.done) { b.hidden = true; return; }
  b.hidden = false;
  const cell = s.current;
  const plan = plans[cell.layout];
  const isSym = cell.press.kind === "sym";
  const grid: (string | null)[][] = isSym ? plan.sym : gridOf(plan.layout).map(r => r.map(ch => (ch === "·" ? null : ch)));
  b.className = isSym ? "board sym" : "board";
  const rule = plan.layout.adaptive?.find(([p, , t]) => t === cell.real.toLowerCase() && p === (s.cells[s.pos - 1]?.real ?? "").toLowerCase());
  line.textContent = isSym ? "Sym layer" : cell.press.kind === "thumb" ? `${side(plan.layout)} thumb: ${plan.layout.thumb}` : cell.press.kind === "enter" ? "Enter" : cell.press.kind === "space" && cell.press.codes[0] === "Enter" ? `Space is on Enter (${plan.layout.thumb} has the Space key)` : cell.press.kind === "umlaut" ? "Umlaut on its vowel" : cell.press.kind === "adaptive" && rule ? `Adaptive key: after ${rule[0]}, the ${rule[1]} key types ${rule[2]}` : "";
  const firmware = state.board === "firmware";
  const qwertyShown = plan.layout.us === true;
  grid.forEach((row, r) => row.forEach((ch, c) => {
    if (c === 6) { const g = document.createElement("div"); g.className = "gap"; b.append(g); }
    const d = document.createElement("div");
    const code = keyAt(state.board, r, c);
    if (!ch && !code) { d.className = "none"; b.append(d); return; }
    d.textContent = ch ?? "";
    const small = document.createElement("small");
    if (!qwertyShown && !firmware) small.textContent = keyLabel(code);
    d.append(small);
    if (code && cell.press.codes.some(x => x === code)) d.classList.add("hit");
    if (qwertyShown && ch && cell.press.label.toLowerCase() === ch) d.classList.add("hit");
    const want = cell.press.kind === "adaptive" && rule ? rule[1] : cell.press.char?.toLowerCase();
    if (firmware && ch && want === ch) d.classList.add("hit");
    b.append(d);
  }));
}

function showSummary() {
  const s = session!;
  const box = $("result");
  box.textContent = "";
  $("typing").hidden = true;
  $("liveBoard").hidden = true;
  $("layerline").hidden = true;
  const t = document.createElement("table");
  const head = t.insertRow();
  for (const h of ["Layout", "wpm", "Accuracy", "Wrong keys"]) { const th = document.createElement("th"); th.textContent = h; if (h !== "Layout") th.className = "num"; head.append(th); }
  s.stats.forEach((st, i) => {
    const r = t.insertRow();
    [names[i], String(Math.round(wpm(st))), `${Math.round(accuracy(st) * 100)}%`, String(st.wrong)].forEach((v, j) => { const c = r.insertCell(); c.textContent = v; if (j) c.className = "num"; });
  });
  const p = document.createElement("p");
  p.className = "note";
  p.style.marginTop = "12px";
  p.textContent = "Speed on an unfamiliar layout mostly reflects how the mapping reads, so treat it as a rough signal.";
  box.append(t, p);
}

// ---------- duel ----------
interface Duel { words: Word[]; i: number; ratings: (number | null)[]; key: string; a: Layout; b: Layout; repeats: number }
let duel: Duel | null = null;
let rateFor: Duel | null = null;
const duelKey = (a: string, b: string, lang: string, board: string) => `tryout.duel.${board}.${lang}.${a}|${b}`;

function currentDuelKey(lang = $<HTMLSelectElement>("duelLang").value) {
  const [a, b] = state.picked;
  return a && b ? duelKey(a, b, lang, state.board) : null;
}

function startDuel() {
  const [a, b] = pickedLayouts();
  if (!a || !b) return;
  const lang = $<HTMLSelectElement>("duelLang").value as "en" | "de";
  const words = DATA.keyduel[lang];
  const key = currentDuelKey(lang)!;
  const ratings = store.get<(number | null)[]>(key, Array(words.length).fill(null));
  const first = ratings.findIndex(r => r === null);
  duel = { words, ratings, key, a, b, i: first < 0 ? 0 : first, repeats: +$<HTMLSelectElement>("duelRepeats").value };
  nextDuelWord();
}

function nextDuelWord() {
  const d = duel!;
  const ps = [planOf(d.a), planOf(d.b)];
  const rows = d.words[d.i].w;
  const cells: Cell[][] = [0, 1].map(li => buildRows(rows, [ps[li]], qwertyPlan(), { keepLines: false, repeats: d.repeats }).flat().map(c => ({ ...c, layout: li })));
  startSession(cells, ps, [`A: ${d.a.name}`, `B: ${d.b.name}`], showRating, nextDuelWord);
}

const RATINGS: [string, number, string][] = [["1", 2, "A clearly"], ["2", 1, "A slightly"], ["3", 0, "Same"], ["4", -1, "B slightly"], ["5", -2, "B clearly"]];

function showRating() {
  const d = duel!;
  rateFor = d;
  const box = $("rate");
  box.textContent = "";
  $("typing").hidden = true;
  $("liveBoard").hidden = true;
  $("layerline").hidden = true;
  const word = document.createElement("div");
  word.className = "word";
  word.textContent = d.words[d.i].w;
  const q = document.createElement("div");
  q.textContent = "Which felt better?";
  const opts = document.createElement("div");
  opts.className = "opts";
  for (const [k, value, label] of RATINGS) {
    const b = document.createElement("button");
    b.textContent = `${k}  ${label}`;
    b.onclick = () => rate(value);
    opts.append(b);
  }
  const again = document.createElement("button");
  again.textContent = "Tab  Type it again";
  again.onclick = () => { rateFor = null; nextDuelWord(); };
  opts.append(again);
  box.append(word, q, opts);
  box.classList.add("open");
}

function rate(value: number) {
  const d = duel!;
  d.ratings[d.i] = value;
  store.set(d.key, d.ratings);
  rateFor = null;
  const done = d.ratings.filter(r => r !== null).length;
  const nextOpen = d.ratings.findIndex(r => r === null);
  if (nextOpen < 0 || done === QUICK) { duel = null; closeOverlay(); renderDuelResults(); return; }
  d.i = nextOpen;
  nextDuelWord();
}

const pct = (x: number) => `${x > 0 ? "+" : ""}${Math.round(x * 100)}%`;
function scoreFor(lang: "en" | "de") {
  const key = currentDuelKey(lang);
  const words = DATA.keyduel[lang];
  const ratings = key ? store.get<(number | null)[]>(key, []) : [];
  return duelScore(ratings, words.map(w => w.weight));
}
function renderDuelResults() {
  const box = $("duelResults");
  box.textContent = "";
  const [a, b] = state.picked;
  if (!a || !b) { box.textContent = "Pick two layouts above."; box.className = "warn"; $("mixResult").textContent = ""; return; }
  box.className = "";
  const t = document.createElement("table");
  const head = t.insertRow();
  for (const h of ["List", "Rated", "Weighted", "Unweighted"]) { const th = document.createElement("th"); th.textContent = h; if (h !== "List") th.className = "num"; head.append(th); }
  for (const [lang, label] of [["de", "German"], ["en", "English"]] as const) {
    const s = scoreFor(lang);
    const r = t.insertRow();
    [label, `${s.n} / 100`, s.n ? pct(s.weighted) : "-", s.n ? pct(s.raw) : "-"].forEach((v, j) => { const c = r.insertCell(); c.textContent = v; if (j) c.className = "num"; });
  }
  const note = document.createElement("p");
  note.className = "note";
  note.style.marginTop = "8px";
  note.textContent = `Positive favours A (${a}), negative favours B (${b}). Ratings are kept per layout pair, list and keyboard.`;
  box.append(t, note);
  const de = scoreFor("de"), en = scoreFor("en");
  const share = Math.min(100, Math.max(0, +$<HTMLInputElement>("mixDe").value || 0)) / 100;
  $("mixResult").textContent = de.n && en.n ? `Weighted mix: ${pct(de.weighted * share + en.weighted * (1 - share))}` : "The mix appears once both lists have ratings.";
}

// ---------- keyboard ----------
const TYPING = /^(Key[A-Z]|Digit[0-9]|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|IntlBackslash|Space|Enter)$/;

window.addEventListener("keydown", e => {
  if (!$("overlay").classList.contains("open")) return;
  if (e.code === "Escape") { closeOverlay(); duel = null; renderDuelResults(); e.preventDefault(); return; }
  if (rateFor) {
    if (e.code === "Tab") { e.preventDefault(); rateFor = null; nextDuelWord(); return; }
    const hit = RATINGS.find(([k]) => e.code === `Digit${k}`);
    if (hit) { e.preventDefault(); rate(hit[1]); }
    return;
  }
  const s = session;
  const metaThumb = plans.some(p => p.thumbCode.startsWith("Meta") && p.layout.thumb);
  if (!s || (e.metaKey && !metaThumb) || e.ctrlKey && e.code !== "Backspace") return;
  const plan = !s.done ? plans[s.current.layout] : plans[0];
  if ((e.code === "ShiftLeft" && !plan?.leftShiftIsKey) || (e.code === "ShiftRight" && !plan?.rightShiftIsKey)) { held.add("shift:" + e.code); return; }
  // On the firmware board the keyboard already sends the layout's characters.
  const code = state.board === "firmware" ? (e.key === "Enter" ? "=\n" : [...e.key].length === 1 ? `=${e.key}` : e.code) : e.code;
  if (e.repeat) { e.preventDefault(); if (e.code !== "Backspace") return; }
  const expected = s.done ? null : s.current.press;
  const expectedHere = expected?.codes.includes(code);
  if (e.code === "Backspace" && !expectedHere) {
    e.preventDefault();
    if (s.done) { $("result").textContent = ""; $("typing").hidden = false; $("layerline").hidden = false; }
    s.back(e.altKey || e.ctrlKey);
    drawTyping();
    return;
  }
  const typingKey = state.board === "firmware" ? code.startsWith("=") : TYPING.test(code) || !!plan?.keys.has(code);
  if (!typingKey && !expectedHere) { if (e.code === "Tab") e.preventDefault(); return; }
  e.preventDefault();
  if (s.done) return;
  s.type(code, held.size > 0, performance.now());
  if (s.done) {
    drawTyping();
    if (onFinish) onFinish(); else showSummary();
    return;
  }
  drawTyping();
});
window.addEventListener("keyup", e => { held.delete("shift:" + e.code); });
window.addEventListener("blur", () => held.clear());

// ---------- wiring ----------
function render() {
  setSeg("mode", state.mode, v => { state.mode = v as typeof state.mode; if (v === "duel" && state.picked.length > 2) state.picked = state.picked.slice(0, 2); if (v === "duel" && state.picked.length < 2) { const fallback = allLayouts().find(l => l.name.startsWith("AdNW") && !state.picked.includes(l.name)); if (fallback) state.picked.push(fallback.name); } render(); });
  setSeg("board", state.board, v => { state.board = v as Board; renderTextSelect(); applyText(); render(); });
  const tk = $<HTMLSelectElement>("thumbKey");
  if (!tk.options.length) {
    tk.append(new Option("Auto: Space on split (space moves to Enter), left ⌘ on regular (right thumb: Enter, right ⌥)", "auto"));
    for (const [c, n] of THUMB_KEYS) tk.append(new Option(n, c));
    tk.onchange = () => { state.thumbKey = tk.value; store.set("tryout.thumbKey", tk.value); render(); };
  }
  tk.value = state.thumbKey;
  $("thumbLabel").hidden = state.board === "firmware";
  $("textPanel").hidden = state.mode !== "text";
  $("duelPanel").hidden = state.mode !== "duel";
  $("layoutsHeading").textContent = state.mode === "duel" ? "Layouts (pick A, then B)" : "Layouts (pick one, or several to compare)";
  $("compareLabel").hidden = state.picked.length < 2;
  renderChips();
  renderPreviews();
  renderWarnings();
  renderDuelResults();
  writeHash();
}

function startText() {
  const raw = $<HTMLTextAreaElement>("textInput").value;
  const layouts = pickedLayouts();
  if (!raw.trim() || !layouts.length) return;
  const ps = layouts.map(planOf);
  const opts = { keepLines: keepLines(), omit: $<HTMLSelectElement>("omit").value as "none", shuffle: $<HTMLSelectElement>("order").value === "shuffle", compare: $<HTMLSelectElement>("compare").value as Compare };
  const rows = buildRows(raw, ps, qwertyPlan(), opts);
  if (!rows.length) { $("warnings").textContent = "Every word was skipped by the Words setting."; return; }
  startSession(rows, ps, layouts.map(l => l.name), null, startText);
}

$("startText").onclick = startText;
$("startDuel").onclick = startDuel;
$("exit").onclick = () => { closeOverlay(); duel = null; renderDuelResults(); };
$("restart").onclick = () => restartFn?.();
$("resetDuel").onclick = () => {
  const key = currentDuelKey();
  if (key) { try { localStorage.removeItem(key); } catch { /* nothing stored */ } }
  renderDuelResults();
};
$("textSelect").onchange = e => { state.textId = (e.target as HTMLSelectElement).value; applyText(); render(); };
$("textInput").oninput = () => {
  if (state.textId === "own") store.set("tryout.ownText", $<HTMLTextAreaElement>("textInput").value);
  renderWarnings();
};
$("duelLang").onchange = () => { renderWarnings(); renderDuelResults(); };
$("mixDe").oninput = renderDuelResults;
$("customAdd").onclick = () => {
  const input = $<HTMLTextAreaElement>("customInput");
  const lines = input.value.split("\n").map(l => l.trimEnd()).filter(Boolean);
  if (lines.length < 3) { $("warnings").textContent = "A custom layout needs three rows."; return; }
  const name = `Custom ${state.custom.length + 1}`;
  const thumb = lines[3]?.trim();
  state.custom.push({ name, family: "your own", rows: lines.slice(0, 3), ...(thumb ? { thumb } : {}) });
  store.set("tryout.custom", state.custom);
  state.picked.push(name);
  if (state.mode === "duel" && state.picked.length > 2) state.picked.shift();
  input.value = "";
  render();
};

readHash();
renderTextSelect();
applyText();
render();
