#!/usr/bin/env bash
# Build the web app and publish it to the gh-pages branch (served by GitHub Pages).
# Usage (from the repo root, in Git Bash or any POSIX shell):  bash tools/deploy_pages.sh
set -euo pipefail

# Git Bash on Windows rewrites arguments that look like paths (e.g. /PBU_Hackaton/); stop that.
export MSYS_NO_PATHCONV=1

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE="$(git -C "$ROOT" remote get-url origin)"
REPO_NAME="$(basename -s .git "$REMOTE")"
SRC_COMMIT="$(git -C "$ROOT" rev-parse --short HEAD)"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

cd "$ROOT/web"
[ -d node_modules ] || npm ci
npx tsc -b
npx vite build --base="/$REPO_NAME/" --outDir "$OUT" --emptyOutDir

touch "$OUT/.nojekyll"   # serve files as-is, no Jekyll processing

cd "$OUT"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$ROOT" config user.name)" \
    -c user.email="$(git -C "$ROOT" config user.email)" \
    commit -q -m "Deploy website from $SRC_COMMIT"
git push -q --force "$REMOTE" gh-pages

echo "Deployed $SRC_COMMIT to gh-pages."
