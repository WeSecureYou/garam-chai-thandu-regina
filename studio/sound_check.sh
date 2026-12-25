#!/bin/sh
# Loudness, peak and a spectrogram. usage: sound_check.sh mix.wav [out.png]
set -e
ffmpeg -nostdin -hide_banner -i "$1" -af ebur128=peak=true -f null - 2>&1 | grep -A14 'Summary:' | grep -E 'I:|Peak:'
ffmpeg -nostdin -loglevel error -y -i "$1" -lavfi showspectrumpic=s=1600x512 "${2:-spectrogram.png}"
echo "target: I -14 LUFS, peak under -1 dBFS; spectrogram: ${2:-spectrogram.png}"
