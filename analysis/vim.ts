// Neovim command comfort: effort and same-finger penalty for common normal-mode sequences.
// Weights are an ESTIMATE of relative use for a LazyVim user, not measured data. To replace
// them with real numbers, record a session with `nvim -w keylog` and tally the sequences.
import { type Assign, POS, idxOf, keyId } from "./engine.ts";
export const VIM: [string, number][] = [
  // single-key motions/actions. j,k,h,l are handled on the Nav layer so are excluded.
  ["w", 30], ["b", 24], ["e", 14], ["f", 14], ["t", 7], ["s", 12], ["n", 14], ["o", 9], ["i", 16], ["a", 12],
  ["u", 12], ["p", 12], ["x", 9], ["v", 9], ["g", 3], ["y", 2], ["c", 1], ["d", 1], ["r", 3],
  // operators + text objects / motions
  ["dd", 14], ["yy", 10], ["cc", 3], ["gg", 10], ["ciw", 12], ["diw", 6], ["yiw", 6], ["viw", 4], ["vip", 4], ["yip", 3], ["dip", 3], ["cw", 7],
  ["dw", 5], ["ce", 3], ["de", 3], ["db", 3], ["ct", 3], ["dt", 3], ["cf", 2], ["df", 2], ["ci", 4], ["ca", 2], ["da", 3], ["yi", 3], ["ya", 2],
  ["gd", 12], ["gr", 5], ["gcc", 6], ["gc", 4], ["gI", 1], ["zz", 5], ["zt", 2], ["zb", 1], ["za", 2], ["q", 2], ["wq", 2],
];
export function vimCost(a: Assign) {
  let cost = 0, weight = 0, sfbW = 0;
  const pinkyWeight = { hits: 0 };
  for (const [seq, w] of VIM) {
    let c = 0; const ks = [...seq.toLowerCase()].map(ch => a[idxOf(ch)]);
    if (ks.some(k => k < 0)) { cost += w * 6; weight += w; continue; }
    ks.forEach((k, i) => {
      const p = POS[k]; c += p.eff;
      if (p.finger === 0) pinkyWeight.hits += w;
      if (i) { const q = POS[ks[i - 1]]; if (q.hand === p.hand && q.finger === p.finger && ks[i - 1] !== k) { c += 2.5; sfbW += w; } }
    });
    cost += w * c; weight += w;
  }
  return { cost: cost / weight, sfbPct: 100 * sfbW / weight, pinkyPct: 100 * pinkyWeight.hits / weight };
}
