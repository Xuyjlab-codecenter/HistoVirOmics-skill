#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd -P)"
LOCK="$HERE/../assets/models.lock.json"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
MODE="--check"
ACCEPT=0
ONLY=""
while [ $# -gt 0 ]; do
  case "$1" in
    --check|--download|--repair) MODE="$1"; shift;;
    --data-dir) DATA="$2"; shift 2;;
    --accept-license) ACCEPT=1; shift;;
    --only) ONLY="$2"; shift 2;;
    --json) shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done
PY="${HISTOVIRIOMICS_PYTHON:-$DATA/venv/bin/python}"
[ -x "$PY" ] || PY="$(command -v python3)"
"$PY" - "$LOCK" "$DATA" "$MODE" "$ACCEPT" "$ONLY" <<'PY'
import json, os, sys
from pathlib import Path
lock, data, mode, accept, only = sys.argv[1:]
accept = accept == "1"
lock = json.load(open(lock))
models = [m for m in lock["models"] if not only or m["name"] == only]
root = Path(data) / "weights"
root.mkdir(parents=True, exist_ok=True)
missing, gated, ok = [], [], []
for m in models:
    d = root / m["name"]
    files = [d / f for f in m.get("files", [])]
    present = all(p.exists() and p.stat().st_size > 0 for p in files)
    if present:
        ok.append(m["name"]); continue
    if m.get("gated"): gated.append(m["name"])
    missing.append(m["name"])
if mode == "--check":
    print(json.dumps({"ok": not missing, "ready": not missing, "weights_dir": str(root),
                      "present": ok, "missing": missing, "gated": gated}, indent=2))
    sys.exit(0 if not missing else 3)
if gated and not os.environ.get("HF_TOKEN"):
    print(json.dumps({"ok": False, "error": "HF_TOKEN required for gated weights",
                      "gated": gated,
                      "urls": {m["name"]: m.get("url") for m in models if m.get("gated")}}, indent=2))
    sys.exit(4)
present_names = set(ok)
need_terms = [m["name"] for m in models if m.get("terms") and m["name"] not in present_names]
if need_terms and not accept:
    print(json.dumps({"ok": False, "error": "license acceptance required",
                      "models": need_terms,
                      "licenses": {m["name"]: m.get("license") for m in models if m["name"] in need_terms}}, indent=2))
    sys.exit(5)
try:
    from huggingface_hub import snapshot_download
except Exception:
    print(json.dumps({"ok": False, "error": "huggingface_hub is not installed in the selected Python"}))
    sys.exit(3)
os.environ.setdefault("HF_HOME", str(Path(data) / "hf"))
for m in models:
    if m["name"] in ok: continue
    d = root / m["name"]; d.mkdir(parents=True, exist_ok=True)
    try:
        snapshot_download(repo_id=m["repo"], local_dir=str(d), token=os.environ.get("HF_TOKEN"),
                          allow_patterns=m.get("files") or None)
    except Exception as e:
        print(json.dumps({"ok": False, "error": str(e), "model": m["name"], "url": m.get("url")}))
        sys.exit(4)
import hashlib
bad = []
for m in models:
    expected = m.get("sha256") or {}
    for fn, exp in expected.items():
        fp = root / m["name"] / fn
        if not fp.exists():
            bad.append({"model": m["name"], "file": fn, "error": "missing after download"})
            continue
        h = hashlib.sha256()
        with open(fp, "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 24), b""):
                h.update(chunk)
        if h.hexdigest() != exp:
            bad.append({"model": m["name"], "file": fn, "expected": exp, "actual": h.hexdigest()})
if bad:
    print(json.dumps({"ok": False, "error": "model checksum mismatch", "code": 5, "checksum_errors": bad}, indent=2))
    sys.exit(5)
print(json.dumps({"ok": True, "weights_dir": str(root), "models": [m["name"] for m in models]}, indent=2))
PY
