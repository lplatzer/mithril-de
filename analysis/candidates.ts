// The three layouts still in the running, in full.ts format. tryout/build.ts reads these too,
// so the try-out page types exactly what was scored.
import type { Spec } from "./full.ts";

// Shift on a base key: , and . use the firmware's key overrides, the rest are the US shifted characters.
export const SHIFT = { ",": ";", ".": ":", "'": "\"", "-": "_", "/": "?" };

export const ENDEU_Y: Spec = {
  name: "EnDeu-Y",
  rows: ["· q . o u ü v d c l f ß", "· h a e i , g t r n s j", "· k ä ö y x b p m w z '"],
  thumbs: ["␣", "NAV", "SYM", "·"], shift: SHIFT,
};
// Hands Down Vibranium-vv (moutis/HandsDown vv-config.h) with umlauts, ß, z, q and punctuation placed by
// analysis/variants.ts, then z↔x so z gets the pinky key. One adaptive key: a, then the ö key, types "au".
export const VIBRANIUM: Spec = {
  name: "Vibranium-vv DE",
  rows: ["x z w m g j ü . ö - b #", "· s c n t k , a e i h '", "ß v f l d q ä u o y p /"],
  thumbs: ["r", "SYM", "NAV", "␣"], shift: SHIFT, adaptive: [["a", "ö", "u"]],
};
// Mithril's symbol layer, re-sorted for it by analysis/proposal.ts with ( [ { and } ] ) fixed where the
// QWERTY symbol layer has them. generator/mithril.ts flashes exactly this.
export const MITHRIL_SYM: [string, string, string] = ["· # _ ? / ` $ > < @ \\ ·", "· \" ( [ { ; - } ] ) * §", "· ' % ~ + : & | ^ ! = ·"];
// Hands Down Mithril (mi-config.h) with umlauts, ß, x, q and punctuation placed by analysis/families.ts, then z↔j.
// The main layout since 2026-11-07, built by generator/mithril.ts.
export const MITHRIL: Spec = {
  name: "Mithril DE",
  rows: ["x w p g d j ö . # ä z /", "· c n s t k , i e a h ß", "q y b f m v ü u o - l '"],
  thumbs: ["r", "SYM", "NAV", "␣"], shift: SHIFT, sym: MITHRIL_SYM,
};
export const CANDIDATES = [ENDEU_Y, VIBRANIUM, MITHRIL];
