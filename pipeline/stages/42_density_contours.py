#!/usr/bin/env python3
"""Render cell-density contour overlays (grid_64/128/256) as OME-Zarr layers."""
import argparse
import json
import os
import sys

import cv2
import numpy as np
import pandas as pd
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

GRIDS = {"grid_64": 64, "grid_128": 128, "grid_256": 256}
MAX_AREA = 250_000_000


def image_size(p):
    import zarr
    g = zarr.open_group(p["he"], mode="r")
    _, h, w = g["0"].shape
    return int(w), int(h)


def draw_levels(dens, W, H, g):
    zoom = 4 if max(dens.shape) < 300 else 2
    dens = cv2.resize(dens.astype(np.float32), (dens.shape[1] * zoom, dens.shape[0] * zoom),
                      interpolation=cv2.INTER_CUBIC)
    bins_h, bins_w = dens.shape
    im = Image.new("RGB", (W, H), (0, 0, 0))
    draw = ImageDraw.Draw(im)
    mx = float(dens.max())
    if mx <= 0:
        return im
    levels = np.linspace(mx * 0.06, mx * 0.96, 8)
    cmap = cv2.applyColorMap(np.linspace(0, 255, len(levels)).astype(np.uint8).reshape(-1, 1), cv2.COLORMAP_TURBO)
    width = max(2, int(round(max(W, H) / 6000)))
    for lv, bgr in zip(levels, cmap[:, 0, :]):
        mask = (dens >= lv).astype(np.uint8)
        cnts, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        color = (int(bgr[2]), int(bgr[1]), int(bgr[0]))
        for c in cnts:
            if len(c) < 3:
                continue
            pts = c[:, 0, :].astype(np.float64)
            pts[:, 0] *= (W - 1) / max(1, bins_w - 1)
            pts[:, 1] *= (H - 1) / max(1, bins_h - 1)
            draw.line([tuple(q) for q in pts], fill=color, width=width)
    return im


def write_3d(dens, path, name):
    import plotly.graph_objects as go
    import plotly.io as pio
    step = max(1, int(max(dens.shape) / 120))
    z = dens[::step, ::step]
    fig = go.Figure(go.Surface(z=z, colorscale="Cividis", showscale=False))
    fig.update_layout(template="plotly_dark", margin=dict(l=0, r=0, t=0, b=0),
                      scene=dict(xaxis_visible=False, yaxis_visible=False, zaxis_visible=False))
    pio.write_html(fig, path, auto_open=False, include_plotlyjs="inline")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    txt = os.path.join(p["cell"], p["slice"] + "_measurements.txt")
    if not os.path.isfile(txt):
        raise SystemExit("missing QuPath measurements")
    W, H = image_size(p)
    df = pd.read_csv(txt, sep="\t", usecols=["Centroid X (pixels)", "Centroid Y (pixels)"])
    xy = df.to_numpy(np.float64)
    from vitessce.data_utils import rgb_img_to_ome_zarr
    done = {}
    for name, g in GRIDS.items():
        od = os.path.join(p["cell"], name)
        os.makedirs(od, exist_ok=True)
        png = os.path.join(od, p["slice"] + "_contour_2d.png")
        out = os.path.join(od, p["slice"] + "_contour_2d.zarr")
        if W * H > MAX_AREA:
            im = Image.new("RGB", (W, H), (0, 0, 0))
        else:
            bx, by = max(2, int(np.ceil(W / g))), max(2, int(np.ceil(H / g)))
            hist, _, _ = np.histogram2d(xy[:, 1], xy[:, 0], bins=[by, bx], range=[[0, H], [0, W]])
            dens = gaussian_filter(hist.astype(np.float32), sigma=1.2)
            im = draw_levels(dens, W, H, g)
            if W * H <= MAX_AREA:
                write_3d(dens, os.path.join(od, p["slice"] + "_3d_interactive.html"), name)
        im.save(png, compress_level=6)
        arr = np.transpose(np.asarray(im), (2, 0, 1)).astype(np.uint8)
        if os.path.isdir(out):
            import shutil; shutil.rmtree(out)
        rgb_img_to_ome_zarr(arr, out, axes="cyx", chunks=(1, 256, 256), img_name="Cell Contour 2D")
        done[name] = png
    print(json.dumps({"ok": True, "stage": "42_density_contours", "size": [W, H], "grids": done}))


if __name__ == "__main__":
    main()
