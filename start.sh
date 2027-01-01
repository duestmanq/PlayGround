#!/usr/bin/env bash
# Build the static Daylist app into ./dist, declare it for deployment, and
# serve it in the foreground on $PORT (default 3000).
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$SCRIPT_DIR"
SOURCE_DIR="$PROJECT_ROOT/todo"
BUILD_DIR="$PROJECT_ROOT/dist"
PORT="${PORT:-3000}"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to the worker web metadata directory}"
DEPLOYMENT_OUTPUT="$OPENCODE_WEB_DIR/deployment-output.json"

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( 10#$PORT < 1 || 10#$PORT > 65535 )); then
  printf 'Invalid PORT: %s\n' "$PORT" >&2
  exit 1
fi
PORT=$((10#$PORT))

# Prefix every command with its name and report per-command wall-clock times.
# Bash's built-in time works even where /usr/bin/time is only a no-op wrapper.
TIMEFORMAT=$'  real %3R s | user %3U s | sys %3S s'
timed() {
  printf '\n[timing] %s\n' "$*" >&2
  local status=0
  time "$@" || status=$?
  return "$status"
}

cd "$PROJECT_ROOT"

# The app is plain HTML/CSS/JS, so there are no dependencies to install.
# Copy only into the in-project build directory to produce a clean deploy root.
timed test -f "$SOURCE_DIR/index.html"
timed rm -rf "$BUILD_DIR"
timed mkdir -p "$BUILD_DIR" "$OPENCODE_WEB_DIR"
timed cp -R "$SOURCE_DIR/." "$BUILD_DIR/"
timed test -f "$BUILD_DIR/index.html"

# Publish deployment metadata atomically for the controller.
timed node - "$PROJECT_ROOT" "$BUILD_DIR" "$DEPLOYMENT_OUTPUT" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')

const [projectArg, buildArg, targetArg] = process.argv.slice(2)
const project = path.resolve(projectArg)
const directory = path.resolve(buildArg)
const target = path.resolve(targetArg)

if (directory !== project && !directory.startsWith(project + path.sep)) {
  throw new Error('Deployment directory must stay inside the project')
}
if (!fs.statSync(path.join(directory, 'index.html')).isFile()) {
  throw new Error('Build output is missing index.html')
}

const temporary = target + '.' + process.pid + '.tmp'
fs.mkdirSync(path.dirname(target), { recursive: true })
fs.writeFileSync(temporary, JSON.stringify({ project, directory }) + '\n')
fs.renameSync(temporary, target)
NODE

# Run from dist/ so the foreground server's working directory is inside the
# project (the controller uses that to reclaim the preview port safely).
cd "$BUILD_DIR"
printf '[start] serving %s on port %s\n' "$BUILD_DIR" "$PORT" >&2
timed python3 -u -m http.server "$PORT" --bind 0.0.0.0
