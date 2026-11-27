#!/usr/bin/env python3
"""S2Omics/UNI texture clusters (Tier B), with a Tier A fallback.

Runs the vendored S2Omics single-section script when the source tree, UNI
checkpoint and interpreter are available; otherwise delegates to the H&E
texture KMeans stage so the UI contract is still satisfied.
"""
import argparse
import json
import os
import runpy
import sys

import anndata as ad
import numpy as np
import pandas as pd
from PIL import Image
from scipy.spatial import KDTree

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KS = [5, 8, 12, 15]


def palette(n):
    import matplotlib
    matplotlib.use("Agg")
    base = matplotlib.colormaps["tab20"]
    return np.asarray([[int(base(i % 20)[j] * 255) for j in range(3)] for i in range(n)], dtype=np.uint8)


def cluster_image(labels, xy, W, H, k, grid=8):
    gw, gh = max(1, W // grid), max(1, H // grid)
    gx, gy = np.meshgrid((np.arange(gw) + 0.5) * grid, (np.arange(gh) + 0.5) * grid)
    _, idx = KDTree(xy).query(np.column_stack([gx.ravel(), gy.ravel()]), k=1)
    lab = labels[idx].reshape(gh, gw)
    im = Image.fromarray(palette(max(k, 20))[lab % max(k, 20)])
    if (gw, gh) != (W, H):
        im = im.resize((W, H), Image.NEAREST)
    return im


def write_cluster_zarr(p, xy, labels_by_k, names, W, H):
    od = os.path.join(p["slice_root"], "cluster")
    os.makedirs(od, exist_ok=True)
    obs = pd.DataFrame(index=names)
    for k, lab in labels_by_k.items():
        obs[f"cluster_{k}"] = np.asarray(lab, dtype=np.int64)
        cluster_image(np.asarray(lab), xy, W, H, k).save(os.path.join(od, f"{k}.png"), compress_level=6)
        out = os.path.join(od, f"{k}.zarr")
        if os.path.isdir(out):
            import shutil; shutil.rmtree(out)
        from vitessce.data_utils import rgb_img_to_ome_zarr
        arr = np.transpose(np.asarray(Image.open(os.path.join(od, f"{k}.png")).convert("RGB")), (2, 0, 1)).astype(np.uint8)
        rgb_img_to_ome_zarr(arr, out, axes="cyx", chunks=(1, 256, 256), img_name=f"cluster_{k}")
    seg = np.zeros((len(xy), 4, 2), dtype=np.float32)
    for i, (cx, cy) in enumerate(xy):
        seg[i] = [[cx, cy + 45], [cx + 45, cy], [cx, cy - 45], [cx - 45, cy]]
    a = ad.AnnData(X=np.full((len(xy), 1), np.nan, dtype=np.float32), obs=obs,
                   var=pd.DataFrame(index=["0"]))
    a.obs_names = names
    a.obsm["coordinates"] = np.asarray(xy, dtype=np.float32)
    a.obsm["spatial"] = np.asarray(xy, dtype=np.float32)
    a.obsm["segmentations"] = seg
    zpath = os.path.join(od, p["slice"] + ".zarr")
    if os.path.isdir(zpath):
        import shutil; shutil.rmtree(zpath)
    a.write_zarr(zpath, chunks=[len(xy), 1])


def fallback(p, cfg):
    runpy.run_path(os.path.join(os.path.dirname(__file__), "50_cluster.py"),
                   run_name="__main__")
    return {"mode": "texture_fallback"}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    src = (cfg.get("s2omics_src") or os.environ.get("HISTOVIRIOMICS_S2OMICS_SRC")
           or os.path.join(os.path.dirname(os.path.dirname(p["weights"])), "src", "S2Omics-main"))
    ckpt = os.environ.get("HISTOVIRIOMICS_UNI_CKPT", os.path.join(src, "checkpoints", "uni"))
    if not (os.path.isdir(src) and os.path.isdir(ckpt)):
        print(json.dumps({"ok": True, "stage": "50_s2omics", "mode": "texture_fallback",
                          "reason": "S2Omics source/UNI checkpoint not found"}))
        fallback(p, cfg)
        return
    os.environ["HISTOVIRIOMICS_S2OMICS_SRC"] = src
    os.environ.setdefault("HISTOVIRIOMICS_S2OMICS_DEVICE", "cuda:0")
    sys.path.insert(0, HERE)
    from vendor import s2omics_run as rs
    rs.s2omics_parent_dir = src
    rs.CKPT_PATH = ckpt + os.sep
    crop = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(crop):
        crop = p["input"]
    work = os.path.join(p["run"], "HistoVirOmics", "_s2omics")
    out_root = os.path.join(work, "out")
    os.makedirs(out_root, exist_ok=True)
    rs.process_single_tiff(crop, work, out_root, rs.DEVICE)
    sample = os.path.splitext(os.path.basename(crop))[0]
    csvp = os.path.join(out_root, sample, "csv_results", "clusters.csv")
    if not os.path.isfile(csvp):
        raise SystemExit(f"S2Omics did not produce {csvp}")
    df = pd.read_csv(csvp)
    names = df["spots_id"].astype(str).tolist()
    xy = df[["x", "y"]].to_numpy(np.float64)
    labels_by_k = {k: df[f"cluster_{k}"].to_numpy(np.int64) for k in KS if f"cluster_{k}" in df}
    if len(labels_by_k) < 4:
        raise SystemExit(f"missing cluster columns in {list(df.columns)}")
    im = Image.open(crop)
    write_cluster_zarr(p, xy, labels_by_k, names, im.width, im.height)
    print(json.dumps({"ok": True, "stage": "50_s2omics", "mode": "s2omics_uni",
                      "spots": len(names), "csv": csvp}))


if __name__ == "__main__":
    main()
