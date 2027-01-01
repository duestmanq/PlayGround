#!/usr/bin/env bash
# Serve the zero-build todo-beta app as the project's preview.
set -euo pipefail
cd "$(dirname "$0")"

PROJECT_ROOT="$(pwd)"
APP_DIR="$PROJECT_ROOT/todo-beta"

if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  node -e 'require("node:fs").writeFileSync(process.argv[1], JSON.stringify({ project: process.argv[2], directory: process.argv[3] }))' \
    "$OPENCODE_WEB_DIR/deployment-output.json" "$PROJECT_ROOT" "$APP_DIR"
fi

cd "$APP_DIR"
# The shared static server is started from todo-beta/; clear OPENCODE_WEB_DIR so it
# does not overwrite the project-level deployment-output.json written above.
unset OPENCODE_WEB_DIR
export PORT="${PORT:-3000}"
exec /usr/bin/time -p node "${RUNTIME_DIR:?}/scripts/default-start.mjs"
