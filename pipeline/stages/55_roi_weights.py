#!/usr/bin/env python3
"""Per-spot tumor/immunity/mesenchyme weights for the ROI panel."""
import argparse
import json
import os
import sys

import anndata as ad
import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

MARKERS = {
    "tumor": ["EPCAM", "KRT8", "KRT18", "KRT19", "KRT7", "MUC1", "CEACAM5", "CDH1",
              "ERBB2", "MKI67", "TOP2A", "PCNA"],
    "immunity": ["PTPRC", "CD3D", "CD3E", "CD3G", "CD4", "CD8A", "CD8B", "MS4A1",
                 "CD79A", "CD68", "CD14", "FCGR3A", "NKG7", "GZMB", "PRF1", "LYZ",
                 "ITGAM", "AIF1", "CD19", "CD37", "CYBB"],
    "mesenchye": ["VIM", "COL1A1", "COL1A2", "COL3A1", "COL5A1", "FN1", "ACTA2",
                  "TAGLN", "PDGFRB", "DES", "S100A4", "SPARC", "LUM", "DCN", "COL4A1"],
}


def score(X, names, markers):
    idx = [i for i, g in enumerate(names) if str(g).upper() in markers]
    if not idx:
        return np.zeros(X.shape[0], dtype=np.float32)
    v = X[:, idx].astype(np.float32)
    v = (v - v.mean(axis=0, keepdims=True)) / (v.std(axis=0, keepdims=True) + 1e-6)
    return v.mean(axis=1)


def norm(v):
    lo, hi = float(np.min(v)), float(np.max(v))
    if hi - lo < 1e-8:
        return np.zeros_like(v)
    return (v - lo) / (hi - lo)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    gz = os.path.join(p["gene"], "output_adata.zarr")
    if not os.path.isdir(gz):
        raise SystemExit("missing gene zarr")
    adata = ad.read_zarr(gz)
    X = adata.X.toarray() if hasattr(adata.X, "toarray") else np.asarray(adata.X)
    X = np.asarray(X, dtype=np.float32)
    names = [str(g) for g in adata.var_names]
    upper = {g.upper(): i for i, g in enumerate(names)}
    xy = np.asarray(adata.obsm["spatial"], dtype=np.float64)

    od = os.path.join(p["slice_root"], "histo")
    os.makedirs(od, exist_ok=True)
    coords = pd.DataFrame({"spot": adata.obs_names.astype(str), "X": xy[:, 0], "Y": xy[:, 1]})
    coords.to_csv(os.path.join(od, "multi_region_spot_coords.csv"), index=False)
    w = pd.DataFrame({"spot": adata.obs_names.astype(str)})
    for col, genes in MARKERS.items():
        idx = [upper[g] for g in genes if g in upper]
        w[col] = norm(score(X, names, set(genes))) if idx else 0.0
    w.to_csv(os.path.join(od, "multi_region_spot_weight.csv"), index=False)
    print(json.dumps({"ok": True, "stage": "55_roi_weights", "spots": int(len(xy)),
                      "available": {c: int(sum(g in upper for g in gs)) for c, gs in MARKERS.items()}}))


if __name__ == "__main__":
    main()
