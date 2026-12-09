// Downloads the latest revision of your Oryx layouts into oryx/<geometry>/. generator/mithril.ts builds on them.
// Usage: node generator/fetch-oryx.ts                      fetches every layout in oryx/layouts.json
//        node generator/fetch-oryx.ts <layout id> <geometry>  adds a layout (geometry: moonlander or voyager) and fetches it
// The layout id is the part after /layouts/ in the Oryx URL, e.g. configure.zsa.io/voyager/layouts/AbCdE/latest/0.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const list = `${import.meta.dirname}/../oryx/layouts.json`;
const layouts: Record<string, string> = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : { moonlander: "PYL6L" };
const [newId, newGeometry] = process.argv.slice(2);
if (newId) {
  if (newGeometry !== "moonlander" && newGeometry !== "voyager") throw new Error("usage: node generator/fetch-oryx.ts <layout id> moonlander|voyager");
  layouts[newGeometry] = newId;
}
mkdirSync(`${import.meta.dirname}/../oryx`, { recursive: true });
writeFileSync(list, JSON.stringify(layouts, null, 2) + "\n");

const query = `query getLayout($hashId: String!, $revisionId: String!, $geometry: String) {
  layout(hashId: $hashId, geometry: $geometry, revisionId: $revisionId) { title revision { hashId qmkVersion title createdAt } } }`;
for (const [geometry, id] of Object.entries(layouts)) {
  const res = await fetch("https://oryx.zsa.io/graphql", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { hashId: id, geometry, revisionId: "latest" } }),
  });
  const rev = (await res.json()).data?.layout?.revision as { hashId: string; qmkVersion: string; title: string; createdAt: string } | undefined;
  if (!rev) throw new Error(`Oryx returned no revision for ${id}/${geometry} (HTTP ${res.status})`);

  const tmp = mkdtempSync(`${tmpdir()}/oryx-`);
  const zip = await fetch(`https://oryx.zsa.io/source/${rev.hashId}`);
  if (!zip.ok) throw new Error(`source download failed: HTTP ${zip.status}`);
  writeFileSync(`${tmp}/src.zip`, new Uint8Array(await zip.arrayBuffer()));
  if (spawnSync("unzip", ["-q", "-o", `${tmp}/src.zip`, "-d", tmp]).status !== 0) throw new Error("unzip failed");
  const srcDir = readdirSync(tmp).find(d => d.endsWith("_source"));
  if (!srcDir) throw new Error("no *_source folder in the Oryx zip");

  const out = `${import.meta.dirname}/../oryx/${geometry}`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(`${tmp}/${srcDir}`)) copyFileSync(`${tmp}/${srcDir}/${f}`, `${out}/${f}`);
  writeFileSync(`${out}/REVISION`, `layout ${id}, revision ${rev.hashId} "${rev.title}", ${rev.createdAt}, firmware ${rev.qmkVersion}\n`);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`oryx/${geometry}: ${id} revision ${rev.hashId} "${rev.title}" (firmware ${rev.qmkVersion})`);
}
