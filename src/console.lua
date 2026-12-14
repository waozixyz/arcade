local catalog = require("./catalog.ts")
local graphics = love.graphics
local console = { targets = {} }
local fonts = {}
local scenery = { { 56, 122, 124 }, { 36, 96, 96 }, { 21, 64, 68 } }
local icons = {}

local function color(red, green, blue, alpha)
  graphics.setColor(red / 255, green / 255, blue / 255, (alpha or 255) / 255)
end

local function box(left, top, width, height, radius)
  graphics.rectangle("fill", left, top, width, height, radius, radius)
end

local function drawText(text, left, top, width, height, size)
  size = math.max(10, math.floor(size))
  if not fonts[size] then
    fonts[size] = graphics.newFont(size)
  end
  local font = fonts[size]
  graphics.setFont(font)
  local _, lines = font:getWrap(text, width)
  local textHeight = #lines * font:getHeight()
  graphics.printf(text, left, math.floor(top + (height - textHeight) / 2), width, "center")
end

local function target(id, left, top, width, height, index)
  local bounds = { id = id, left = left, top = top, width = width, height = height, index = index }
  console.targets[#console.targets + 1] = bounds
end

function console.hit(horizontal, vertical)
  for index = #console.targets, 1, -1 do
    local item = console.targets[index]
    if horizontal >= item.left and horizontal < item.left + item.width and
        vertical >= item.top and vertical < item.top + item.height then
      return item
    end
  end
end

local function button(id, text, left, top, width, height, selected, index)
  if selected then
    color(174, 250, 220)
  else
    color(39, 77, 91)
  end
  box(left, top, width, height, height / 3)
  if selected then
    color(9, 38, 48)
  else
    color(245, 251, 255)
  end
  drawText(text, left + 5, top, width - 10, height, height * 0.39)
  target(id, left, top, width, height, index)
end

local function picture(image, left, top, width, height)
  local sourceWidth, sourceHeight = image:getDimensions()
  local scale = math.max(width / sourceWidth, height / sourceHeight)
  graphics.setScissor(left, top, width, height)
  color(255, 255, 255)
  graphics.draw(image, left + (width - scale * sourceWidth) / 2, top + (height - scale * sourceHeight) / 2, 0, scale, scale)
  graphics.setScissor()
end

local function background(width, height, scale, position)
  for stripe = 0, 63 do
    local fraction = stripe / 64
    color(17 + fraction * 41, 42 + fraction * 82, 66 + fraction * 56)
    graphics.rectangle("fill", 0, height * fraction, width, height / 64 + 1)
  end
  for ring = 0, 2 do
    color(255, 230, 184, 9 + 5 * ring)
    graphics.circle("fill", width * 0.17, height * 0.2, (96 - ring * 22) * scale)
  end
  color(255, 236, 196, 235)
  graphics.circle("fill", width * 0.17, height * 0.2, 30 * scale)
  local tile = 360 * scale
  for start = (-position * 16 * scale) % tile - tile, width, tile do
    for star = 0, 5 do
      local horizontal = start + tile * ((star * 37 + 11) % 100) / 100
      local vertical = height * ((star * 17 + 7) % 48) / 100
      color(227, 249, 245, 125 + star * 14)
      graphics.circle("fill", horizontal, vertical, (1 + star % 3) * scale)
    end
  end
  for layer = 0, 2 do
    local top = height * (0.58 + layer * 0.13)
    local radius = tile * (0.56 - layer * 0.06)
    local offset = -position * (24 + layer * 28) * scale - layer * tile * 0.37
    color(unpack(scenery[layer + 1]))
    graphics.rectangle("fill", 0, top, width, height - top)
    for start = offset % tile - tile, width, tile do
      graphics.circle("fill", start + tile * 0.25, top + radius * 0.62, radius)
      graphics.circle("fill", start + tile * 0.78, top + radius * 0.5, radius * 0.72)
      for tree = 0, 4 do
        local trunk = start + tile * (0.44 + 0.07 * tree)
        local crown = top - radius * (0.2 + 0.08 * ((tree * 7 + layer) % 4))
        graphics.rectangle("fill", trunk, crown, 4 * scale, top - crown)
        graphics.circle("fill", trunk, crown, (10 + tree * 2) * scale)
      end
    end
  end
  for stripe = 0, 95 do
    local y = math.floor(stripe * height / 96)
    color(6, 18, 24, stripe * 1.65)
    graphics.rectangle("fill", 0, y, width, math.floor((stripe + 1) * height / 96) - y)
  end
end

local function coverImage(game, orientation)
  if not game[orientation] then
    game[orientation] = graphics.newImage(catalog.artwork[game.name][orientation])
  end
  return game[orientation]
end

local function status(game, words, left, top, width, height, scale)
  local transfer = game.transfer
  local caption = transfer and words.downloading or game.pending and words.loading_library or (game.error and words[game.error])
  if caption then
    local banner = math.min(height * 0.62, 92 * scale)
    color(5, 27, 39, 230)
    box(left + 8, top + height - banner - 8, width - 16, banner, 10)
    color(255, 255, 255)
    drawText(caption, left + 16, top + height - banner - 8, width - 32, banner - (transfer and 18 or 0), 17 * scale)
    if transfer then
      color(65, 106, 115)
      box(left + 24, top + height - 32, width - 48, 10, 5)
      local fraction = transfer.length / game.image.size
      local track = width - 48
      color(166, 254, 214)
      if fraction > 0 then
        box(left + 24, top + height - 32, track * fraction, 10, 5)
      else
        box(left + 24 + track * 0.7 * (love.timer.getTime() % 1), top + height - 32, track * 0.3, 10, 5)
      end
    end
  end
end

local function carousel(state, width, height, scale)
  local wide = width > height
  local orientation = wide and "wide" or "tall"
  local ratio = wide and 16 / 9 or 2 / 3
  local available = height - 220 * scale
  local cardWidth = math.min(width * (wide and 0.58 or 0.7), available * ratio)
  local cardHeight = cardWidth / ratio
  local stride = cardWidth + 18 * scale
  local middle = height / 2 - 2 * scale
  local markerWidth = math.min(65 * scale, width * 0.18)
  local markerHeight = math.min(markerWidth / ratio, 60 * scale)
  local markerTop = middle + cardHeight / 2 + 24 * scale
  local games = state.library.games
  for index, game in ipairs(games) do
    local selected = index == state.selected
    local shrink = selected and 1 or 0.92
    local size, tall = cardWidth * shrink, cardHeight * shrink
    local left = (width - size) / 2 + stride * (index - state.position)
    local top = middle - tall / 2
    local image = coverImage(game, orientation)
    if left < width and left + size > 0 then
      if selected then
        for ring = 0, 2 do
          local pad = (10 - ring * 3) * scale
          if ring == 2 then
            color(187, 255, 225)
          else
            color(80, 235, 219, 35 + ring * 35)
          end
          box(left - pad, top - pad, size + 2 * pad, tall + 2 * pad, 18 * scale)
        end
      end
      graphics.stencil(function()
        box(left, top, size, tall, 14 * scale)
      end, "replace", 1)
      graphics.setStencilTest("equal", 1)
      picture(image, left, top, size, tall)
      if not selected then
        color(6, 18, 24, 103)
        box(left, top, size, tall, 14 * scale)
      end
      graphics.setStencilTest()
      target("cover", left, top, size, tall, index)
      local activity = game
      if game.editor and not (game.transfer or game.pending or game.error) then
        activity = game.editor
      end
      if activity.transfer or activity.pending or activity.error then
        status(activity, state.words, left, top, size, tall, scale)
      elseif selected then
        local radius = math.min(21 * scale, tall * 0.15)
        local horizontal, vertical = left + size - radius * 1.55, top + tall - radius * 1.55
        color(8, 28, 42, 220)
        graphics.circle("fill", horizontal, vertical, radius)
        color(245, 254, 252)
        if game.file then
          for dot = -1, 1 do
            graphics.circle("fill", horizontal + dot * radius * 0.37, vertical, radius * 0.105)
          end
        else
          graphics.setLineWidth(2 * scale)
          graphics.line(horizontal, vertical - radius * 0.5, horizontal, vertical + radius * 0.23)
          graphics.line(horizontal - radius * 0.33, vertical - radius * 0.06, horizontal, vertical + radius * 0.26, horizontal + radius * 0.33, vertical - radius * 0.06)
          graphics.line(horizontal - radius * 0.4, vertical + radius * 0.48, horizontal + radius * 0.4, vertical + radius * 0.48)
        end
        target("action", horizontal - radius, vertical - radius, radius * 2, radius * 2, index)
      end
    end
    local markerLeft = (width - markerWidth) / 2 + (index - (#games + 1) / 2) * (markerWidth + 14 * scale)
    if selected then
      color(187, 255, 225)
      box(markerLeft - 3, markerTop - 3, markerWidth + 6, markerHeight + 6, 4)
    end
    picture(image, markerLeft, markerTop, markerWidth, markerHeight)
    target("marker", markerLeft, markerTop - 6, markerWidth, markerHeight + 12, index)
  end
end

local function hud(state, width, scale)
  local top = 12 * scale
  local right = width - top
  local size = 56 * scale
  local length = (128 + 10 * #state.balance) * scale
  local left = right - length
  color(10, 29, 44, 232)
  box(left, top, length, size, size / 2)
  for index, name in ipairs({ "dew", "profile" }) do
    local start = index == 1 and left or right - size
    local extent = index == 1 and length - size or size
    if state.focus == name then
      color(160, 233, 210, 130)
      box(start, top, extent, size, size / 2)
    end
    if not icons[name] then
      icons[name] = graphics.newImage(catalog.artwork[name])
    end
    picture(icons[name], start + 9 * scale, top + 9 * scale, 38 * scale, 38 * scale)
    target(name, start, top, extent, size)
  end
  color(244, 255, 255)
  drawText(state.balance, left + 46 * scale, top, length - 102 * scale, size, 18 * scale)
end

function console.home(width, height, state)
  local scale = math.min(1.4, width / 375, height / 600)
  background(width, height, scale, state.position - 1)
  carousel(state, width, height, scale)
  hud(state, width, math.max(0.7, scale))
  if state.library.failed and not state.dialog then
    local span = math.min(width - 12, 440)
    button("network", state.words.library_unavailable, (width - span) / 2, height - 44, span, 38, false)
  end
end

function console.dialog(state, width, height)
  console.targets = {}
  color(4, 17, 25, 170)
  graphics.rectangle("fill", 0, 0, width, height)
  local dialog = state.dialog
  local size = math.min(410, width - 32)
  local row = math.min(54, (height - 32) / (#dialog.items + 2))
  local length = row * (#dialog.items + 2)
  local left, top = (width - size) / 2, (height - length) / 2
  color(14, 40, 56)
  box(left, top, size, length, 22)
  color(244, 253, 249)
  drawText(dialog.title, left + 16, top, size - 32, row * 1.6, row * 0.37)
  for index, item in ipairs(dialog.items) do
    button(item.id, item.label, left + 15, top + (index + 0.55) * row, size - 30, row - 7, index == dialog.focus, index)
  end
end

function console.bar(width, height, state, profile, error)
  color(13, 38, 52)
  graphics.rectangle("fill", 0, 0, width, height)
  if profile then
    button("back", state.words.back, 8, 5, 90, height - 10, false)
    button("network", state.words.library_connection, width - 215, 5, 205, height - 10, false)
  else
    color(225, 250, 245)
    local middle = height / 2
    graphics.setLineWidth(2.5)
    graphics.line(13, middle, 25, middle - 11, 37, middle, 35, middle, 35, middle + 10,
      28, middle + 10, 28, middle + 3, 22, middle + 3, 22, middle + 10, 15, middle + 10, 15, middle, 13, middle)
    drawText("Arcade", 42, 0, 65, height, 16)
    target("home", 0, 0, 112, height)
    if error then
      drawText(state.words[error], 116, 0, width - 124, height, 14)
    end
  end
end

return console
