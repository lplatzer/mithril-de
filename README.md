# Mithril DE on the Moonlander and Voyager

The Moonlander keeps its Oryx layout (PYL6L) with QWERTY as the main layer. The two TG(2) keys (right inner
column, top two rows) switch to **Mithril DE**: Hands Down Mithril with umlauts, ß, x, q and punctuation placed for
German, English and code, then z↔j. It was the best of the candidates in `analysis/` across all language mixes.

```
x  w  p  g  d  j      ö  .  #  ä  z  /
⌫  c  n  s  t  k      ,  i  e  a  h  ß      home row mods: Ctrl Alt Cmd Shift | Shift Cmd Alt Ctrl
q  y  b  f  m  v      ü  u  o  -  l  '
   r   Sym/Tab   Nav      Win   Nav/Enter   Space
```

The thumbs sit where QWERTY has Space, Tab and its nav key on the left, and the window key, its symbol key and Enter on the right.
Esc is a combo: press `w` and `p` together (top row, ring and middle finger). Neither order of the pair occurs in
the German, English or code corpora (code: 0.02 %), and Oryx combos match keycodes, so on QWERTY the combo needs
w and p, which are far apart there. The home row mods follow the Mac's bottom row (Ctrl, Alt, Cmd from the outside
in), so ⌘, the most used modifier on macOS, is on the middle finger.
Shift+, is `;`, Shift+. is `:`, and Shift on `'` `-` `/` gives `"` `_` `?`. The number row, Esc, Backspace, the
bottom-row modifiers and every other Oryx key stay as they are on QWERTY.

## Oryx holds the layout

Everything Oryx can express lives in Oryx: letters, umlauts (letter with Right Alt), home row mods, layer keys, symbols,
the Esc combo, and the tap/hold timings. Keymapp and typ.ing then draw exactly what the board types. The firmware adds only what
Oryx can't express:
- Shift+, → `;` and Shift+. → `:` on Mithril
- the Chordal Hold thumb exception
- Permissive Hold limited to the home row mods and Mithril's thumbs
- Caps Word for umlauts
- holding Sym and Nav together opens the window layer

`cheatsheet/index.html` shows every key to enter in Oryx, per board and layer, with the Oryx setting on each key.
It is rebuilt on every run of `generator/mithril.ts`. Keys that Oryx doesn't have yet get an orange frame, so after
each save in Oryx, fetch and rerun to see what is left.

Per board, the generator works in one of two modes:
- **Mithril is in the board's Oryx layout:** the firmware is Oryx's source plus the firmware-only parts. Keys you
  changed on purpose in Oryx stay; the run prints how many differ from the cheat sheet.
- **Not yet:** the firmware is generated as before. Its `SERIAL_NUMBER` is left out, so Keymapp and typ.ing show no
  layout rather than the wrong one.

## Layers

| Moonlander | Voyager | Layer | How | What |
|---|---|---|---|---|
| 0 | 0 | QWERTY | base | As in Oryx. On the Voyager: home row mods; left middle thumb holds symbols (tap Tab), right middle thumb holds nav |
| 1 | – | Windows bottom row | TG(1), left inner column | swaps Ctrl and Cmd on QWERTY's bottom row |
| 2 | 1 | Mithril | TG(2) on the Moonlander inner column; Voyager: system layer top left | letters above, home row mods |
| 3 | 2 | Symbols | Mithril: hold left middle thumb (tap Tab). QWERTY: hold right middle thumb or Enter | shared by QWERTY and Mithril, below; F1-F12 on the number row |
| 4 | 3 | Nav and numbers | hold left far thumb (Moonlander) or right middle thumb (tap Enter on Mithril) | shared, below |
| 5 | 4 | Window | hold right far thumb (Moonlander), hold Sym + Nav together, or one-shot | shared, below |
| 6 | 5 | System | one-shot from the nav number row; Moonlander also QWERTY's bottom-right key | boot, lock screen; the Voyager also has TG(Mithril) top left |

The shared layers sit above Mithril on purpose: a layer below Mithril would type Mithril letters wherever Mithril has
a key. System comes last because Oryx only offers one-shot keys for higher layers, so the nav layer can open it.
QWERTY's old symbol layer is gone; both bases use the Mithril symbol layer, with the brackets where the old one had
them.

```
Sym:  #  _  ?  /  `      $  >  <  @  \
      "  (  [  {  ;      -  }  ]  )  *  §
      '  %  ~  +  :      &  |  ^  !  =
```

§ sits on the right outer home key, the key that types ß on Mithril. In Oryx it is S with Shift and Right Alt (Oryx lists its own § key only
for US International; it is the same keycode): § on your macOS and Windows layouts and on Linux's EurKEY. Capital ẞ moved off that combination (on macOS it
is still Shift+Option+-), and Caps Word leaves ß as it is.

`#` `_` `?` `/` `"` `;` `-` `'` `:` are also on the base layer or its Shift. The scorer ignored these copies, but they
let you stay on Sym through pairs like `");` `('` `/*`. In your code that saves a layer switch on about 2% of
keystrokes, mostly thanks to `"` `;` `'` `/`. The copies of `_` `#` `-` `:` rarely help, so those four keys are free
if something better comes up.

```
Nav:  ⏮    ⏯     ⏭    🔇    🔉    🔊     |  Sys1   ·    /   *   -   $
      Del  ⌘←   Home   ↑    PgUp   ⌘→     |   ,    7    8   9   +   €
      ⌫    ⌥←    ←     ↓     →     ⌥→     |   .    4    5   6  Tab Caps
      ⇧    ⌥⌫   End   ⌘↑   PgDn   ⌘↓     |   0    1    2   3   ⏎   ⇧
```

The left hand keeps the old nav layer's arrows, Home/End and PgUp/PgDn. ⌥ jumps by word and ⌘ jumps to the line start or
end; hold the outer Shift to select. The number row has the media keys in the order of the Mac's F7-F12; the layer
is held, so volume repeats. Sys1 is the system layer once. Caps is Caps Word. ⌘Space is a home row ⌘ plus Space.

The window layer is two keys, as for any shortcut: hold the window key (Moonlander right far thumb) or Sym and Nav
together, then press a key. Every letter, digit and punctuation key sends ⌃⌥⌘ plus the QWERTY key at its spot, on
both bases; Tab sits where Delete is, `=` under `-`, Space and Enter on their thumbs, and Shift adds ⇧. So
whichever window manager you settle on (AeroSpace, Raycast, ...) works without changing Oryx again.
The generator reads `~/.aerospace.toml` only to check that every key it binds is on the layer.

## Voyager

The cheat sheet's Voyager layout folds the Moonlander layout onto 52 keys. Create it as a new Voyager layout in
Oryx and register it once with `node generator/fetch-oryx.ts <layout id> voyager`. Until then the Voyager firmware is
generated from the fold. What the Voyager lacks:
- **Ctrl, Alt, ⌘ (Moonlander bottom row):** home row mods on QWERTY too, the same as on Mithril.
- **Thumbs:** the third thumb keys. Nav moves to the right middle thumb and the window layer to the Sym + Nav chord.
- **Inner-column and bottom-row keys:** Caps Word and the system layer on the nav layer, TG(Mithril) on the system layer, ⌘Space and ⌃⌥⌘ via the home row mods.
- **TG(1):** dropped; its Windows layer only changes the Moonlander's bottom row.

The generator fails if anything reachable on the Moonlander has no place on the Voyager.

## Windows and Linux

Mac first, as planned. Both PCs work the same way:
- **Ready:** umlauts (letter + Right Alt) and € (Right Alt + 5) come from the OS layout. Windows:
  `os/windows/lplatzer-us-umlaut`. Linux: the stock **EurKEY (US)** layout (xkeyboard-config `eu`; GNOME: Settings →
  Keyboard → add English → EurKEY), which has AltGr+a/o/u/s = ä ö ü ß and AltGr+5 = €. Only Shift+AltGr+s differs:
  § there, ẞ on macOS.
- **Missing:** the jumps and shortcuts are macOS keys. Windows and Linux use Ctrl instead of ⌘ (⌘C → Ctrl+C),
  Ctrl+← for words and Home/End for lines.
- **Window layer:** sends Ctrl+Alt+Super there, which Linux tiling window managers bind like any other chord. On
  Windows, Ctrl+Alt also counts as AltGr, so check that a window manager there sees the shortcuts before relying on it.

A PC mode would be firmware: one toggle that swaps Ctrl and ⌘ on the home row mods (Ctrl on the middle finger, as on
your Windows layers) and rewrites the jump keys. Oryx can't express it, but it fits the firmware-only part when it's
wanted.

## QMK: ZSA fork or upstream

Everything Mithril uses is in ZSA's `firmware25`: Chordal Hold, Flow Tap, per-key Permissive Hold, key overrides,
Caps Word, mod-taps and layer-taps. Its tap-hold code matches upstream QMK of 2025-04-28.

Adaptive keys (Hands Down's "a then this key types u") are not a QMK feature. They are a few lines of C in
`process_record_user`, which works in any QMK build, ZSA's included. Oryx is the limit: it doesn't let you add C.
Mithril DE uses no adaptive keys; the scores came out best without them.

Upstream has gained since then:
- **Speculative Hold:** mods act while a key is still undecided, which helps mod+click.
- **Repeat Key with key overrides:** a fix so the two work together.
- **macOS ghost-modifier fix:** for key overrides, but only seen together with Karabiner.

None of these is needed, so there is no reason to fork upstream. ZSA's fork also carries the Oryx module that
Keymapp uses for live layout display and RGB control.

## Build and flash

```sh
pnpm install                         # once: esbuild for tryout/build.ts (mise.toml pins Node and pnpm)
node generator/fetch-oryx.ts         # after saving in Oryx: pulls the latest revisions (oryx/layouts.json lists them)
node generator/mithril.ts --compile  # cheat sheet, firmware/{moonlander,voyager}-mithril/ and both .bin files
                                     # --board moonlander|voyager builds one, --todo lists keys left to enter per layer
```

Flash `firmware/moonlander-mithril/zsa_moonlander_reva_mithril.bin` and `firmware/voyager-mithril/zsa_voyager_mithril.bin` with Keymapp. The build removes QMK's copy in `~/projects/keyboards`, so there is only one file to pick. Your board reports rev A (USB PID 0x1969); for a rev B board add `--rev revb`.
A later flash from Oryx removes Mithril again. Edit in Oryx, then fetch and compile here.

- **QMK:** ZSA's fork, branch `firmware25`, the branch Oryx builds this layout with. Checked out at `~/projects/keyboards` (`qmk config user.qmk_home`), commit `93b2b9e` from 2026-09-02.
  - **Check on 2026-11-07:** it is the official `zsa/qmk_firmware` fork of `qmk/qmk_firmware`. Every file that runs on the build machine (`lib/python`, `util`, `builddefs`, `Makefile`) matches a version upstream QMK released, except three ZSA edits for their trackpad and digitizer. All submodules are pinned to commits upstream QMK also pins, plus `zsa/qmk_modules`.
- **Toolchain:** `qmk_toolchains` v15.2.0-1 (gcc 15.2.0, the latest release) in `~/Library/Application Support/qmk`. `qmk doctor` passes.
- **Generator:** `generator/mithril.ts` takes the letters and symbols from `analysis/candidates.ts`, the same source the tryout page and the scores use. To compare Oryx's keycodes with the intended ones, it evaluates both with QMK's headers and the host C compiler, so `MT(MOD_LGUI, KC_C)` and `LGUI_T(KC_C)` count as the same key.

## Tuning

Set the timings in Oryx; the firmware takes them from there.
- **Tapping term:** QMK's default is 200 ms, and QWERTY's Enter/symbol thumb uses it too. Oryx can also set it per key, for example a little longer for pinkies that turn into modifiers while you type.
- **Chordal Hold:** a home row mod fires only together with a key of the other hand. Hold `e` (right ⌘, middle finger) and press `c` for ⌘C or `v` for ⌘V; for ⌘Z and ⌘A, on the right hand, hold `s` (left ⌘).
- **Flow Tap (150 ms, from Oryx):** home row keys pressed right after a letter type as letters.
- **Permissive Hold:** the firmware applies it to the home row mods and Mithril's layer thumbs only. If you turn it on in Oryx, Oryx's global setting wins.

## OS setup

macOS uses the `lplatzer-layout` input source, already active. The umlaut keys send Option+a/o/u/s, which this layout turns into ä ö ü ß, with Shift for the capitals. € is Option+5 (also Option+e), © is Option+g, as on Apple's US layout. Nothing changes on laptop keyboards: they stay QWERTY.

After changing `os/macos/lplatzer-layout.keylayout`, install it with `cp os/macos/lplatzer-layout.keylayout ~/Library/Keyboard\ Layouts/` and log out and back in. `node generator/mithril.ts` writes the Windows `.klc`, and Microsoft Keyboard Layout Creator builds the installer from it. MSKLC warns that € and § are each on two keys (Right Alt+5 and +E, Shift+Right Alt+S and Right Alt+3, as on macOS); that is intended. Windows and Linux: see [Windows and Linux](#windows-and-linux).

## Layout of this repo

| Path | What it is |
|---|---|
| `oryx/` | Latest Oryx sources (`<board>/REVISION` says which), fetched by `generator/fetch-oryx.ts`; `layouts.json` lists the layout ids |
| `generator/mithril.ts` | Builds `cheatsheet/index.html`, `firmware/moonlander-mithril/`, `firmware/voyager-mithril/` and the OS input sources `os/macos/lplatzer-layout.keylayout`, `os/windows/lplatzer-us-umlaut.klc` and `os/linux/lplatzer-us-umlaut` (all from the Right Alt table in `generator/os-layouts.ts`; `node generator/check.ts` checks them) |
| `cheatsheet/index.html` | Every key to enter in Oryx, and what is still missing there |
| `analysis/candidates.ts` | Mithril DE and its symbol layer, the single source for firmware, tryout and scores |
| `tryout/` | Practise without flashing. Open `tryout/index.html`. Rebuild with `node tryout/build.ts`, verify with `node tryout/check.ts`. `node tryout/fetch-texts.ts` adds Wikinews articles and snippets of your own code (`texts-extra.json`; don't share the page afterwards). `tryout/thumb-key.sh on\|off` turns left ⌘ into F13 for a thumb letter on a laptop |
| `analysis/` | Scorer, candidates and corpus scripts. `node analysis/fetch-data.ts` and `node analysis/build-code-corpus.ts` (code from public repos pinned in the script; neither corpus is committed), then `node analysis/final.ts`; `node analysis/corpora.ts` compares results across corpora. `engine.ts` scores letters only; `full.ts` scores every typed character (punctuation, umlauts, symbol layer, thumb keys, combos, adaptive keys) and drives `symbols.ts`, `variants.ts` (Vibranium variants, about 5 min), `families.ts` (other Hands Down families, about 10 min) `proposal.ts` (final comparison) and `words.ts` (common words, one-handed or awkward) |
| `nvim/` | Neovim changes to copy into `~/.config/nvim`. They map arrow keys, so they work on any layout |
| `os/` | Input sources for the split boards: `lplatzer-layout` (macOS) and `lplatzer-us-umlaut` (Windows). Linux uses the stock EurKEY layout |
| `archive/vibranium-oryx/` | The earlier Vibranium-vv Oryx experiment, with its notes |

## Later

- **Navigator (trackball and trackpad, sides not decided yet):** the trackball gets Oryx's auto-mouse layer (it turns on when the ball moves and off after a delay). It goes above Mithril: Moonlander layer 7, Voyager 6 (after system). Proposed: on the hand opposite the ball, left/right/middle click on the bottom row under index/middle/ring, Back, Forward, Drag Scroll and Aim on the top row, and home row mods and thumbs left transparent so ⌘-click works. Firmware: a Chordal Hold exception so a home row mod plus a same-hand click counts as a modifier. The trackpad clicks and scrolls with gestures; Oryx doesn't generate a mouse layer for it.
- **Layer 1 (Windows bottom row):** goes once the PC mode (Ctrl and ⌘ swapped in firmware) exists.

## Verification status

- **Done:**
  - Both firmware builds compile without warnings in generated mode.
  - The Oryx mode compiles for both boards against simulated Oryx exports written in Oryx's notation (`MT(MOD_…)`, Alt+letter, numbered layers), and every intended key counts as entered.
  - The tryout checks (11,756) and headless browser runs pass.
- **Flashed:** the first generated Moonlander build. Its letters were right, but Keymapp showed Oryx's old layer 8, which led to the Oryx route.
- **Not done:** entering Mithril in Oryx, the Voyager on hardware, and testing home row mods, key overrides and Caps Word on the boards.
