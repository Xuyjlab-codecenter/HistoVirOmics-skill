#!/usr/bin/env bash
# Container entrypoint: show readiness, then exec the requested command.
set -euo pipefail

DATA="${HISTOVIRIOMICS_DATA:-/data}"
SCRIPTS="/opt/histoviriomics/skills/run/scripts"

if [ "${1:-}" = "bash" ] || [ "${1:-}" = "sh" ] || [ $# -eq 0 ]; then
  "$SCRIPTS/bootstrap.sh" --check --data-dir "$DATA" --json || true
fi

exec "$@"
