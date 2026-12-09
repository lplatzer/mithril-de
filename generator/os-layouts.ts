// The Windows input source for the split boards: stock US plus the Right Alt keys the Mithril firmware sends.
// generator/mithril.ts writes it to os/windows/lplatzer-us-umlaut.klc; MSKLC builds the installer from that file.
type Phys = { id: string; sc: string; vk: string; us: string; usS: string };
const P = (id: string, sc: string, vk: string, us: string, usS: string): Phys => ({ id, sc, vk, us, usS });
const phys: Phys[] = [
  P("`", "29", "OEM_3", "`", "~"), P("1", "02", "1", "1", "!"), P("2", "03", "2", "2", "@"), P("3", "04", "3", "3", "#"), P("4", "05", "4", "4", "$"), P("5", "06", "5", "5", "%"), P("6", "07", "6", "6", "^"), P("7", "08", "7", "7", "&"), P("8", "09", "8", "8", "*"), P("9", "0a", "9", "9", "("), P("0", "0b", "0", "0", ")"), P("-", "0c", "OEM_MINUS", "-", "_"), P("=", "0d", "OEM_PLUS", "=", "+"),
  P("q", "10", "Q", "q", "Q"), P("w", "11", "W", "w", "W"), P("e", "12", "E", "e", "E"), P("r", "13", "R", "r", "R"), P("t", "14", "T", "t", "T"), P("y", "15", "Y", "y", "Y"), P("u", "16", "U", "u", "U"), P("i", "17", "I", "i", "I"), P("o", "18", "O", "o", "O"), P("p", "19", "P", "p", "P"), P("[", "1a", "OEM_4", "[", "{"), P("]", "1b", "OEM_6", "]", "}"),
  P("a", "1e", "A", "a", "A"), P("s", "1f", "S", "s", "S"), P("d", "20", "D", "d", "D"), P("f", "21", "F", "f", "F"), P("g", "22", "G", "g", "G"), P("h", "23", "H", "h", "H"), P("j", "24", "J", "j", "J"), P("k", "25", "K", "k", "K"), P("l", "26", "L", "l", "L"), P(";", "27", "OEM_1", ";", ":"), P("'", "28", "OEM_7", "'", '"'), P("\\", "2b", "OEM_5", "\\", "|"),
  P("<", "56", "OEM_102", "\\", "|"), P("z", "2c", "Z", "z", "Z"), P("x", "2d", "X", "x", "X"), P("c", "2e", "C", "c", "C"), P("v", "2f", "V", "v", "V"), P("b", "30", "B", "b", "B"), P("n", "31", "N", "n", "N"), P("m", "32", "M", "m", "M"), P(",", "33", "OEM_COMMA", ",", "<"), P(".", "34", "OEM_PERIOD", ".", ">"), P("/", "35", "OEM_2", "/", "?"),
];
// Windows .klc: MSKLC source files must be UTF-16LE with a BOM.
const klcChar = (c: string) => { if (!c) return "-1"; if (c.length === 1 && /[a-zA-Z0-9]/.test(c)) return c; return c.codePointAt(0)!.toString(16).padStart(4, "0"); };
type Row = { sc: string; vk: string; cap: string; n: string; s: string; ctl?: string; ag: string; sag: string };
function klc(desc: string, kbdId: string, rows: Row[]) {
  const lines = rows.map(r => [r.sc, r.vk, r.cap, klcChar(r.n), klcChar(r.s), r.ctl ?? "-1", klcChar(r.ag), klcChar(r.sag)].join("\t"));
  const text = `KBD\t${kbdId}\t"${desc}"\r\n\r\nCOPYRIGHT\t"(c) lplatzer"\r\n\r\nCOMPANY\t"lplatzer"\r\n\r\nLOCALENAME\t"en-US"\r\n\r\nLOCALEID\t"00000409"\r\n\r\nVERSION\t1.0\r\n\r\nSHIFTSTATE\r\n\r\n0\t//Column 4\r\n1\t//Column 5 : Shft\r\n2\t//Column 6 :       Ctrl\r\n6\t//Column 7 :       Ctrl Alt\r\n7\t//Column 8 : Shft  Ctrl Alt\r\n\r\nLAYOUT\t\t;\r\n\r\n//SC\tVK_\tCap\t0\t1\t2\t6\t7\r\n` +
    lines.join("\r\n") + `\r\n39\tSPACE\t0\t0020\t0020\t0020\t-1\t-1\r\n53\tDECIMAL\t0\t002e\t002e\t-1\t-1\t-1\r\n\r\nKEYNAME\r\n\r\n01\tEsc\r\n0e\tBackspace\r\n0f\tTab\r\n1c\tEnter\r\n1d\tCtrl\r\n2a\tShift\r\n36\t"Right Shift"\r\n38\tAlt\r\n3a\t"Caps Lock"\r\n39\tSpace\r\n\r\nKEYNAME_EXT\r\n\r\n38\tAltGr\r\n\r\nDESCRIPTIONS\r\n\r\n0409\t${desc}\r\n\r\nLANGUAGENAMES\r\n\r\n0409\tEnglish (United States)\r\n\r\nENDKBD\r\n`;
  return Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")]);
}
const CTL: Record<string, string> = { "[": "001b", "]": "001d", "\\": "001c", "<": "001c" };
// € and § sit on Right Alt+5 and Shift+Right Alt+S, where the Mithril firmware sends them, and also on Right Alt+E and
// Right Alt+3 as in lplatzer-layout on macOS. MSKLC warns about the duplicates; they are intended.
export function klcSplit() {
  const usAlt: Record<string, [string, string]> = { a: ["ä", "Ä"], o: ["ö", "Ö"], u: ["ü", "Ü"], s: ["ß", "§"], e: ["€", ""], "3": ["§", ""], "5": ["€", ""] };
  return klc("US with AltGr umlauts (Moonlander, Voyager)", "lpusuml", phys.map(p => ({ sc: p.sc, vk: p.vk, cap: /^[a-z]$/.test(p.id) ? "1" : "0", n: p.us, s: p.usS, ctl: CTL[p.id], ag: usAlt[p.id]?.[0] ?? "", sag: usAlt[p.id]?.[1] ?? "" })));
}
