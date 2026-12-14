# Arcade

Arcade is Waozi's Ziran game launcher. The console shows the original painted
covers for Shovey, Apfelwurm and Choano in landscape and portrait. Shovey and
its Classic editor are bundled for offline play. Apfelwurm, its editor and
Choano need compatible signed ZX02 exports from their publishers. Their older
ZX30 builds cannot run in this host. Chess remains disabled in `apps.json`.

## Build in the Ziran checkout

Arcade uses the adjacent Entity and Shovey checkouts and the root `./ziran`.
Shovey must have its dependencies installed and its public guest resources
prepared by `apps/waozi/shovey/scripts/prepare-guest-resources.py`. The expected
resource table is `../shovey/build/game-generated/public/resources.ts`.
Arcade reads Shovey's player and editor entries without modifying that checkout.

```sh
cd apps/waozi/arcade
make setup
make check
make native
./build/arcade
```

`make setup` restores `ziran.lock`, links current checkout providers locally
and builds both guests. `make games` refreshes them and their size and SHA-256
records in `build/bundled.json`. Run it after updating Shovey, before running
`../../../ziran run main.lua` directly. All packaging targets do this automatically.

| Target | Output |
| --- | --- |
| `make image` | `build/arcade.zx` with `shovey.zx` and `shovey-editor.zx` alongside |
| `make native` | `build/arcade` with both guests embedded |
| `make windows` | Targets `build/arcade.exe` and `build/arcade-windows.zip` with UCRT64. Currently blocked by the missing Windows provider for `ziran/theme` used by Entity. |
| `make android` | `build/arcade.apk` for `xyz.waozi.arcade` using `VERSION` and `packaging/android/version-code` |
| `make web` | `build/arcade-web.zip` for a static server with WebAssembly support |

`make test` exercises the native package in private Xvfb windows and tests
the signed download flow against a loopback server and disposable key. It
uses Python with Pillow and cryptography, ImageMagick and xdotool.
`make test-vm` checks the same console through `ziran run`. After a
web build, `make test-web` exercises the archive with Playwright and headless
Chromium. Set `CHROMIUM` to override `/usr/bin/chromium`.
`make test-android` verifies the APK signature, version, launcher, icons and
both guest image hashes without installing it.

## Controls and storage

Swipe or scroll, use the arrow keys, D-pad or left stick, or select a side
cover or thumbnail. Activate the centered game with a click, Enter or A.
Use a long press, right-click, P or X for properties, updates, removal and
editor access. Tab or Y focuses the profile and Dew controls. Escape or B
goes back. The house, F1 or controller Back saves and returns to the library.

The first connection choice is saved. Change it from Profile or the game
properties. In online mode Arcade checks the signed library in the background.
Downloads show progress on the cover and allow continued browsing. Cached games
can open offline. See [Game compatibility](docs/GAME_COMPATIBILITY.md) for the
package contract and identifiers.

Entity supplies the shared profile. Arcade uses the `inbe.arcade` Love save
identity. It reads existing records from `$ARCADE_DATA/games/<catalog-id>/records`
or the platform's Arcade data directory. The import leaves the originals and
newer saves intact. Shovey and its editor share the `shovey/` save namespace.
Removing a downloaded game leaves its records in place.

## Artwork and history

`assets/arcade/library/sources.json` records the cover sources. The launcher
uses MingCute's `game_2` and the profile uses `user_2` under the
[Apache 2.0 license](assets/hud/LICENSE). The Dew jewel is from the shared Apps
artwork. The previous SDK implementation, including the disabled Chess export
and its tools, is available in `waozi/arcade` at `ceac01b8`.
