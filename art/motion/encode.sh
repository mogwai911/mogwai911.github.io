#!/bin/sh
# A silent 7-second film. Native HTML video controls provide play/pause and seeking.
set -eu
frames=output/motion/frames
mkdir -p public/field output/motion
test "$(find "$frames" -name 'F????.png' | wc -l)" -eq 168
# An all-zero AAC clock keeps Linux WebKit/GStreamer from stalling in the first
# five frames on a video-only stream. The artwork has no audible content.
ffmpeg -v error -y -framerate 24 -start_number 1 -i "$frames/F%04d.png" \
  -vf 'scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -threads 3 \
  -profile:v high -level 4.0 -refs 4 -g 48 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -crf 18 -preset slow \
  -an -movflags +faststart output/motion/video.mp4
ffmpeg -v error -y -i output/motion/video.mp4 \
  -f lavfi -i anullsrc=channel_layout=mono:sample_rate=48000 -c:v copy \
  -c:a aac -b:a 32k -shortest -t 7 \
  -movflags +faststart public/field/terrain.mp4
magick "$frames/F0027.png" -resize 1440x -quality 86 public/field/poster.webp
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,nb_frames,duration,width,height,r_frame_rate -of json public/field/terrain.mp4
