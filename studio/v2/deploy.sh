#!/bin/sh
# Publishes the committed HEAD of this branch as the v2 preview, to its own Vercel project and nowhere else.
set -eu
cd "$(dirname "$0")/../.."
ID=prj_uDHR0Cwj75NXDT0QW8V7u7KQ9vxN ORG=team_IgCwQppPS7wh2K1dezDLz454 NAME=garam-chai-v2
OUT=$(mktemp -d "${TMPDIR:-/tmp}/garam-v2.XXXXXX")
git archive HEAD api public src tools/facades.mjs index.html package.json package-lock.json vite.config.js vercel.json .vercelignore | tar -x -C "$OUT"
# Optional, locally prepared game assets. Never put them in the source tree or Git.
if [ -d "${CHARACTERS_READY:-}" ]; then
  for model in "$CHARACTERS_READY"/[0-9][0-9].glb; do
    [ -f "$model" ] || continue
    mkdir -p "$OUT/public/characters"
    cp "$model" "$OUT/public/characters/"
  done
fi
node studio/v2/prepare.mjs "$OUT"
mkdir "$OUT/.vercel"
printf '{"projectId":"%s","orgId":"%s","projectName":"%s"}' "$ID" "$ORG" "$NAME" > "$OUT/.vercel/project.json"
grep -q '"projectName":"garam-chai-v2"' "$OUT/.vercel/project.json"
unset VERCEL_PROJECT_ID VERCEL_ORG_ID
(cd "$OUT" && vercel deploy --prod --yes)
echo "copy left in $OUT"
