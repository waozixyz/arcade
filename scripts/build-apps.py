#!/usr/bin/env python3
"""Build the reviewed Apps controller from its locked package, including in development."""
import argparse
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def build(root, output):
    # Let the package CLI validate the complete committed graph. --locked
    # rejects local overrides; no filtered or handwritten lock selects trust.
    compiler = str(root / 'scripts/ziran.sh')
    def package(name):
        return Path(subprocess.check_output(
            [compiler, 'pkg', 'path', name, '--locked'], cwd=root, text=True).strip())
    apps = package('apps')
    toolchain = package('ziran')
    # Build in Apps' own published project so every consumer gets the same
    # controller module identities and trusted payload bytes.
    subprocess.run([sys.executable, str(apps / 'scripts/build-ui.py'),
                    '--compiler', str(toolchain / 'build/bin/ziran'),
                    '--output', str(output.resolve())], cwd=apps, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'build/apps-ui')
    build(ROOT, parser.parse_args().output)


if __name__ == '__main__':
    main()
