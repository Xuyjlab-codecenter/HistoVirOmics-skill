#!/usr/bin/env python3
"""Moran's I spatial autocorrelation on predicted genes (writes top25_moran_genes.csv)."""
import argparse
import json
import os
import sys

import anndata as ad
import numpy as np
import pandas as pd
from sklearn.neighbors import NearestNeighbors

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

K = 6
N_PERM = 999
TOP_N = 25


def row_standardized_knn(xy, k):
    n = xy.shape[0]
    k = max(1, min(k, n - 1))
    nn = NearestNeighbors(n_neighbors=k + 1).fit(xy)
    _, idx = nn.kneighbors(xy)
    rows = np.repeat(np.arange(n), k)
    cols = idx[:, 1:].ravel()
    data = np.full(rows.shape, 1.0 / k, dtype=np.float32)
    from scipy.sparse import csr_matrix
    return csr_matrix((data, (rows, cols)), shape=(n, n))


def morans_i(z, W):
    """z: (n, g) column-standardized; W row-standardized."""
    Wz = W @ z
    num = np.einsum("ij,ij->j", z, Wz)
    den = np.einsum("ij,ij->j", z, z)
    den[den == 0] = np.nan
    return num / den


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    zpath = os.path.join(p["gene"], "output_adata.zarr")
    if not os.path.isdir(zpath):
        raise SystemExit("missing gene zarr")
    adata = ad.read_zarr(zpath)
    xy = np.asarray(adata.obsm["spatial"], dtype=np.float64)
    if xy.shape[0] < 4:
        raise SystemExit("too few spots for Moran's I")

    X = adata.X
    X = X.toarray() if hasattr(X, "toarray") else np.asarray(X)
    X = np.asarray(X, dtype=np.float64)
    genes = np.asarray(adata.var_names)

    if "highly_variable" in adata.var.columns:
        mask = np.asarray(adata.var["highly_variable"], dtype=bool)
        if mask.sum() >= TOP_N:
            X, genes = X[:, mask], genes[mask]
    if X.shape[1] > 2000:
        v = np.nanvar(X, axis=0)
        keep = np.argsort(v)[-2000:]
        X, genes = X[:, keep], genes[keep]

    z = X - np.nanmean(X, axis=0, keepdims=True)
    sd = np.nanstd(z, axis=0)
    sd[sd == 0] = np.nan
    z = z / sd
    z = np.nan_to_num(z, nan=0.0, posinf=0.0, neginf=0.0)

    W = row_standardized_knn(xy, K)
    I = morans_i(z, W)
    order = np.argsort(np.nan_to_num(I, nan=-np.inf))[::-1][:TOP_N]

    rng = np.random.default_rng(20260101)
    pvals = np.ones(len(order), dtype=np.float64)
    zo = np.ascontiguousarray(z[:, order])
    den = np.einsum("ij,ij->j", zo, zo)
    obs = np.einsum("ij,ij->j", zo, W @ zo) / np.where(den == 0, np.nan, den)
    hits = np.zeros(len(order), dtype=np.int64)
    n = xy.shape[0]
    for _ in range(N_PERM):
        perm = rng.permutation(n)
        zp = zo[perm]
        Ip = np.einsum("ij,ij->j", zp, W @ zp) / np.where(den == 0, np.nan, den)
        hits += (np.nan_to_num(Ip, nan=-np.inf) >= np.nan_to_num(obs, nan=np.inf)).astype(np.int64)
    pvals = (hits + 1.0) / (N_PERM + 1.0)

    df = pd.DataFrame({"Gene": genes[order], "Moran's I": I[order], "P-value": pvals})
    out = os.path.join(p["gene"], "top25_moran_genes.csv")
    df.to_csv(out, index=False, encoding="utf-8-sig")

    protein_top = []
    prot_csv = os.path.join(p["mif"], "MIF_expression_dynamic_radius.csv")
    if os.path.isfile(prot_csv):
        d = pd.read_csv(prot_csv, index_col=0).reindex(columns=adata.obs_names)
        Xp = np.nan_to_num(d.to_numpy(np.float64).T)
        if Xp.shape[0] == xy.shape[0] and Xp.shape[1] > 0:
            zp = Xp - np.nanmean(Xp, axis=0, keepdims=True)
            sdp = np.nanstd(zp, axis=0)
            sdp[sdp == 0] = np.nan
            zp = np.nan_to_num(zp / sdp, nan=0.0, posinf=0.0, neginf=0.0)
            Ip = morans_i(zp, W)
            denp = np.einsum("ij,ij->j", zp, zp)
            obsp = np.einsum("ij,ij->j", zp, W @ zp) / np.where(denp == 0, np.nan, denp)
            hitsp = np.zeros(zp.shape[1], dtype=np.int64)
            rngp = np.random.default_rng(20260102)
            for _ in range(N_PERM):
                perm = rngp.permutation(xy.shape[0])
                zq = zp[perm]
                Iq = np.einsum("ij,ij->j", zq, W @ zq) / np.where(denp == 0, np.nan, denp)
                hitsp += (np.nan_to_num(Iq, nan=-np.inf) >= np.nan_to_num(obsp, nan=np.inf)).astype(np.int64)
            pp = (hitsp + 1.0) / (N_PERM + 1.0)
            dp = pd.DataFrame({"Protein": d.index.astype(str), "Moran's I": Ip, "P-value": pp})
            dp = dp.sort_values("Moran's I", ascending=False)
            dp.to_csv(os.path.join(p["mif"], "all_proteins_moran.csv"), index=False, encoding="utf-8-sig")
            protein_top = dp["Protein"].head(5).tolist()

    print(json.dumps({"ok": True, "stage": "70_moran", "genes": int(len(genes)),
                      "top": df["Gene"].head(5).tolist(), "protein_top": protein_top}))


if __name__ == "__main__":
    main()
