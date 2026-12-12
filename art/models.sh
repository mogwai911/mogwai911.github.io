#!/bin/sh
# Optional offline edit process. Rendered images are already under public/field.
set -eu
mkdir -p output/plates public/field
for plate in geo tb2 fomo; do
  blender -b -P art/plates.py -- "$plate" --output output/plates --save --width 1600 --samples 240
  magick "output/plates/$plate.png" -resize 1280x -quality 86 "public/field/$plate.webp"
  magick "output/plates/$plate.png" -resize 720x -quality 83 "public/field/$plate-sm.webp"
done
