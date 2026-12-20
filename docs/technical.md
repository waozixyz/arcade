[Back to the app](../README.md)

Commands below run from the repository root unless stated otherwise.

# Arcade

Arcade is Waozi's Ziran game launcher. It loads only ZX01 images. The console
shows the original painted covers for Shovey, Apfelwurm and Choano in landscape
and portrait. Shovey and its Classic editor are bundled for offline play.
Apfelwurm, its editor and Choano need signed ZX01 exports from their
publishers. Chess remains disabled in `apps.json`.

## Build in the Ziran checkout

Arcade uses the adjacent Entity and Shovey checkouts and the root `./ziran`.
Shovey must have its dependencies installed and its public guest resources
prepared by `../waozi/shovey/scripts/prepare-guest-resources.py`. The expected
resource table is `../shovey/build/game-generated/public/resources.ts`.
Arcade reads Shovey's player and editor entries without modifying that checkout.

```sh
cd ../waozi/arcade
make setup
make check
make native
./build/arcade
```

`make setup` restores `ziran.lock`, links every locked package to its source
in this checkout and builds both ZX01 guests. Run `make link` to refresh the
source links in an existing checkout. After updating Shovey, run `make games`
before `../../ziran/ziran run main.lua`. The build verifies each image header and
records its version, size and SHA-256 digest in `build/bundled.json`. Packaging
targets rebuild the guests automatically.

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
`make test-android` verifies the APK signature, version, launcher, icons,
all three ZX01 headers and both guest records without installing it.

For an arm64 build, run `ZIRAN_ANDROID_ABIS=arm64-v8a make android`.
The SDK uses the existing `$HOME/.android/debug.keystore` for development
signing. Before treating it as an upgrade, compare its certificate with the
installed package: `python3 tests/android_package_test.py --installed-record
/path/to/xyz.waozi.arcade.json`. A different signer cannot update that install.
To build without signing, use `ZIRAN_ANDROID_ABIS=arm64-v8a
ZIRAN_ANDROID_SIGNING=unsigned make android`, then run
`python3 tests/android_package_test.py --unsigned`. This verifies package
contents only; an unsigned APK is not installable.

## Controls and storage

Swipe or scroll, use the arrow keys, D-pad or left stick, or select a side
cover or thumbnail. Activate the centered game with a click, Enter or A.
Use a long press, right-click, P or X for properties, updates, removal and
editor access. Tab or Y focuses the profile and Dew controls. Escape or B
goes back. The house, F1 or controller Back saves and returns to the library.

The first connection choice is saved. Change it from Profile or the game
properties. In online mode Arcade checks the signed library in the background.
Downloads show progress on the cover and allow continued browsing. Cached games
can open offline. See [Game compatibility](../docs/GAME_COMPATIBILITY.md) for the
package contract and identifiers.

Entity supplies the shared profile. Arcade uses the `inbe.arcade` Love save
identity. It reads existing records from `$ARCADE_DATA/games/<catalog-id>/records`
or the platform's Arcade data directory. The import leaves the originals and
newer saves intact. Shovey and its editor share the `shovey/` save namespace.
Removing a downloaded game leaves its records in place.

## Artwork

`assets/arcade/library/sources.json` records the cover sources. The launcher
uses MingCute's `game_2` and the profile uses `user_2` under the
[Apache 2.0 license](../assets/hud/LICENSE). The Dew jewel is from the shared Apps
artwork.
