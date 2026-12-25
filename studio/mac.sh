#!/bin/sh
# One heavy job at a time on this Mac, across every worktree and thread. usage: sh studio/mac.sh <command...>
lock="$(git rev-parse --git-common-dir)/mac.lock"
i=0
until mkdir "$lock" 2>/dev/null; do
  i=$((i + 1)); [ $i -gt 90 ] && { echo "mac.sh: still locked after 15 minutes: $lock" >&2; exit 75; }
  sleep 10
done
trap 'rmdir "$lock" 2>/dev/null' EXIT INT TERM
"$@"
