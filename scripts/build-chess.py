#!/usr/bin/env python3
"""Build Arcade's maintained Chess export without enabling its library card."""
import json
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def build():
    descriptor = json.loads((ROOT / 'apps/chess/catalog.json').read_text())
    output = ROOT / 'build/chess'
    generated = output / 'generated'
    generated.mkdir(parents=True, exist_ok=True)
    languages = {}
    for path in sorted((ROOT / descriptor['locales']).glob('*.txt')):
        entries = {}
        for block in path.read_text().split('---\n'):
            lines = block.splitlines()
            if lines and lines[0].startswith('[' + descriptor['locale_prefix']):
                entries[lines[0][1:-1]] = '\n'.join(lines[1:]).rstrip()
        languages[path.stem] = entries
    quote = lambda text: json.dumps(text, ensure_ascii=False)
    code = ['// Generated from Chess\'s maintained locale files.',
            'GameLocaleText :: (language: string, key: string) -> string {']
    for language in languages:
        code.append(f'    if language == {quote(language)} {{ return ChessLocale_{language}(key) }}')
    code += ['    return ChessLocale_en(key)', '}']
    for language, entries in languages.items():
        code.append(f'ChessLocale_{language} :: (key: string) -> string {{')
        code.extend(f'    if key == {quote(key)} {{ return {quote(value)} }}'
                    for key, value in entries.items())
        code += ['    return ""', '}']
    (generated / 'translations.zi').write_text('\n'.join(code) + '\n')
    assets = output / 'assets/chess'
    if assets.exists():
        shutil.rmtree(assets)
    shutil.copytree(ROOT / descriptor['assets'], assets)
    public = {key: value for key, value in descriptor.items()
              if key not in ('build_defines', 'prepare_assets')}
    (assets / 'catalog.json').write_text(json.dumps(public, indent=2) + '\n')
    subprocess.run([str(ROOT / 'scripts/ziran.sh'), 'bundle', '--project', '--locked',
                    '--define', 'KRYON_HOSTED_UI', '--root', 'apps/chess',
                    '--module-path', str(generated), '--entry', descriptor['entry'],
                    '--asset-dir', 'assets/chess=' + str(assets),
                    '-o', str(output / 'chess.zx'), descriptor['source']],
                   cwd=ROOT, check=True)


if __name__ == '__main__':
    build()
