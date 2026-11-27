#!/usr/bin/env bash
# Install a user-space Python runtime for the HistoVirOmics skill.
#
# This script uses the standalone uv binary. It does not use sudo and does not
# modify the host Python. State is written under --data-dir:
#
#   <data>/tools/uv/uv                 uv binary
#   <data>/tools/python/...            uv-managed CPython
#   <data>/state/python.path           absolute path to python3.10
#
# Usage:
#   install_python.sh --data-dir DIR [--version 3.10] [--json]
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd -P)"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
VERSION="3.10"
UV_VERSION="0.7.0"
JSON=0

while [ $# -gt 0 ]; do
  case "$1" in
    --data-dir) DATA="$2"; shift 2;;
    --version) VERSION="$2"; shift 2;;
    --json) JSON=1; shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done

mkdir -p "$DATA/tools" "$DATA/state" "$DATA/cache/downloads"

have() { command -v "$1" >/dev/null 2>&1; }

download() {
  url="$1"; out="$2"
  if have curl; then
    curl -L --fail --retry 3 --retry-delay 2 --connect-timeout 20 -sS "$url" -o "$out"
  elif have wget; then
    wget -q -O "$out" "$url"
  else
    echo "curl or wget is required to install Python" >&2
    return 3
  fi
}

sha256() {
  if have sha256sum; then
    sha256sum "$1" | awk '{print $1}'
  elif have shasum; then
    shasum -a 256 "$1" | awk '{print $1}'
  elif have openssl; then
    openssl dgst -sha256 "$1" | awk '{print $NF}'
  else
    echo "no SHA-256 tool (sha256sum/shasum/openssl)" >&2
    return 3
  fi
}

os="$(uname -s)"
arch="$(uname -m)"
case "$os/$arch" in
  Linux/x86_64) asset="uv-x86_64-unknown-linux-gnu.tar.gz";;
  Linux/aarch64|Linux/arm64) asset="uv-aarch64-unknown-linux-gnu.tar.gz";;
  Darwin/x86_64) asset="uv-x86_64-apple-darwin.tar.gz";;
  Darwin/arm64) asset="uv-aarch64-apple-darwin.tar.gz";;
  *) echo "unsupported platform for automatic Python install: $os/$arch" >&2; exit 3;;
esac

tmp="$(mktemp -d "${TMPDIR:-/tmp}/hv-python.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

base="https://github.com/astral-sh/uv/releases/download/${UV_VERSION}"
download "$base/$asset" "$tmp/$asset" || exit 3
download "$base/$asset.sha256" "$tmp/$asset.sha256" || exit 3

expected="$(awk '{print $1; exit}' "$tmp/$asset.sha256")"
if [ -z "$expected" ]; then
  echo "empty uv checksum file for $asset" >&2
  exit 5
fi
actual="$(sha256 "$tmp/$asset")"
if [ "$expected" != "$actual" ]; then
  echo "uv checksum mismatch: expected $expected got $actual" >&2
  exit 5
fi

rm -rf "$DATA/tools/uv"
mkdir -p "$DATA/tools/uv"
tar -xzf "$tmp/$asset" -C "$DATA/tools/uv" --strip-components=1
chmod +x "$DATA/tools/uv/uv"
UV="$DATA/tools/uv/uv"
[ -x "$UV" ] || { echo "uv extraction failed" >&2; exit 3; }

export UV_PYTHON_INSTALL_DIR="$DATA/tools/python"
export UV_CACHE_DIR="$DATA/cache/uv"
export UV_NO_MODIFY_PATH=1

"$UV" python install "$VERSION" >&2
PY="$("$UV" python find "$VERSION" 2>/dev/null | tail -n 1)"
if [ -z "$PY" ] || [ ! -x "$PY" ]; then
  echo "uv installed Python but could not resolve its path" >&2
  exit 3
fi
printf '%s\n' "$PY" > "$DATA/state/python.path"

if [ "$JSON" = 1 ]; then
  printf '{"ok":true,"python":"%s","version":"%s","uv":"%s","data_dir":"%s"}\n' \
    "$PY" "$VERSION" "$UV" "$DATA"
else
  echo "$PY"
fi
