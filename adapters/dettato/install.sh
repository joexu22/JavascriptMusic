#!/bin/sh
set -eu
cd "$(dirname "$0")"
for exe in git uv ffmpeg curl; do command -v "$exe" >/dev/null || { echo "Missing $exe"; exit 1; }; done
rev=60bb3edcf6dc21559c2fb9b974552556fc0426f6
if ! test -d Launcher; then
  git clone --no-checkout https://github.com/cocktailpeanut/dettato.pinokio.git Launcher
  git -C Launcher checkout --detach "$rev"
fi
test "$(git -C Launcher rev-parse HEAD)" = "$rev" || { echo "Existing checkout has a different revision. Leaving it unchanged."; exit 1; }
mkdir -p Input Exports
test -x Launcher/app/env/bin/python || uv venv --python 3.12 Launcher/app/env
test -x MCP/.venv/bin/python || uv venv --python 3.12 MCP/.venv
uv pip install --python MCP/.venv/bin/python -r MCP/requirements.lock
uv pip install --python Launcher/app/env/bin/python -r Setup/requirements.txt
Launcher/app/env/bin/python Setup/models.py
DETTATO_WEIGHTS="$PWD/Launcher/app/models" HF_HUB_OFFLINE=1 Launcher/app/env/bin/python -c 'from dettato import Dettato; Dettato.from_pretrained("cpu")'
touch Launcher/app/env/.dettato-ready
