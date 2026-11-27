#!/usr/bin/env python3
"""Loki PredEx H&E -> predicted expression (Tier B).

Requires an on-disk Loki runner and atlas; set HISTOVIRIOMICS_LOKI_RUNNER,
HISTOVIRIOMICS_LOKI_ATLAS and HISTOVIRIOMICS_LOKI_PYTHON.
"""
import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths


def find_runner(cfg, data):
    for c in [cfg.get("loki_runner"), os.environ.get("HISTOVIRIOMICS_LOKI_RUNNER"),
              os.path.join(data, "src", "Loki-main", "models", "loki_runner.py"),
              os.path.join(data, "src", "Loki-main", "loki_runner.py"),
              "/data3/CZ/PathAI/models/loki_runner.py"]:
        if c and os.path.isfile(c):
            return c
    return None


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    data = os.path.dirname(os.path.dirname(p["weights"]))
    runner = find_runner(cfg, data)
    if not runner:
        raise SystemExit("Loki runner not found; set HISTOVIRIOMICS_LOKI_RUNNER")
    atlas = (cfg.get("loki_atlas") or os.environ.get("HISTOVIRIOMICS_LOKI_ATLAS")
             or "/data3/YXG/Loki-main/data/loki_predex")
    if not os.path.isdir(atlas):
        raise SystemExit(f"Loki atlas not found: {atlas}")
    py = (cfg.get("loki_python") or os.environ.get("HISTOVIRIOMICS_LOKI_PYTHON")
          or sys.executable)
    crop = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(crop):
        crop = p["input"]
    out = os.path.join(p["slice_root"], "loki")
    os.makedirs(out, exist_ok=True)
    env = os.environ.copy()
    env.setdefault("LOKI_ATLAS", atlas)
    cmd = [py, runner, "--input", crop, "--out-dir", out, "--base", p["slice"],
           "--top_n", "10"]
    r = subprocess.run(cmd, cwd=os.path.dirname(os.path.abspath(runner)), env=env,
                       capture_output=True, text=True)
    if r.returncode != 0 or "LOKI DONE" not in r.stdout:
        raise SystemExit(f"Loki failed: {r.stderr[-2000:]}")
    files = os.listdir(out)
    h5 = [f for f in files if f.endswith(".h5ad")]
    if not h5 or "results.json" not in files:
        raise SystemExit(f"Loki outputs missing: {files}")
    print(json.dumps({"ok": True, "stage": "30_loki", "h5ad": h5[0],
                      "results": os.path.join(out, "results.json")}))


if __name__ == "__main__":
    main()
