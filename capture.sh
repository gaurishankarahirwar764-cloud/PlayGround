#!/usr/bin/env bash
# Capture desktop and mobile evidence from the requested preview URL.
set -euo pipefail

CAPTURE_URL="${CAPTURE_URL:?CAPTURE_URL must be set to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?CAPTURE_DIR must be set to an evidence directory}"
SESSION="capture-$$"
OPENED=0

run_timed() {
  local label="$1"
  shift
  printf '[timing] %s\n' "$label" >&2
  /usr/bin/time -p "$@"
}

cleanup() {
  local status=$?
  trap - EXIT
  if (( OPENED )); then
    run_timed 'close owned Playwright browser' playwright-cli "-s=$SESSION" close || true
  fi
  exit "$status"
}
trap cleanup EXIT

if [[ "$CAPTURE_DIR" != /* ]]; then
  echo 'CAPTURE_DIR must be an absolute path.' >&2
  exit 1
fi
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
CAPTURE_DIR="$(run_timed 'resolve capture directory' realpath -m "$CAPTURE_DIR")"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo 'CAPTURE_DIR must remain outside the project source tree.' >&2; exit 1 ;;
esac
run_timed 'create capture directory' mkdir -p "$CAPTURE_DIR"

# An unavailable browser or a navigation/network failure is temporary infrastructure.
if run_timed 'open exact CAPTURE_URL' playwright-cli "-s=$SESSION" open "$CAPTURE_URL"; then
  OPENED=1
else
  echo 'Browser startup or navigation failed; capture can be retried.' >&2
  exit 75
fi

VALIDATION_CODE='async (page) => {
  try {
    await page.waitForLoadState("domcontentloaded", { timeout: 20000 });
    await page.waitForSelector("#game", { timeout: 20000 });
    await page.waitForFunction(() => {
      const canvas = document.querySelector("#game");
      const title = document.querySelector("#start h1");
      return canvas && canvas.width >= 320 && canvas.height >= 200 && title && title.textContent.trim().length > 0;
    }, null, { timeout: 20000 });
    await page.waitForTimeout(1400);
    const state = await page.evaluate(() => ({
      canvas: !!document.querySelector("#game"),
      canvasWidth: document.querySelector("#game")?.width || 0,
      canvasHeight: document.querySelector("#game")?.height || 0,
      title: document.querySelector("#start h1")?.textContent?.trim() || "",
      bodyText: document.body.innerText.trim()
    }));
    if (!state.canvas || state.canvasWidth < 320 || state.canvasHeight < 200 || !state.title || !state.bodyText.includes("ENTER THE RUN")) return "RENDER_DEFECT: expected rendered game canvas and start UI were not found";
    return "RENDER_OK";
  } catch (error) {
    return "RENDER_DEFECT: " + (error?.message || String(error));
  }
}'

if ! VALIDATION_RESULT="$(run_timed 'wait for rendered game content' playwright-cli "-s=$SESSION" run-code "$VALIDATION_CODE" 2>&1)"; then
  printf '%s\n' "$VALIDATION_RESULT" >&2
  echo 'Browser validation could not complete; capture can be retried.' >&2
  exit 75
fi
printf '%s\n' "$VALIDATION_RESULT"
if [[ "$VALIDATION_RESULT" != *RENDER_OK* ]]; then
  echo 'Rendered page validation failed.' >&2
  exit 1
fi

if ! run_timed 'set desktop viewport' playwright-cli "-s=$SESSION" resize 1280 800; then
  echo 'Browser viewport setup failed; capture can be retried.' >&2
  exit 75
fi
if ! run_timed 'capture desktop screenshot' playwright-cli "-s=$SESSION" screenshot --filename="$CAPTURE_DIR/final-desktop.png"; then
  echo 'Desktop screenshot capture failed; capture can be retried.' >&2
  exit 75
fi
if ! run_timed 'set mobile viewport' playwright-cli "-s=$SESSION" resize 390 844; then
  echo 'Browser viewport setup failed; capture can be retried.' >&2
  exit 75
fi
if ! run_timed 'capture mobile screenshot' playwright-cli "-s=$SESSION" screenshot --filename="$CAPTURE_DIR/final-mobile.png"; then
  echo 'Mobile screenshot capture failed; capture can be retried.' >&2
  exit 75
fi

for image in "$CAPTURE_DIR/final-desktop.png" "$CAPTURE_DIR/final-mobile.png"; do
  [[ -s "$image" ]] || { echo "Screenshot was not written: $image" >&2; exit 1; }
  size="$(run_timed "validate screenshot $(basename "$image")" stat -c '%s' "$image")"
  [[ "$size" =~ ^[0-9]+$ ]] && (( size > 10000 )) || { echo "Screenshot appears blank or incomplete: $image ($size bytes)" >&2; exit 1; }
done
printf 'Captured rendered desktop and mobile views in %s\n' "$CAPTURE_DIR"
