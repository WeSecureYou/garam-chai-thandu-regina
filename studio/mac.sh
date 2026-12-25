#!/bin/sh
# One heavy job at a time on this Mac, across every worktree and thread, first come first served. usage: sh studio/mac.sh <command...>
top="$(git rev-parse --git-common-dir)" || exit 1
lock="$top/mac.lock"; q="$top/mac.queue"; mkdir -p "$q"; me="$q/$(date +%s)-$$"; : > "$me"
trap 'rm -f "$me"' EXIT; trap 'exit 130' INT TERM
i=0
while :; do
  # whoever has waited longest goes first; a ticket whose process is gone does not count
  first=; for t in "$q"/*; do [ -e "$t" ] || continue; if kill -0 "${t##*-}" 2>/dev/null; then first="$t"; break; else rm -f "$t"; fi; done
  # a lock whose job was killed: its owner's process is gone
  o="$(cat "$top/mac.owner" 2>/dev/null)"; [ "$first" = "$me" ] && [ -d "$lock" ] && [ -n "$o" ] && ! kill -0 "$o" 2>/dev/null && rmdir "$lock" 2>/dev/null
  [ "$first" = "$me" ] && mkdir "$lock" 2>/dev/null && break
  i=$((i + 1)); [ $i -gt 480 ] && { echo "mac.sh: still locked after 40 minutes: $lock" >&2; exit 75; }
  sleep 5
done
echo $$ > "$top/mac.owner"; rm -f "$me"
# the owner is playing (a browser of theirs is working hard): wait, so that a job never makes their game lag
trap 'rm -f "$top/mac.owner"; rmdir "$lock" 2>/dev/null' EXIT
n=0; while [ $n -lt 240 ] && [ "$(ps -Ao %cpu,command | awk '/(Brave|Google Chrome|Safari|WebKit|Arc|Firefox)/ && !/ms-playwright|headless|awk/ {s+=$1} END {print int(s)}')" -gt 45 ]; do n=$((n + 1)); sleep 10; done
"$@"
