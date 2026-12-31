#!/usr/bin/env bash
# Build the static Starfall Command 3D RTS (starcraft/) into PROJECT_DIR/dist,
# declare it as the deployment output, and serve it in the foreground on PORT
# (default: 3000).
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
SOURCE_DIR="$PROJECT_DIR/starcraft"
DIST_DIR="$PROJECT_DIR/dist"
REQUIRED_FILES=(
  index.html styles.css
  js/game.js js/world.js js/data.js js/models.js js/audio.js
  vendor/three.module.min.js
)
DEPLOYMENT_OUTPUT="$WEB_DIR/deployment-output.json"

timed() {
  echo "+ $*" >&2
  /usr/bin/time -p "$@"
}

case "$PORT" in
  ''|*[!0-9]*)
    echo "[start] PORT must be a positive integer, got: $PORT" >&2
    exit 1
    ;;
esac
if (( PORT < 1 || PORT > 65535 )); then
  echo "[start] PORT is out of range: $PORT" >&2
  exit 1
fi

for file in "${REQUIRED_FILES[@]}"; do
  if [[ ! -s "$SOURCE_DIR/$file" ]]; then
    echo "[start] Missing source file: $SOURCE_DIR/$file" >&2
    exit 1
  fi
done
if [[ ! -f "$RUNTIME_DIR/scripts/default-start.mjs" ]]; then
  echo "[start] Runtime static server is missing: $RUNTIME_DIR/scripts/default-start.mjs" >&2
  exit 1
fi

# No npm dependencies: Three.js is vendored, everything else is plain ES modules.
echo "[start] No dependencies to install (vendored Three.js + plain HTML/CSS/JS)."

# Build: clean static output inside the project. Only deployable assets are copied.
timed rm -rf "$DIST_DIR"
timed mkdir -p "$DIST_DIR"
timed cp -R "$SOURCE_DIR"/. "$DIST_DIR"/

for file in "${REQUIRED_FILES[@]}"; do
  if [[ ! -s "$DIST_DIR/$file" ]]; then
    echo "[start] Build did not produce $DIST_DIR/$file" >&2
    exit 1
  fi
done

# Worker metadata: absolute project + absolute built static directory inside it.
timed node -e '
const fs = require("node:fs");
const path = require("node:path");
const [project, directory, target] = process.argv.slice(1);
if (!fs.statSync(directory).isDirectory() || !fs.existsSync(path.join(directory, "index.html"))) {
  console.error("[start] Refusing to declare an incomplete deployment directory: " + directory);
  process.exit(1);
}
fs.mkdirSync(path.dirname(target), { recursive: true });
const temporary = target + "." + process.pid + ".tmp";
fs.writeFileSync(temporary, JSON.stringify({ project, directory }) + "\n");
fs.renameSync(temporary, target);
console.log("[start] Wrote " + target);
' "$PROJECT_DIR" "$DIST_DIR" "$DEPLOYMENT_OUTPUT"

# Serve the built directory in the foreground. Clear OPENCODE_WEB_DIR for the
# runtime server so it does not overwrite the deployment metadata written above.
echo "[start] Serving $DIST_DIR on port $PORT"
cd "$DIST_DIR"
exec /usr/bin/time -p env OPENCODE_WEB_DIR= PORT="$PORT" node "$RUNTIME_DIR/scripts/default-start.mjs"
