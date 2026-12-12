#!/bin/sh
# Stage the user-editable Blender scenes and full-resolution source artwork.
# First run art/portable.py after rendering the scenes, animation and terrain.
set -eu
stage=output/portable
test -s "$stage/output/motion/huangshan.blend"
test -s "$stage/output/topo/static/topo.blend"
mkdir -p "$stage/output/topo/frames" "$stage/terrain/flight" "$stage/terrain/ink" "$stage/watch"
cp -R licenses "$stage/"
cp art/README.md "$stage/README.md"
cp output/topo/frames/pose-????.png "$stage/output/topo/frames/"
cp output/archive/terrain.mp4 public/flight/wave.webp "$stage/watch/"
for name in huangshan wuling huashan; do
  cp "public/field/$name-contours.svg" "$stage/terrain/"
  for part in "$name" "$name-shade"; do
    magick "output/day/$part.ppm" -strip -define png:color-type=2 "$stage/terrain/flight/$part.png"
    magick "output/$part.ppm" -strip -define png:color-type=2 "$stage/terrain/ink/$part.png"
  done
done
printf '%s\n' 'The standalone art directory is ready in output/portable.'
