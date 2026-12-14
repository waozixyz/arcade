local catalog = require("./src/catalog.ts")
local library = require("./src/packages")
local console = require("./src/console")
local host = require("./src/host")
local entity = require("waozi/entity/hosted")
local codec = require("../shovey/game/editor/codec")
local openProfile = require("../shovey/game/profile/open_view")
local ui = require("ziran/love/ui")
local graphics = love.graphics
local state = { selected = 1, position = 1, library = library, balance = "-" }
local elapsed, balanceAt = 0, 0
local pressed, axis, profile, ready
local barHeight = 48

local function selectGame(index)
  state.focus = nil
  state.selected = math.max(1, math.min(index, #library.games))
end

local function connection(game)
  local words = state.words
  state.dialog = {
    title = words.allow_content_title, focus = library.connection == "online" and 1 or 2, game = game,
    items = { { id = "online", label = words.allow_content }, { id = "offline", label = words.stay_offline } }
  }
end

local function launch(game)
  if game.file then
    local bytes = library.read(game)
    if bytes and host.open(game, bytes) then
      game.error = nil
      state.dialog = nil
    else
      game.error = game.error or "rejected"
    end
  elseif library.connection ~= "online" then
    connection(game)
  else
    library.download(game)
  end
end

local function properties(game)
  local words = state.words
  local items = {}
  local function add(id, label)
    items[#items + 1] = { id = id, label = label }
  end
  if game.transfer or game.pending then
    add("stop", words.cancel)
  elseif game.file then
    add("play", words.play)
    if game.installed.sha256 ~= game.image.sha256 then
      add("download", words.update .. " " .. game.version)
    end
    if not game.bundled then
      add("remove", words.uninstall)
    end
  else
    local size = game.image and string.format(" (%.1f MiB)", game.image.size / 1048576) or ""
    add("download", words.download .. size)
  end
  if game.editor then
    add("editor", game.editor.title)
  end
  add("network", words.library_connection)
  add("close", words.close)
  local title = game.title .. " " .. (game.installed and game.installed.version or game.version)
  if game.error then
    title = game.title .. "\n" .. words[game.error]
  end
  state.dialog = { title = title, items = items, focus = 1, game = game }
end

local function showProfile(section)
  openProfile(ui, entity, {
    app = "arcade", language = state.language, touch = love.system.getOS() == "Android",
    hostPumpsAccounts = true, section = section, edition = "direct",
    background = "#102736", surface = "#204055", text = "#f4fbff",
    border = "#52546b", accent = "#aefadc", accentText = "#102736"
  })
  profile = true
  state.focus = nil
end

local function back()
  if state.dialog then
    if library.connection then
      state.dialog = nil
    elseif library.connect(false) then
      state.dialog = nil
    end
  elseif profile then
    if not ui.back() then
      ui.close()
      profile = false
    end
  elseif host.app then
    host.back()
  else
    love.event.quit()
  end
end

local function activate(id, index)
  local dialog = state.dialog
  local game = dialog and dialog.game or library.games[state.selected]
  if id == "online" or id == "offline" then
    if library.connect(id == "online") then
      state.dialog = nil
      if id == "online" and dialog.game then library.download(dialog.game) end
    else
      dialog.title = state.words.rejected
    end
    return
  end
  state.dialog = nil
  if id == "network" then
    connection()
  elseif id == "home" then
    host.close()
  elseif id == "back" then
    back()
  elseif id == "dew" or id == "profile" then
    showProfile(id)
  elseif id == "marker" or (id == "cover" and index ~= state.selected) then
    selectGame(index)
  elseif (id == "action" and game.file) or id == "properties" then
    properties(game)
  elseif id == "editor" then
    properties(game.editor)
  elseif id == "remove" then
    if not library.remove(game) then game.error = "rejected" end
  elseif id == "stop" then
    library.cancel(game)
  elseif id == "download" then
    if library.connection == "online" then library.download(game) else connection(game) end
  elseif id == "play" or id == "cover" or id == "action" then
    launch(game)
  end
end

function love.load()
  local icon = graphics.newImage(catalog.artwork.icon)
  local canvas = graphics.newCanvas(icon:getDimensions())
  graphics.setCanvas(canvas)
  graphics.clear(0, 0, 0, 0)
  graphics.draw(icon)
  graphics.setCanvas()
  love.window.setIcon(canvas:newImageData())
  state.language = "en"
  for _, locale in ipairs(love.system.getPreferredLocales()) do
    local code = locale:sub(1, 2)
    if catalog.words[code] then
      state.language = code
      break
    end
  end
  state.words = catalog.words[state.language]
  entity.temporaryAccounts(false)
end

function love.update(delta)
  if not ready then
    if not love.filesystem.isReady() then return end
    library.load()
    if not library.connection then connection() end
    ready = true
  end
  elapsed = elapsed + delta
  state.position = state.position + (state.selected - state.position) * (1 - math.exp(-18 * delta))
  if math.abs(state.position - state.selected) < 0.001 then state.position = state.selected end
  entity.pumpAccounts()
  library.update(elapsed)
  if not host.app and elapsed >= balanceAt then
    balanceAt = elapsed + 5
    local wallet = codec.read(entity.dew("balance"))
    state.balance = wallet and type(wallet.units) == "number" and tostring(wallet.units) or "-"
  end
end

function love.draw()
  if not ready then return end
  console.targets = {}
  local width, height = graphics.getDimensions()
  if host.app or profile then
    if host.app then
      host.draw({ x = 0, y = barHeight, width = width, height = math.max(1, height - barHeight) },
        love.timer.getDelta(), state.language)
    else
      ui.draw(0, barHeight, width, height - barHeight)
    end
    console.bar(width, barHeight, state, profile, host.error)
  else
    console.home(width, height, state)
  end
  if state.dialog then console.dialog(state, width, height) end
end

local function surface()
  return profile or host.app and not host.drawing
end

function love.mousepressed(x, y, button, touch)
  local target = console.hit(x, y)
  if button == 2 and not state.dialog and not profile and not host.app then
    if target and target.index then selectGame(target.index) end
    properties(library.games[state.selected])
  elseif target and button == 1 then
    pressed = { target = target, x = x, y = y, time = elapsed }
  elseif not state.dialog then
    if surface() then
      ui.mousepressed(x, y, button, touch)
    elseif host.app then
      host.event({ op = "press", x = x, y = y, button = button, touch = touch })
    end
  end
end

function love.mousereleased(x, y, button, touch, presses)
  local down = pressed
  pressed = nil
  if down then
    if presses == 0 then return end
    local target = console.hit(x, y)
    if down.target.id == "cover" and math.abs(x - down.x) > 44 and math.abs(x - down.x) > math.abs(y - down.y) then
      selectGame(state.selected + (x > down.x and -1 or 1))
    elseif target and target.id == down.target.id and target.index == down.target.index then
      if target.id == "cover" and elapsed - down.time > 0.6 then
        selectGame(target.index)
        properties(library.games[state.selected])
      else
        activate(target.id, target.index)
      end
    end
  elseif not state.dialog then
    if surface() then
      ui.mousereleased(x, y, button, touch, presses)
    elseif host.app then
      host.event({ op = "release", x = x, y = y, button = button, touch = touch, presses = presses })
    end
  end
end

function love.mousemoved(x, y, dx, dy, touch)
  if state.dialog or pressed then return end
  if surface() then
    ui.mousemoved(x, y, dx, dy, touch)
  elseif host.app then
    host.event({ op = "move", x = x, y = y, dx = dx, dy = dy, touch = touch })
  end
end

function love.wheelmoved(x, y)
  if state.dialog then return end
  if surface() then
    ui.wheelmoved(x, y)
  elseif host.app then
    host.event({ op = "wheel", x = x, y = y })
  else
    selectGame(state.selected + ((x ~= 0 and x or -y) > 0 and 1 or -1))
  end
end

function love.keypressed(key, scancode, repeatKey)
  if not ready then return end
  local confirm = key == "return" or key == "kpenter" or key == "space"
  local dialog = state.dialog
  if key == "escape" or key == "acback" then
    back()
  elseif dialog then
    if confirm then
      activate(dialog.items[dialog.focus].id)
    elseif key == "up" or key == "down" or key == "tab" then
      dialog.focus = (dialog.focus - 1 + (key == "up" and -1 or 1)) % #dialog.items + 1
    end
  elseif host.app and key == "f1" then
    host.close()
  elseif surface() then
    ui.keypressed(key)
  elseif host.app then
    host.event({ op = "key", key = key, scancode = scancode, repeatKey = repeatKey })
  elseif key == "tab" or key == "up" then
    if state.focus == "profile" then state.focus = "dew"
    elseif state.focus == "dew" then state.focus = nil
    else state.focus = "profile" end
  elseif key == "down" then
    state.focus = nil
  elseif key == "left" or key == "right" then
    if state.focus then
      state.focus = key == "left" and "dew" or "profile"
    else
      selectGame(state.selected + (key == "left" and -1 or 1))
    end
  elseif confirm then
    activate(state.focus or "cover", state.selected)
  elseif key == "menu" or key == "p" then
    properties(library.games[state.selected])
  end
end

local buttons = { a = "return", b = "escape", x = "p", y = "tab", back = "f1",
  dpleft = "left", dpright = "right", dpup = "up", dpdown = "down" }

function love.gamepadpressed(_, button)
  if buttons[button] then love.keypressed(buttons[button]) end
end

function love.gamepadreleased(_, button)
  if buttons[button] then love.keyreleased(buttons[button]) end
end

function love.gamepadaxis(_, name, value)
  if name ~= "leftx" then return end
  if axis and math.abs(value) < 0.3 then
    love.keyreleased(axis)
    axis = nil
  elseif not axis and math.abs(value) > 0.6 then
    axis = value > 0 and "right" or "left"
    love.keypressed(axis)
  end
end

function love.keyreleased(key)
  if host.app and host.drawing then host.event({ op = "key-up", key = key }) end
end

function love.textedited(value)
  if host.app and host.drawing then host.event({ op = "composition", text = value }) end
end

function love.textinput(value)
  if state.dialog then return end
  if surface() then
    ui.textinput(value)
  elseif host.app then
    host.event({ op = "text", text = value })
  end
end

function love.quit()
  if host.app and not host.close() then return true end
  library.close()
end
