#!/usr/bin/env bash
# Puts the BUCKMe icon into the generated Android project.
set -e
cd "$(dirname "$0")"
src=../public/icon-512.png
res=android/app/src/main/res
if [ ! -f "$src" ]; then echo "::warning::public/icon-512.png is missing, so the app keeps the default icon"; exit 0; fi
rm -rf "$res"/mipmap-anydpi-v26
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  dir="$res/mipmap-${pair%:*}"
  size="${pair#*:}"
  mkdir -p "$dir"
  for name in ic_launcher ic_launcher_round ic_launcher_foreground; do
    convert "$src" -resize "${size}x${size}" "$dir/$name.png"
  done
done
