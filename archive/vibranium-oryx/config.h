#define FLOW_TAP_TERM 150
#define USB_SUSPEND_WAKEUP_DELAY 0
#define SERIAL_NUMBER "PYL6L/yowaed"
#define LAYER_STATE_16BIT

#define RGB_MATRIX_STARTUP_SPD 60

/* ---- Home Row Mods (layer 8 Vibranium) tuning, for ~100wpm ---- */
/* Tapping term: how long a hold must last to register as a modifier.
   185ms is a good starting point for a fast typist; lower it toward 160
   if mods feel laggy, raise toward 200 if letters misfire as mods. */
#define TAPPING_TERM 185

/* Prevent a held mod from sticking when you immediately re-tap the same key
   (e.g. "tt", "ss"). 0 = a tap right after a tap is always a tap. */
#define QUICK_TAP_TERM 0

/* PERMISSIVE_HOLD: if another key is pressed AND released inside the tapping
   term, treat the dual-function key as held (mod). Helps fast cross-hand chords
   register reliably without waiting out the full term. */
#define PERMISSIVE_HOLD

/* FLOW_TAP_TERM (already set above to 150) auto-disables hold behaviour during
   fast typing streams — the first line of defense against rolling misfires.
   Bilateral safety (mods only fire with an opposite-hand key) is added in
   keymap.c via Achordion — see process_record_user. */

