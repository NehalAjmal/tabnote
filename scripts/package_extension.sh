#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
EXT_DIR="$ROOT_DIR/extension"
DIST_DIR="$ROOT_DIR/dist"

VERSION="$(python3 -c "
import json, pathlib, sys
manifest = json.loads((pathlib.Path('$EXT_DIR') / 'manifest.json').read_text())
assert manifest.get('manifest_version') == 3, 'Expected Manifest V3'
for key in ('name', 'version', 'description', 'action', 'icons'):
    assert key in manifest, f'Missing manifest key: {key}'
for size, rel in manifest['icons'].items():
    p = pathlib.Path('$EXT_DIR') / rel
    assert p.is_file(), f'Missing icon {size}: {p}'
print(manifest['version'])
")"

mkdir -p "$DIST_DIR"
OUT_ZIP="$DIST_DIR/tabnote-extension-v${VERSION}.zip"
rm -f "$OUT_ZIP"

(
  cd "$EXT_DIR"
  zip -r -9 "$OUT_ZIP" . -x "*.DS_Store" -x "__MACOSX/*"
)

echo "Packaged Chrome Web Store bundle: $OUT_ZIP"
ls -lh "$OUT_ZIP"
