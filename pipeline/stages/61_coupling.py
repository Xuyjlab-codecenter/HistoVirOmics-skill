#!/usr/bin/env python3
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__)), "vendor"))
import gene_protein

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    map_file = cfg.get("feature_map") or os.path.join(HERE, "skills/run/assets/gene_protein.xls")
    pairs = gene_protein.load_feature_pairs(map_file)
    gene_protein.process_sample(p["slice_root"], p["slice"], pairs)
    z = os.path.join(p["coupling"], "gene_protein_correlations.zarr")
    if not os.path.isdir(z):
        raise SystemExit("coupling zarr not produced")
    print(json.dumps({"ok": True, "stage": "61_coupling", "pairs": len(pairs)}))

if __name__ == "__main__":
    main()
