#!/usr/bin/env python3
"""Wasserstein-neighbourhood geneXprotein stores (base + four thresholds)."""
import argparse
import json
import os
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(HERE, "vendor", "wa", "threshold_scripts")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    root = os.path.join(p["run"], "HistoVirOmics")
    work = os.path.join(root, ".wa_work")
    os.makedirs(work, exist_ok=True)
    os.environ["HISTOVIRIOMICS_SLICES"] = root
    os.environ["HISTOVIRIOMICS_WA_WORKSPACE"] = work
    os.environ["HISTOVIRIOMICS_FEATURE_MAP"] = os.path.join(
        os.path.dirname(HERE), "skills", "run", "assets", "gene_protein.xls")
    sys.path.insert(0, SCRIPTS)
    import build_v2_base as bb
    bb.WORKSPACE = work
    bb.SLICES = root
    base_stats = bb.build(p["slice"])
    r = subprocess.run([sys.executable, os.path.join(SCRIPTS, "make_threshold_stores.py"), p["slice"]],
                       env=os.environ.copy(), capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"make_threshold_stores failed: {r.stderr[-2000:]}")
    src = os.path.join(work, "pilot", p["slice"], "geneXprotein_wa")
    dst = p["coupling_wa"]
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst)
    shutil.rmtree(work, ignore_errors=True)
    stores = [f for f in os.listdir(dst) if f.endswith(".zarr")]
    if len(stores) < 4:
        raise SystemExit(f"expected 4 WA stores, got {stores}")
    print(json.dumps({"ok": True, "stage": "64_coupling_wa", "stores": sorted(stores),
                      "base_stats": base_stats}))


if __name__ == "__main__":
    main()
