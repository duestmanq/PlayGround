#!/usr/bin/env bash
# Capture final desktop and mobile screenshots of an already-running preview.
# Usage: CAPTURE_URL=https://... CAPTURE_DIR=/outside/project/path bash capture.sh
# Exit codes: 75 = temporary browser/navigation infrastructure failure, 1 = script or rendering defect.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
CALLER_PWD="$PWD"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
CAPTURE_RUNNER="$RUNTIME_DIR/scripts/default-capture.mjs"

timed() {
  echo "+ $*" >&2
  /usr/bin/time -p "$@"
}

if [[ -z "${CAPTURE_URL:-}" ]]; then
  echo "[capture] CAPTURE_URL is required." >&2
  exit 1
fi
if [[ -z "${CAPTURE_DIR:-}" ]]; then
  echo "[capture] CAPTURE_DIR is required." >&2
  exit 1
fi

case "$CAPTURE_URL" in
  http://*|https://*) ;;
  *)
    echo "[capture] CAPTURE_URL must be an http(s) URL: $CAPTURE_URL" >&2
    exit 1
    ;;
esac

if [[ ! -f "$CAPTURE_RUNNER" ]]; then
  echo "[capture] Runtime capture helper is missing: $CAPTURE_RUNNER" >&2
  exit 1
fi
if [[ -z "${DISPLAY:-}" ]] && [[ ! -s "${HOME}/.local/share/omgithub-playwright/display" ]]; then
  echo "[capture] No browser display is available." >&2
  exit 75
fi

# Resolve the evidence directory relative to the caller, then require it to stay
# outside the project so capture output never becomes source.
if [[ "$CAPTURE_DIR" = /* ]]; then
  CAPTURE_DIR_INPUT="$CAPTURE_DIR"
else
  CAPTURE_DIR_INPUT="$CALLER_PWD/$CAPTURE_DIR"
fi
CAPTURE_DIR_ABS="$(timed realpath -m -- "$CAPTURE_DIR_INPUT")"
case "${CAPTURE_DIR_ABS%/}/" in
  "$PROJECT_DIR/"*)
    echo "[capture] CAPTURE_DIR must be outside the project source: $CAPTURE_DIR_ABS" >&2
    exit 1
    ;;
esac
if [[ "$CAPTURE_DIR_ABS" == "/" ]]; then
  echo "[capture] Refusing to use / as CAPTURE_DIR." >&2
  exit 1
fi

cd "$PROJECT_DIR"

# Remove only this run's previous evidence so a failed run cannot leave stale PNGs.
timed mkdir -p "$CAPTURE_DIR_ABS"
timed rm -f "$CAPTURE_DIR_ABS/final-desktop.png" "$CAPTURE_DIR_ABS/final-mobile.png"

export CAPTURE_URL
export CAPTURE_DIR="$CAPTURE_DIR_ABS"
export CAPTURE_AUTO_START="${CAPTURE_AUTO_START:-false}"
export CAPTURE_STRICT="${CAPTURE_STRICT:-1}"

# The runtime helper launches its own headless-less Chromium (headed under Xvfb),
# captures desktop + mobile PNGs, and always closes that browser before exiting.
# It maps transient navigation/browser failures to 75 and defects to 1.
set +e
timed node "$CAPTURE_RUNNER"
capture_status=$?
set -e
if (( capture_status != 0 )); then
  echo "[capture] Browser capture failed with exit code $capture_status." >&2
  exit "$capture_status"
fi

# Rendering defect check: both PNG files must exist and carry the PNG signature.
timed node -e '
const fs = require("node:fs");
const path = require("node:path");
const directory = process.argv[1];
const pngSignature = "89504e470d0a1a0a";
for (const name of ["final-desktop.png", "final-mobile.png"]) {
  const file = path.join(directory, name);
  if (!fs.existsSync(file)) {
    console.error("[capture] Missing capture: " + file);
    process.exit(1);
  }
  const bytes = fs.readFileSync(file);
  if (bytes.length < 33 || bytes.subarray(0, 8).toString("hex") !== pngSignature) {
    console.error("[capture] Capture is not a valid PNG: " + file);
    process.exit(1);
  }
  console.log("[capture] " + name + ": " + bytes.length + " bytes");
}
' "$CAPTURE_DIR_ABS"
