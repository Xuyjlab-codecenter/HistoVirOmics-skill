#!/usr/bin/env python3
"""Build gene_daixiepathway/output_adata.zarr and output_adata_pwy.zarr."""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
import anndata as ad
import scanpy as sc
import scipy.cluster

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths


def to_square(cx, cy, half=50.0):
    return np.array([[cx - half, cy - half], [cx + half, cy - half],
                     [cx + half, cy + half], [cx - half, cy + half]], dtype=np.float32)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    h5 = os.path.join(p["stpath"], "pred_gene_expression.h5ad")
    auc_path = os.path.join(p["gene"], "auc_scores.csv")
    if not (os.path.isfile(h5) and os.path.isfile(auc_path)):
        raise SystemExit("missing STPath h5ad or AUC CSV")
    adata = sc.read_h5ad(h5)
    adata.var_names_make_unique()
    X = adata.X.toarray() if hasattr(adata.X, "toarray") else np.asarray(adata.X)
    X = np.nan_to_num(X, nan=0.0, posinf=0.0, neginf=0.0)
    X[X < 0] = 0.0
    adata.X = X
    sc.pp.highly_variable_genes(adata, flavor="cell_ranger", n_top_genes=300, subset=False)
    adata.var["highly_variable"] = adata.var["highly_variable"].fillna(False)
    if adata.var["highly_variable"].sum() == 0:
        adata.var["highly_variable"] = True
    sc.pp.pca(adata, svd_solver="arpack")
    sc.pp.neighbors(adata)
    sc.tl.umap(adata)
    sc.tl.leiden(adata, key_added="clusters")

    hvg = adata[:, adata.var["highly_variable"]].X
    hvg = hvg.toarray() if hasattr(hvg, "toarray") else np.asarray(hvg)
    try:
        Z = scipy.cluster.hierarchy.linkage(hvg.T, method="average", optimal_ordering=True)
        order_hvg = adata.var_names[adata.var["highly_variable"]][scipy.cluster.hierarchy.leaves_list(Z)].tolist()
    except Exception:
        order_hvg = adata.var_names[adata.var["highly_variable"]].tolist()
    order_other = adata.var_names[~adata.var["highly_variable"]].tolist()
    adata = adata[:, order_hvg + order_other].copy()
    adata.obsm["X_hvg"] = adata[:, adata.var["highly_variable"]].X

    coords = np.nan_to_num(np.asarray(adata.obsm["coordinates"], dtype=np.float32), nan=0.0)
    adata.obsm["coordinates"] = coords
    adata.obsm["spatial"] = coords.copy()
    seg = np.zeros((adata.n_obs, 4, 2), dtype=np.float32)
    for i, (cx, cy) in enumerate(coords):
        seg[i] = to_square(cx, cy)
    adata.obsm["segmentations"] = seg

    auc = pd.read_csv(auc_path, index_col=0)
    auc.index = auc.index.astype(str)
    auc.columns = [c.replace("/", "_").strip() for c in auc.columns]
    missing = [s for s in adata.obs_names if s not in auc.index]
    if missing:
        raise SystemExit(f"AUC CSV missing {len(missing)} spots, e.g. {missing[:3]}")
    auc = auc.reindex(adata.obs_names)
    pwy_names = list(auc.columns)
    for c in pwy_names:
        adata.obs[c] = auc[c].to_numpy()

    from vitessce.data_utils import optimize_adata
    adata = optimize_adata(
        adata, obs_cols=["clusters"] + pwy_names, var_cols=["highly_variable"],
        obsm_keys=["X_hvg", "spatial", "segmentations", "X_umap", "X_pca"],
        optimize_X=True, to_dense_X=True,
    )
    out_gene = os.path.join(p["gene"], "output_adata.zarr")
    if os.path.isdir(out_gene):
        import shutil; shutil.rmtree(out_gene)
    adata.write_zarr(out_gene, chunks=[adata.shape[0], 10])

    # Pathway-only matrix for the Metabolism view.
    pwy = ad.AnnData(
        X=auc.to_numpy(dtype=np.float32),
        obs=pd.DataFrame({"clusters": adata.obs["clusters"].astype(str).to_numpy()}, index=adata.obs_names),
        var=pd.DataFrame(index=pwy_names),
    )
    pwy.obsm["spatial"] = adata.obsm["spatial"].copy()
    pwy.obsm["segmentations"] = adata.obsm["segmentations"].copy()
    pwy.obsm["X_umap"] = adata.obsm["X_umap"].copy()
    pwy.obsm["X_pca"] = adata.obsm["X_pca"].copy()
    out_pwy = os.path.join(p["gene"], "output_adata_pwy.zarr")
    if os.path.isdir(out_pwy):
        import shutil; shutil.rmtree(out_pwy)
    pwy.write_zarr(out_pwy, chunks=[pwy.shape[0], 10])
    print(json.dumps({"ok": True, "stage": "12_gene_zarr", "spots": int(adata.n_obs),
                      "genes": int(adata.n_vars), "pathways": len(pwy_names)}))


if __name__ == "__main__":
    main()
