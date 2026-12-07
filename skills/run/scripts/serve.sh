#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd -P)"
SKILL_DIR="$(cd "$HERE/.." && pwd -P)"
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$SKILL_DIR/../.." && pwd -P)}"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
RUN=""
PORT=""
HOST="127.0.0.1"
DETACH=0
STOP=0
STATUS=0

while [ $# -gt 0 ]; do
  case "$1" in
    --run) RUN="$2"; shift 2;;
    --data-dir) DATA="$2"; shift 2;;
    --port) PORT="$2"; shift 2;;
    --host) HOST="$2"; shift 2;;
    --detach) DETACH=1; shift;;
    --stop) STOP=1; shift;;
    --status) STATUS=1; shift;;
    --json) shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done

STATE="$DATA/state"
mkdir -p "$STATE"
WEB="$STATE/web.json"
PY="${HISTOVIRIOMICS_PYTHON:-$DATA/venv/bin/python}"
if [ ! -x "$PY" ] && [ -f "$DATA/state/python.path" ]; then
  PY="$(cat "$DATA/state/python.path" 2>/dev/null || true)"
fi
[ -x "$PY" ] || PY="$(command -v python3.10 2>/dev/null || command -v python3 2>/dev/null || true)"

if [ "$STOP" = 1 ]; then
  if [ -f "$WEB" ]; then
    PID="$("$PY" -c 'import json,sys;print(json.load(open(sys.argv[1])).get("pid",0))' "$WEB" 2>/dev/null || echo 0)"
    if [ "${PID:-0}" -gt 0 ] 2>/dev/null; then
      kill -TERM "$PID" 2>/dev/null || true
      for _ in $(seq 1 20); do kill -0 "$PID" 2>/dev/null || break; sleep 0.5; done
      kill -KILL "$PID" 2>/dev/null || true
    fi
    rm -f "$WEB"
  fi
  echo '{"ok":true,"stopped":true}'
  exit 0
fi

if [ "$STATUS" = 1 ]; then
  if [ -f "$WEB" ]; then cat "$WEB"; else echo '{"ok":false,"running":false}'; fi
  exit 0
fi

[ -n "$RUN" ] || { echo "missing --run" >&2; exit 2; }
[ -d "$RUN/HistoVirOmics" ] || { echo "missing $RUN/HistoVirOmics" >&2; exit 2; }
mkdir -p "$RUN/logs"

[ -x "$PY" ] || PY="$(command -v python3.10 2>/dev/null || command -v python3 2>/dev/null || true)"
command -v "$PY" >/dev/null || { echo "python not found; run bootstrap.sh --install --with-all --data-dir $DATA" >&2; exit 3; }

if [ -z "$PORT" ]; then
  PORT="$("$PY" - <<'PY'
import socket
s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1]); s.close()
PY
)"
fi

LOG="$RUN/logs/serve.log"
if [ -z "${HISTOVIRIOMICS_SURVIVAL_ROOT:-}" ] && [ -d "$DATA/survival" ]; then
  export HISTOVIRIOMICS_SURVIVAL_ROOT="$DATA/survival"
fi
"$PY" "$ROOT/backend/server.py" --frontend "$ROOT/frontend" --root "$RUN/HistoVirOmics" \
  --meta-root "$RUN" --host "$HOST" --port "$PORT" >>"$LOG" 2>&1 &
PID=$!

READY=0
for _ in $(seq 1 60); do
  if "$PY" - "$PORT" <<'PY' >/dev/null 2>&1
import sys, urllib.request
urllib.request.urlopen(f"http://127.0.0.1:{sys.argv[1]}/healthz", timeout=1).read()
PY
  then READY=1; break; fi
  kill -0 "$PID" 2>/dev/null || break
  sleep 0.5
done

if [ "$READY" != 1 ]; then
  echo "server failed to start; see $LOG" >&2
  kill -TERM "$PID" 2>/dev/null || true
  exit 8
fi

if [ -f "$RUN/config.json" ]; then
  SLICE="$("$PY" -c 'import json,sys;print(json.load(open(sys.argv[1]))["slice"])' "$RUN/config.json")"
else
  SLICE="$(basename "$(find -L "$RUN/HistoVirOmics" -mindepth 1 -maxdepth 1 -type d | head -n1)")"
fi
URL="http://$HOST:$PORT/module.html?slice=$SLICE"
"$PY" - "$WEB" "$PID" "$HOST" "$PORT" "$URL" <<'PY'
import json,sys
p,pid,host,port,url=sys.argv[1:]
json.dump({"ok":True,"pid":int(pid),"host":host,"port":int(port),"url":url,
           "health":f"http://{host}:{port}/healthz"},open(p,"w"),indent=2)
PY

if [ "$DETACH" = 1 ]; then
  cat "$WEB"
else
  echo "server pid=$PID url=$URL"
  wait "$PID"
fi
