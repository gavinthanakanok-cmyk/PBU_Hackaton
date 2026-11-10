#!/usr/bin/env bash
# Build the web app for claude.ai Artifact hosting, which cannot serve .glb files.
# Usage: tools/build_artifact.sh <out_dir>
# Produces <out_dir>/animal-body-sim.html (the page) plus assets/ and models/*.gltf.json.
set -euo pipefail
OUT="${1:?usage: tools/build_artifact.sh <out_dir>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/web"
npx tsc -b
VITE_MODEL_EXT=gltf.json npx vite build --base ./ --outDir "$OUT" --emptyOutDir
for glb in "$OUT"/models/*.glb; do
  python -I "$ROOT/tools/glb2gltf.py" "$glb" "${glb%.glb}.gltf.json"
  rm "$glb"
done
JS=$(cd "$OUT" && ls assets/index-*.js)
CSS=$(cd "$OUT" && ls assets/index-*.css)
TITLE=$(sed -n 's:.*<title>\(.*\)</title>.*:\1:p' "$OUT/index.html")
printf '%s\n' "<title>$TITLE</title>" "<link rel=\"stylesheet\" href=\"./$CSS\">" '<div id="root"></div>' "<script type=\"module\" src=\"./$JS\"></script>" > "$OUT/animal-body-sim.html"
echo "Page: $OUT/animal-body-sim.html"
(cd "$OUT" && find . -type f ! -name index.html ! -name animal-body-sim.html | sed 's:^\./::' | sort)
