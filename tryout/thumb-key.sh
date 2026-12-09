#!/bin/sh
# Turns left Command into F13 while you practise on the try-out page, so a thumb letter there can't
# fire Command shortcuts (Spotlight, close tab, quit). Right Command keeps working.
# Uses macOS's built-in hidutil. It lasts until "off" or a restart, and applies to every keyboard.
# "off" clears all hidutil key remaps; there were none on this Mac when this script was written.
# Usage: tryout/thumb-key.sh on | off
case "$1" in
  on)  hidutil property --set '{"UserKeyMapping":[{"HIDKeyboardModifierMappingSrc":0x7000000E3,"HIDKeyboardModifierMappingDst":0x700000068}]}' >/dev/null && echo "left ⌘ now sends F13; pick F13 on the try-out page" ;;
  off) hidutil property --set '{"UserKeyMapping":[]}' >/dev/null && echo "left ⌘ is Command again" ;;
  *)   echo "usage: $0 on | off"; exit 1 ;;
esac
