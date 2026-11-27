#!/usr/bin/env python3
"""Build cell/output_adata.zarr and cell/cell_contours.zarr from QuPath outputs."""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
import scanpy as sc
import scipy.cluster
from scipy.sparse import csr_array
from PIL import Image

# scipy >=1.14 exposes csr_array without getnnz; scanpy's sparse kNN path still
# calls it. Add the compatibility method before scanpy neighbours.
if not hasattr(csr_array, "getnnz"):
    def _csr_array_getnnz(self, axis=None):
        return self.count_nonzero(axis=axis)
    csr_array.getnnz = _csr_array_getnnz

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths


def circle(cx, cy, r=5.0, n=36):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], axis=1)[::-1]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    txt = os.path.join(p["cell"], p["slice"] + "_measurements.txt")
    png = os.path.join(p["cell"], p["slice"] + "_contours.png")
    if not (os.path.isfile(txt) and os.path.isfile(png)):
        raise SystemExit("missing QuPath measurements/contours")
    df = pd.read_csv(txt, sep="\t")
    req = ["Name", "Centroid X (pixels)", "Centroid Y (pixels)", "Nucleus: Area", "Cell: Area",
           "Nucleus/Cell area ratio", "Nucleus: Circularity", "Cell: Eccentricity",
           "Cell: Circularity", "Nucleus: Hematoxylin OD mean", "Cytoplasm: Eosin OD mean",
           "Nucleus: Hematoxylin OD std dev"]
    missing = [c for c in req if c not in df.columns]
    if missing:
        raise SystemExit(f"QuPath columns missing: {missing}")
    coords = df[["Centroid X (pixels)", "Centroid Y (pixels)"]].to_numpy(np.float32)
    X = df[req[3:]].apply(pd.to_numeric, errors="coerce").fillna(0.0).to_numpy(np.float32)
    X[X < 0] = 0
    names = df["Name"].astype(str).to_numpy()
    adata = sc.AnnData(X, obs={"cell_id": names}, var=pd.DataFrame(index=req[3:]))
    adata.obs_names = names
    adata.var["original_name"] = req[3:]
    adata.obsm["coordinates"] = coords
    adata.obsm["spatial"] = coords.copy()
    if adata.n_vars <= 10:
        adata.var["highly_variable"] = True
    else:
        sc.pp.highly_variable_genes(adata, flavor="cell_ranger", n_top_genes=min(300, adata.n_vars), subset=False)
        adata.var["highly_variable"] = adata.var["highly_variable"].fillna(False)
    n_comps = min(10, adata.n_vars - 1) if adata.n_vars > 1 else 1
    sc.pp.pca(adata, n_comps=n_comps, svd_solver="arpack" if n_comps < min(adata.shape) else "full")
    # scanpy 1.11 + scipy >=1.14 hits a csr_array/indices incompatibility in
    # its sparse kNN shortcut; use sklearn/umap directly for the UI embeddings.
    from sklearn.cluster import KMeans
    import umap as umap_lib
    emb = adata.obsm["X_pca"]
    adata.obsm["X_umap"] = umap_lib.UMAP(
        n_neighbors=min(15, max(2, adata.n_obs - 1)), min_dist=0.3,
        random_state=0).fit_transform(emb)
    k = min(10, max(2, adata.n_obs // 50))
    adata.obs["clusters"] = KMeans(n_clusters=k, n_init=10, random_state=0).fit_predict(emb)
    adata.obsm["X_hvg"] = adata[:, adata.var["highly_variable"]].X
    hvg = adata.var["highly_variable"].to_numpy()
    if hvg.sum() >= 2:
        h = adata[:, hvg].X
        h = h.toarray() if hasattr(h, "toarray") else np.asarray(h)
        try:
            Z = scipy.cluster.hierarchy.linkage(h.T, method="average", optimal_ordering=True)
            order = np.where(hvg)[0][scipy.cluster.hierarchy.leaves_list(Z)].tolist()
        except Exception:
            order = np.where(hvg)[0].tolist()
    else:
        order = np.where(hvg)[0].tolist()
    order += [i for i in range(adata.n_vars) if i not in order]
    adata = adata[:, order].copy()
    adata.obsm["X_hvg"] = adata[:, adata.var["highly_variable"]].X
    seg = np.zeros((adata.n_obs, 36, 2), dtype=np.float32)
    for i, (cx, cy) in enumerate(adata.obsm["spatial"]):
        seg[i] = circle(cx, cy)
    adata.obsm["segmentations"] = seg
    from vitessce.data_utils import optimize_adata
    adata = optimize_adata(adata, obs_cols=["clusters", "cell_id"],
                           var_cols=["highly_variable", "original_name"],
                           obsm_keys=["X_hvg", "spatial", "segmentations", "X_umap", "X_pca"],
                           optimize_X=True, to_dense_X=True)
    out = os.path.join(p["cell"], "output_adata.zarr")
    if os.path.isdir(out):
        import shutil; shutil.rmtree(out)
    adata.write_zarr(out, chunks=[adata.shape[0], 10])

    from vitessce.data_utils import rgb_img_to_ome_zarr
    arr = np.transpose(np.asarray(Image.open(png).convert("RGB")), (2, 0, 1))
    cout = os.path.join(p["cell"], "cell_contours.zarr")
    if os.path.isdir(cout):
        import shutil; shutil.rmtree(cout)
    rgb_img_to_ome_zarr(arr, cout, axes="cyx", chunks=(1, 256, 256), img_name="contours")
    print(json.dumps({"ok": True, "stage": "41_cell_zarr", "cells": int(adata.n_obs),
                      "features": int(adata.n_vars)}))


if __name__ == "__main__":
    main()
