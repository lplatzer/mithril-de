-- Add as ~/.config/nvim/lua/plugins/flash.lua. flash.nvim's default jump labels start on the
-- QWERTY home row; this puts the labels on the new one. Add a line to the README inventory too.
return {
  "folke/flash.nvim",
  opts = { labels = "tnreisahgdcuolfmpwvyxbkzqj" },
}
