#!/bin/sh
# Run from the repository root with Blender 5.3, ffmpeg + libwebp, ImageMagick.
set -eu
BLENDER="${BLENDER:-blender}"
STAGE=output/topo
DEST=public/flight
mkdir -p "$STAGE/static" "$STAGE/frames" "$DEST"
if [ "${PHASE:-all}" = "all" ] || [ "${PHASE:-all}" = "lost" ]; then
  "$BLENDER" -b --factory-startup -t 4 --python-exit-code 1 -P art/topo/build.py -- --out "$STAGE/lost" --size 1740 --samples 40 --look cell --pose 7 --lost --save
  magick "$STAGE/lost/topo-007.png" -resize 1440x -define webp:method=6 -quality 90 "$DEST/lost.webp"
  magick "$STAGE/lost/topo-007.png" -resize 720x -define webp:method=6 -quality 89 "$DEST/lost-sm.webp"
fi
if [ "${PHASE:-all}" = "all" ] || [ "${PHASE:-all}" = "still" ]; then
  "$BLENDER" -b --factory-startup -t 4 --python-exit-code 1 -P art/topo/build.py -- --out "$STAGE/static" --size 2080 --samples 48 --look cell --save
  magick "$STAGE/static/topo-001.png" -resize 1728x -define webp:method=6 -quality 91 "$DEST/topo.webp"
  magick "$STAGE/static/topo-001.png" -resize 864x -define webp:method=6 -quality 90 "$DEST/topo-sm.webp"
fi
if [ "${PHASE:-all}" = "all" ] || [ "${PHASE:-all}" = "motion" ]; then
  "$BLENDER" -b --factory-startup -t 4 --python-exit-code 1 -P art/topo/build.py -- --out "$STAGE/frames" --size 992 --samples 10 --look cell --pose 1 --end 36
  ffmpeg -loglevel error -y -framerate 20 -start_number 1 -i "$STAGE/frames/pose-%04d.png" -vf "scale=768:-2:flags=lanczos,format=yuva420p" -vcodec libwebp_anim -compression_level 6 -quality 78 -loop 1 "$DEST/wave.webp"
fi
