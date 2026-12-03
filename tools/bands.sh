#!/bin/sh
# Reviewer tool: per-band RMS/peak (dBFS), loudness, stereo correlation.
# Usage: tools/bands.sh file.wav [more.wav ...]
set -eu
band() { # $1 file, $2 filter chain -> "rms peak"
  ffmpeg -nostdin -hide_banner -nostats -i "$1" -af "$2,pan=mono|c0=0.5*c0+0.5*c1,astats=metadata=0" -f null - 2>&1 |
    awk '/RMS level dB/{r=$NF} /Peak level dB/{p=$NF} END{printf "%6.1f/%6.1f", r, p}'
}
printf "%-28s %6s %6s %5s | %-13s %-13s %-13s %-13s %-13s %-13s %-13s | %s\n" file LUFS TP LRA "<60" "60-250" "250-1k" "1k-2.5k" "2.5-5k" "5k-10k" ">10k" corr
for f in "$@"; do
  ebu=$(ffmpeg -nostdin -hide_banner -nostats -i "$f" -af ebur128=peak=true -f null - 2>&1 |
    awk '/Summary:/{s=1} s&&/ I: /{i=$2} s&&/LRA: /{l=$2} s&&/Peak: /{p=$2} END{printf "%6s %6s %5s", i, p, l}')
  corr=$(ffmpeg -nostdin -hide_banner -nostats -i "$f" -af aphasemeter=video=0,ametadata=print:key=lavfi.aphasemeter.phase -f null - 2>&1 |
    awk -F= '/phase=/{s+=$2;n++} END{if(n) printf "%.2f", s/n; else print "-"}')
  printf "%-28s %s | %s %s %s %s %s %s %s | %s\n" "$(basename "$f")" "$ebu" \
    "$(band "$f" lowpass=f=60:p=2,lowpass=f=60:p=2)" \
    "$(band "$f" highpass=f=60:p=2,highpass=f=60:p=2,lowpass=f=250:p=2,lowpass=f=250:p=2)" \
    "$(band "$f" highpass=f=250:p=2,highpass=f=250:p=2,lowpass=f=1000:p=2,lowpass=f=1000:p=2)" \
    "$(band "$f" highpass=f=1000:p=2,highpass=f=1000:p=2,lowpass=f=2500:p=2,lowpass=f=2500:p=2)" \
    "$(band "$f" highpass=f=2500:p=2,highpass=f=2500:p=2,lowpass=f=5000:p=2,lowpass=f=5000:p=2)" \
    "$(band "$f" highpass=f=5000:p=2,highpass=f=5000:p=2,lowpass=f=10000:p=2,lowpass=f=10000:p=2)" \
    "$(band "$f" highpass=f=10000:p=2,highpass=f=10000:p=2)" "$corr"
done
