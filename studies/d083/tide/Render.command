#!/bin/bash
set -eu
cd "$(dirname "$0")"
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --disable-autoexec -t 4 --python-exit-code 1 --python "$PWD/render.py"
