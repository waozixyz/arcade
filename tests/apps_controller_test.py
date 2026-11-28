"""A local dependency override must never select the trusted controller's source."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('build_apps', ROOT / 'scripts/build-apps.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class ControllerSourceTests(unittest.TestCase):
    def test_local_overrides_do_not_reach_locked_resolution(self):
        scratch = ROOT / 'work/apps-controller-test'
        scratch.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=scratch) as directory:
            root = Path(directory)
            manifest = ('[package]\nname = "Arcade"\n'
                        '[toolchain]\ngit = "https://github.com/ziranlang/ziran.git"\nref = "master"\n'
                        '[dependencies.apps]\ngit = "https://github.com/waozixyz/apps.git"\nref = "master"\n'
                        '[dependencies.wurm]\ngit = "https://github.com/waozixyz/wurm.git"\nref = "master"\n')
            (root / 'ziran.toml').write_text(manifest)
            lock = dict(root=dict(name='Arcade', dependencies=dict(apps='launcher', wurm='game')),
                        toolchain=dict(commit='pinned-compiler'), packages=[
                            dict(id='launcher', commit='pinned-launcher', dependencies=dict(kryon='ui')),
                            dict(id='ui', commit='pinned-ui', dependencies={}),
                            dict(id='game', commit='unpublished-game', dependencies={})])
            (root / 'ziran.lock').write_text(json.dumps(lock))
            (root / 'ziran.local.toml').write_text('unreviewed local dependency')
            package = root / 'cached-apps'
            output = root / 'output'
            toolchain = root / 'cached-ziran'
            resolutions = []

            def resolve(command, *, cwd, text):
                self.assertEqual(command[:3], [str(root / 'scripts/ziran.sh'), 'pkg', 'path'])
                self.assertEqual(command[-1], '--locked')
                self.assertEqual(cwd, root)
                self.assertTrue(text)
                resolutions.append(command[3])
                return str({'apps': package, 'ziran': toolchain}[command[3]]) + '\n'

            with patch.object(builder.subprocess, 'check_output', side_effect=resolve), \
                 patch.object(builder.subprocess, 'run') as run:
                builder.build(root, output)
            self.assertEqual(run.call_count, 1)
            self.assertEqual(resolutions, ['apps', 'ziran'])
            command = run.call_args.args[0]
            self.assertEqual(command, [builder.sys.executable,
                                      str(package / 'scripts/build-ui.py'),
                                      '--compiler', str(toolchain / 'build/bin/ziran'),
                                      '--output', str(output.resolve())])
            self.assertEqual(run.call_args.kwargs, {'cwd': package, 'check': True})
            self.assertEqual({p.name for p in root.iterdir()},
                             {'ziran.toml', 'ziran.lock', 'ziran.local.toml'})
            self.assertEqual((root / 'ziran.toml').read_text(), manifest)
            self.assertEqual(json.loads((root / 'ziran.lock').read_text()), lock)
            self.assertEqual((root / 'ziran.local.toml').read_text(), 'unreviewed local dependency')


if __name__ == '__main__':
    unittest.main()
