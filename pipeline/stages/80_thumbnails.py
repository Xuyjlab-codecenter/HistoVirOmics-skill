#!/usr/bin/env python3
"""Thumbnails: H&E previews (suolv/suolve) and ROI annotation overlays (zhushi_suolv)."""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

SIZE = 512
ANNO_SIZE = 300
COLUMNS = ["tumor", "immunity", "mesenchye"]


def he_thumb(p, sid):
    src = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(src):
        src = p["input"]
    im = Image.open(src).convert("RGB")
    w, h = im.size
    im = im.resize((SIZE, max(1, int(h * SIZE / w))), Image.LANCZOS)
    out = {}
    for d in ("suolv", "suolve"):
        od = os.path.join(p["run"], d)
        os.makedirs(od, exist_ok=True)
        f = os.path.join(od, sid + ".png")
        im.save(f, optimize=True)
        out[d] = f
    return out


def anno_thumbs(p, sid):
    coord = os.path.join(p["histo"], "multi_region_spot_coords.csv")
    weight = os.path.join(p["histo"], "multi_region_spot_weight.csv")
    if not (os.path.isfile(coord) and os.path.isfile(weight)):
        return {}
    df = pd.merge(pd.read_csv(coord), pd.read_csv(weight), on="spot")
    if df.empty:
        return {}
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    x, y = df["X"].values, df["Y"].values
    xr = (x.max() - x.min()) or 1.0
    yr = (y.max() - y.min()) or 1.0
    pw = ANNO_SIZE * 0.85
    scale = min(pw * 0.96 / xr, ANNO_SIZE * 0.96 / yr)
    xi = (x - x.min()) * scale + (pw - xr * scale) / 2
    yi = ANNO_SIZE - ((y - y.min()) * scale + (ANNO_SIZE - yr * scale) / 2)
    od = os.path.join(p["run"], "zhushi_suolv", sid)
    os.makedirs(od, exist_ok=True)
    made = {}
    for col in COLUMNS:
        if col not in df.columns:
            continue
        fig = plt.figure(figsize=(ANNO_SIZE / 100, ANNO_SIZE / 100), dpi=100)
        fig.patch.set_alpha(0.0)
        ax = fig.add_axes([0, 0, 0.85, 1.0]); ax.set_facecolor("none"); ax.patch.set_alpha(0.0)
        sc = ax.scatter(xi, yi, c=df[col].values, cmap="turbo", s=1.5, edgecolors="none", vmin=0, vmax=1)
        ax.set_xlim(0, pw); ax.set_ylim(0, ANNO_SIZE); ax.axis("off")
        cax = fig.add_axes([0.87, 0.15, 0.03, 0.7]); cax.set_facecolor("none"); cax.patch.set_alpha(0.0)
        cb = plt.colorbar(sc, cax=cax, orientation="vertical")
        cb.set_label(col, fontsize=6, labelpad=2); cb.ax.tick_params(labelsize=5)
        f = os.path.join(od, col + ".png")
        plt.savefig(f, dpi=100, bbox_inches="tight", pad_inches=0, transparent=True)
        plt.close(fig)
        made[col] = f
    return made


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    sid = p["slice"]
    he = he_thumb(p, sid)
    anno = anno_thumbs(p, sid)
    print(json.dumps({"ok": True, "stage": "80_thumbnails", "he": he, "anno": anno}))


if __name__ == "__main__":
    main()
