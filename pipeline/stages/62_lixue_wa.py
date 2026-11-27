#!/usr/bin/env python3
"""lixue_wa: mechanical score under the morphology-Wasserstein neighbourhood."""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WA = os.path.join(HERE, "vendor", "wa", "lixue_wa_scripts")
sys.path.insert(0, WA)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    if not os.path.isdir(os.path.join(p["lixue"], "lixue.zarr")):
        raise SystemExit("missing lixue/lixue.zarr")
    os.environ["HISTOVIRIOMICS_SLICES"] = os.path.join(p["run"], "HistoVirOmics")
    import build_lixue_wa as b
    b.SLICES = os.environ["HISTOVIRIOMICS_SLICES"]
    res = b.build(p["slice"], os.path.join(p["run"], "HistoVirOmics"))
    z = os.path.join(p["lixue_wa"], "lixue.zarr")
    if not os.path.isdir(z):
        raise SystemExit("lixue_wa zarr not produced")
    print(json.dumps({"ok": True, "stage": "62_lixue_wa", "result": res}))


if __name__ == "__main__":
    main()
