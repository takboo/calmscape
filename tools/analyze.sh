#!/bin/sh
set -eu
wav=${1:?Usage: tools/analyze.sh file.wav}
name=$(basename "$wav")
output="renders/${name%.*}.spectrum.png"
mkdir -p renders
log=$(mktemp)
trap 'rm -f "$log"' EXIT
ffmpeg -nostdin -hide_banner -nostats -i "$wav" -af 'ebur128=peak=true:framelog=verbose,astats=metadata=0:reset=0' -f null - 2>"$log"
awk '/Overall$/{overall=1} overall && /DC offset:|Peak level dB:|RMS level dB:/{sub(/^.*] /,""); print} /Summary:/{summary=1} summary && /I: |LRA: /{print} summary && /Peak: /{sub(/Peak:/,"True peak:");sub(/dBFS/,"dBTP");print}' "$log"
python3 - "$wav" <<'PY'
import sys,wave,array
with wave.open(sys.argv[1],'rb') as f:
    if f.getsampwidth()!=2: raise SystemExit("Expected 16-bit PCM")
    count=0
    while block:=f.readframes(65536):
        samples=array.array('h',block)
        if sys.byteorder!='little':samples.byteswap()
        count+=samples.count(-32768)+samples.count(32767)
print("Clipped samples:",count)
PY
ffmpeg -nostdin -hide_banner -loglevel error -y -i "$wav" -lavfi 'showspectrumpic=s=1200x600:fscale=log:legend=1:scale=log' -frames:v 1 "$output"
echo "$output"
