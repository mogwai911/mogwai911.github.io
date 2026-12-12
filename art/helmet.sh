#!/bin/sh
# In the website root, with Blender and ImageMagick on PATH.
set -eu
BLENDER="${BLENDER:-blender}"
mkdir -p output/plates public/flight
"$BLENDER" -b --factory-startup -t 4 --python-exit-code 1 -P art/plates.py -- helmet --output output/plates --cutout --width 2400 --samples 96 --save
magick output/plates/helmet.png -resize 1800x -define webp:method=6 -quality 91 public/flight/helmet.webp
magick output/plates/helmet.png -resize 900x -define webp:method=6 -quality 89 public/flight/helmet-sm.webp
