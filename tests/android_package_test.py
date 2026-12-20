"""Check the Android package without installing it on a device."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import struct
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--unsigned', action='store_true', help='check an explicitly unsigned build')
mode.add_argument('--installed-record', type=Path, help='also require compatibility with a recovered device record')
args = parser.parse_args()
APK = ROOT / 'build/arcade.apk'
sdk = Path(os.getenv('ANDROID_SDK_ROOT') or os.getenv('ANDROID_HOME') or Path.home() / 'Android/Sdk')
versions = [path for path in (sdk / 'build-tools').iterdir() if (path / 'aapt').is_file()]
tools = max(versions, key=lambda path: tuple(int(n) for n in path.name.split('-')[0].split('.')))
if args.unsigned:
    assert subprocess.run([tools / 'apksigner', 'verify', APK], capture_output=True).returncode != 0
else:
    signature = subprocess.check_output([tools / 'apksigner', 'verify', '--print-certs', APK], text=True)
    if args.installed_record:
        installed = json.loads(args.installed_record.read_text())
        assert installed['package'] == 'xyz.waozi.arcade'
        assert f"Signer #1 certificate SHA-256 digest: {installed['signer']}" in signature, 'Installed signing certificate mismatch'
        assert int((ROOT / 'packaging/android/version-code').read_text()) >= installed['code'], 'Version downgrade'
info = subprocess.check_output([tools / 'aapt', 'dump', 'badging', APK], text=True)
version = (ROOT / 'VERSION').read_text().strip()
code = (ROOT / 'packaging/android/version-code').read_text().strip()
assert "package: name='xyz.waozi.arcade'" in info
assert f"versionCode='{code}'" in info and f"versionName='{version}'" in info
assert "application-label:'Arcade'" in info
# aapt badging omits activity aliases. Inspect the compiled manifest to check
# that the original launcher name routes to the Ziran Love activity.
manifest = subprocess.check_output([tools / 'aapt', 'dump', 'xmltree', APK, 'AndroidManifest.xml'], text=True)
alias = manifest.split('E: activity-alias ', 1)[1].split('E: receiver ', 1)[0]
assert '"xyz.waozi.arcade.ArcadeActivity"' in alias
assert 'android:targetActivity' in alias and '"com.ziran.app.LoveActivity"' in alias
assert 'android:exported' in alias and '0xffffffff' in alias
assert '"android.intent.action.MAIN"' in alias and '"android.intent.category.LAUNCHER"' in alias
with ZipFile(APK) as archive:
    assert archive.testzip() is None
    with archive.open('lib/arm64-v8a/libziran.so') as library:
        header = library.read(20)
        assert header[:5] == b'\x7fELF\x02' and header[5] == 1
        assert struct.unpack('<H', header[18:20])[0] == 183, 'Expected AArch64 runtime'
    assert 'res/mipmap-anydpi-v26/ic_launcher.xml' in archive.namelist()
    assert any('mipmap-xxxhdpi' in name and name.endswith('/ic_launcher.png') for name in archive.namelist())
    versions = json.loads((ROOT / 'apps/versions.json').read_text())['node_apps']
    bundled = json.loads((ROOT / 'build/bundled.json').read_text())
    for name in ('app', 'shovey', 'shovey-editor'):
        path = 'assets/app.zx' if name == 'app' else f'assets/build/{name}.zx'
        size = archive.getinfo(path).file_size
        with archive.open(path) as image:
            magic, revision, total, features = struct.unpack('<4sIII', image.read(16))
            assert magic == b'ZX01' and revision in (1, 2) and total == size and features == 0, path
        if name != 'app':
            assert size == bundled[name]['size']
            assert bundled[name]['version'] == versions[name]['version']
            with archive.open(path) as guest:
                assert hashlib.file_digest(guest, 'sha256').hexdigest() == bundled[name]['sha256']
signing = 'unsigned (not installable)' if args.unsigned else 'signature verified'
print(f'Arcade {version} ({code}) APK {signing}, arm64 runtime, launcher, icons, ZX01 images and guest metadata passed')
