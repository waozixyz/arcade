-- Use an isolated node and a disposable publisher. Production always imports
-- its signer from packaging/node.json, never from a response or environment.
local catalog = require("../src/catalog.ts")
local library = require("../src/packages")
local host = require("../src/host")
local scenario

function love.conf(conf)
  conf.identity = "arcade-package-test"
  conf.window.width, conf.window.height = 360, 600
end

local function finish(game)
  while game.pending or game.transfer or library.request do coroutine.yield() end
end

-- Match the length and digest of each invalid image so the header alone
-- determines whether the cache entry is accepted.
local function rejectImage(bytes)
  local path = "resources/downloads/header-test.zx"
  assert(love.filesystem.write(path, bytes))
  local digest = love.data.encode("string", "hex", love.data.hash("sha256", bytes))
  local game = { file = path, installed = { size = #bytes, sha256 = digest } }
  assert(not library.read(game) and game.error == "download_failed", "Invalid ZX header accepted")
  assert(love.filesystem.remove(path))
end

local function exercise()
  -- Validate the header gate independently of catalog loading and host startup.
  local bundled = assert(love.filesystem.read("header-fixture.zx"))
  local digest = love.data.encode("string", "hex", love.data.hash("sha256", bundled))
  assert(library.read({ file = "header-fixture.zx", installed = { size = #bundled, sha256 = digest } }))
  assert(love.filesystem.createDirectory("resources/downloads"))
  rejectImage(bundled:sub(1, 15))
  for _, magic in ipairs({ "ZX02", "ZX03" }) do
    rejectImage(magic .. bundled:sub(5))
  end
  for _, revision in ipairs({ 0, 3 }) do
    rejectImage(bundled:sub(1, 4) .. string.char(revision, 0, 0, 0) .. bundled:sub(9))
  end
  for _, offset in ipairs({ 1, 9, 13 }) do
    local changed = string.char((bundled:byte(offset) + 1) % 256)
    rejectImage(bundled:sub(1, offset - 1) .. changed .. bundled:sub(offset + 1))
  end
  print("Arcade ZX01 fixture accepted; obsolete formats and invalid headers rejected")
  assert(os.getenv("ARCADE_PACKAGE_ORIGIN"):match("^http://127%.0%.0%.1:"))
  local signed = assert(os.getenv("ARCADE_TEST_DOCUMENT"))
  assert(not catalog.signedLibrary(signed), "Production accepted a test signer")
  catalog.node.public_key = assert(os.getenv("ARCADE_TEST_PUBLIC"))
  assert(catalog.signedLibrary(signed), "Signed release rejected")
  local modified = signed:gsub("xyz.waozi.wurm", "xyz.waozi.choano")
  assert(not catalog.signedLibrary(modified), "Incorrect signature accepted")
  library.load()
  local game = library.games[2]
  assert(game.name == "wurm" and game.editor.name == "wurm-editor")
  if not os.getenv("ARCADE_TEST_RESTART") then
    assert(not library.connection and library.connect(false))
    library.download(game)
    assert(game.error == "offline_library" and not game.transfer)
    assert(library.connect(true))
    library.download(game)
    assert(game.pending)
    finish(game)
    assert(not library.failed, "Signed catalog request failed")
    assert(game.image, "Missing dependency")
    assert(game.error == "download_failed", "Damaged response not rejected")
    assert(not game.file and love.filesystem.read("node/current.json") == signed)
    library.download(game)
    local transfer = assert(game.transfer)
    library.download(game)
    assert(game.transfer == transfer, "Duplicate transfer")
    finish(game)
    assert(game.file and not game.error, "Retry failed")
    assert(library.connect(false))
    library.close()
    love.event.quit()
    return
  end
  assert(library.connection == "offline" and game.file, "Download unavailable after restart")
  local image = assert(library.read(game))
  assert(not host.open(library.games[3], image), "Guest identity mismatch accepted")
  assert(host.open(game, image), "Valid fixture not opened")
  assert(love.filesystem.read("games/" .. game.id .. "/records/campaign") == "original", "Import failed")
  host.draw({ x = 0, y = 48, width = 360, height = 552 }, 0.03, "en")
  assert(host.started, "Frame failed")
  assert(host.close(), "Guest save failed")
  assert(library.remove(game) and not game.file, "Could not remove guest")
  local record = "games/" .. game.id .. "/records/campaign"
  assert(love.filesystem.read(record) == "continued", "Removing game erased progress")
  library.close()
  print("Arcade ZX01 headers, signed catalog, offline restart, corrupt download, retry, identity, save and removal passed")
  love.event.quit()
end

function love.load()
  scenario = coroutine.create(exercise)
end

function love.draw()
  library.update(love.timer.getTime())
  local ok, message = coroutine.resume(scenario)
  if not ok then
    if type(message) == "table" then
      for key, value in pairs(message) do print(key, value) end
    else
      print(message)
    end
    os.exit(1)
  end
end
