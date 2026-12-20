"""Sign and deliver an isolated test catalog over loopback on a private display."""
import hashlib
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import threading

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey


ROOT = Path(__file__).resolve().parents[1]
ZIRAN = ROOT.parents[1] / 'ziran/ziran'
assert int(os.environ['DISPLAY'].split(':')[-1].split('.')[0]) >= 400
assert os.environ['HARMONY_DESKTOP_RECOVERY'] == '0'
assert 'WAYLAND_DISPLAY' not in os.environ


def signed_fixture(data):
    key = Ed25519PrivateKey.generate()
    digest = hashlib.sha256(data).hexdigest()
    node = json.loads((ROOT / 'packaging/node.json').read_text())
    ledger = json.loads((ROOT / 'apps/versions.json').read_text())['node_apps']
    fields = dict(app_id=node['app_id'], sequence=ledger['arcade']['sequence'] + 1,
                  version='1.0.0', runtime='kryon-app-v1', host_api=1, module_api=2,
                  data_schema=0, key_id=node['key_id'])
    module = dict(variant='module', sha256=digest, size=len(data))
    dependency = dict(app_id=ledger['wurm']['id'], version='1.0.0', sha256=digest, size=len(data))
    lines = ['mesh-zib-release-v2', *fields.values(), 1, *module.values(), 1, *dependency.values(), '']
    signature = key.sign('\n'.join(map(str, lines)).encode()).hex()
    release = dict(fields, artifacts=[module], dependencies=[dependency], signature=signature)
    return json.dumps(release), key.public_key().public_bytes_raw().hex(), digest


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.removeprefix('/api/v2/packages/inbe.arcade/')
        if path == 'latest?host_api=1&oldest_host_api=1&module_api=2&bucket=99&format=zx&zx=1':
            content = document.encode()
        elif path == digest + '.zx':
            downloads.append(path)
            content = payload if len(downloads) > 1 else payload[:-1] + bytes([payload[-1] ^ 1])
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)


with tempfile.TemporaryDirectory(prefix='arcade-test-') as directory, HTTPServer(('127.0.0.1', 0), Handler) as server:
    guest = Path(directory) / 'guest.zx'
    record = Path(directory) / 'games/xyz.waozi.wurm/records/campaign'
    record.parent.mkdir(parents=True)
    record.write_text('original')
    subprocess.run([ZIRAN, 'build', 'tests/guest.tsx', '-o', guest], cwd=ROOT, check=True)
    payload = guest.read_bytes()
    magic, revision, size, features = struct.unpack('<4sIII', payload[:16])
    assert magic == b'ZX01' and revision in (1, 2) and size == len(payload) and features == 0
    fixture = Path(directory) / 'love/arcade-package-test/header-fixture.zx'
    fixture.parent.mkdir(parents=True)
    fixture.write_bytes(payload)
    document, public, digest = signed_fixture(payload)
    downloads = []
    thread = threading.Thread(target=server.serve_forever)
    thread.start()
    try:
        environment = dict(os.environ, ARCADE_PACKAGE_ORIGIN=f'http://127.0.0.1:{server.server_port}',
                           ARCADE_TEST_DOCUMENT=document, ARCADE_TEST_PUBLIC=public,
                           XDG_DATA_HOME=directory, ENTITY_DATA=directory, ARCADE_DATA=directory,
                           XDG_CONFIG_HOME=directory, LIBGL_ALWAYS_SOFTWARE='1')
        for attempt in range(2):
            if attempt:
                environment['ARCADE_TEST_RESTART'] = '1'
            subprocess.run([ZIRAN, 'run', 'tests/packages.lua'], env=environment, cwd=ROOT, check=True, timeout=120)
            assert len(downloads) == 2
        assert record.read_text() == 'original'
    finally:
        server.shutdown()
        thread.join()
