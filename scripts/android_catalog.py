"""Strict content boundary for the thin Android Arcade launcher."""
import hashlib
import io
import json
import struct
import subprocess
from functools import lru_cache
from pathlib import Path
from node_config import node_source
from hud_assets import HUD_PATHS, hud_asset_hashes

ROOT = Path(__file__).resolve().parents[1]
ZX_MAGIC = 0x585A
ZX_VERSION = 30
ZX_HEADER = struct.pack('<2I', ZX_MAGIC, ZX_VERSION)
ESSENTIALS = {'arcade.zx', 'arcade.json', 'apps.zx', 'entity.zx', 'kryon-font.ttf'}


@lru_cache(maxsize=1)
def profile_asset_hashes():
    flags = [] if (ROOT / 'ziran.local.toml').is_file() else ['--locked']
    package = Path(subprocess.check_output(
        [str(ROOT / 'scripts/ziran.sh'), 'pkg', 'path', 'entity', *flags],
        cwd=ROOT, text=True).strip())
    paths = json.loads((package / 'asset-groups.json').read_text())['profile']
    result = {}
    for path in paths:
        with (package / path).open('rb') as source:
            result[path] = hashlib.file_digest(source, 'sha256').hexdigest()
    return result


@lru_cache(maxsize=1)
def hud_hashes():
    flags = [] if (ROOT / 'ziran.local.toml').is_file() else ['--locked']
    package = Path(subprocess.check_output(
        [str(ROOT / 'scripts/ziran.sh'), 'pkg', 'path', 'apps', *flags],
        cwd=ROOT, text=True).strip())
    return hud_asset_hashes(package)


def profile_assets():
    return set(profile_asset_hashes())


def bundle_assets(payload, limit):
    # The catalog is tiny. Reject packed collections before allocating/reading
    # their contents, then inspect every actual asset rather than path strings
    # in the JSON (which intentionally names remote game and art resources).
    # The container is the SDK's ZX 30 executable: versions 26 and 27 are
    # refused by name and older drafts fail the version check.
    assert len(payload) <= limit, 'Bundle exceeds its asset policy budget'
    assert len(payload) >= 64, 'Truncated bundle'
    magic, version, header_size, entry_size, required, optional, count, flags, total, directory, algorithm, reserved = struct.unpack_from('<4I2Q2I2Q2I', payload)
    assert (magic, version) == (ZX_MAGIC, ZX_VERSION), 'Unsupported catalog bundle'
    assert (header_size, entry_size, directory, algorithm, reserved) == (64, 32, 64, 1, 0), 'Invalid bundle header'
    # Portable LIR is always required; a multi-file app adds module linkage.
    assert required in (1, 3), 'Unsupported bundle features'
    assert flags == 0, 'Unsupported bundle flags'
    assert total == len(payload) and 3 <= count <= 1024, 'Invalid bundle size'
    expected = 64 + count * 32
    assert expected <= len(payload), 'Truncated section directory'
    sections = {}
    previous = 0
    linkage = required == 3
    for index in range(count):
        kind, section_flags, offset, size, alignment, section_reserved = struct.unpack_from('<2I2Q2I', payload, 64 + index * 32)
        assert kind > previous, 'Duplicate or unordered bundle section'
        previous = kind
        assert section_reserved == 0 and section_flags in (0, 1), 'Invalid section flags'
        assert 1 <= alignment <= 4096 and alignment & (alignment - 1) == 0, 'Invalid section alignment'
        aligned = (expected + alignment - 1) & -alignment
        assert offset == aligned and offset <= len(payload) and size <= len(payload) - offset, 'Invalid section bounds'
        assert not any(payload[expected:offset]), 'Invalid section padding'
        if kind in (1, 2, 3):
            assert section_flags == 1, 'Missing required section flag'
        elif kind == 5:
            # One required, 8-aligned linkage section carries a multi-file
            # app's modules beside its non-empty interface section.
            assert linkage and section_flags == 1 and size > 0 and alignment == 8, 'Invalid module linkage section'
        else:
            assert section_flags == 0, 'Unknown required section'
        sections[kind] = payload[offset:offset + size]
        expected = offset + size
    assert expected == len(payload) and {1, 2, 3} <= sections.keys(), 'Missing or trailing bundle section'
    if linkage:
        assert sections.get(5) and sections.get(0x80000003), 'Module linkage needs its interface section'
    manifest = sections[1]
    assert len(manifest) == 128 and sections[2], 'Invalid bundle manifest'
    schema, lir, entry, capabilities, assembly_required, asset_count, proof, manifest_reserved = struct.unpack_from('<8I', manifest)
    assert schema == 1 and lir == 3 and entry < 2**31 and capabilities <= 4096, 'Unsupported bundle manifest'
    assert proof == manifest_reserved == 0 and assembly_required < 2**31, 'Unsupported bundle manifest'
    stream = io.BytesIO(sections[3])
    def take(size):
        assert 0 <= size <= len(sections[3]), 'Invalid bundle field'
        data = stream.read(size)
        assert len(data) == size, 'Truncated bundle'
        return data
    def number():
        return struct.unpack('<I', take(4))[0]
    def text():
        return take(number())
    assert number() == asset_count, 'Mismatched asset count'

    assets = {}
    previous_name = b''
    for _ in range(asset_count):
        raw_name = text()
        assert raw_name > previous_name and b'\0' not in raw_name, 'Invalid asset order or name'
        previous_name = raw_name
        name = raw_name.decode()
        assert name and not name.startswith('/') and all(part not in ('', '.', '..') for part in name.split('/')), 'Invalid asset path'
        assert name not in assets, 'Duplicate bundle asset'
        assets[name] = take(number())
    assert not stream.read(1), 'Trailing bundle bytes'
    return assets


def catalog_assets(payload):
    assets = bundle_assets(payload, 256 * 1024)
    assert set(assets) == {'assets/apps/catalog.json', 'assets/arcade/sidebar.shape'}, 'Game payload or art bundled in Arcade'
    return json.loads(assets['assets/apps/catalog.json'])


def verify_assets(assets, essentials=True, edition='direct'):
    expected = (ESSENTIALS if essentials else ESSENTIALS - {'entity.zx', 'kryon-font.ttf'}) | set(HUD_PATHS)
    if essentials and edition == 'gplay':
        # AndroidX's generated ART startup profiles accompany Play Billing.
        expected = expected | {'dexopt/baseline.prof', 'dexopt/baseline.profm'}
    assert set(assets) == expected, 'Unexpected or missing Android asset: ' + str(set(assets) ^ expected)
    assert {name: hashlib.sha256(assets[name]).hexdigest() for name in HUD_PATHS} == hud_hashes(), 'HUD icons differ from the pinned shared assets'
    metadata = json.loads(assets['arcade.json'])
    assert metadata['id'] == 'inbe.arcade' and metadata.get('games') != 'packed'
    assert metadata.get('node') == node_source(ROOT), 'Node publisher binding differs from the reviewed host configuration'
    assert hashlib.sha256(assets['arcade.zx']).hexdigest() == metadata['sha256']
    trusted = (ROOT / 'apps-controller.sha256').read_text().strip()
    assert hashlib.sha256(assets['apps.zx']).hexdigest() == metadata['apps_sha256'] == trusted
    if essentials:
        pictures = bundle_assets(assets['entity.zx'], 16 * 1024 * 1024)
        assert set(pictures) == profile_assets(), 'Entity contains undeclared or game artwork'
        assert {name: hashlib.sha256(data).hexdigest() for name, data in pictures.items()} == profile_asset_hashes(), 'Entity profile artwork differs from its pinned declaration'
        assert not bundle_assets(assets['apps.zx'], 2 * 1024 * 1024), 'Apps controller must contain no art or game payloads'
    catalog = catalog_assets(assets['arcade.zx'])
    assert catalog['children'] == metadata['children'] and catalog['art'] == metadata['art']
    assert catalog['harness'] == 'assets/apps/apps.zx'
    return metadata
