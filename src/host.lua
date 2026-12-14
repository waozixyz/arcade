local shovey = require("../../shovey/game/player_guest.ts")
local player = require("../../shovey/game/player_host")
local codec = require("../../shovey/game/editor/codec")
local catalog = require("./catalog.ts")
local ui = require("ziran/love/ui")
local files = love.filesystem
local host = {}

local function importRecords(identity, destination, include)
  local root = os.getenv("ARCADE_DATA")
  if not root or root == "" then
    root = files.getAppdataDirectory()
    if love.system.getOS() ~= "Android" then
      root = root .. "/arcade"
    end
  end
  local windows = love.system.getOS() == "Windows"
  if windows then root = root:gsub("\\", "/") end
  if root:sub(1, 1) ~= "/" and not (windows and root:match("^[A-Za-z]:/")) then
    root = files.getWorkingDirectory() .. "/" .. root
  end
  local path = root .. "/games/" .. identity .. "/records"
  if not files.mountFullPath(path, "previous", "read", true) then
    return true
  end
  local ok = files.createDirectory(destination)
  for _, name in ipairs(files.getDirectoryItems("previous")) do
    local source = "previous/" .. name
    local target = destination .. "/" .. name
    if files.getInfo(source, "file") and not files.getInfo(target) and
        (not include or include(name)) then
      local bytes = files.read(source)
      if not bytes or not files.write(target, bytes) then
        ok = false
        break
      end
    end
  end
  files.unmountFullPath(path)
  return ok
end

local function playerSetting(name)
  return name == "sound" or name == "controls" or name == "language" or name == "level-updates" or
    name == "chest.reminder.enabled" or name == "chest.reminder.time" or name == "chest.reminder.permission"
end

local function editorDraft(name)
  return name:match("^classic%-")
end

local function migrate()
  if files.getInfo("shovey/arcade-import.v1", "file") then
    return true
  end
  return importRecords("arcade.shovey-player", "shovey", playerSetting) and
    importRecords("arcade.shovey", "shovey") and
    importRecords("arcade.shovey-editor", "shovey/editor", editorDraft) and
    files.write("shovey/arcade-import.v1", "1") and files.flush()
end

local function openView(game, image)
  local folder = "games/" .. game.id .. "/records"
  if not files.createDirectory(folder) or not importRecords(game.id, folder) then
    return nil
  end
  local function broker(service, request)
    if service ~= "records" then
      return nil
    end
    local record = codec.read(request)
    if not record or type(record.name) ~= "string" or not record.name:match("^[%w_][%w_.-]*$") or #record.name >= 64 then
      return nil
    end
    local path = folder .. "/" .. record.name
    if record.op == "read" then
      -- The broker returns one string. Love also returns a byte count.
      local value = files.read(path)
      return value
    elseif record.op == "write" and type(record.value) == "string" and #record.value < 65536 then
      if files.write(path, record.value) and files.flush() then
        return "ok"
      end
    end
  end
  local app = catalog.openGuest(image, broker)
  if app and app.identity.id ~= game.name then
    app.close()
    return nil
  end
  return app
end

local function send(mode, language)
  local result = codec.read(host.app.command(codec.encode({ mode = mode, language = language })))
  if result and result.code == 0 then
    return result.reply
  end
end

function host.open(game, bytes)
  local frame = { focused = true, keys = {}, events = {}, x = 0, y = 0 }
  local image = { luaBytes = bytes }
  local app
  host.drawing = game.name == "shovey" or game.name == "shovey-editor"
  if host.drawing then
    local provider = player.create(function() return frame end, "shovey", migrate)
    -- Only the standalone web player owns its URL, mini mode and referral
    -- parameters. A hosted guest has no URL API and uses Arcade's viewport.
    if love.system.getOS() == "Web" then
      provider.platform = function()
        return { os = "Arcade", locales = love.system.getPreferredLocales() }
      end
    end
    app = shovey.openShoveyGuest(image, game.name == "shovey-editor", provider)
  else
    app = openView(game, image)
  end
  if not app then
    return false
  end
  host.app, host.frame = app, frame
  host.area = { x = 0, y = 0, width = 1, height = 1 }
  host.started = false
  host.error = nil
  if not host.drawing then
    ui.open(function() return app.view(host.area) end)
  end
  return true
end

function host.close()
  if host.started and send(4) ~= "saved" then
    host.error = "rejected"
    return false
  end
  if ui.isOpen() then
    ui.close()
  end
  host.app.close()
  host.app = nil
  host.error = nil
  love.keyboard.setTextInput(false)
  return true
end

function host.back()
  if not host.started or send(5) ~= "handled" then
    host.close()
  end
end

function host.event(event)
  local frame = host.frame
  if event.op == "press" or event.op == "release" or event.op == "move" then
    event.x, event.y = event.x - host.area.x, event.y - host.area.y
    frame.x, frame.y = event.x, event.y
  end
  frame.events[#frame.events + 1] = event
end

function host.draw(area, delta, language)
  host.area = area
  local frame = host.frame
  frame.width, frame.height = area.width, area.height
  frame.dt = math.min(delta, 1)
  frame.focused = love.window.hasFocus()
  if host.drawing then
    host.app.view(area)
    frame.keys = {}
    for _, key in ipairs({ "left", "right", "up", "down", "lshift", "rshift", "lctrl", "rctrl" }) do
      if love.keyboard.isDown(key) then
        frame.keys[#frame.keys + 1] = key
      end
    end
  end
  local result = send(2, not host.started and language or nil)
  frame.events = {}
  if result == "leave" then
    host.close()
  elseif result ~= "ok" then
    host.error = "rejected"
  else
    host.started = true
    if not host.drawing then
      ui.draw(area.x, area.y, area.width, area.height)
    end
  end
end

return host
