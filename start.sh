#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR is required}"
PORT="${PORT:-3000}"
BUILD_DIR="$PROJECT_DIR/dist"
OUTPUT_FILE="$OPENCODE_WEB_DIR/deployment-output.json"

cd "$PROJECT_DIR"

# Static site: no package dependencies. Rebuild dist from the dice source on every start.
/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
/usr/bin/time -p rm -rf "$BUILD_DIR"
/usr/bin/time -p mkdir -p "$BUILD_DIR"
/usr/bin/time -p cp -a "$PROJECT_DIR/dice/." "$BUILD_DIR/"
/usr/bin/time -p test -f "$BUILD_DIR/index.html"
/usr/bin/time -p node -e '
  const fs = require("node:fs");
  const [project, directory, output] = process.argv.slice(1);
  fs.writeFileSync(output, JSON.stringify({ project, directory }));
' "$PROJECT_DIR" "$BUILD_DIR" "$OUTPUT_FILE"
/usr/bin/time -p cat "$OUTPUT_FILE"
echo
echo "Serving $BUILD_DIR on 0.0.0.0:$PORT"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
