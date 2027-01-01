#!/usr/bin/env bash
set -euo pipefail

cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)"
PROJECT_DIR="$(pwd -P)"
PORT="${PORT:-3000}"
export PORT
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/content/omgithub/8179876821342054/home/.cache/act/3bb5e8bee911615d/tmp/omgithub-web}"
BUILD_DIR="$PROJECT_DIR/dist"

# The clock is a static page: there are no dependencies to install unless a
# package project is added later.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
fi

/usr/bin/time -p mkdir -p "$BUILD_DIR"
if /usr/bin/time -p test -f "$BUILD_DIR/index.html" && /usr/bin/time -p cmp -s "$PROJECT_DIR/clock/index.html" "$BUILD_DIR/index.html"; then
  echo "Build is up to date: $BUILD_DIR"
else
  /usr/bin/time -p cp "$PROJECT_DIR/clock/index.html" "$BUILD_DIR/index.html"
  echo "Built static site: $BUILD_DIR"
fi

# Keep browsers from logging a missing favicon as a failed request.
if ! /usr/bin/time -p test -s "$BUILD_DIR/favicon.ico"; then
  /usr/bin/time -p /usr/bin/printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=' > "$BUILD_DIR/favicon.ico.b64"
  /usr/bin/time -p /usr/bin/base64 -d "$BUILD_DIR/favicon.ico.b64" > "$BUILD_DIR/favicon.ico"
  /usr/bin/time -p rm -f "$BUILD_DIR/favicon.ico.b64"
fi

/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
/usr/bin/time -p /usr/bin/printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > "$OPENCODE_WEB_DIR/deployment-output.json"

# Serve dist/ in the foreground using the runtime static server. Clear
# OPENCODE_WEB_DIR for that process so it cannot overwrite the metadata above.
export SERVE_DIR="$BUILD_DIR"
exec /usr/bin/time -p node --input-type=module -e '
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
if (!process.env.RUNTIME_DIR) throw new Error("RUNTIME_DIR is required");
delete process.env.OPENCODE_WEB_DIR;
const { start } = await import(pathToFileURL(resolve(process.env.RUNTIME_DIR, "scripts/default-start.mjs")).href);
await start(process.env.SERVE_DIR);
'
