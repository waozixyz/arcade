local catalog = require("./catalog.ts")
local http = require("ziran/http/text")
local transfers = require("../../shovey/game/profile/island_package").httpTransfer({
  startBytes = function(request) return catalog.fetchImage(request.url, request.maxBytes, request.timeout) end,
  pollBytes = http.pollBytes, readBytes = http.readBytes, cancel = http.cancel
})
local files = love.filesystem
local library = { games = {}, byId = {}, sequence = catalog.versions.arcade.sequence }
local origin = os.getenv("ARCADE_PACKAGE_ORIGIN") or catalog.node.origin
local base = origin .. "/api/v2/packages/" .. catalog.node.app_id .. "/"
local query = "latest?host_api=1&oldest_host_api=1&module_api=2&bucket=99&format=zx&zx=1"
local downloads = "resources/downloads/"
local nextRefresh = 0

local function word(bytes, offset)
  local a, b, c, d = bytes:byte(offset, offset + 3)
  return a + 256 * (b + 256 * (c + 256 * d))
end

local function verify(image, bytes)
  if not image or type(bytes) ~= "string" or #bytes ~= image.size or #bytes < 16 then
    return false
  end
  if bytes:sub(1, 4) ~= "ZX01" or (word(bytes, 5) ~= 1 and word(bytes, 5) ~= 2) or
      word(bytes, 9) ~= #bytes or word(bytes, 13) ~= 0 then
    return false
  end
  return love.data.encode("string", "hex", love.data.hash("sha256", bytes)) == image.sha256
end

local function register(name)
  local metadata = catalog.versions[name]
  local game = { name = name, title = metadata.title, id = metadata.id, version = metadata.version }
  library.byId[game.id] = game
  game.image = catalog.bundledImages[name]
  local path = "build/" .. name .. ".zx"
  if game.image and not files.getInfo(path, "file") then
    path = name .. ".zx"
  end
  if game.image and files.getInfo(path, "file") then
    game.file = path
    game.bundled = true
    game.installed = game.image
    game.original = path
  end
  return game
end

local function cached(game)
  if not game.image then
    return
  end
  local path = downloads .. game.image.sha256 .. ".zx"
  if files.getInfo(path, "file") then
    game.file = path
    game.installed = game.image
    game.bundled = false
  end
end

local function stop(game)
  if game.transfer then
    transfers.stop(game.transfer)
    game.transfer = nil
  end
  game.pending = nil
end

local function restoreBundled(game)
  game.file = game.original
  game.installed = game.original and catalog.bundledImages[game.name]
  game.bundled = game.original ~= nil
end

local function apply(document, persist)
  local release = catalog.signedLibrary(document)
  if not release or release.sequence < library.sequence then
    return false
  end
  if release.sequence == library.sequence then
    return true
  end
  for _, image in ipairs(release.dependencies) do
    if not library.byId[image.appId] then
      return false
    end
  end
  if persist and not (files.write("node/current.json", document) and files.flush()) then
    return false
  end
  library.sequence = release.sequence
  for _, image in ipairs(release.dependencies) do
    local game = library.byId[image.appId]
    if not game.image or game.image.sha256 ~= image.sha256 then
      if game.transfer then stop(game) end
      game.image = image
      game.version = image.version
      game.error = nil
      cached(game)
    end
  end
  return true
end

function library.load()
  assert(files.createDirectory("node") and files.createDirectory("resources/downloads"))
  for _, name in ipairs(catalog.library.packages) do
    local game = register(name)
    local editor = catalog.library.editors[name]
    if editor then
      game.editor = register(editor)
    end
    library.games[#library.games + 1] = game
  end
  local document = files.read("node/current.json")
  if document then
    apply(document, false)
  end
  for _, game in pairs(library.byId) do
    cached(game)
  end
  local choice = files.read("library-connection")
  if choice == "online" or choice == "offline" then library.connection = choice end
end

function library.connect(online)
  local choice = online and "online" or "offline"
  if not files.write("library-connection", choice) or not files.flush() then
    return false
  end
  library.connection = choice
  nextRefresh = 0
  library.failed = false
  if not online then
    if library.request then
      http.cancel(library.request)
      library.request = nil
    end
    for _, game in pairs(library.byId) do
      stop(game)
    end
  end
  return true
end

function library.read(game)
  local data = game.file and files.read(game.file)
  if verify(game.installed, data) then
    return data
  end
  if game.bundled then game.original = nil end
  restoreBundled(game)
  game.error = "download_failed"
end

function library.remove(game)
  if game.bundled or not game.file or not files.remove(game.file) then
    return false
  end
  restoreBundled(game)
  game.error = nil
  return files.flush()
end

function library.cancel(game)
  stop(game)
end

function library.close()
  if library.request then http.cancel(library.request); library.request = nil end
  for _, game in pairs(library.byId) do stop(game) end
end

function library.download(game)
  if game.transfer or game.pending then
    return
  end
  game.error = nil
  if library.connection ~= "online" then
    game.error = "offline_library"
    return
  end
  if not game.image then
    game.pending = true
    if not library.request then nextRefresh = 0 end
    return
  end
  local request = transfers.start("GET", base .. game.image.sha256 .. ".zx", game.image.size + 1, 120000)
  if request then
    game.transfer = request
    game.transfer.length = 0
  else
    game.error = "download_failed"
  end
end

local function receive(game)
  local status, data = transfers.poll(game.transfer)
  if status == nil then return end
  local path = downloads .. game.image.sha256 .. ".zx"
  if status ~= 200 or not verify(game.image, data) or not files.write(path, data) or not files.flush() then
    return false
  end
  cached(game)
  return true
end

function library.update(now)
  if library.connection ~= "online" then
    return
  end
  if library.request then
    local response = http.poll(library.request)
    if response.state ~= "pending" then
      library.request = nil
      library.failed = response.state ~= "done" or response.status ~= 200 or not apply(response.body, true)
    end
  elseif now >= nextRefresh then
    nextRefresh = now + 300
    local response = catalog.refresh(base .. query)
    library.failed = response.state ~= "started"
    library.request = response.id
  end
  for _, game in pairs(library.byId) do
    if game.pending and not library.request then
      game.pending = nil
      if not game.image then
        game.error = "library_unavailable"
      elseif not game.file then
        library.download(game)
      end
    end
    if game.transfer then
      local success = receive(game)
      if success == false then
        stop(game)
        game.error = "download_failed"
      elseif success then
        game.transfer = nil
        game.error = nil
      end
    end
  end
end

return library
