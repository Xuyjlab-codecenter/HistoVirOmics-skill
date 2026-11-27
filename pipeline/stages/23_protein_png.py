#!/usr/bin/env python3
"""Render 50 protein-channel PNGs for the Proteins tab."""
import argparse
import json
import os
import re
import sys

import numpy as np
import tifffile
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

CHANNELS = [
    "DAPI", "CD45", "CD68", "CD14", "PD1", "FoxP3", "CD8", "HLA-DR", "PanCK", "CD3e",
    "CD4", "aSMA", "CD31", "Vimentin", "CD45RO", "Ki67", "CD20", "CD11c", "Podoplanin", "PDL1",
    "GranzymeB", "CD38", "CD141", "CD21", "CD163", "BCL2", "LAG3", "EpCAM", "CD44", "ICOS",
    "GATA3", "Gal3", "CD39", "CD34", "TIGIT", "ECad", "CD40", "VISTA", "HLA-A", "MPO",
    "PCNA", "ATM", "TP63", "IFNg", "Keratin8/18", "IDO1", "CD79a", "HLA-E", "CollagenIV", "CD66",
]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    tif = os.path.join(p["mif"], p["slice"] + "_ROSIE.tiff")
    if not os.path.isfile(tif):
        raise SystemExit("missing ROSIE TIFF")
    outdir = p["protein_png"]; os.makedirs(outdir, exist_ok=True)
    with tifffile.TiffFile(tif) as tf:
        h, w = tf.pages[0].shape
        scale = min(1.0, 600.0 / max(w, h))
        nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
        for i, page in enumerate(tf.pages):
            arr = page.asarray().astype(np.float32)
            lo, hi = np.nanmin(arr), np.nanmax(arr)
            arr = (arr - lo) / (hi - lo) * 255.0 if hi > lo else np.zeros_like(arr)
            im = Image.fromarray(arr.astype(np.uint8), mode="L")
            if (nw, nh) != (w, h):
                im = im.resize((nw, nh), Image.LANCZOS)
            name = CHANNELS[i] if i < len(CHANNELS) else f"channel_{i}"
            name = re.sub(r'[\\/*?:"<>|]', "_", name)
            im.save(os.path.join(outdir, name + ".png"), compress_level=9, optimize=True)
    print(json.dumps({"ok": True, "stage": "23_protein_png", "channels": 50,
                      "size": [nw, nh]}))


if __name__ == "__main__":
    main()
