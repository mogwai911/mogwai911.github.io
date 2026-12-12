#!/bin/sh
# Same data as the gallery, framed for the surveyor in mid-flight.
set -eu
mkdir -p output/day public/flight
c++ -std=c++17 -O3 art/relief.cpp -o output/day/render
day() {
  name="$1"
  shift
  output/day/render "output/elevation/$name.bin" 3072 "$@" 0 0 0 --flight > "output/day/$name.ppm"
  output/day/render "output/elevation/$name.bin" 2240 "$@" 0 0 0 --relief > "output/day/$name-shade.ppm"
  magick "output/day/$name-shade.ppm" -resize 1680x -quality 85 "public/flight/$name-shade.webp"
  magick "output/day/$name.ppm" -resize 2560x -quality 82 "public/flight/$name.webp"
  magick "output/day/$name.ppm" -resize 1280x -quality 80 "public/flight/$name-sm.webp"
  magick "output/day/$name.ppm" -gravity southeast -crop 1820x1060+0+0 +repage -resize 236x -quality 82 "public/flight/$name-tile.webp"
}
while read -r name bearing extent ref scale slope dx dy palette pin; do
  day "$name" "$bearing" "$extent" "$ref" "$scale" "$slope" "$dx" "$dy" "$palette"
done < art/flight.tsv
node art/pins.mjs
