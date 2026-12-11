// Checks the OS input sources written by generator/mithril.ts: all three match the generator, and the Windows
// file is well-formed before MSKLC sees it.
// Run: node generator/check.ts
import { readFileSync } from "node:fs";
import { klcSplit, keylayout, xkbSymbols } from "./os-layouts.ts";
const root = `${import.meta.dirname}/..`;
const f = "lplatzer-us-umlaut";
let bad = 0;
for (const [path, want] of [["os/macos/lplatzer-layout.keylayout", keylayout()], ["os/linux/lplatzer-us-umlaut", xkbSymbols()]] as const)
  if (readFileSync(`${root}/${path}`, "utf8") !== want) { console.log("STALE", path, "differs from the generator; run node generator/mithril.ts"); bad++; }
const b = readFileSync(`${root}/os/windows/${f}.klc`);
if (!b.equals(klcSplit())) { console.log("STALE", f, "differs from the generator; run node generator/mithril.ts"); bad++; }
if (b[0] !== 0xff || b[1] !== 0xfe) { console.log("BOM", f); bad++; }
const t = b.subarray(2).toString("utf16le");
const lay = t.split("//SC")[1].split(/\r\n(?:DEADKEY|KEYNAME)/)[0].split("\r\n").slice(1).filter(Boolean);
// Every dead key in the layout ("00b4@") needs a DEADKEY section and a KEYNAME_DEAD name.
for (const d of new Set(lay.flatMap(l => l.split("\t")).filter(x => x.endsWith("@")).map(x => x.slice(0, -1))))
  if (!t.includes(`DEADKEY\t${d}\r\n`) || !new RegExp(`KEYNAME_DEAD[\\s\\S]*\\r\\n${d}\\t"`).test(t)) { console.log("KLC DEAD", f, d); bad++; }
const vks = lay.map(l => l.split("\t")[1]), scs = lay.map(l => l.split("\t")[0]);
const dup = (a: string[]) => a.filter((v, i) => a.indexOf(v) !== i);
if (dup(vks).length || dup(scs).length) { console.log("KLC DUP", f, dup(vks), dup(scs)); bad++; }
if (lay.some(l => l.split("\t").length !== 8)) { console.log("KLC COLS", f); bad++; }
console.log(f, lay.length, "rows; sample", lay.find(l => l.startsWith("1f")));
console.log(bad ? `${bad} problems` : "all checks passed");
process.exit(bad ? 1 : 0);
