-- Add to ~/.config/nvim/lua/config/keymaps.lua. The Nav layer sends real arrow keys at the
-- old H J K L positions, so these give the LazyVim hjkl chords an arrow equivalent.
-- No langmap: every letter keeps its Vim meaning. Stock <C-h>, <S-h>, <A-j> and friends still work.

-- Windows. Not on <C-arrows>: macOS takes those for Mission Control and Spaces.
vim.keymap.set("n", "<S-Left>", "<C-w>h", { desc = "Go to Left Window" })
vim.keymap.set("n", "<S-Down>", "<C-w>j", { desc = "Go to Lower Window" })
vim.keymap.set("n", "<S-Up>", "<C-w>k", { desc = "Go to Upper Window" })
vim.keymap.set("n", "<S-Right>", "<C-w>l", { desc = "Go to Right Window" })

-- Buffers, replacing the reach for <S-h> and <S-l>.
vim.keymap.set("n", "<A-Left>", "<cmd>bprevious<cr>", { desc = "Prev Buffer" })
vim.keymap.set("n", "<A-Right>", "<cmd>bnext<cr>", { desc = "Next Buffer" })

-- Move lines, same behaviour as LazyVim's <A-j> and <A-k>.
vim.keymap.set("n", "<A-Down>", "<A-j>", { remap = true, desc = "Move Down" })
vim.keymap.set("n", "<A-Up>", "<A-k>", { remap = true, desc = "Move Up" })
vim.keymap.set("i", "<A-Down>", "<A-j>", { remap = true, desc = "Move Down" })
vim.keymap.set("i", "<A-Up>", "<A-k>", { remap = true, desc = "Move Up" })
vim.keymap.set("v", "<A-Down>", "<A-j>", { remap = true, desc = "Move Down" })
vim.keymap.set("v", "<A-Up>", "<A-k>", { remap = true, desc = "Move Up" })

-- mini.files navigates with h and l, which are now far apart; arrows do the same job.
vim.api.nvim_create_autocmd("User", {
  pattern = "MiniFilesBufferCreate",
  callback = function(args)
    local files = require("mini.files")
    vim.keymap.set("n", "<Right>", files.go_in, { buffer = args.data.buf_id, desc = "Go in" })
    vim.keymap.set("n", "<Left>", files.go_out, { buffer = args.data.buf_id, desc = "Go out" })
  end,
})
