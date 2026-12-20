# Game compatibility

`games.json` controls shelf order and editor associations. `apps/versions.json`
preserves the published IDs, versions and release floor. Shovey's public player
and editor export the hosted interface used by `game/player_guest.ts` in the
adjacent game repository. Arcade builds both as ZX01 images from the same
source tree.

| Library ID | Embedded ID | Adapter |
| --- | --- | --- |
| `arcade.shovey` | `shovey` | Shovey player |
| `arcade.shovey-editor` | `shovey-editor` | Shovey editor |
| `xyz.waozi.wurm` | `wurm` | Hosted view |
| `xyz.waozi.wurm-editor` | `wurm-editor` | Hosted view |
| `xyz.waozi.choano` | `choano` | Hosted view |

## Signed packages

The `inbe.arcade` catalog comes from `/api/v2/packages/inbe.arcade/latest` on
the origin in `packaging/node.json`. Arcade requests `format=zx&zx=1`
along with the host and module APIs. An origin override for testing leaves
the pinned public key unchanged. `src/catalog.ts` uses the Mesh v2 release parser
and Ed25519 verification. The signed release must use `kryon-app-v1`, host API
1, module API 2, data schema 0, the configured key ID and a sequence above the
published floor. Arcade rejects unknown dependency IDs and older sequences.
Each dependency names a version, byte length and SHA-256 digest. Serve its
ZX01 image at `/api/v2/packages/inbe.arcade/<sha256>.zx`. The native package
version and catalog sequence are independent.

Arcade checks the 16-byte header when downloading a game and before opening
any cached or bundled image. The four bytes `ZX01` precede three little-endian
32-bit integers giving revision `1` (without type descriptors) or `2` (with
them), the full image byte count and zero required
feature bits. The size and SHA-256 digest must also match the signed catalog
or the bundled record. The embedded host validates the image graph before
initializing the game. Older image formats must be rebuilt from source;
changing header bytes does not convert them.

## Hosted views

Export `hostedView` and `hostedCommand` using the Ziran embedded-app interface.
The identity response uses code `0x41505031`, minimum API 1 and the embedded
ID above. Mode 2 advances a frame and returns `ok` or `leave`. Mode 4 must
acknowledge `saved` before close. Mode 5 returns `handled` when the game took
Back. The first frame includes the preferred language. `tests/guest.tsx` is a
transport fixture for this contract.

The `records` service accepts a JSON request with `op` and `name`. Reads return
the saved string. Writes supply `value` and return `ok` after flushing. Names
are ASCII letters, digits, underscores, dots and hyphens, must start with a
letter, digit or underscore, and are limited to 63 bytes. Values are under
64 KiB. Each title has its own `games/<library-id>/records` directory. The
Shovey adapter separately provides its own drawing, input, sound, profile,
account and checkpoint services.
