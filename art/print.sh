#!/bin/sh
# Run after node art/elevation.mjs. Keep these early ink studies in the studio archive.
set -eu
mkdir -p output output/archive
c++ -std=c++17 -O3 art/relief.cpp -o output/relief
render_place() {
  place="$1"
  shift
  output/relief "output/elevation/$place.bin" 3200 "$@" > "output/$place.ppm"
  output/relief "output/elevation/$place.bin" 2240 "$@" --relief > "output/$place-shade.ppm"
  magick "output/$place.ppm" -resize 2560x -quality 83 "output/archive/$place.webp"
  magick "output/$place.ppm" -resize 1400x -quality 83 "output/archive/$place-sm.webp"
  magick "output/$place-shade.ppm" -resize 1680x -quality 85 "output/archive/$place-shade.webp"
}
render_place huangshan 59 174 1230 1600 .28 -64 -52 0 .474 .362 .129
render_place wuling 206 136 832 1190 .195 15 -10 2 .372 .233 .102
render_place huashan 42 150 1700 1960 .24 -25 10 1 .505 .369 .143
