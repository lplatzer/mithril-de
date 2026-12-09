#define FLOW_TAP_TERM 150
#define CHORDAL_HOLD
#define USB_SUSPEND_WAKEUP_DELAY 0
// SERIAL_NUMBER left out until Mithril is in this board's Oryx layout: Keymapp would draw the wrong layout.
#define LAYER_STATE_8BIT

#define RGB_MATRIX_STARTUP_SPD 60

// ---------- Mithril DE, added by generator/mithril.ts ----------
// Chordal Hold with the thumbs exempt (keymap.c) and Permissive Hold for the home row mods. Tapping term,
// Flow Tap and per-key timings come from Oryx.
#ifndef CHORDAL_HOLD
#define CHORDAL_HOLD
#endif
#define PERMISSIVE_HOLD_PER_KEY

