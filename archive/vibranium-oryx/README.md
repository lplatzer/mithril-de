# Vibranium-vv Oryx experiment (archived 2026-11-07)

These files were the repo root before Mithril DE. The notes below are from that time; Mithril DE (see the main README) replaced this layer 8, and its TODOs (Chordal Hold instead of Achordion, key overrides) are done in generator/mithril.ts.


The root `keymap.c`, `config.h`, `rules.mk`, `keymap.json` and `i18n.h` are the earlier Oryx export and were not changed. Notes below describe that build.

Working copy of the ZSA Oryx source for layout `PYL6L`, upgraded toward the
Hands Down **Vibranium-vv** target with home row mods. Drill this on the
Moonlander now; port to Voyager later.

## What changed vs the original Oryx export

All edits are on **layer 8** (the Vibranium layer) + `config.h`. Verified
structurally: 653 keymap slots in, 653 out — pure substitutions, no slots
added/removed.

| Change | From | To | Why |
|---|---|---|---|
| z promoted to a real key | `KC_J` (right-ring top) | `KC_Z` | z is 0.70% in your DE+EN+code corpus — far too frequent for AltGr. Capital Z is now plain Shift+z. (j moves to AltGr — see TODO.) |
| Left home row mods | `S C N T` | `LGUI_T LALT_T LCTL_T LSFT_T` | GUI·Alt·Ctrl·Shift under strong fingers |
| Right home row mods | `A E I H` | `RSFT_T RCTL_T LALT_T RGUI_T` | mirror image (Shift·Ctrl·Alt·GUI) |
| Thumbs | R left / SPACE right | **SPACE left / R right** | match your QWERTY base muscle memory (space stays left) |

`config.h` adds `TAPPING_TERM 185`, `QUICK_TAP_TERM 0`, `PERMISSIVE_HOLD`.
`FLOW_TAP_TERM 150` was already present.

## Layer 8 now looks like

```
 x      w      m      g      "          #   .   '   z(was j)  b
 s/GUI  c/Alt  n/Ctrl t/Shf  k          ,   a/Shf e/Ctl i/Alt h/GUI
 v      p      l      d      /          -   u   o   y       f
                          SPACE(L thumb)  /  R(R thumb)
```

(`x/y` = tap x, hold y. Home row mods only.)

## HRM tuning guide (you type 100+ wpm — expect a break-in period)

The three safety layers, weakest→strongest:
1. **Timing** (`TAPPING_TERM`): start 185. Mods laggy → lower toward 160.
   Letters misfiring as mods → raise toward 200. Tune ONE value at a time,
   live on it a day.
2. **Flow Tap** (already on): auto-taps during fast streams. Good baseline.
3. **Achordion / bilateral combinations** (NOT yet added — see TODO): the real
   fix. Makes a home-row mod fire *only* when the other key is on the opposite
   hand, so same-hand rolls (`nt`, `ae`, `ch`) can never misfire. For a fast
   typist this is what makes HRM actually livable.

If after ~2 weeks HRM still fights you, the fallback (decided earlier) is mods
on thumbs instead — but try Achordion first.

## TODO — requires the full QMK build tree (not Oryx GUI)

These need `qmk` locally or the [oryx-custom-qmk-features + GitHub Actions](https://blog.zsa.io/oryx-custom-qmk-features/)
route (your stated "auto-install via setup scripts" goal). All bundle into one
custom firmware:

1. **Achordion** (Getreuer userspace) — bilateral combos. Add `achordion.c/.h`,
   call `achordion()` in `process_record_user`, `housekeeping_task` hook.
   https://getreuer.info/posts/keyboards/achordion/
2. **j + q onto an AltGr/held layer** — j is displaced by z; both j (0.14%) and
   q (0.15%) are genuinely rare. Park them on a symbol/AltGr layer.
3. **AU/UA + EO/OE adaptive keys** — kills the `au` SFB (0.59%, biggest German
   residual). `process_record_user` checks previous keycode. Drops SFB ~1.56% → ~0.90%.
4. **Key Overrides** for Reiser's shift-symbols (Shift+. = : etc.), if wanted.
5. **Collapse layers 3 & 4** — they're identical except GUI vs Ctrl arrows (your
   manual Mac/Win workaround). Fix via macOS Cmd↔Ctrl remap (System Settings →
   Keyboard → Modifier Keys) OR QMK os_detection. Frees a layer.

## Flashing (current Oryx-compatible state)

Layer-8 HRM + timing changes compile under stock ZSA/QMK. Either:
- paste the layer-8 + config changes back into Oryx manually, or
- build via QMK: drop this `keymap.c`/`config.h`/`rules.mk` into
  `qmk_firmware/keyboards/zsa/moonlander/keymaps/vibranium/` and
  `qmk flash -kb zsa/moonlander -km vibranium`.

NOT compile-verified locally (no qmk toolchain on this machine) — structurally
validated only. Compile before trusting.

## Corpus / analysis tooling

SFB analyzer + weighted-corpus benchmark live at `/tmp/kbla/` (analyze.ts,
ztest.ts). Vibranium-vv scored ~1.56% SFB on a 40% DE / 35% EN / 25% code
weighting vs 8.4% for QWERTY on the same text.
