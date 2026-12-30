"""Copy a verified Game Manager ZIP to the local Lumiverse Android debug app.
Requires Python 3.9+ and Android SDK Platform-Tools on the user's own computer.
Does not read chats, handle credentials, change permissions, or overwrite installs.
"""
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import zipfile

PACKAGE = 'chat.lumiverse.prototype'
BASE = 'files/lumiverse/data/extensions'
ARCHIVE = 'Game-Manager-Lumiverse.zip'
EXPECTED = 'ed0a47d0a023f83cc75e10d48f6c64fa435e322d5332f804820f1db445522fda'


def build_payload(path):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != EXPECTED:
        raise ValueError('This helper needs the unmodified Game Manager 0.2.0 installation ZIP.')
    output = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as source, tarfile.open(fileobj=output, mode='w', format=tarfile.USTAR_FORMAT) as tar:
        manifest = json.loads(source.read('game_manager/repo/spindle.json'))
        if manifest.get('identifier') != 'game_manager' or not manifest.get('dev_mode'):
            raise ValueError('The local-install manifest is missing.')
        dirs = sorted({parent for name in source.namelist() for parent in Path(name).parents if str(parent) != '.'}, key=lambda d: (len(d.parts), str(d)))
        for directory in dirs:
            header = tarfile.TarInfo(directory.as_posix() + '/')
            header.type = tarfile.DIRTYPE
            header.mode = 0o755
            tar.addfile(header)
        for item in source.infolist():
            if not item.filename.startswith('game_manager/repo/') or '..' in item.filename.split('/'):
                raise ValueError('Unexpected path in installation archive.')
            body = source.read(item)
            header = tarfile.TarInfo(item.filename)
            header.size = len(body)
            header.mode = 0o644
            tar.addfile(header, io.BytesIO(body))
    return output.getvalue()


# Only the app's own debug identity can write its private extension folder.
# Extract in an ignored staging directory, then move into place on success.
INSTALL = f"""set -eu
umask 077
test -d files/lumiverse/data || {{ echo "Open Lumiverse and set up Use this device first." >&2; exit 1; }}
mkdir -p {BASE}
cd {BASE}
if [ -e game_manager ] || [ -L game_manager ]; then
    echo "Game Manager already exists. No files changed. Try Import Local if it is missing in Spindle." >&2
    exit 1
fi
stage=$(mktemp -d _temp_gm.XXXXXXXX)
tar -xf - -C "$stage"
test -s "$stage/game_manager/repo/spindle.json"
test -s "$stage/game_manager/repo/dist/frontend.js"
test -s "$stage/game_manager/repo/dist/backend.js"
if [ -e game_manager ] || [ -L game_manager ]; then exit 1; fi
mv -n "$stage/game_manager" game_manager
rmdir "$stage"
echo GM_INSTALLED
"""


def main():
    folder = Path(__file__).resolve().parent
    archive = folder / ARCHIVE
    if not archive.is_file():
        archive = folder / 'downloads' / ARCHIVE
    if not archive.is_file():
        raise RuntimeError('Put the Game-Manager-Lumiverse.zip file beside this script, still zipped.')
    payload = build_payload(archive)
    name = 'adb.exe' if os.name == 'nt' else 'adb'
    adb = shutil.which(name)
    if not adb:
        adb = next((str(p) for p in [folder/name, folder/'platform-tools'/name] if p.is_file()), None)
    if not adb:
        raise RuntimeError('Android SDK Platform-Tools not found. Put its platform-tools folder beside this script.')
    # Pin the target so a device switch during the copy cannot select a different phone.
    listing = subprocess.check_output([adb, 'devices'], text=True)
    devices = [line.split()[0] for line in listing.splitlines() if line.endswith('\tdevice')]
    if len(devices) != 1:
        raise RuntimeError('Connect exactly one Android device, enable USB debugging and approve this computer on the phone.')
    if "'" in INSTALL:
        raise ValueError('Invalid shell command.')
    cmd = f"run-as {PACKAGE} sh -c '{INSTALL}'"
    result = subprocess.run([adb, '-s', devices[0], 'shell', '-T', cmd], input=payload, stdout=subprocess.PIPE)
    if result.returncode or b'GM_INSTALLED' not in result.stdout:
        print(result.stdout.decode('utf-8', 'replace'), file=sys.stderr)
        raise RuntimeError('Copy did not complete. This requires a debuggable Lumiverse Android build with local hosting.')
    print('Copied Game Manager 0.2.0. In Lumiverse select Spindle > Extensions > Add Extension > Import Local.')
    print('Review the permissions, enable Game Manager, and reopen the app. You can now turn off USB debugging.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError, zipfile.BadZipFile) as exc:
        sys.exit(str(exc))
