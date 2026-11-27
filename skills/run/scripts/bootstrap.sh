#!/usr/bin/env bash
# HistoVirOmics bootstrap: check or install the local runtime.
#
#   bootstrap.sh --check   [--json]
#   bootstrap.sh --install [--with-models] [--with-sources] [--with-qupath]
#                           [--with-weights] [--weights-source DIR]
#                           [--accept-license] [--install-python]
#                           [--with-all] [--profile smoke|full] [--json]
#
# Native "from zero" path:
#   bootstrap.sh --install --with-all [--with-weights --accept-license] --json
# This installs a user-space Python 3.10 via uv, a core venv, the Tier A model
# venv, pinned STPath/ROSIE source checkouts, the portable QuPath bundle, and
# (with --with-weights) model weights. It never uses sudo.
#
# Exit codes: 0 ok, 2 usage, 3 missing prerequisite, 5 checksum mismatch,
#             6 insufficient disk, 7 another bootstrap holds the lock.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd -P)"
SKILL_DIR="$(cd "$HERE/.." && pwd -P)"
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$SKILL_DIR/../.." && pwd -P)}"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
MODE="check"; PROFILE="smoke"; JSON=0; WITH_WEIGHTS=0; ACCEPT=0; WEIGHTS_SOURCE=""
WITH_MODELS=0; WITH_SOURCES=0; WITH_QUPATH=0; INSTALL_PYTHON=0; PYTHON_OVERRIDE=""; QUPATH_ARCHIVE=""
MIN_FREE_GB="${HISTOVIRIOMICS_MIN_FREE_GB:-30}"
REQUIREMENTS="$SKILL_DIR/assets/requirements-core.txt"
MODEL_REQUIREMENTS="$SKILL_DIR/assets/requirements-models.txt"
MODEL_LOCK="$SKILL_DIR/assets/models.lock.json"

while [ $# -gt 0 ]; do
  case "$1" in
    --check) MODE="check"; shift;;
    --install) MODE="install"; shift;;
    --profile) PROFILE="$2"; shift 2;;
    --data-dir) DATA="$2"; shift 2;;
    --weights-source) WEIGHTS_SOURCE="$2"; shift 2;;
    --with-weights) WITH_WEIGHTS=1; shift;;
    --accept-license) ACCEPT=1; shift;;
    --with-models) WITH_MODELS=1; shift;;
    --with-sources) WITH_SOURCES=1; shift;;
    --with-qupath) WITH_QUPATH=1; shift;;
    --install-python) INSTALL_PYTHON=1; shift;;
    --with-all) WITH_MODELS=1; WITH_SOURCES=1; WITH_QUPATH=1; INSTALL_PYTHON=1; shift;;
    --python) PYTHON_OVERRIDE="$2"; shift 2;;
    --qupath-archive) QUPATH_ARCHIVE="$2"; shift 2;;
    --min-free-gb) MIN_FREE_GB="$2"; shift 2;;
    --json) JSON=1; shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done

case "$PROFILE" in smoke|full) ;; *) echo "bad profile: $PROFILE" >&2; exit 2;; esac
mkdir -p "$DATA/state" "$DATA/weights" "$DATA/logs" "$DATA/src"

py_ok() {
  [ -n "$1" ] && [ -x "$1" ] || return 1
  "$1" -c 'import sys; raise SystemExit(0 if sys.version_info >= (3,9) else 3)' >/dev/null 2>&1
}

PY3=""
if [ -n "$PYTHON_OVERRIDE" ]; then
  PY3="$(command -v "$PYTHON_OVERRIDE" 2>/dev/null || true)"
fi
if [ -z "$PY3" ] && [ -f "$DATA/state/python.path" ]; then
  candidate="$(cat "$DATA/state/python.path" 2>/dev/null || true)"
  py_ok "$candidate" && PY3="$candidate"
fi
if [ -z "$PY3" ]; then
  for candidate in python3.10 python3.11 python3.9 python3; do
    p="$(command -v "$candidate" 2>/dev/null || true)"
    if py_ok "$p"; then PY3="$p"; break; fi
  done
fi

# A torch 2.3.1 wheel needs Python <=3.12. When installing a model runtime,
# prefer the uv-managed 3.10 even if the host python3 is newer.
if [ "$WITH_MODELS" = 1 ] && [ "$INSTALL_PYTHON" = 1 ]; then
  managed="$(cat "$DATA/state/python.path" 2>/dev/null || true)"
  model_ok_py() {
    [ -x "$1" ] && "$1" -c 'import sys; raise SystemExit(0 if (3,10) <= sys.version_info[:2] <= (3,12) else 3)' >/dev/null 2>&1
  }
  if ! model_ok_py "$managed" && ! model_ok_py "$DATA/venv/bin/python" && ! model_ok_py "$DATA/venvs/models/bin/python"; then
    if ! command -v python3.10 >/dev/null 2>&1 && ! command -v python3.11 >/dev/null 2>&1 \
       && ! command -v python3.12 >/dev/null 2>&1; then
      if ! bash "$HERE/install_python.sh" --data-dir "$DATA" --json >/dev/null; then
        echo '{"ok":false,"error":"Python 3.10 install failed","code":3}' >&2
        exit 3
      fi
      managed="$(cat "$DATA/state/python.path" 2>/dev/null || true)"
      py_ok "$managed" && PY3="$managed"
    fi
  fi
fi

if ! py_ok "$PY3"; then
  if [ "$INSTALL_PYTHON" = 1 ]; then
    if ! bash "$HERE/install_python.sh" --data-dir "$DATA" --json >/dev/null; then
      echo '{"ok":false,"error":"Python 3.10 install failed","code":3}' >&2
      exit 3
    fi
    PY3="$(cat "$DATA/state/python.path" 2>/dev/null || true)"
  fi
fi
if ! py_ok "$PY3"; then
  hint="install Python 3.10+ and put python3 on PATH, or rerun with --install-python (user-space uv/Python; no sudo)"
  echo "{\"ok\":false,\"error\":\"python3 >= 3.9 required\",\"hint\":\"$hint\"}" >&2
  exit 3
fi

if [ "$MODE" = "install" ]; then
  if ! mkdir "$DATA/state/bootstrap.lock" 2>/dev/null; then
    echo '{"ok":false,"error":"bootstrap lock held","code":7}' >&2; exit 7
  fi
  trap 'rmdir "$DATA/state/bootstrap.lock" 2>/dev/null || true' EXIT
fi
[ -n "$REQUIREMENTS" ] && [ -f "$REQUIREMENTS" ] || {
  echo '{"ok":false,"error":"requirements asset missing"}' >&2; exit 3; }
[ -n "$MODEL_REQUIREMENTS" ] && [ -f "$MODEL_REQUIREMENTS" ] || {
  echo '{"ok":false,"error":"model requirements asset missing"}' >&2; exit 3; }

"$PY3" - "$DATA" "$PROFILE" "$MODE" "$JSON" "$WITH_WEIGHTS" "$ACCEPT" \
  "$WEIGHTS_SOURCE" "$MIN_FREE_GB" "$REQUIREMENTS" "$MODEL_REQUIREMENTS" \
  "$MODEL_LOCK" "$ROOT" "$WITH_MODELS" "$WITH_SOURCES" "$WITH_QUPATH" "$QUPATH_ARCHIVE" <<'PY'
import hashlib, json, os, shutil, subprocess, sys, time

(data, profile, mode, as_json, with_weights, accept, weights_source,
 min_free_gb, requirements, model_requirements, model_lock, root,
 with_models, with_sources, with_qupath, qupath_archive) = sys.argv[1:]
as_json = as_json == "1"
min_free_gb = float(min_free_gb)
with_weights = with_weights == "1"
accept = accept == "1"
with_models = with_models == "1"
with_sources = with_sources == "1"
with_qupath = with_qupath == "1"

STATE = os.path.join(data, "state")
VENV = os.path.join(data, "venv")
VENV_MODELS = os.path.join(data, "venvs", "models")
WEIGHTS = os.path.join(data, "weights")
SRC = os.path.join(data, "src")
INSTALLED = os.path.join(STATE, "installed.json")
INTERP = os.path.join(STATE, "interpreters.json")
os.makedirs(STATE, exist_ok=True)
os.makedirs(WEIGHTS, exist_ok=True)
os.makedirs(SRC, exist_ok=True)

CORE_MODULES = ["numpy", "pandas", "anndata", "zarr", "scipy", "sklearn",
                "matplotlib", "cv2", "PIL", "tifffile", "starlette", "uvicorn",
                "scanpy", "plotly", "xlrd", "vitessce", "ome_zarr", "h5py",
                "numcodecs", "umap", "leidenalg", "igraph", "huggingface_hub"]
MODEL_MODULES = ["torch", "timm", "torch_geometric"]

def venv_py(path=VENV):
    p = os.path.join(path, "bin", "python")
    return p if os.path.isfile(p) else None

def module_ok(py, mods):
    if not py:
        return False, ["missing-python"]
    code = "import " + ", ".join(mods)
    r = subprocess.run([py, "-c", code], capture_output=True, text=True)
    if r.returncode == 0:
        return True, []
    missing = []
    for m in mods:
        rr = subprocess.run([py, "-c", f"import {m}"], capture_output=True, text=True)
        if rr.returncode != 0:
            missing.append(m)
    return False, missing

def load_models():
    with open(model_lock) as f:
        return json.load(f)["models"]

def sha256(path, cache):
    key = os.path.abspath(path)
    st = os.stat(path)
    if key in cache and cache[key].get("size") == st.st_size and cache[key].get("mtime") == int(st.st_mtime):
        return cache[key]["sha256"]
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 24), b""):
            h.update(chunk)
    cache[key] = {"sha256": h.hexdigest(), "size": st.st_size, "mtime": int(st.st_mtime)}
    return h.hexdigest()

def model_state(models):
    present, missing = [], []
    for m in models:
        ok = all(os.path.isfile(os.path.join(WEIGHTS, m["name"], fn)) for fn in m["files"])
        ready = os.path.isfile(os.path.join(WEIGHTS, m["name"], "READY"))
        if ok and ready:
            present.append(m["name"])
        else:
            missing.append(m["name"])
    return present, missing

def disk_free_gb():
    st = os.statvfs(data)
    return st.f_bavail * st.f_frsize / 1e9

def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f, indent=2, sort_keys=True)
    os.replace(tmp, path)

def emit(obj, code=0):
    if as_json:
        print(json.dumps(obj, indent=2, sort_keys=True))
    else:
        print(obj.get("message") or json.dumps(obj, indent=2))
    sys.exit(code)

def env_dict():
    out = {}
    if os.path.isfile(INTERP):
        try:
            out = json.load(open(INTERP))
        except Exception:
            out = {}
    for key, var in (("core", "HISTOVIRIOMICS_CORE_PYTHON"),
                     ("stpath", "HISTOVIRIOMICS_STPATH_PYTHON"),
                     ("rosie", "HISTOVIRIOMICS_ROSIE_PYTHON"),
                     ("s2omics", "HISTOVIRIOMICS_S2OMICS_PYTHON"),
                     ("loki", "HISTOVIRIOMICS_LOKI_PYTHON"),
                     ("qupath", "HISTOVIRIOMICS_QUPATH")):
        if os.environ.get(var):
            out[key] = os.environ[var]
    return out

def model_py(envs=None):
    envs = envs or env_dict()
    for p in (venv_py(VENV_MODELS), envs.get("stpath"), envs.get("rosie"),
              envs.get("s2omics"), venv_py(VENV)):
        if p and os.path.isfile(p):
            return p
    return sys.executable

def source_path(name):
    key = "HISTOVIRIOMICS_" + name.split("-")[0].upper() + "_SRC"
    recorded = {}
    try:
        sources_json = os.path.join(STATE, "sources.json")
        if os.path.isfile(sources_json):
            recorded = json.load(open(sources_json))
    except Exception:
        recorded = {}
    candidates = [os.environ.get(key), recorded.get(name), os.path.join(SRC, name)]
    if name == "STPath-main":
        candidates += ["/data3/YXG/STPath-main", os.path.expanduser("~/STPath-main")]
    elif name == "rosie-main":
        candidates += ["/data3/CZ/raw_data/CZ/rosie-main/rosie-main",
                       os.path.expanduser("~/rosie-main")]
    elif name == "Loki-main":
        candidates += ["/data3/YXG/Loki-main", os.path.expanduser("~/Loki-main")]
    elif name == "S2Omics-main":
        candidates += ["/data3/CZ/raw_data/CZ/S2Omics-main",
                       os.path.expanduser("~/S2Omics-main")]
    for c in candidates:
        if c and os.path.isdir(c):
            return c
    return None

def source_ok(name):
    p = source_path(name)
    if not p:
        return False
    if name == "STPath-main":
        return os.path.isdir(os.path.join(p, "stpath")) and os.path.isfile(os.path.join(p, "gene_st.csv"))
    if name == "rosie-main":
        return os.path.isfile(os.path.join(p, "evaluate.py")) or os.path.isfile(os.path.join(p, "evaluate_bucpu.py"))
    return True

def qupath_path():
    envs = env_dict()
    candidates = []
    if os.environ.get("HISTOVIRIOMICS_QUPATH"):
        candidates.append(os.environ["HISTOVIRIOMICS_QUPATH"])
    state_q = os.path.join(STATE, "qupath.path")
    if os.path.isfile(state_q):
        candidates.append(open(state_q).read().strip())
    candidates.append(envs.get("qupath"))
    candidates += [
        os.path.join(data, "tools", "qupath", "QuPath", "bin", "QuPath"),
        shutil.which("QuPath"),
        "/data3/CZ/PathAI/models/QuPath-v0.7.0-Linux/QuPath/bin/QuPath",
        "/opt/QuPath/bin/QuPath",
        os.path.expanduser("~/QuPath/bin/QuPath"),
    ]
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    return None

def readiness(envs=None):
    envs = envs or env_dict()
    models = load_models()
    present, missing_models = model_state(models)
    py = venv_py()
    ok, missing_mods = module_ok(py, CORE_MODULES)
    mpy = model_py(envs)
    mok, missing_model_mods = module_ok(mpy, MODEL_MODULES)
    missing = []
    if not py:
        missing.append("venv")
    else:
        missing.extend("module:" + m for m in missing_mods)
    if not mok:
        missing.extend("model-module:" + m for m in missing_model_mods)
    if not source_ok("STPath-main"):
        missing.append("source:STPath-main")
    if not source_ok("rosie-main"):
        missing.append("source:rosie-main")
    if not qupath_path():
        missing.append("qupath")
    tier_a = {"gigapath", "stpath", "rosie"}
    missing.extend("model:" + m for m in missing_models if m in tier_a)
    return {
        "ready": not missing,
        "missing": missing,
        "python": py,
        "model_python": mpy,
        "model_python_ok": mok,
        "missing_model_modules": missing_model_mods,
        "sources": {n: source_path(n) for n in ("STPath-main", "rosie-main")},
        "qupath": qupath_path(),
        "models_present": present,
        "models_missing": missing_models,
    }

def install_core():
    global changed
    if not os.path.isdir(VENV) or not venv_py():
        if os.path.isdir(VENV) and not venv_py():
            shutil.rmtree(VENV)
        r = subprocess.run([sys.executable, "-m", "venv", VENV])
        if r.returncode != 0:
            emit({"ok": False, "error": "venv creation failed", "code": 3}, 3)
    pip = [venv_py(), "-m", "pip", "install", "--disable-pip-version-check"]
    log = open(os.path.join(data, "logs", "bootstrap.log"), "a")
    subprocess.run(pip + ["--upgrade", "pip"], check=False, stdout=log, stderr=subprocess.STDOUT)
    r = subprocess.run(pip + ["-r", requirements], stdout=log, stderr=subprocess.STDOUT)
    log.close()
    if r.returncode != 0:
        emit({"ok": False, "error": "pip install failed", "code": 3,
              "log": os.path.join(data, "logs", "bootstrap.log")}, 3)
    changed = True

def model_python_for_install():
    envs = env_dict()
    candidates = [venv_py(VENV_MODELS), os.environ.get("HISTOVIRIOMICS_MODEL_PYTHON"),
                  open(os.path.join(STATE, "python.path")).read().strip()
                  if os.path.isfile(os.path.join(STATE, "python.path")) else None,
                  shutil.which("python3.10"), shutil.which("python3.11"),
                  shutil.which("python3.12"), venv_py(VENV)]
    for p in candidates:
        if not p or not os.path.isfile(p):
            continue
        r = subprocess.run([p, "-c", "import sys; raise SystemExit(0 if (3,10) <= sys.version_info[:2] <= (3,12) else 3)"],
                           capture_output=True)
        if r.returncode == 0:
            return p
    return None

def install_models():
    global changed
    mpy = model_python_for_install()
    if not mpy:
        emit({"ok": False, "error": "no Python 3.10/3.11/3.12 for torch 2.3.1",
              "code": 3, "hint": "rerun with --install-python (user-space uv) or use the container"}, 3)
    if not os.path.isdir(VENV_MODELS) or not venv_py(VENV_MODELS):
        if os.path.isdir(VENV_MODELS) and not venv_py(VENV_MODELS):
            shutil.rmtree(VENV_MODELS)
        r = subprocess.run([mpy, "-m", "venv", VENV_MODELS])
        if r.returncode != 0:
            emit({"ok": False, "error": "model venv creation failed", "code": 3}, 3)
    pip = [venv_py(VENV_MODELS), "-m", "pip", "install", "--disable-pip-version-check"]
    log = open(os.path.join(data, "logs", "bootstrap.log"), "a")
    subprocess.run(pip + ["--upgrade", "pip"], check=False, stdout=log, stderr=subprocess.STDOUT)
    # On a CPU-only host the default PyPI torch wheel pulls ~2 GB of CUDA
    # libraries. Install the small CPU wheel first; the model requirements
    # below then see torch/torchvision already satisfied.
    torch_index = os.environ.get("HISTOVIRIOMICS_TORCH_INDEX_URL")
    if not torch_index and not shutil.which("nvidia-smi"):
        torch_index = "https://download.pytorch.org/whl/cpu"
    if torch_index:
        r = subprocess.run(pip + ["--index-url", torch_index,
                                  "torch==2.3.1", "torchvision==0.18.1"],
                           stdout=log, stderr=subprocess.STDOUT)
        if r.returncode != 0:
            log.close()
            emit({"ok": False, "error": "torch install failed", "code": 3,
                  "log": os.path.join(data, "logs", "bootstrap.log"),
                  "index_url": torch_index}, 3)
    r = subprocess.run(pip + ["-r", requirements, "-r", model_requirements],
                       stdout=log, stderr=subprocess.STDOUT)
    log.close()
    if r.returncode != 0:
        emit({"ok": False, "error": "model pip install failed", "code": 3,
              "log": os.path.join(data, "logs", "bootstrap.log")}, 3)
    changed = True

def run_installer(script, args):
    r = subprocess.run(["bash", script] + args, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stdout)
        sys.stderr.write(r.stderr)
        emit({"ok": False, "error": os.path.basename(script) + " failed",
              "code": r.returncode if r.returncode else 3,
              "detail": (r.stderr or r.stdout)[-1200:]}, 3)
    return r.stdout

models = load_models()
changed = False
downloaded = 0
free_gb = disk_free_gb()
state_cache = {}
if os.path.isfile(INSTALLED):
    try:
        state_cache = json.load(open(INSTALLED))
    except Exception:
        state_cache = {}
cache = state_cache.get("hash_cache", {})
required_gb = max({"smoke": 40.0, "full": 90.0}[profile], min_free_gb)

if mode == "check":
    state = readiness()
    state.update({"ok": True, "mode": "check", "profile": profile, "data_dir": data,
                  "venv": VENV, "disk_free_gb": round(free_gb, 1),
                  "min_free_gb": min_free_gb, "required_gb": required_gb})
    emit(state, 0)

if free_gb < required_gb:
    emit({"ok": False, "error": "insufficient disk", "code": 6,
          "required_gb": required_gb, "available_gb": round(free_gb, 1),
          "message": f"need {required_gb} GB free, have {free_gb:.1f} GB"}, 6)

# 1) Core Python environment
ok, missing_mods = module_ok(venv_py(), CORE_MODULES)
if not ok:
    install_core()
    ok, missing_mods = module_ok(venv_py(), CORE_MODULES)
    if not ok:
        emit({"ok": False, "error": "core packages still missing",
              "missing": missing_mods, "code": 3}, 3)

# 2) Pinned model source checkouts
if with_sources:
    run_installer(os.path.join(root, "skills", "run", "scripts", "fetch_sources.sh"),
                  ["--data-dir", data, "--python", sys.executable, "--json"])
    changed = True

# 3) Model Python environment (torch/timm/torch_geometric)
if with_models:
    mok, mmissing = module_ok(model_py(), MODEL_MODULES)
    if not mok:
        install_models()
        mok, mmissing = module_ok(model_py(), MODEL_MODULES)
        if not mok:
            emit({"ok": False, "error": "model packages still missing",
                  "missing": mmissing, "code": 3}, 3)

# 4) Portable QuPath
if with_qupath:
    qargs = ["--data-dir", data, "--python", sys.executable, "--json"]
    if qupath_archive:
        qargs += ["--archive", qupath_archive]
    run_installer(os.path.join(root, "skills", "run", "scripts", "fetch_qupath.sh"), qargs)
    changed = True

# 5) Model weights
model_report = {}
checksum_errors = []
if weights_source:
    src = os.path.abspath(weights_source)
    for m in models:
        dst_dir = os.path.join(WEIGHTS, m["name"])
        os.makedirs(dst_dir, exist_ok=True)
        for fn in m["files"]:
            s = os.path.join(src, m["name"], fn)
            d = os.path.join(dst_dir, fn)
            if not os.path.isfile(s):
                model_report[m["name"]] = {"ready": False, "missing": fn}
                continue
            if not os.path.isfile(d) or os.path.getsize(d) != os.path.getsize(s):
                if os.path.lexists(d):
                    os.remove(d)
                try:
                    os.symlink(s, d)
                except OSError:
                    shutil.copy2(s, d)
                changed = True
        src_dir = os.path.join(src, m["name"])
        if os.path.isdir(src_dir):
            for fn in os.listdir(src_dir):
                sp = os.path.join(src_dir, fn)
                dp = os.path.join(dst_dir, fn)
                if os.path.isfile(sp) and not os.path.lexists(dp):
                    try:
                        os.symlink(sp, dp)
                    except OSError:
                        shutil.copy2(sp, dp)
        files = [os.path.join(dst_dir, fn) for fn in m["files"] if os.path.isfile(os.path.join(dst_dir, fn))]
        if len(files) == len(m["files"]):
            hashes = {os.path.basename(f): sha256(f, cache) for f in files}
            expected = m.get("sha256") or {}
            bad = [{"file": fn, "expected": expected[fn], "actual": h}
                   for fn, h in hashes.items() if expected.get(fn) and expected[fn] != h]
            if bad:
                ready_path = os.path.join(dst_dir, "READY")
                if os.path.exists(ready_path):
                    os.remove(ready_path)
                model_report[m["name"]] = {"ready": False, "checksum_errors": bad}
                checksum_errors.extend([dict(err, model=m["name"],
                                             path=os.path.join(dst_dir, err["file"])) for err in bad])
            else:
                with open(os.path.join(dst_dir, "READY"), "w") as f:
                    json.dump({"name": m["name"], "sha256": hashes,
                               "bytes": sum(os.path.getsize(f) for f in files)}, f, indent=2)
                model_report[m["name"]] = {"ready": True, "sha256": hashes,
                                           "bytes": sum(os.path.getsize(f) for f in files)}
        else:
            model_report[m["name"]] = {"ready": False,
                                       "missing": [os.path.basename(f) for f in m["files"] if f not in files]}
elif with_weights:
    wsh = os.path.join(root, "skills", "run", "scripts", "weights.sh")
    args = ["bash", wsh, "--download", "--data-dir", data, "--json"]
    if accept:
        args.append("--accept-license")
    r = subprocess.run(args)
    if r.returncode != 0:
        emit({"ok": False, "error": "weights.sh failed", "code": r.returncode}, r.returncode)
    present, missing_models = model_state(models)
    for m in models:
        model_report[m["name"]] = {"ready": m["name"] in present}
    changed = changed or bool(present)
else:
    present, missing_models = model_state(models)
    for m in models:
        model_report[m["name"]] = {"ready": m["name"] in present}

if checksum_errors:
    write_json(INSTALLED, {"schema": "histoviriomics-installed/1",
                           "checksum_errors": checksum_errors,
                           "models": model_report,
                           "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())})
    emit({"ok": False, "error": "model checksum mismatch", "code": 5,
          "checksum_errors": checksum_errors,
          "message": "delete the affected file or point --weights-source at a valid cache"}, 5)

# 6) Record interpreters and sources
envs = env_dict()
if venv_py():
    envs["core"] = venv_py()
if venv_py(VENV_MODELS):
    mpy = venv_py(VENV_MODELS)
    if not os.environ.get("HISTOVIRIOMICS_STPATH_PYTHON"):
        envs["stpath"] = mpy
    if not os.environ.get("HISTOVIRIOMICS_ROSIE_PYTHON"):
        envs["rosie"] = mpy
    if not os.environ.get("HISTOVIRIOMICS_S2OMICS_PYTHON"):
        envs["s2omics"] = mpy
qpath = qupath_path()
if qpath:
    envs["qupath"] = qpath
write_json(INTERP, envs)

sources = {}
for name in ("STPath-main", "rosie-main", "Loki-main", "S2Omics-main"):
    p = source_path(name)
    if p:
        sources[name] = p
    dst = os.path.join(SRC, name)
    if p and os.path.abspath(p) != os.path.abspath(dst):
        if os.path.islink(dst) and os.path.realpath(dst) != os.path.realpath(p):
            try:
                os.remove(dst)
            except OSError:
                pass
        if not os.path.exists(dst) and not os.path.islink(dst):
            try:
                os.symlink(os.path.abspath(p), dst)
            except OSError:
                pass
write_json(os.path.join(STATE, "sources.json"), sources)

present, missing_models = model_state(models)
state = readiness(envs)
installed = {
    "schema": "histoviriomics-installed/1",
    "profile": profile,
    "data_dir": data,
    "venv": VENV,
    "model_venv": VENV_MODELS,
    "python": venv_py(),
    "model_python": model_py(envs),
    "models": model_report,
    "models_present": present,
    "models_missing": missing_models,
    "sources": sources,
    "qupath": state.get("qupath"),
    "hash_cache": cache,
    "changed": changed,
    "downloaded_bytes": downloaded,
    "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
}
write_json(INSTALLED, installed)
state.update({"ok": True, "mode": "install", "profile": profile,
              "data_dir": data, "venv": VENV, "model_venv": VENV_MODELS,
              "changed": changed, "downloaded_bytes": downloaded,
              "disk_free_gb": round(free_gb, 1), "required_gb": required_gb,
              "installed": INSTALLED})
emit(state, 0)
PY
