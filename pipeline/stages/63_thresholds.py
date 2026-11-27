#!/usr/bin/env python3
"""Four geneXprotein threshold stores (0.1/0.3/0.5/0.7)."""
import argparse
import json
import os
import sys
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, "vendor", "wa", "threshold_scripts"))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    import build_threshold_zarr as b
    root = os.path.join(p["run"], "HistoVirOmics")
    args = SimpleNamespace(source_root=root, out_root=root, sample=[p["slice"]],
                           thresholds=[0.1, 0.3, 0.5, 0.7], force=True, no_manifest=True,
                           sample_list=None, summary_json=None)
    manifest = b.build_sample(p["slice"], args)
    outs = [t["path"] for t in manifest["thresholds"] if not t.get("skipped")]
    for o in outs:
        if not os.path.isdir(o):
            raise SystemExit(f"missing threshold store: {o}")
    print(json.dumps({"ok": True, "stage": "63_thresholds", "stores": outs}))


if __name__ == "__main__":
    main()
