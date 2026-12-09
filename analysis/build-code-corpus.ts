// Builds the code n-gram corpus (analysis/data/code_public) from public open-source repos, each pinned to a
// release commit so every run gives the same counts. Same format as the prose corpora; only aggregate counts
// are written, no source text. Clones go to analysis/.cache/repos (shallow, kept between runs).
// Usage: node analysis/build-code-corpus.ts
// The mix leans on TypeScript/TSX, then Lua, Rust, Go, shell and C, roughly what a web and Neovim user types.
import { existsSync, statSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const REPOS: [repo: string, ref: string, sha: string][] = [
  ["vitejs/vite", "v8.4.2", "e6dcf986d63006cf31fdaa3dc31fdfa4237f11b6"],
  ["tailwindlabs/tailwindcss", "v4.3.5", "9b2c925c19aae46ff4f9cf54a2fa6d2dbac7fa19"],
  ["shadcn-ui/ui", "shadcn@4.24.1", "a3ba5d44947e53034ac124f728e20b3b5b20e53f"],
  ["facebook/react", "v19.3.1", "61aa00df822d0eb76d0362eb8b6fdd3527693efe"],
  ["folke/lazy.nvim", "v11.17.5", "85c7ff3711b730b4030d03144f6db6375044ae82"],
  ["nvim-telescope/telescope.nvim", "v0.2.1", "3333a52ff548ba0a68af6d8da1e54f9cd96e9179"],
  ["BurntSushi/ripgrep", "16.0.0", "669cb4c755db20b26c3af3d923c042ae224c7496"],
  ["junegunn/fzf", "v0.75.0", "c7bf2b8eea25952dd257a466c0afa72faae206fb"],
  ["ohmyzsh/ohmyzsh", "master", "ee24ce51c7b898718ec5a250ce48f5a88ed01568"],
  ["jqlang/jq", "jq-1.8.2", "34f7186b86743a083a589741b6cea95293524108"],
];
const name = "code_public";
const cache = `${import.meta.dirname}/.cache/repos`;
const exts = /\.(ts|tsx|js|jsx|mjs|py|go|rs|sh|zsh|lua|sql|c|h|nix|css|html|svelte|vue)$/;
const skip = /(node_modules|dist|build|vendor|\.min\.|lock|generated|\.d\.ts|fixtures|__snapshots__)/;
const git = (cwd: string, ...a: string[]) => {
  const r = spawnSync("git", ["-C", cwd, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")} in ${cwd}: ${r.stderr}`);
  return r.stdout;
};

const n1 = new Map<string, number>(), n2 = new Map<string, number>(), n3 = new Map<string, number>();
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
let bytes = 0, files = 0;
const perRepoCap = 3_000_000;
for (const [repo, ref, sha] of REPOS) {
  const dir = `${cache}/${repo.replace("/", "__")}`;
  if (!existsSync(`${dir}/.git`)) { mkdirSync(dir, { recursive: true }); git(dir, "init", "-q"); git(dir, "remote", "add", "origin", `https://github.com/${repo}.git`); }
  const head = spawnSync("git", ["-C", dir, "rev-parse", "--verify", "-q", "HEAD^{commit}"], { encoding: "utf8" }).stdout.trim();
  if (head !== sha) {
    git(dir, "fetch", "-q", "--depth", "1", "origin", sha);
    git(dir, "checkout", "-q", "--detach", sha);
  }
  let used = 0;
  for (const f of git(dir, "ls-files").split("\n")) {
    if (!exts.test(f) || skip.test(f)) continue;
    const p = `${dir}/${f}`;
    let t: string; try { if (statSync(p).size > 200_000) continue; t = readFileSync(p, "utf8"); } catch { continue; }
    if (used + t.length > perRepoCap) break;
    used += t.length; bytes += t.length; files++;
    // Collapse indentation: it is auto-inserted by editors, nobody types it.
    const s = t.replace(/^[ \t]+/gm, "").replace(/[ \t]+/g, " ").replace(/\r?\n+/g, "\n");
    const ch = [...s];
    for (let i = 0; i < ch.length; i++) {
      bump(n1, ch[i]); if (i + 1 < ch.length) bump(n2, ch[i] + ch[i + 1]); if (i + 2 < ch.length) bump(n3, ch[i] + ch[i + 1] + ch[i + 2]);
    }
  }
  console.log(`${repo}@${ref}: ${(used / 1e6).toFixed(1)} MB`);
}
const out = `${import.meta.dirname}/data/${name}`;
mkdirSync(out, { recursive: true });
const dump = (m: Map<string, number>, min: number) => [...m].filter(([k, v]) => v >= min && !k.includes("\n")).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v} ${k}`).join("\n");
writeFileSync(`${out}/1-grams.txt`, dump(n1, 1));
writeFileSync(`${out}/2-grams.txt`, dump(n2, 2));
writeFileSync(`${out}/3-grams.txt`, dump(n3, 3));
console.log(`${name}: ${REPOS.length} repos, ${files} files, ${(bytes / 1e6).toFixed(1)} MB`);
