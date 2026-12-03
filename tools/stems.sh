#!/bin/sh
# Reviewer tool: render all stems for audio review into renders/review/<tag>/
set -eu
tag=${1:-base}; secs=${2:-40}
out=renders/review/$tag; mkdir -p "$out"
for l in rain thunder wind ocean fire stream night noise; do
  node tools/render.mjs --layer $l --seconds $secs --seed 1 --out $out/layer-$l.wav >/dev/null
done
for m in ambient-focus lofi-chill piano-night; do
  node tools/render.mjs --music $m --seconds $secs --seed 1 --out $out/music-$m.wav >/dev/null
done
for i in epiano pad bass drums melody; do
  ov="{\"music\":{\"voices\":{"
  sep=""
  for j in epiano pad bass drums melody; do
    if [ $i = $j ]; then on=true; else on=false; fi
    ov="$ov$sep\"$j\":{\"on\":$on}"; sep=","
  done
  ov="$ov}}}"
  node tools/render.mjs --music lofi-chill --seconds $secs --seed 1 --overrides "$ov" --out $out/inst-$i.wav >/dev/null
done
echo done $out
