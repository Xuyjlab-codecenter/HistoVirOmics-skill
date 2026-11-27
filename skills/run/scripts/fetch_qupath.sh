#!/usr/bin/env bash
# Install the portable QuPath bundle (includes its own JRE).
#
# Usage:
#   fetch_qupath.sh --data-dir DIR [--archive FILE] [--python PYTHON] [--json]
#
# The archive is the official QuPath Linux release, pinned in
# skills/run/assets/qupath.lock.json and verified by SHA-256.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd -P)"
LOCK="$HERE/../assets/qupath.lock.json"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
PY="${HISTOVIRIOMICS_PYTHON:-python3}"
ARCHIVE=""
JSON=0

while [ $# -gt 0 ]; do
  case "$1" in
    --data-dir) DATA="$2"; shift 2;;
    --archive) ARCHIVE="$2"; shift 2;;
    --python) PY="$2"; shift 2;;
    --json) JSON=1; shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done

[ -f "$LOCK" ] || { echo "missing $LOCK" >&2; exit 3; }
command -v "$PY" >/dev/null || { echo "python not found: $PY" >&2; exit 3; }
PY="$(command -v "$PY")"
os="$(uname -s)"; arch="$(uname -m)"
[ "$os" = "Linux" ] && [ "$arch" = "x86_64" ] || {
  echo "the automatic QuPath bundle is currently Linux x86_64 only; set HISTOVIRIOMICS_QUPATH" >&2
  exit 3
}

have() { command -v "$1" >/dev/null 2>&1; }
sha256() {
  if have sha256sum; then sha256sum "$1" | awk '{print $1}';
  elif have shasum; then shasum -a 256 "$1" | awk '{print $1}';
  elif have openssl; then openssl dgst -sha256 "$1" | awk '{print $NF}';
  else echo "no SHA-256 tool" >&2; return 3; fi
}
download() {
  if have curl; then curl -L --fail --retry 3 --retry-delay 2 --connect-timeout 20 -sS "$1" -o "$2";
  elif have wget; then wget -q -O "$2" "$1";
  else echo "curl or wget is required" >&2; return 3; fi
}

read -r url expected_bytes < <("$PY" - "$LOCK" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
print(d["url"], d["bytes"])
PY
)
expected_sha="$("$PY" - "$LOCK" <<'PY'
import json, sys
print(json.load(open(sys.argv[1]))["sha256"])
PY
)"
[ -n "$url" ] && [ -n "$expected_sha" ] || { echo "bad $LOCK" >&2; exit 3; }

mkdir -p "$DATA/tools/qupath" "$DATA/cache/downloads" "$DATA/state"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/hv-qupath.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

if [ -n "$ARCHIVE" ]; then
  [ -f "$ARCHIVE" ] || { echo "archive not found: $ARCHIVE" >&2; exit 2; }
  cp "$ARCHIVE" "$tmp/QuPath.tar.xz"
else
  dl="$DATA/cache/downloads/QuPath-0.7.0-Linux.tar.xz"
  if [ ! -f "$dl" ] || [ "$(sha256 "$dl")" != "$expected_sha" ]; then
    download "$url" "$dl" || exit 3
  fi
  cp "$dl" "$tmp/QuPath.tar.xz"
fi
actual="$(sha256 "$tmp/QuPath.tar.xz")"
if [ "$actual" != "$expected_sha" ]; then
  echo "QuPath checksum mismatch: expected $expected_sha got $actual" >&2
  exit 5
fi
size="$(stat -c '%s' "$tmp/QuPath.tar.xz" 2>/dev/null || stat -f '%z' "$tmp/QuPath.tar.xz")"
if [ -n "$expected_bytes" ] && [ "$size" != "$expected_bytes" ]; then
  echo "QuPath size mismatch: expected $expected_bytes got $size" >&2
  exit 5
fi

tar -xJf "$tmp/QuPath.tar.xz" -C "$tmp"
[ -x "$tmp/QuPath/bin/QuPath" ] || { echo "unexpected QuPath archive layout" >&2; exit 3; }
rm -rf "$DATA/tools/qupath/QuPath"
mv "$tmp/QuPath" "$DATA/tools/qupath/QuPath"
QP="$DATA/tools/qupath/QuPath/bin/QuPath"
[ -x "$QP" ] || { echo "QuPath install failed" >&2; exit 3; }
printf '%s\n' "$QP" > "$DATA/state/qupath.path"

if [ "$JSON" = 1 ]; then
  printf '{"ok":true,"qupath":"%s","version":"0.7.0","data_dir":"%s"}\n' "$QP" "$DATA"
else
  echo "$QP"
fi