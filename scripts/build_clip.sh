#!/usr/bin/env bash
# build_clip.sh SELFIE.png SCENE.mp4 OUT.mp4 "HOOK LINE 1" "HOOK LINE 2"
# Selfie intro (1.3 s) -> scene clip with hook caption -> last 1.2 s adds "search homealoneai.app".
set -euo pipefail
SELFIE="$1"; SCENE="$2"; OUT="$3"; L1="$4"; L2="$5"; SL="${6:-my selfie}"
FONT=/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf
TMP=$(mktemp -d)
printf '%s' "$L1" > "$TMP/l1.txt"; printf '%s' "$L2" > "$TMP/l2.txt"
printf "%s" "$SL" > "$TMP/s.txt"; printf '%s' "search homealoneai.app" > "$TMP/end.txt"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SCENE")
txt() { # file y size
  echo "drawtext=fontfile=$FONT:textfile=$1:fontsize=$3:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=$2"
}
# 1) selfie intro, 720x1280, slight push-in, silent audio
ffmpeg -v error -y -loop 1 -t 1.3 -i "$SELFIE" -f lavfi -t 1.3 -i anullsrc=r=44100:cl=stereo \
  -filter_complex "[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,zoompan=z='1+0.0015*on':d=1:s=720x1280:fps=30,$(txt "$TMP/l1.txt" 170 46),$(txt "$TMP/l2.txt" 232 46),$(txt "$TMP/s.txt" 1120 40),format=yuv420p[v]" \
  -map "[v]" -map 1:a -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 128k -shortest "$TMP/a.mp4"
# 2) scene with hook caption, end line in the last 1.2 s
END=$(python3 -c "print(max(0.0, $DUR-1.2))")
ffmpeg -v error -y -i "$SCENE" \
  -vf "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30,$(txt "$TMP/l1.txt" 170 46),$(txt "$TMP/l2.txt" 232 46),$(txt "$TMP/end.txt" 1080 50):enable='gte(t,$END)',format=yuv420p" \
  -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 128k -ar 44100 -ac 2 "$TMP/b.mp4"
# 3) join
printf "file '%s'\nfile '%s'\n" "$TMP/a.mp4" "$TMP/b.mp4" > "$TMP/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -c:v libx264 -preset veryfast -crf 22 -maxrate 4500k -bufsize 9000k -c:a aac -b:a 128k -movflags +faststart "$OUT"
rm -rf "$TMP"
ls -la "$OUT"
