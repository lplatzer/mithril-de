#include QMK_KEYBOARD_H
#include "version.h"
#define MOON_LED_LEVEL LED_LEVEL
#ifndef ZSA_SAFE_RANGE
#define ZSA_SAFE_RANGE SAFE_RANGE
#endif

enum custom_keycodes {
  RGB_SLD = ZSA_SAFE_RANGE,
};




const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
  [0] = LAYOUT_moonlander(
    KC_ESCAPE,      KC_1,           KC_2,           KC_3,           KC_4,           KC_5,           TG(1),                                          TG(2),          KC_6,           KC_7,           KC_8,           KC_9,           KC_0,           KC_MINUS,       
    KC_DELETE,      KC_Q,           KC_W,           KC_E,           KC_R,           KC_T,           OSL(5),                                         TG(2),          KC_Y,           KC_U,           KC_I,           KC_O,           KC_P,           KC_BSLS,        
    KC_BSPC,        KC_A,           KC_S,           KC_D,           KC_F,           KC_G,           KC_TRANSPARENT,                                                                 KC_TRANSPARENT, KC_H,           KC_J,           KC_K,           KC_L,           KC_SCLN,        KC_QUOTE,       
    KC_LEFT_SHIFT,  KC_Z,           KC_X,           KC_C,           KC_V,           KC_B,                                           KC_N,           KC_M,           KC_COMMA,       KC_DOT,         KC_SLASH,       KC_RIGHT_SHIFT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_LEFT_CTRL,   KC_LEFT_ALT,    KC_LEFT_GUI,    LGUI(KC_SPACE),                                                                                                 LALT(LCTL(KC_LEFT_GUI)),KC_ESCAPE,      CW_TOGG,        KC_TRANSPARENT, KC_TRANSPARENT, OSL(6),         
    KC_SPACE,       KC_TAB,         MO(4),                          MO(5),          MO(3),          LT(3, KC_ENTER)
  ),
  [1] = LAYOUT_moonlander(
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_W,           KC_TRANSPARENT, KC_TRANSPARENT, KC_T,           KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_F,           KC_TRANSPARENT, KC_TRANSPARENT,                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_X,           KC_C,           KC_V,           KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_LEFT_ALT,    KC_LEFT_GUI,    KC_LEFT_CTRL,   LCTL(KC_SPACE),                                                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT
  ),
  [2] = LAYOUT_moonlander(
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_X,           KC_W,           KC_P,           KC_G,           KC_D,           KC_J,           KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_O,           KC_DOT,         KC_HASH,        RALT(KC_A),     KC_Z,           KC_SLASH,       
    KC_TRANSPARENT, MT(MOD_LCTL, KC_C),MT(MOD_LALT, KC_N),MT(MOD_LGUI, KC_S),MT(MOD_LSFT, KC_T),KC_K,           KC_TRANSPARENT,                                                                 KC_TRANSPARENT, KC_COMMA,       MT(MOD_RSFT, KC_I),MT(MOD_RGUI, KC_E),MT(MOD_LALT, KC_A),MT(MOD_RCTL, KC_H),RALT(KC_S),     
    KC_Q,           KC_Y,           KC_B,           KC_F,           KC_M,           KC_V,                                           RALT(KC_U),     KC_U,           KC_O,           KC_MINUS,       KC_L,           KC_QUOTE,       
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_R,           LT(3, KC_TAB),  MO(4),                          MO(5),          LT(4, KC_ENTER),KC_SPACE
  ),
  [3] = LAYOUT_moonlander(
    KC_TRANSPARENT, KC_F1,          KC_F2,          KC_F3,          KC_F4,          KC_F5,          KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_F6,          KC_F7,          KC_F8,          KC_F9,          KC_F10,         KC_F11,         
    KC_TRANSPARENT, KC_HASH,        KC_UNDS,        KC_QUES,        KC_SLASH,       KC_GRAVE,       KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_DLR,         KC_RABK,        KC_LABK,        KC_AT,          KC_BSLS,        KC_F12,         
    KC_TRANSPARENT, KC_DQUO,        KC_LPRN,        KC_LBRC,        KC_LCBR,        KC_SCLN,        KC_TRANSPARENT,                                                                 KC_TRANSPARENT, KC_MINUS,       KC_RCBR,        KC_RBRC,        KC_RPRN,        KC_ASTR,        RALT(LSFT(KC_S)),
    KC_TRANSPARENT, KC_QUOTE,       KC_PERC,        KC_TILD,        KC_PLUS,        KC_COLN,                                        KC_AMPR,        KC_PIPE,        KC_CIRC,        KC_EXLM,        KC_EQUAL,       KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT
  ),
  [4] = LAYOUT_moonlander(
    KC_MEDIA_PREV_TRACK,KC_MEDIA_PLAY_PAUSE,KC_MEDIA_NEXT_TRACK,KC_AUDIO_MUTE,  KC_AUDIO_VOL_DOWN,KC_AUDIO_VOL_UP,KC_TRANSPARENT,                                 KC_TRANSPARENT, OSL(6),         KC_TRANSPARENT, KC_SLASH,       KC_ASTR,        KC_MINUS,       KC_DLR,         
    KC_DELETE,      LGUI(KC_LEFT),  KC_HOME,        KC_UP,          KC_PAGE_UP,     LGUI(KC_RIGHT), KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_COMMA,       KC_7,           KC_8,           KC_9,           KC_PLUS,        RALT(KC_5),     
    KC_BSPC,        LALT(KC_LEFT),  KC_LEFT,        KC_DOWN,        KC_RIGHT,       LALT(KC_RIGHT), KC_TRANSPARENT,                                                                 KC_TRANSPARENT, KC_DOT,         KC_4,           KC_5,           KC_6,           KC_TAB,         CW_TOGG,        
    KC_LEFT_SHIFT,  LALT(KC_BSPC),  KC_END,         LGUI(KC_UP),    KC_PGDN,        LGUI(KC_DOWN),                                  KC_0,           KC_1,           KC_2,           KC_3,           KC_ENTER,       KC_RIGHT_SHIFT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_0,           KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT
  ),
  [5] = LAYOUT_moonlander(
    KC_TRANSPARENT, LALT(LGUI(LCTL(KC_1))),LALT(LGUI(LCTL(KC_2))),LALT(LGUI(LCTL(KC_3))),LALT(LGUI(LCTL(KC_4))),LALT(LGUI(LCTL(KC_5))),KC_TRANSPARENT,                                 KC_TRANSPARENT, LALT(LGUI(LCTL(KC_6))),LALT(LGUI(LCTL(KC_7))),LALT(LGUI(LCTL(KC_8))),LALT(LGUI(LCTL(KC_9))),LALT(LGUI(LCTL(KC_0))),LALT(LGUI(LCTL(KC_MINUS))),
    LALT(LGUI(LCTL(KC_TAB))),LALT(LGUI(LCTL(KC_Q))),LALT(LGUI(LCTL(KC_W))),LALT(LGUI(LCTL(KC_E))),LALT(LGUI(LCTL(KC_R))),LALT(LGUI(LCTL(KC_T))),KC_TRANSPARENT,                                 KC_TRANSPARENT, LALT(LGUI(LCTL(KC_Y))),LALT(LGUI(LCTL(KC_U))),LALT(LGUI(LCTL(KC_I))),LALT(LGUI(LCTL(KC_O))),LALT(LGUI(LCTL(KC_P))),LALT(LGUI(LCTL(KC_EQUAL))),
    KC_TRANSPARENT, LALT(LGUI(LCTL(KC_A))),LALT(LGUI(LCTL(KC_S))),LALT(LGUI(LCTL(KC_D))),LALT(LGUI(LCTL(KC_F))),LALT(LGUI(LCTL(KC_G))),KC_TRANSPARENT,                                                                 KC_TRANSPARENT, LALT(LGUI(LCTL(KC_H))),LALT(LGUI(LCTL(KC_J))),LALT(LGUI(LCTL(KC_K))),LALT(LGUI(LCTL(KC_L))),LALT(LGUI(LCTL(KC_SCLN))),LALT(LGUI(LCTL(KC_QUOTE))),
    KC_LEFT_SHIFT,  LALT(LGUI(LCTL(KC_Z))),LALT(LGUI(LCTL(KC_X))),LALT(LGUI(LCTL(KC_C))),LALT(LGUI(LCTL(KC_V))),LALT(LGUI(LCTL(KC_B))),                                LALT(LGUI(LCTL(KC_N))),LALT(LGUI(LCTL(KC_M))),LALT(LGUI(LCTL(KC_COMMA))),LALT(LGUI(LCTL(KC_DOT))),LALT(LGUI(LCTL(KC_SLASH))),KC_RIGHT_SHIFT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    LALT(LGUI(LCTL(KC_SPACE))),KC_TRANSPARENT, KC_TRANSPARENT,                 KC_TRANSPARENT, KC_TRANSPARENT, LALT(LGUI(LCTL(KC_ENTER)))
  ),
  [6] = LAYOUT_moonlander(
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                 QK_BOOT,        KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                                                                                                 KC_TRANSPARENT, LGUI(KC_L),     KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT, 
    KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT,                 KC_TRANSPARENT, KC_TRANSPARENT, KC_TRANSPARENT
  ),
};

const char chordal_hold_layout[MATRIX_ROWS][MATRIX_COLS] PROGMEM = LAYOUT(
  'L', 'L', 'L', 'L', 'L', 'L', 'L', 'R', 'R', 'R', 'R', 'R', 'R', 'R',
  'L', 'L', 'L', 'L', 'L', 'L', 'L', 'R', 'R', 'R', 'R', 'R', 'R', 'R',
  'L', 'L', 'L', 'L', 'L', 'L', 'L', 'R', 'R', 'R', 'R', 'R', 'R', 'R',
  'L', 'L', 'L', 'L', 'L', 'L', 'R', 'R', 'R', 'R', 'R', 'R',
  'L', 'L', 'L', 'L', 'L', '*', '*', 'R', 'R', 'R', 'R', 'R',
                 '*', '*', '*', '*', '*', '*'
);

const uint16_t PROGMEM combo0[] = { KC_W, KC_P, COMBO_END};

combo_t key_combos[COMBO_COUNT] = {
    COMBO(combo0, KC_ESCAPE),
};



extern rgb_config_t rgb_matrix_config;

RGB hsv_to_rgb_with_value(HSV hsv) {
  RGB rgb = hsv_to_rgb( hsv );
  float f = (float)rgb_matrix_config.hsv.v / UINT8_MAX;
  return (RGB){ f * rgb.r, f * rgb.g, f * rgb.b };
}

void keyboard_post_init_user(void) {
  rgb_matrix_enable();
}

const uint8_t PROGMEM ledmap[][RGB_MATRIX_LED_COUNT][3] = {
    [0] = { {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144}, {139,237,144} },

    [1] = { {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245}, {0,245,245} },

};

void set_layer_color(int layer) {
  for (int i = 0; i < RGB_MATRIX_LED_COUNT; i++) {
    HSV hsv = {
      .h = pgm_read_byte(&ledmap[layer][i][0]),
      .s = pgm_read_byte(&ledmap[layer][i][1]),
      .v = pgm_read_byte(&ledmap[layer][i][2]),
    };
    if (!hsv.h && !hsv.s && !hsv.v) {
        rgb_matrix_set_color( i, 0, 0, 0 );
    } else {
        RGB rgb = hsv_to_rgb_with_value(hsv);
        rgb_matrix_set_color(i, rgb.r, rgb.g, rgb.b);
    }
  }
}

bool rgb_matrix_indicators_user(void) {
  if (rawhid_state.rgb_control) {
      return false;
  }
  if (!keyboard_config.disable_layer_led) { 
    switch (biton32(layer_state)) {
      case 0:
        set_layer_color(0);
        break;
      case 1:
        set_layer_color(1);
        break;
     default:
        if (rgb_matrix_get_flags() == LED_FLAG_NONE) {
          rgb_matrix_set_color_all(0, 0, 0);
        }
    }
  } else {
    if (rgb_matrix_get_flags() == LED_FLAG_NONE) {
      rgb_matrix_set_color_all(0, 0, 0);
    }
  }

  return true;
}




bool process_record_user(uint16_t keycode, keyrecord_t *record) {
  switch (keycode) {
  case QK_MODS ... QK_MODS_MAX:
    // Mouse and consumer keys (volume, media) with modifiers work inconsistently across operating systems,
    // this makes sure that modifiers are always applied to the key that was pressed.
    if (IS_CONSUMER_KEYCODE(QK_MODS_GET_BASIC_KEYCODE(keycode))) {
      if (record->event.pressed) {
        add_mods(QK_MODS_GET_MODS(keycode));
        send_keyboard_report();
        wait_ms(2);
        register_code(QK_MODS_GET_BASIC_KEYCODE(keycode));
        return false;
      } else {
        wait_ms(2);
        del_mods(QK_MODS_GET_MODS(keycode));
      }
    }
    break;

    case RGB_SLD:
        if (rawhid_state.rgb_control) {
            return false;
        }
        if (record->event.pressed) {
            rgblight_mode(1);
        }
        return false;
  }
  return true;
}

