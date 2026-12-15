"""Exercise the actual Ziran console on an isolated X server and disposable profile."""

import argparse
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time

from PIL import Image, ImageChops, ImageOps, ImageStat


ROOT = Path(__file__).resolve().parents[1]
LIBRARY = ROOT / 'assets/arcade/library'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--binary', type=Path, default=ROOT / 'build/arcade')
parser.add_argument('--captures', type=Path)
parser.add_argument('--vm', action='store_true')
args = parser.parse_args()
assert os.environ['HARMONY_DESKTOP_RECOVERY'] == '0'
assert int(os.environ['DISPLAY'].split(':')[-1].split('.')[0]) >= 400
assert 'WAYLAND_DISPLAY' not in os.environ
approved = json.loads((ROOT / 'tests/library_art_sources.json').read_text())
sources = json.loads((LIBRARY / 'sources.json').read_text())
for name, digest in approved.items():
    assert sources[name]['source_sha256'] == digest, name


def control(*parts):
    return subprocess.check_output(['xdotool', *map(str, parts)], text=True, timeout=8).strip()


def key(name):
    control('key', '--clearmodifiers', name)
    time.sleep(.35)


def click(horizontal, vertical, button=1):
    control('mousemove', '--window', window, horizontal, vertical, 'click', button)
    time.sleep(.4)


def capture(name):
    assert child.poll() is None, f'Arcade exited: {child.returncode}'
    pixels = subprocess.check_output(['import', '-window', window, 'png:-'], timeout=10)
    if args.captures:
        (args.captures / (name + '.png')).write_bytes(pixels)
    return Image.open(io.BytesIO(pixels)).convert('RGB')


def cover(name, size):
    width, height = size
    wide = width > height
    art = name + ('-landscape' if wide else '-portrait')
    ratio = 16 / 9 if wide else 2 / 3
    scale = min(1.4, width / 375, height / 600)
    card = min(width * (.58 if wide else .7), (height - 220 * scale) * ratio)
    left = round((width - card) / 2)
    top = round((height - card / ratio) / 2 - 2 * scale)
    expected = ImageOps.fit(Image.open(LIBRARY / (art + '.webp')).convert('RGB'),
                            (round(card), round(card / ratio)))
    region = (24, 24, expected.width - 24, expected.height - 72)
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        screen = capture(art)
        actual = screen.crop((left, top, left + expected.width, top + expected.height))
        diff = ImageChops.difference(actual.crop(region), expected.crop(region))
        error = sum(ImageStat.Stat(diff).mean) / 3
        if error < 12:
            break
        time.sleep(.2)
    assert error < 12, (art, error)
    red, green, blue = screen.getpixel((left - 2, height // 2))
    assert red > 160 and green > 200 and blue > 180, 'Missing focus glow'
    assert screen.getpixel((5, 5))[2] > screen.getpixel((5, 5))[0] + 15
    return screen


def exercise(profile):
    global window
    deadline = time.monotonic() + 120
    while True:
        assert child.poll() is None, f'Arcade closed before displaying a window: {child.returncode}'
        try:
            window = control('search', '--onlyvisible', '--pid', child.pid).splitlines()[0]
            break
        except subprocess.CalledProcessError:
            assert time.monotonic() < deadline, 'No Arcade window'
            time.sleep(.15)
    assert int(control('getwindowpid', window)) == child.pid
    control('windowmove', window, 0, 0, 'windowfocus', window)
    time.sleep(.8)
    capture('consent')
    key('Return')
    saved = profile / 'love/inbe.arcade'
    assert (saved / 'library-connection').read_text() == 'offline'
    for size in ((1200, 720), (480, 820)):
        width, height = size
        control('windowsize', window, width, height)
        time.sleep(.3)
        cover('shovey', size)
        key('Right')
        cover('wurm', size)
        click(width - 16, height // 2)
        cover('choano', size)
        click(width // 2, height // 2, 4)
        cover('wurm', size)
        control('mousemove', '--window', window, 90, height // 2, 'mousedown', 1,
                'mousemove_relative', 165, 0, 'mouseup', 1)
        time.sleep(.5)
        home = cover('shovey', size)
        key('Tab')
        key('Return')
        time.sleep(.4)
        account = capture('profile-' + str(width))
        assert ImageStat.Stat(ImageChops.difference(account, home)).mean[0] > 30
        key('Escape')
        cover('shovey', size)
    # Dew opens through the other half of the shared HUD.
    click(width - 145, 48)
    wallet = capture('dew')
    assert max(ImageStat.Stat(ImageChops.difference(wallet, home)).mean) > 30
    click(44, 24)
    # Entity takes the first Back to its profile before handing control to Arcade.
    panels = capture('dew-profile')
    assert max(ImageStat.Stat(ImageChops.difference(wallet, panels)).mean) > 1
    key('Escape')
    cover('shovey', size)
    key('Right')
    key('Return')
    key('Escape')
    cover('wurm', size)
    key('Left')
    cover('shovey', size)
    key('Return')
    time.sleep(2)
    game = capture('shovey-title')
    assert ImageStat.Stat(ImageChops.difference(game, home)).mean[0] > 30
    key('Return')
    deadline = time.monotonic() + 12
    campaign = saved / 'shovey/local.campaign'
    while not campaign.exists() and time.monotonic() < deadline:
        time.sleep(.1)
    capture('shovey-play')
    assert campaign.read_bytes().startswith(b'C6')
    assert (saved / 'shovey/old-record').read_bytes() == b'legacy\x00data'
    assert (saved / 'shovey/newer-record').read_bytes() == b'current'
    assert (saved / 'shovey/editor/classic-sample').read_bytes() == b'draft'
    assert (saved / 'shovey/chest.reminder.time').read_bytes() == b'1100'
    assert not (saved / 'shovey/private').exists()
    assert (saved / 'shovey/arcade-import.v1').is_file()
    assert (records / 'old-record').read_bytes() == b'legacy\x00data'
    key('F1')
    cover('shovey', size)
    key('p')
    key('Down')
    key('Return')
    key('Return')
    time.sleep(2)
    editor = capture('editor')
    assert max(ImageStat.Stat(ImageChops.difference(editor, home)).mean) > 30
    assert max(ImageStat.Stat(ImageChops.difference(editor, game)).mean) > 30
    click(30, 24)
    cover('shovey', size)
    key('Escape')
    assert child.wait(timeout=6) == 0


with tempfile.TemporaryDirectory() as folder:
    profile = Path(folder)
    records = profile / 'games/arcade.shovey/records'
    records.mkdir(parents=True)
    (records / 'old-record').write_bytes(b'legacy\x00data')
    (records / 'newer-record').write_bytes(b'old')
    player = profile / 'games/arcade.shovey-player/records'
    player.mkdir(parents=True)
    (player / 'chest.reminder.time').write_bytes(b'1100')
    (player / 'private').write_bytes(b'private')
    editor = profile / 'games/arcade.shovey-editor/records'
    editor.mkdir(parents=True)
    (editor / 'classic-sample').write_bytes(b'draft')
    current = profile / 'love/inbe.arcade/shovey'
    current.mkdir(parents=True)
    (current / 'newer-record').write_bytes(b'current')
    environment = dict(os.environ, HOME=folder, XDG_DATA_HOME=folder, XDG_CONFIG_HOME=folder,
                       XDG_CACHE_HOME=folder, ARCADE_DATA=folder, ENTITY_DATA=folder,
                       LANG='en_US.UTF-8', LIBGL_ALWAYS_SOFTWARE='1')
    if args.vm:
        command = [str(ROOT.parents[1] / 'ziran/ziran'), 'run', 'main.lua']
        environment['HOME'] = str(Path.home())
        environment['XDG_CACHE_HOME'] = os.environ.get('XDG_CACHE_HOME', str(Path.home() / '.cache'))
    else:
        # No source checkout or loose guest images beside the shipped executable.
        command = [shutil.copy(args.binary.resolve(), profile / 'arcade')]
    child = subprocess.Popen(command, cwd=ROOT if args.vm else profile, env=environment)
    try:
        exercise(profile)
    finally:
        if child.poll() is None:
            child.kill()
            child.wait(timeout=8)
print('Arcade wide and phone paintings, selection, profile, Shovey campaign, save migration and editor passed')
