#!/usr/bin/env bash
# Fetch the Tier A model source checkouts at pinned commits.
#
# Usage:
#   fetch_sources.sh --data-dir DIR [--tier-a] [--python PYTHON] [--json]
#
# Requires git. Sources are placed under <data>/src/<name>; a user-provided
# HISTOVIRIOMICS_<NAME>_SRC directory is reused instead of cloning.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd -P)"
LOCK="$HERE/../assets/sources.lock.json"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
PY="${HISTOVIRIOMICS_PYTHON:-python3}"
TIER="A"
JSON=0

while [ $# -gt 0 ]; do
  case "$1" in
    --data-dir) DATA="$2"; shift 2;;
    --python) PY="$2"; shift 2;;
    --tier-a|--tier) TIER="A"; shift;;
    --tier-b) TIER="B"; shift;;
    --json) JSON=1; shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done

command -v git >/dev/null || { echo "git is required to fetch model sources" >&2; exit 3; }
command -v "$PY" >/dev/null || { echo "python not found: $PY" >&2; exit 3; }
PY="$(command -v "$PY")"
[ -f "$LOCK" ] || { echo "missing $LOCK" >&2; exit 3; }

mkdir -p "$DATA/src"
export GIT_TERMINAL_PROMPT=0
export GIT_LFS_SKIP_SMUDGE=1

ROSIE_EVAL="$HERE/../../../pipeline/vendor/rosie_evaluate_bucpu.py"
"$PY" - "$LOCK" "$DATA" "$TIER" "$HERE/../assets/stpath_gene_st.csv" "$ROSIE_EVAL" <<'PY'
import hashlib, json, os, shutil, subprocess, sys, tempfile, time

lock_path, data, tier, gene_asset, rosie_eval_asset = sys.argv[1:]
lock = json.load(open(lock_path))
entries = [s for s in lock["sources"] if s.get("tier", "A") <= tier]
src_root = os.path.join(data, "src")

def run(cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, text=True, capture_output=True)

def download(url, out):
    if shutil.which("curl"):
        cmd = ["curl", "-L", "--fail", "--retry", "3", "--retry-delay", "2",
               "--connect-timeout", "20", "-sS", url, "-o", out]
    elif shutil.which("wget"):
        cmd = ["wget", "-q", "-O", out, url]
    else:
        raise RuntimeError("curl or wget is required")
    r = run(cmd)
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout)[-500:])

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 24), b""):
            h.update(chunk)
    return h.hexdigest()

def install_archive(entry, dst):
    with tempfile.TemporaryDirectory(prefix="hv-src.") as tmp:
        archive = os.path.join(tmp, "src.tar.gz")
        download(entry["archive"], archive)
        expected = entry.get("archive_sha256")
        if expected and sha256_file(archive) != expected:
            raise RuntimeError("archive checksum mismatch for %s" % entry["name"])
        extract = os.path.join(tmp, "extract")
        os.makedirs(extract)
        r = run(["tar", "-xzf", archive, "-C", extract])
        if r.returncode != 0:
            raise RuntimeError("cannot extract %s: %s" % (entry["name"], r.stderr[-500:]))
        roots = [os.path.join(extract, x) for x in os.listdir(extract)]
        roots = [x for x in roots if os.path.isdir(x)]
        if len(roots) != 1:
            raise RuntimeError("unexpected archive layout for %s" % entry["name"])
        shutil.move(roots[0], dst)

def env_key(name):
    return "HISTOVIRIOMICS_" + name.split("-")[0].upper() + "_SRC"

sources = {}
for entry in entries:
    name = entry["name"]
    dst = os.path.join(src_root, name)
    override = os.environ.get(env_key(name))
    if override:
        if not os.path.isdir(override):
            raise SystemExit("source override does not exist: %s" % override)
        sources[name] = override
        print("using %s from %s" % (name, override), file=sys.stderr)
        continue
    if os.path.isdir(os.path.join(dst, ".git")):
        have = run(["git", "-C", dst, "rev-parse", "HEAD"]).stdout.strip()
        if have != entry["commit"]:
            r = run(["git", "-C", dst, "fetch", "--depth", "1", "origin", entry["commit"]])
            if r.returncode != 0:
                raise SystemExit("cannot fetch %s %s: %s" % (name, entry["commit"], r.stderr[-500:]))
            r = run(["git", "-C", dst, "checkout", "--detach", entry["commit"]])
            if r.returncode != 0:
                raise SystemExit("cannot checkout %s %s: %s" % (name, entry["commit"], r.stderr[-500:]))
    elif os.path.isdir(dst):
        # Archive fallback leaves a non-git tree. Reuse it; readiness checks
        # the key files, so an incomplete tree is reported later.
        sources[name] = dst
        print("using existing non-git source %s" % dst, file=sys.stderr)
        continue
    else:
        r = None
        for attempt in (1, 2):
            r = run(["git", "clone", "--depth", "1", entry["repo"], dst])
            if r.returncode == 0:
                break
            time.sleep(2)
        if r is None or r.returncode != 0:
            if entry.get("archive"):
                print("git clone failed for %s; using pinned archive" % name, file=sys.stderr)
                if os.path.isdir(dst):
                    shutil.rmtree(dst)
                try:
                    install_archive(entry, dst)
                except Exception as exc:
                    raise SystemExit("cannot fetch %s: %s" % (name, exc))
            else:
                raise SystemExit("cannot clone %s: %s\nHint: set %s to a local checkout"
                                 % (entry["repo"], (r.stderr if r else "")[-800:], env_key(name)))
        else:
            have = run(["git", "-C", dst, "rev-parse", "HEAD"]).stdout.strip()
            if have != entry["commit"]:
                r = run(["git", "-C", dst, "fetch", "--depth", "1", "origin", entry["commit"]])
                if r.returncode != 0:
                    raise SystemExit("cannot fetch pinned commit for %s: %s" % (name, r.stderr[-500:]))
                r = run(["git", "-C", dst, "checkout", "--detach", entry["commit"]])
                if r.returncode != 0:
                    raise SystemExit("cannot checkout pinned commit for %s: %s" % (name, r.stderr[-500:]))
    sources[name] = dst
    print("ready %s @ %s" % (name, entry["commit"]), file=sys.stderr)

# STPath does not ship gene_st.csv in git, but the inference stage needs its
# 15k-gene vocabulary. The skill ships the exact CSV as an asset.
stpath = sources.get("STPath-main")
if stpath:
    gene_csv = os.path.join(stpath, "gene_st.csv")
    if not os.path.isfile(gene_csv) and os.path.isfile(gene_asset):
        import shutil
        shutil.copy2(gene_asset, gene_csv)
        print("seeded %s from skill asset" % gene_csv, file=sys.stderr)

# ROSIE upstream allocates the full 50-channel volume in RAM. Shipping the
# memory-mapped variant avoids OOM on large slides; do not modify a user-owned
# checkout, only the managed $DATA/src copy.
rosie = sources.get("rosie-main")
if rosie and os.path.abspath(rosie) == os.path.abspath(os.path.join(src_root, "rosie-main")):
    eval_mm = os.path.join(rosie, "evaluate_bucpu.py")
    if not os.path.isfile(eval_mm) and os.path.isfile(rosie_eval_asset):
        import shutil
        shutil.copy2(rosie_eval_asset, eval_mm)
        print("seeded %s from skill asset" % eval_mm, file=sys.stderr)

print(json.dumps({"ok": True, "sources": sources, "tier": tier}))
PY