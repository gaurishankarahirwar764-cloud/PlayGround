#!/usr/bin/env bash
# Install, build, publish deployment metadata, then serve the static build in foreground.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be a valid TCP port, got: $PORT" >&2; exit 1; }
export PORT

run_timed() {
  local label="$1"
  shift
  printf '[timing] %s\n' "$label" >&2
  /usr/bin/time -p "$@"
}

run_timed 'project directory resolution' bash -c 'test -d "$1"' _ "$PROJECT_DIR"
if [[ -f package-lock.json ]]; then
  run_timed 'npm ci' npm ci --no-audit --no-fund
else
  run_timed 'npm install' npm install --no-audit --no-fund
fi
run_timed 'npm run build' npm run build

DIST_DIR="$PROJECT_DIR/dist"
[[ -f "$DIST_DIR/index.html" ]] || { echo "Build did not produce $DIST_DIR/index.html" >&2; exit 1; }
DEPLOYMENT_OUTPUT="/home/runner/work/_temp/omgithub-web/deployment-output.json"
run_timed 'write deployment-output.json' node -e 'const fs=require("node:fs");const path=require("node:path");const out=process.argv[1];const project=process.argv[2];const directory=path.resolve(project,"dist");if(!directory.startsWith(path.resolve(project)+path.sep))throw new Error("built directory must remain inside the project");fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({project,directory},null,2));' "$DEPLOYMENT_OUTPUT" "$PROJECT_DIR"

printf '[timing] vite preview foreground server on port %s\n' "$PORT" >&2
exec /usr/bin/time -p npm exec -- vite preview --host 0.0.0.0 --port "$PORT" --strictPort
