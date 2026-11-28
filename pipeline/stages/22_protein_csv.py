#!/usr/bin/env python3
"""Sample the MIF OME-Zarr at every STPath spot -> MIF_expression_dynamic_radius.csv."""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
import zarr
import anndata as ad

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    gene = os.path.join(p["gene"], "output_adata.zarr")
    mif = os.path.join(p["mif"], p["slice"] + "_ROSIE.ome.zarr")
    if not (os.path.isdir(gene) and os.path.isdir(mif)):
        raise SystemExit("missing gene zarr or MIF zarr")
    try:
        adata = ad.read_zarr(gene)
        xy = np.asarray(adata.obsm["spatial"], dtype=float)
        spot_names = [str(x) for x in adata.obs_names]
    except Exception:
        gene_g = zarr.open_group(gene, mode="r")
        xy = np.asarray(gene_g["obsm"]["spatial"])
        spot_names = None
        for key in ("_index", "index"):
            try:
                spot_names = [str(x) for x in gene_g["obs"][key][:]]
                break
            except Exception:
                pass
    if not spot_names or len(spot_names) != len(xy):
        spot_names = [f"spot_{i}" for i in range(len(xy))]
    g = zarr.open_group(mif, mode="r")
    level = g["0"]
    _, mh, mw = level.shape
    crop = json.load(open(os.path.join(p["tissue"], "crop.json")))
    cw, ch = crop["width"], crop["height"]
    sx, sy = mw / cw, mh / ch
    half = max(2, int(56 * (sx + sy) / 2))
    arr = level
    chans = g.attrs.get("omero", {}).get("channels", [])
    names = []
    for i, c in enumerate(chans):
        if isinstance(c, dict):
            names.append(str(c.get("label") or c.get("name") or f"ch{i}"))
        else:
            names.append(str(c))
    if len(names) != level.shape[0]:
        names = [f"ch{i}" for i in range(level.shape[0])]
    vals = []
    for x, y in xy:
        xm, ym = int(round(x * sx)), int(round(y * sy))
        x0, x1 = max(0, xm - half), min(mw, xm + half + 1)
        y0, y1 = max(0, ym - half), min(mh, ym + half + 1)
        if x1 <= x0 or y1 <= y0:
            vals.append(np.zeros(level.shape[0], dtype=np.float32)); continue
        vals.append(np.asarray(arr[:, y0:y1, x0:x1], dtype=np.float32).mean(axis=(1, 2)))
    df = pd.DataFrame(np.asarray(vals).T, index=names, columns=spot_names)
    out = os.path.join(p["mif"], "MIF_expression_dynamic_radius.csv")
    df.to_csv(out)
    print(json.dumps({"ok": True, "stage": "22_protein_csv", "shape": list(df.shape),
                      "mif_shape": [int(mh), int(mw)], "scale": [sx, sy]}))


if __name__ == "__main__":
    main()
