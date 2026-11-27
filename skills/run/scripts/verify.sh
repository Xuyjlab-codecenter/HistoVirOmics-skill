#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd -P)"
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$HERE/../../.." && pwd -P)}"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
RUN=""
while [ $# -gt 0 ]; do
  case "$1" in --run) RUN="$2"; shift 2;; --data-dir) DATA="$2"; shift 2;; --json) shift;; *) echo "unknown arg: $1" >&2; exit 2;; esac
done
[ -n "$RUN" ] || { echo "missing --run" >&2; exit 2; }
PY="${HISTOVIRIOMICS_PYTHON:-$DATA/venv/bin/python}"; [ -x "$PY" ] || PY="$(command -v python3)"
if [ ! -x "$PY" ] && [ -f "$DATA/state/interpreters.json" ]; then PY="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1])).get("core",""))' "$DATA/state/interpreters.json" 2>/dev/null)"; fi
[ -n "$PY" ] && [ -x "$PY" ] || PY="$(command -v python3)"
"$PY" "$ROOT/pipeline/stages/90_manifest.py" --config "$RUN/config.json"
