// Checks the Windows input source written by generator/mithril.ts before MSKLC sees it.
// Run: node generator/check.ts
import { readFileSync } from "node:fs";
import { klcSplit } from "./os-layouts.ts";
const root = `${import.meta.dirname}/..`;
const f = "lplatzer-us-umlaut";
let bad = 0;
const b = readFileSync(`${root}/os/windows/${f}.klc`);
if (!b.equals(klcSplit())) { console.log("STALE", f, "differs from the generator; run node generator/mithril.ts"); bad++; }
if (b[0] !== 0xff || b[1] !== 0xfe) { console.log("BOM", f); bad++; }
const t = b.subarray(2).toString("utf16le");
const lay = t.split("//SC")[1].split("KEYNAME")[0].split("\r\n").slice(1).filter(Boolean);
const vks = lay.map(l => l.split("\t")[1]), scs = lay.map(l => l.split("\t")[0]);
const dup = (a: string[]) => a.filter((v, i) => a.indexOf(v) !== i);
if (dup(vks).length || dup(scs).length) { console.log("KLC DUP", f, dup(vks), dup(scs)); bad++; }
if (lay.some(l => l.split("\t").length !== 8)) { console.log("KLC COLS", f); bad++; }
console.log(f, lay.length, "rows; sample", lay.find(l => l.startsWith("1f")));
console.log(bad ? `${bad} problems` : "all checks passed");
process.exit(bad ? 1 : 0);
