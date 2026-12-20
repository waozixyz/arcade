#!/usr/bin/env python3
"""Build Arcade and its Shovey guests with the current Ziran tree."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_STORED

from node_config import node_source

ROOT = Path(__file__).resolve().parents[1]
SDK = ROOT.parents[1] / "ziran"
SHOVEY = ROOT.parent / "shovey"
OUT = ROOT / "build"
GUESTS = {"shovey": "player", "shovey-editor": "editor"}


def run(*arguments):
    subprocess.run([str(SDK / "ziran"), *map(str, arguments)], cwd=ROOT, check=True)


def link():
    # Transitive packages also supply code. Compile the entire locked graph
    # from this checkout, including dependencies without a host provider.
    packages = json.loads((ROOT / "ziran.lock").read_text())["packages"]
    for package in packages:
        owner, name = package.split("/")
        source = SDK / "modules" / name if owner == "ziran" else SDK.parent / package
        run("link", package, source)


def build_image(entry, output):
    run("build", entry, "-o", output)
    output.with_suffix(".zx.d.ts").unlink(missing_ok=True)
    size = output.stat().st_size
    with output.open("rb") as source:
        magic, revision, total, features = struct.unpack("<4sIII", source.read(16))
        if magic != b"ZX01" or revision not in (1, 2) or total != size or features != 0:
            raise ValueError(f"Invalid ZX01 header in {output}")


def guests():
    node_source(ROOT)
    if not (SHOVEY / "build/game-generated/public/resources.ts").is_file():
        raise SystemExit("Prepare Shovey's public guest resources with its scripts/prepare-guest-resources.py first")
    OUT.mkdir(exist_ok=True)
    images = {}
    versions = json.loads((ROOT / "apps/versions.json").read_text())["node_apps"]
    for name, entry in GUESTS.items():
        output = OUT / (name + ".zx")
        build_image(SHOVEY / "src" / entry / "guest.tsx", output)
        with output.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        images[name] = {"size": output.stat().st_size, "sha256": digest,
                        "version": versions[name]["version"]}
    (OUT / "bundled.json").write_text(json.dumps(images, indent=2) + "\n")


def desktop(image, target):
    output = OUT / ("arcade" if target == "native" else "arcade.exe")
    environment = os.environ.copy()
    if target == "windows":
        # Use the player's existing UCRT64 pins and runtime dependency resolver.
        sys.dont_write_bytecode = True
        sys.path.insert(0, str(SHOVEY / "scripts"))
        from windows import prepare, prepare_compiler, runtime_files

        prefix, resolver = prepare()
        compiler, objdump = prepare_compiler()
        environment.update(ZIRAN_WINDOWS_PKG_CONFIG=str(resolver), ZIRAN_WINDOWS_CC=str(compiler))
    subprocess.run([SDK / "ziran", "build", image, "--sdk-from", "main.lua", "--target", target,
                    "-o", output], cwd=ROOT, env=environment, check=True)
    with ZipFile(output, "a", compression=ZIP_STORED, allowZip64=False) as archive:
        archive.comment = b"Ziran love"
        for name in GUESTS:
            archive.write(OUT / (name + ".zx"), "build/" + name + ".zx")
    if target == "windows":
        dependencies = runtime_files(output, prefix, str(objdump))
        with ZipFile(OUT / "arcade-windows.zip", "w") as archive:
            archive.write(output, "Arcade/arcade.exe")
            archive.write(ROOT / "LICENSE", "Arcade/LICENSE")
            for path, name in dependencies:
                archive.write(path, "Arcade/" + name.as_posix())


def build(target):
    guests()
    image = OUT / "arcade.zx"
    build_image("main.lua", image)
    if target == "image":
        return
    if target in ("native", "windows"):
        desktop(image, target)
        return
    with tempfile.TemporaryDirectory(prefix="arcade-") as temporary:
        assets = Path(temporary) / "assets"
        (assets / "build").mkdir(parents=True)
        for name in GUESTS:
            shutil.copyfile(OUT / (name + ".zx"), assets / "build" / (name + ".zx"))
        if target == "android":
            packaging = ROOT / "packaging/android"
            resources = Path(temporary) / "res"
            shutil.copytree(packaging / "icon-res", resources)
            # Before API 26 Android needs the raster fallback for the adaptive icon.
            fallback = resources / "mipmap-xxxhdpi"
            fallback.mkdir()
            shutil.copyfile(ROOT / "site/icon-192.png", fallback / "ic_launcher.png")
            environment = dict(os.environ, ZIRAN_ANDROID_PACKAGE="xyz.waozi.arcade",
                               ZIRAN_ANDROID_APK=str(OUT / "arcade.apk"),
                               ZIRAN_ANDROID_MANIFEST=str(packaging / "AndroidManifest.xml"),
                               ZIRAN_ANDROID_RES=str(resources),
                               ZIRAN_ANDROID_ASSETS=str(assets),
                               ZIRAN_ANDROID_TARGET_SDK="36",
                               ZIRAN_ANDROID_VERSION_CODE=(packaging / "version-code").read_text().strip(),
                               ZIRAN_ANDROID_VERSION_NAME=(ROOT / "VERSION").read_text().strip())
            subprocess.run(["sh", "android/build.sh", "build", "../waozi/arcade/main.lua"],
                           cwd=SDK, env=environment, check=True)
        elif target == "web":
            site = Path(temporary) / "site"
            site.mkdir()
            subprocess.run([SDK / "ziran", "build", image, "--sdk-from", "main.lua",
                            "--target", "web", "-o", site / "index"], cwd=ROOT,
                           env=dict(os.environ, ZIRAN_WEB_ASSETS=str(assets)), check=True)
            page = site / "index.html"
            template = (ROOT / "site/metadata.html").read_text()
            if "<title>Ziran</title>" not in page.read_text():
                raise ValueError("Missing Ziran web page title")
            page.write_text(page.read_text().replace("<title>Ziran</title>", template))
            for path in (ROOT / "site").iterdir():
                if path.name != "metadata.html":
                    shutil.copyfile(path, site / path.name)
            shutil.make_archive(str(OUT / "arcade-web"), "zip", site)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=("link", "games", "native", "image", "windows", "android", "web"))
    choice = parser.parse_args().target
    if choice == "link":
        link()
    elif choice == "games":
        guests()
    else:
        build(choice)
