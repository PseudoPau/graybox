#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p assets
python3 make.py tide
node export.mjs
node flatten.mjs
clang++ -O3 -std=c++17 proof.cpp -o proof
./proof 2 < Tide.bin | python3 png.py > proof.png
