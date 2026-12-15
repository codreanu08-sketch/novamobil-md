#!/bin/sh
# Run from the project root after Blender has rendered the five scenes.
set -eu
mkdir -p public/studio
for i in 0 1 2 3 4; do
 convert /tmp/nms/$i.png -strip -blur 0x0.8 -quality 81 public/studio/$i.webp
 convert /tmp/nms/alpha${i}_0001.png -alpha extract -alpha copy -channel RGB -evaluate set 100% +channel -strip -depth 8 -define webp:lossless=true public/studio/$i-mask.webp
done
