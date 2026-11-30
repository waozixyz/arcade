"""Assert the actual staged/packaged Android assets contain no games or art."""
import json
import importlib.util
from pathlib import Path
import sys
import struct
import hashlib
import unittest
from unittest.mock import patch
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from android_catalog import verify_assets
import android_catalog
from zx_asset_fixture import asset_bundle


class ProfileAssetResolutionTests(unittest.TestCase):
    def test_dependency_resolution_matches_build_mode(self):
        (ROOT / 'work').mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=ROOT / 'work') as temporary:
            root = Path(temporary)
            package = root / 'entity'
            package.mkdir()
            (package / 'asset-groups.json').write_text('{"profile": []}')
            try:
                for local in (False, True):
                    if local:
                        (root / 'ziran.local.toml').write_text('[overrides]\n')
                    android_catalog.profile_asset_hashes.cache_clear()
                    with self.subTest(local=local), patch.object(android_catalog, 'ROOT', root), \
                            patch.object(android_catalog.subprocess, 'check_output', return_value=str(package)) as resolve:
                        self.assertEqual(android_catalog.profile_asset_hashes(), {})
                        resolve.assert_called_once_with(
                            [str(root / 'scripts/ziran.sh'), 'pkg', 'path', 'entity',
                             *([] if local else ['--locked'])], cwd=root, text=True)
            finally:
                android_catalog.profile_asset_hashes.cache_clear()


class AndroidCatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        spec = importlib.util.spec_from_file_location('android_builder', ROOT / 'scripts/build-android.py')
        builder = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(builder)
        builder.stage_arcade()

    def setUp(self):
        self.assets = {name: (ROOT / 'build' / name).read_bytes()
                       for name in ('arcade.zx', 'arcade.json', 'apps.zx', 'entity.zx')}
        self.assets.update({name: (ROOT / 'build/android-assets' / name).read_bytes()
                            for name in android_catalog.HUD_PATHS})
        self.assets['kryon-font.ttf'] = b'font'  # Content boundary, not a font renderer.

    def test_standard_catalog(self):
        verify_assets(self.assets)

    def test_reject_modified_or_missing_startup_hud(self):
        for name in android_catalog.HUD_PATHS:
            with self.subTest(path=name), self.assertRaisesRegex(AssertionError, 'HUD icons differ'):
                verify_assets(self.assets | {name: b'changed'})
            without = dict(self.assets)
            del without[name]
            with self.assertRaisesRegex(AssertionError, 'Unexpected or missing'):
                verify_assets(without)

    def test_reject_changed_node_trust_binding(self):
        for key, value in (('origin', 'https://example.org'), ('public_key', 'a' * 64),
                           ('app_id', 'inbe.other'), ('minimum_sequence', 0)):
            metadata = json.loads(self.assets['arcade.json'])
            metadata['node'][key] = value
            with self.subTest(field=key), self.assertRaisesRegex(AssertionError, 'publisher binding'):
                verify_assets(self.assets | {'arcade.json': json.dumps(metadata).encode()})

    def test_reject_game_or_thumbnail_beside_catalog(self):
        for name in ('games/shovey.zx', 'covers/shovey.png'):
            with self.subTest(name=name), self.assertRaises(AssertionError):
                verify_assets(self.assets | {name: b'payload'})

    def test_reject_packed_collection(self):
        with self.assertRaises(AssertionError):
            verify_assets(self.assets | {'arcade.zx': b'packed' * 100000})

    def test_reject_game_or_art_inside_bundle(self):
        for path in ('assets/arcade/games/test.zx', 'assets/arcade/covers/test.png'):
            payload = asset_bundle({'assets/apps/catalog.json': b'{}', path: b'payload'})
            metadata = json.loads(self.assets['arcade.json'])
            metadata['sha256'] = hashlib.sha256(payload).hexdigest()
            with self.subTest(path=path), self.assertRaisesRegex(AssertionError, 'Game payload or art'):
                verify_assets(self.assets | {'arcade.zx': payload, 'arcade.json': json.dumps(metadata).encode()})

    def test_reject_game_art_nested_in_entity(self):
        from android_catalog import profile_assets
        names = profile_assets() | {'assets/entity/game-art.png'}
        payload = asset_bundle({name: b'image' for name in names})
        with self.assertRaisesRegex(AssertionError, 'Entity contains'):
            verify_assets(self.assets | {'entity.zx': payload})

    def test_reject_modified_profile_art(self):
        from android_catalog import profile_assets
        payload = asset_bundle({name: b'changed image' for name in profile_assets()})
        with self.assertRaisesRegex(AssertionError, 'profile artwork differs'):
            verify_assets(self.assets | {'entity.zx': payload})

    def test_reject_legacy_or_malformed_container(self):
        valid = asset_bundle({'assets/apps/catalog.json': b'{}'})
        for offset, format, value in ((4, '<I', 26), (4, '<I', 27), (4, '<I', 28), (40, '<Q', len(valid) + 1),
                                     (4, '<I', 29), (72, '<Q', len(valid) + 1), (96, '<I', 1),
                                     (152, '<I', 3)):
            payload = bytearray(valid)
            struct.pack_into(format, payload, offset, value)
            with self.subTest(offset=offset, value=value), self.assertRaises(AssertionError):
                android_catalog.bundle_assets(payload, 256 * 1024)

    def test_module_linkage_container(self):
        assets = {'assets/apps/catalog.json': b'{}'}
        android_catalog.bundle_assets(asset_bundle(assets, module_linkage=True), 256 * 1024)
        for mutation, offset, format, value in (('features without linkage', 16, '<Q', 1),
                                               ('linkage without portable LIR', 16, '<Q', 2),
                                               ('interface section replaced', 192, '<I', 0x80000004),
                                               ('linkage section disabled', 164, '<I', 0),
                                               ('linkage section misaligned', 184, '<I', 4)):
            payload = bytearray(asset_bundle(assets, module_linkage=True))
            struct.pack_into(format, payload, offset, value)
            with self.subTest(mutation=mutation), self.assertRaises(AssertionError):
                android_catalog.bundle_assets(payload, 256 * 1024)

    def test_reject_packed_policy(self):
        metadata = json.loads(self.assets['arcade.json']) | {'games': 'packed'}
        with self.assertRaises(AssertionError):
            verify_assets(self.assets | {'arcade.json': json.dumps(metadata).encode()})

    def test_reject_unreviewed_controller(self):
        with self.assertRaises(AssertionError):
            verify_assets(self.assets | {'apps.zx': b'altered'})

    def test_staged_android_assets(self):
        folder = ROOT / 'build/android-assets'
        if not folder.exists():
            self.skipTest('Run make android to stage Android assets')
        verify_assets({str(p.relative_to(folder)): p.read_bytes() for p in folder.rglob('*') if p.is_file()} |
                      {'entity.zx': (ROOT / 'build/entity.zx').read_bytes()})


if __name__ == '__main__':
    if len(sys.argv) >= 2 and sys.argv[1].endswith('.apk'):
        import argparse
        parser = argparse.ArgumentParser()
        parser.add_argument('apk')
        parser.add_argument('--edition', choices=('direct', 'fdroid', 'gplay'), default='direct')
        args = parser.parse_args()
        with zipfile.ZipFile(args.apk) as apk:
            verify_assets({name[7:]: apk.read(name) for name in apk.namelist()
                           if name.startswith('assets/') and not name.endswith('/')}, edition=args.edition)
        print('APK contains only the thin catalog and host essentials')
    else:
        unittest.main()
