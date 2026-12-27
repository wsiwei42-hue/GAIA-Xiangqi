#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KIT="$ROOT/GAIA_Xiangqi_iPhone_V0.4_Engine_Integration_Kit.zip"
DIST="$ROOT/dist"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

test -s "$KIT"
rm -rf "$DIST"
mkdir -p "$DIST"
unzip -q "$KIT" -d "$TMP"
cp -a "$TMP/GAIA_Xiangqi_iPhone_V0.4/." "$DIST/"

mkdir -p "$DIST/engine/pikafish"
curl -fL --retry 3 -o "$DIST/engine/pikafish/pikafish.js" \
  https://github.com/brianhliou/pikafish-wasm/releases/download/v0.1.0/pikafish.js
curl -fL --retry 3 -o "$DIST/engine/pikafish/pikafish.wasm" \
  https://github.com/brianhliou/pikafish-wasm/releases/download/v0.1.0/pikafish.wasm
cp "$ROOT/engine/pikafish/worker.js" "$DIST/engine/pikafish/worker.js"
cp "$ROOT/engine/pikafish/client.js" "$DIST/engine/pikafish/client.js"
cp "$ROOT/NNUE-License.md" "$DIST/NNUE-License.md"

echo "Preview build assembled. NNUE is streamed by the Worker route; it is not copied into dist."
test -s "$DIST/index.html"
test -s "$DIST/_headers"
test -s "$DIST/engine/pikafish/pikafish.js"
test -s "$DIST/engine/pikafish/pikafish.wasm"
test -s "$DIST/engine/pikafish/worker.js"
test -s "$DIST/engine/pikafish/client.js"
test -s "$ROOT/wrangler.jsonc"
node --check "$DIST/engine/pikafish/worker.js"
