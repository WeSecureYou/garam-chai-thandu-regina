#!/bin/sh
# One ticket for a slice of work: build, a few pictures, speed against another build. usage: sh studio/mac.sh sh studio/slice.sh <tag> <shots> <other build>
T="${SPEED:?folder of the speed test}"
npx vite build 2>&1 | tail -3; node studio/capture.mjs "$1" "$2"
for q in high low; do for d in "$3" "$PWD/dist" "$3" "$PWD/dist"; do echo "== $q $d"; WX=sunny DPR=2 QL=$q node "$T/play.mjs" "$d" "$T/real.mjs" l; done; done
echo DONE
