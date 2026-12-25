#!/bin/sh
# One heavy job at a time on this Mac, across every worktree and thread, first come first served. usage: sh studio/mac.sh <command...>
top="$(git rev-parse --git-common-dir)" || exit 1
lock="$top/mac.lock"; q="$top/mac.queue"; mkdir -p "$q"; me="$q/$(date +%s)-$$"; : > "$me"
trap 'rm -f "$me"' EXIT; trap 'exit 130' INT TERM
i=0
while :; do
  # whoever has waited longest goes first; a ticket whose process is gone does not count
  first=; for t in "$q"/*; do [ -e "$t" ] || continue; if kill -0 "${t##*-}" 2>/dev/null; then first="$t"; break; else rm -f "$t"; fi; done
  [ "$first" = "$me" ] && mkdir "$lock" 2>/dev/null && break
  i=$((i + 1)); [ $i -gt 480 ] && { echo "mac.sh: still locked after 40 minutes: $lock" >&2; exit 75; }
  sleep 5
done
rm -f "$me"
trap 'rmdir "$lock" 2>/dev/null' EXIT
"$@"
