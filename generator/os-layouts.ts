// The OS input sources for the split boards: stock US plus a Right Alt layer (Windows AltGr, macOS Option, Linux
// level 3) with umlauts, ß and the symbols below. One table feeds all three; generator/mithril.ts writes
//   os/macos/lplatzer-layout.keylayout   (copy to ~/Library/Keyboard Layouts)
//   os/windows/lplatzer-us-umlaut.klc    (MSKLC builds the lpusuml installers from it)
//   os/linux/lplatzer-us-umlaut          (XKB symbols, for ~/.config/xkb/symbols)
// and generator/check.ts checks that the committed files match.

// ---------- the Right Alt layer ----------
// Key (by its US character) → [Right Alt, Shift+Right Alt]. "" leaves the key empty on that level.
// ä ö ü ß § € sit where the Mithril firmware sends them (Right Alt+a/o/u/s, Shift+Right Alt+S, Right Alt+5); € and §
// are also on Right Alt+E and Right Alt+3. The rest follow the US Mac layout where that key is free.
export const ALT: Record<string, [string, string]> = {
  a: ["ä", "Ä"], o: ["ö", "Ö"], u: ["ü", "Ü"], s: ["ß", "§"], b: ["", "ẞ"],
  e: ["€", ""], "5": ["€", ""], "3": ["§", "³"], "2": ["™", "²"], "4": ["®", "£"], y: ["¥", ""], g: ["©", ""],
  c: ["ç", "Ç"], x: ["×", ""], m: ["µ", ""], "=": ["≠", "±"], "8": ["", "°"], ",": ["≤", "←"], ".": ["≥", "→"],
  "-": ["–", "—"], ";": ["…", ""], "[": ["„", "“"], "]": ["‚", "‘"], "\\": ["«", "»"],
};
// Dead keys, on Right Alt only: the plain ' ` ^ keys stay normal, so "a is still two keystrokes.
// Key → accent; the accent then combines with the next letter, and Space types the accent itself.
export const DEAD: Record<string, string> = { "'": "´", "`": "`", "6": "^" };
export const COMBINE: Record<string, Record<string, string>> = {
  "´": { a: "á", e: "é", i: "í", o: "ó", u: "ú", y: "ý", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú", Y: "Ý" },
  "`": { a: "à", e: "è", i: "ì", o: "ò", u: "ù", A: "À", E: "È", I: "Ì", O: "Ò", U: "Ù" },
  "^": { a: "â", e: "ê", i: "î", o: "ô", u: "û", A: "Â", E: "Ê", I: "Î", O: "Ô", U: "Û" },
};

// ---------- physical keys ----------
// id (US character), Windows scan code and virtual key, macOS key code (-1: none), XKB key name, US base and Shift.
type Phys = { id: string; sc: string; vk: string; mac: number; xkb: string; us: string; usS: string };
const P = (id: string, sc: string, vk: string, mac: number, xkb: string, us: string, usS: string): Phys => ({ id, sc, vk, mac, xkb, us, usS });
const phys: Phys[] = [
  P("`", "29", "OEM_3", 50, "TLDE", "`", "~"), P("1", "02", "1", 18, "AE01", "1", "!"), P("2", "03", "2", 19, "AE02", "2", "@"), P("3", "04", "3", 20, "AE03", "3", "#"), P("4", "05", "4", 21, "AE04", "4", "$"), P("5", "06", "5", 23, "AE05", "5", "%"), P("6", "07", "6", 22, "AE06", "6", "^"), P("7", "08", "7", 26, "AE07", "7", "&"), P("8", "09", "8", 28, "AE08", "8", "*"), P("9", "0a", "9", 25, "AE09", "9", "("), P("0", "0b", "0", 29, "AE10", "0", ")"), P("-", "0c", "OEM_MINUS", 27, "AE11", "-", "_"), P("=", "0d", "OEM_PLUS", 24, "AE12", "=", "+"),
  P("q", "10", "Q", 12, "AD01", "q", "Q"), P("w", "11", "W", 13, "AD02", "w", "W"), P("e", "12", "E", 14, "AD03", "e", "E"), P("r", "13", "R", 15, "AD04", "r", "R"), P("t", "14", "T", 17, "AD05", "t", "T"), P("y", "15", "Y", 16, "AD06", "y", "Y"), P("u", "16", "U", 32, "AD07", "u", "U"), P("i", "17", "I", 34, "AD08", "i", "I"), P("o", "18", "O", 31, "AD09", "o", "O"), P("p", "19", "P", 35, "AD10", "p", "P"), P("[", "1a", "OEM_4", 33, "AD11", "[", "{"), P("]", "1b", "OEM_6", 30, "AD12", "]", "}"),
  P("a", "1e", "A", 0, "AC01", "a", "A"), P("s", "1f", "S", 1, "AC02", "s", "S"), P("d", "20", "D", 2, "AC03", "d", "D"), P("f", "21", "F", 3, "AC04", "f", "F"), P("g", "22", "G", 5, "AC05", "g", "G"), P("h", "23", "H", 4, "AC06", "h", "H"), P("j", "24", "J", 38, "AC07", "j", "J"), P("k", "25", "K", 40, "AC08", "k", "K"), P("l", "26", "L", 37, "AC09", "l", "L"), P(";", "27", "OEM_1", 41, "AC10", ";", ":"), P("'", "28", "OEM_7", 39, "AC11", "'", '"'), P("\\", "2b", "OEM_5", 42, "BKSL", "\\", "|"),
  P("<", "56", "OEM_102", -1, "LSGT", "\\", "|"), P("z", "2c", "Z", 6, "AB01", "z", "Z"), P("x", "2d", "X", 7, "AB02", "x", "X"), P("c", "2e", "C", 8, "AB03", "c", "C"), P("v", "2f", "V", 9, "AB04", "v", "V"), P("b", "30", "B", 11, "AB05", "b", "B"), P("n", "31", "N", 45, "AB06", "n", "N"), P("m", "32", "M", 46, "AB07", "m", "M"), P(",", "33", "OEM_COMMA", 43, "AB08", ",", "<"), P(".", "34", "OEM_PERIOD", 47, "AB09", ".", ">"), P("/", "35", "OEM_2", 44, "AB10", "/", "?"),
];
const letter = (c: string) => /^[a-z]$/.test(c);

// ---------- Windows .klc ----------
// MSKLC source files must be UTF-16LE with a BOM. A dead key is its accent followed by "@".
const klcChar = (c: string) => { if (!c) return "-1"; if (c.length === 1 && /[a-zA-Z0-9]/.test(c)) return c; return hex(c); };
const hex = (c: string) => c.codePointAt(0)!.toString(16).padStart(4, "0");
const CTL: Record<string, string> = { "[": "001b", "]": "001d", "\\": "001c", "<": "001c" };
const DEAD_NAME: Record<string, string> = { "´": "ACUTE ACCENT", "`": "GRAVE ACCENT", "^": "CIRCUMFLEX ACCENT" };
export function klcSplit() {
  const desc = "US with AltGr umlauts (Moonlander, Voyager)", kbdId = "lpusuml";
  const lines = phys.map(p => {
    const [ag, sag] = ALT[p.id] ?? ["", ""], dead = DEAD[p.id];
    return [p.sc, p.vk, letter(p.id) ? "1" : "0", klcChar(p.us), klcChar(p.usS), CTL[p.id] ?? "-1", dead ? `${hex(dead)}@` : klcChar(ag), klcChar(sag)].join("\t");
  });
  const deadkeys = Object.values(DEAD).map(acc => `DEADKEY\t${hex(acc)}\r\n\r\n` +
    Object.entries(COMBINE[acc]).map(([b, c]) => `${hex(b)}\t${hex(c)}\t// ${b} -> ${c}`).join("\r\n") + `\r\n0020\t${hex(acc)}\t//   -> ${acc}\r\n\r\n`).join("");
  const text = `KBD\t${kbdId}\t"${desc}"\r\n\r\nCOPYRIGHT\t"(c) lplatzer"\r\n\r\nCOMPANY\t"lplatzer"\r\n\r\nLOCALENAME\t"en-US"\r\n\r\nLOCALEID\t"00000409"\r\n\r\nVERSION\t1.0\r\n\r\nSHIFTSTATE\r\n\r\n0\t//Column 4\r\n1\t//Column 5 : Shft\r\n2\t//Column 6 :       Ctrl\r\n6\t//Column 7 :       Ctrl Alt\r\n7\t//Column 8 : Shft  Ctrl Alt\r\n\r\nLAYOUT\t\t;\r\n\r\n//SC\tVK_\tCap\t0\t1\t2\t6\t7\r\n` +
    lines.join("\r\n") + `\r\n39\tSPACE\t0\t0020\t0020\t0020\t-1\t-1\r\n53\tDECIMAL\t0\t002e\t002e\t-1\t-1\t-1\r\n\r\n` + deadkeys +
    `KEYNAME\r\n\r\n01\tEsc\r\n0e\tBackspace\r\n0f\tTab\r\n1c\tEnter\r\n1d\tCtrl\r\n2a\tShift\r\n36\t"Right Shift"\r\n38\tAlt\r\n3a\t"Caps Lock"\r\n39\tSpace\r\n\r\nKEYNAME_EXT\r\n\r\n38\tAltGr\r\n\r\n` +
    (Object.keys(DEAD).length ? `KEYNAME_DEAD\r\n\r\n` + Object.values(DEAD).map(acc => `${hex(acc)}\t"${DEAD_NAME[acc]}"`).join("\r\n") + `\r\n\r\n` : "") +
    `DESCRIPTIONS\r\n\r\n0409\t${desc}\r\n\r\nLANGUAGENAMES\r\n\r\n0409\tEnglish (United States)\r\n\r\nENDKBD\r\n`;
  return Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")]);
}

// ---------- macOS .keylayout ----------
// Key maps: 0 plain, 1 Shift, 2 Option, 3 Shift+Option, 4 Command, 5 Caps Lock, 6 Control (the default).
// Keys outside the typing area, as in the earlier hand-made (Ukelele) file: [code, output]. Keypad keys and Space
// type nothing with Option or Control.
const MAC_OTHER: [number, string][] = [
  [36, "\r"], [48, "\t"], [49, " "], [51, "\b"], [53, "\x1b"], [64, "\x10"], [65, ""], [66, "\x1d"], [67, "*"], [69, "+"], [70, "\x1c"], [71, "\x1b"], [72, "\x1f"],
  [75, "/"], [76, "\x03"], [77, "\x1e"], [78, "-"], [79, "\x10"], [80, "\x10"], [81, "="], [82, "0"], [83, "1"], [84, "2"], [85, "3"], [86, "4"], [87, "5"], [88, "6"], [89, "7"], [91, "8"], [92, "9"],
  [96, "\x10"], [97, "\x10"], [98, "\x10"], [99, "\x10"], [100, "\x10"], [101, "\x10"], [103, "\x10"], [105, "\x10"], [106, "\x10"], [107, "\x10"], [109, "\x10"], [111, "\x10"], [113, "\x10"],
  [114, "\x05"], [115, "\x01"], [116, "\x0b"], [117, "\x7f"], [118, "\x10"], [119, "\x04"], [120, "\x10"], [121, "\x0c"], [122, "\x10"], [123, "\x1c"], [124, "\x1d"], [125, "\x1f"], [126, "\x1e"],
];
const MAC_QUIET = new Set([49, 65, 67, 69, 75, 78, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92]); // empty with Option or Control
const xml = (s: string) => [...s].map(c => /[\x00-\x1f\x7f"'&<>]/.test(c) ? `&#x${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")};` : c).join("");
export function keylayout() {
  // Keys that combine with a dead key carry an action in the maps that type their letter (plain, Shift, Caps Lock).
  const accents = Object.values(DEAD);
  const combines = (c: string) => accents.some(acc => c in COMBINE[acc]);
  const actions = new Map<string, string>();
  const keyEl = (code: number, out: string) => {
    if ((out === " " && accents.length) || combines(out)) {
      const id = out === " " ? "space" : out;
      actions.set(id, `            <when state="none" output="${xml(out)}"/>\n` + accents.flatMap(acc => out === " " ? [[acc, acc]] : out in COMBINE[acc] ? [[acc, COMBINE[acc][out]]] : [])
        .map(([acc, c]) => `            <when state="${xml(acc)}" output="${xml(c)}"/>`).join("\n"));
      return `            <key code="${code}" action="${xml(id)}"/>`;
    }
    return `            <key code="${code}" output="${xml(out)}"/>`;
  };
  const maps = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const keys: [number, string][] = [];
    for (const p of phys) {
      if (p.mac < 0) continue;
      const alt = ALT[p.id] ?? ["", ""];
      if (i === 2 && DEAD[p.id]) { keys.push([p.mac, `dead:${DEAD[p.id]}`]); continue; }
      keys.push([p.mac, [p.us, p.usS, alt[0], alt[1], p.us, letter(p.id) ? p.usS : p.us, ""][i]]);
    }
    for (const [code, out] of MAC_OTHER) keys.push([code, (i === 2 || i === 3 || i === 6) && MAC_QUIET.has(code) ? "" : out]);
    keys.sort((a, b) => a[0] - b[0]);
    const body = keys.map(([code, out]) => out.startsWith("dead:") ? `            <key code="${code}" action="dead${xml(out.slice(5))}"/>` : [0, 1, 5].includes(i) ? keyEl(code, out) : `            <key code="${code}" output="${xml(out)}"/>`);
    return `        <keyMap index="${i}">\n${body.join("\n")}\n        </keyMap>`;
  });
  for (const acc of Object.values(DEAD)) actions.set(`dead${acc}`, `            <when state="none" next="${xml(acc)}"/>`);
  const mods = ["", "anyShift", "anyOption", "anyShift caps? anyOption", "command", "caps", "anyControl"];
  const jis: [number, number][] = [[18, 18], [21, 23], [30, 30], [33, 33], [36, 36], [194, 194], [197, 197], [200, 201], [206, 207]];
  return `<?xml version="1.1" encoding="UTF-8"?>
<!DOCTYPE keyboard SYSTEM "file://localhost/System/Library/DTDs/KeyboardLayout.dtd">
<!--Generated by generator/mithril.ts from generator/os-layouts.ts; edit the table there, not this file.-->
<keyboard group="126" id="-10931" name="lplatzer-layout" maxout="1">
    <layouts>
        <layout first="0" last="17" mapSet="ANSI" modifiers="Modifiers"/>
${jis.map(([f, l]) => `        <layout first="${f}" last="${l}" mapSet="JIS" modifiers="Modifiers"/>`).join("\n")}
    </layouts>
    <modifierMap id="Modifiers" defaultIndex="6">
${mods.map((m, i) => `        <keyMapSelect mapIndex="${i}">\n            <modifier keys="${m}"/>\n        </keyMapSelect>`).join("\n")}
    </modifierMap>
    <keyMapSet id="ANSI">
${maps.join("\n")}
    </keyMapSet>
    <keyMapSet id="JIS">
${[0, 1, 2, 3, 4, 5, 6].map(i => `        <keyMap index="${i}" baseMapSet="ANSI" baseIndex="${i}">\n            <key code="512" output=""/>\n        </keyMap>`).join("\n")}
    </keyMapSet>
    <actions>
${[...actions].map(([id, whens]) => `        <action id="${xml(id)}">\n${whens}\n        </action>`).join("\n")}
    </actions>
    <terminators>
${Object.values(DEAD).map(acc => `        <when state="${xml(acc)}" output="${xml(acc)}"/>`).join("\n")}
    </terminators>
</keyboard>
`;
}

// ---------- Linux XKB symbols ----------
// Level 3 is Right Alt (level3(ralt_switch)). Hyprland: kb_layout = lplatzer-us-umlaut.
const XKB_DEAD: Record<string, string> = { "´": "dead_acute", "`": "dead_grave", "^": "dead_circumflex" };
const XKB_ASCII: Record<string, string> = { "`": "grave", "~": "asciitilde", "1": "1", "!": "exclam", "2": "2", "@": "at", "3": "3", "#": "numbersign", "4": "4", "$": "dollar", "5": "5", "%": "percent", "6": "6", "^": "asciicircum", "7": "7", "&": "ampersand", "8": "8", "*": "asterisk", "9": "9", "(": "parenleft", "0": "0", ")": "parenright", "-": "minus", "_": "underscore", "=": "equal", "+": "plus", "[": "bracketleft", "{": "braceleft", "]": "bracketright", "}": "braceright", ";": "semicolon", ":": "colon", "'": "apostrophe", "\"": "quotedbl", "\\": "backslash", "|": "bar", ",": "comma", "<": "less", ".": "period", ">": "greater", "/": "slash", "?": "question" };
const sym = (c: string) => !c ? "NoSymbol" : XKB_ASCII[c] ?? (/^[a-zA-Z]$/.test(c) ? c : `U${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`);
export function xkbSymbols() {
  const keys = phys.filter(p => ALT[p.id] || DEAD[p.id]).map(p => {
    const [ag, sag] = ALT[p.id] ?? ["", ""];
    return `    key <${p.xkb}> { [ ${sym(p.us)}, ${sym(p.usS)}, ${DEAD[p.id] ? XKB_DEAD[DEAD[p.id]] : sym(ag)}, ${sym(sag)} ] };`;
  });
  return `// US with Right Alt umlauts and symbols, generated by generator/mithril.ts from generator/os-layouts.ts.
// Install: copy to ~/.config/xkb/symbols/lplatzer-us-umlaut, then use it as the layout (Hyprland: kb_layout = lplatzer-us-umlaut).
default partial alphanumeric_keys
xkb_symbols "basic" {
    include "us(basic)"
    name[Group1] = "English (US, Mithril DE umlauts)";

${keys.join("\n")}

    include "level3(ralt_switch)"
};
`;
}
