#!/usr/bin/env python3
"""Texture-style cluster maps (cluster/<id>.zarr + cluster/{5,8,12,15}.zarr).

Tier A fallback: per-spot H&E texture features -> KMeans. Tier B replaces the
features with S2Omics/UNI while keeping this output contract.
"""
import argparse
import json
import os
import sys

import anndata as ad
import numpy as np
import pandas as pd
import zarr
from PIL import Image
from scipy.spatial import KDTree
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

KS = [5, 8, 12, 15]
PATCH = 48
GRID = 8


def texture_features(im, xy):
    g = np.asarray(im.convert("L"), dtype=np.float32)
    rgb = np.asarray(im, dtype=np.float32)
    gy, gx = np.gradient(g)
    grad = np.hypot(gx, gy)
    H, W = g.shape
    feats = []
    half = PATCH // 2
    for x, y in xy:
        x, y = int(round(x)), int(round(y))
        x0, x1 = max(0, x - half), min(W, x + half)
        y0, y1 = max(0, y - half), min(H, y + half)
        if x1 <= x0 or y1 <= y0:
            feats.append(np.zeros(14, dtype=np.float32)); continue
        p = rgb[y0:y1, x0:x1]
        q = g[y0:y1, x0:x1]
        gr = grad[y0:y1, x0:x1]
        hist = np.histogram(q, bins=8, range=(0, 255))[0].astype(np.float32)
        hist /= max(1.0, hist.sum())
        ent = float(-(hist[hist > 0] * np.log2(hist[hist > 0])).sum())
        dark = float((q < 200).mean())
        feats.append(np.array([
            p[..., 0].mean(), p[..., 1].mean(), p[..., 2].mean(),
            p[..., 0].std(), p[..., 1].std(), p[..., 2].std(),
            q.mean(), q.std(), gr.mean(), gr.std(), ent, dark,
            float(np.percentile(q, 10)), float(np.percentile(q, 90)),
        ], dtype=np.float32))
    return np.asarray(feats, dtype=np.float32)


def palette(n):
    import matplotlib
    matplotlib.use("Agg")
    base = matplotlib.colormaps["tab20"]
    cols = []
    for i in range(n):
        r, g, b, _ = base(i % 20)
        cols.append((int(r * 255), int(g * 255), int(b * 255)))
    return np.asarray(cols, dtype=np.uint8)


def cluster_image(labels, xy, W, H, k):
    gw, gh = max(1, W // GRID), max(1, H // GRID)
    gx, gy = np.meshgrid((np.arange(gw) + 0.5) * GRID, (np.arange(gh) + 0.5) * GRID)
    pts = np.column_stack([gx.ravel(), gy.ravel()])
    _, idx = KDTree(xy).query(pts, k=1)
    lab = labels[idx].reshape(gh, gw)
    col = palette(max(k, 20))[lab % max(k, 20)]
    im = Image.fromarray(col.astype(np.uint8))
    if (gw, gh) != (W, H):
        im = im.resize((W, H), Image.NEAREST)
    return im


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    gz = os.path.join(p["gene"], "output_adata.zarr")
    if not os.path.isdir(gz):
        raise SystemExit("missing gene zarr")
    adata = ad.read_zarr(gz)
    xy = np.asarray(adata.obsm["spatial"], dtype=np.float64)
    n = xy.shape[0]
    if n < max(KS) + 2:
        raise SystemExit("too few spots for texture clusters")
    src = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(src):
        src = p["input"]
    im = Image.open(src).convert("RGB")
    W, H = im.size
    feats = texture_features(im, xy)
    feats = np.nan_to_num(feats)
    X = StandardScaler().fit_transform(feats)
    X = PCA(n_components=min(8, X.shape[1]), random_state=0).fit_transform(X)

    od = os.path.join(p["slice_root"], "cluster")
    os.makedirs(od, exist_ok=True)
    obs = pd.DataFrame(index=adata.obs_names)
    labels_by_k = {}
    for k in KS:
        km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
        labels = km.labels_.astype(np.int64)
        labels_by_k[k] = labels
        obs[f"cluster_{k}"] = labels
        cim = cluster_image(labels, xy, W, H, k)
        cim.save(os.path.join(od, f"{k}.png"), compress_level=6)
        out = os.path.join(od, f"{k}.zarr")
        if os.path.isdir(out):
            import shutil; shutil.rmtree(out)
        from vitessce.data_utils import rgb_img_to_ome_zarr
        arr = np.transpose(np.asarray(cim), (2, 0, 1)).astype(np.uint8)
        rgb_img_to_ome_zarr(arr, out, axes="cyx", chunks=(1, 256, 256), img_name=f"cluster_{k}")

    seg = np.zeros((n, 4, 2), dtype=np.float32)
    for i, (cx, cy) in enumerate(xy):
        seg[i] = [[cx, cy + 45], [cx + 45, cy], [cx, cy - 45], [cx - 45, cy]]
    out_adata = ad.AnnData(X=np.full((n, 1), np.nan, dtype=np.float32),
                           obs=obs, var=pd.DataFrame(index=["0"]))
    out_adata.obs_names = adata.obs_names
    out_adata.obsm["coordinates"] = xy.astype(np.float32)
    out_adata.obsm["spatial"] = xy.astype(np.float32)
    out_adata.obsm["segmentations"] = seg
    zpath = os.path.join(od, p["slice"] + ".zarr")
    if os.path.isdir(zpath):
        import shutil; shutil.rmtree(zpath)
    out_adata.write_zarr(zpath, chunks=[n, 1])
    # Keep obs columns as plain int arrays (Vitessce obsSets reads them directly).
    g = zarr.open_group(zpath, mode="a")
    for k in KS:
        col = f"cluster_{k}"
        if col in g["obs"]:
            del g["obs"][col]
        g["obs"].create_dataset(col, data=labels_by_k[k].astype(np.int32), chunks=True)
    print(json.dumps({"ok": True, "stage": "50_cluster", "spots": int(n),
                      "size": [W, H], "ks": KS}))


if __name__ == "__main__":
    main()
