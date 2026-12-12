#!/bin/sh
# Offline renders for the three project covers.
set -eu
BLENDER="${BLENDER:-blender}"
mkdir -p output/plates public/field
for plate in geo tb2 fomo; do
  "$BLENDER" -b --factory-startup -t 3 --python-exit-code 1 -P art/plates.py -- "$plate" --output output/plates --save --cutout --width 1600 --samples 108
  magick "output/plates/$plate.png" -resize 1280x -quality 88 "public/field/$plate.webp"
  magick "output/plates/$plate.png" -resize 720x -quality 85 "public/field/$plate-sm.webp"
done
