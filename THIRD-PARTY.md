# Third-party material

This repository is licensed under the GPL-3.0 (see `LICENSE`). It builds on the following work.

## The Mithril layout

Mithril DE is based on **Hands Down Mithril** by Alan Reiser, published in
[moutis/HandsDown](https://github.com/moutis/HandsDown) (`layouts/hd/mi-config.h`, GPL-3.0). This repository
copies no code from it, only the letter arrangement, which it then changes (z↔j, x and q on keys, umlauts, ß,
punctuation). The other Hands Down grids in `analysis/` are quoted for comparison, letters as published.

## Other layouts in the analysis

`analysis/layouts.ts` quotes the letter grids of other layouts for comparison, with umlauts dropped so every
layout is scored the same way. No code is copied. The grids come from:

- [rpnfan/Anymak](https://github.com/rpnfan/Anymak) `evaluation/symmetrical_german.txt` (MIT): Colemak-DH,
  Canary, Graphite, Gallium, Focal, Sturdy, Engram, KOY, AdNW, KOU, XOY, Noted, Bone, Neo2, anymak:END, Pit-2.0,
  QOU-1.2 and KOY30variant, each by its own authors;
- [rpnfan/EnDeu](https://github.com/rpnfan/EnDeu) (MIT): EnDeu. EnDeu-Y, the layout this project used before
  Mithril DE, is EnDeu with y and ü swapped;
- [moutis/HandsDown](https://github.com/moutis/HandsDown) (GPL-3.0): the Hands Down families;
- [Robitx/enthium](https://github.com/Robitx/enthium): Enthium.

## Firmware

`firmware/` and `oryx/` are QMK keymaps exported from ZSA Oryx and extended by
`generator/mithril.ts`. QMK is GPL-2.0-or-later, and these files are distributed under the GPL-3.0.

## Corpora (not committed)

`analysis/data/` is downloaded or built locally and is not part of the repository:

| Corpus | Source | Fetched by |
|---|---|---|
| `deu_*`, `eng_*`, `oxey_*`, `irc_neo` n-grams | [dariogoetz/keyboard_layout_optimizer](https://github.com/dariogoetz/keyboard_layout_optimizer) `ngrams/` (GPL-3.0); the `*_1m` sets are aggregates of the [Leipzig Corpora Collection](https://wortschatz.uni-leipzig.de/en/download) | `analysis/fetch-data.ts` |
| `words/` | [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (MIT), from OpenSubtitles 2018 | `analysis/words.ts` |
| `code_public` | n-gram counts from the public repos pinned in `analysis/build-code-corpus.ts` (MIT, Apache-2.0, Unlicense); no source text is kept | `analysis/build-code-corpus.ts` |

## Typing tryout (`tryout/`)

- `keyduel.json`: word lists from KeyDuel by Peter Paul, MIT, see `tryout/keyduel-LICENSE`.
- `texts.json` and `texts-extra.json`: each text carries its source URL and licence. They come from
  Wikinews (CC BY 2.5), Wikipedia (CC BY-SA 4.0), Project Gutenberg (public domain), an official German text
  (Amtliches Werk, § 5 UrhG, not copyrighted) and the QMK documentation (GPL-2.0). `tryout/index.html` embeds
  them with that attribution.
