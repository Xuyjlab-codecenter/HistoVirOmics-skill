#!/usr/bin/env python3
import argparse, json, os, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    im = Image.open(p["input"]).convert("RGB")
    w, h = im.size
    scale = min(1.0, 1500.0 / max(w, h))
    small = im.resize((max(1, int(w * scale)), max(1, int(h * scale))))
    g = np.asarray(small.convert("L"))
    # Otsu on a downsampled grayscale image, ignoring near-white glass.
    hist, _ = np.histogram(g, bins=256, range=(0, 255))
    total = g.size
    sum_all = np.dot(np.arange(256), hist)
    sum_b = 0.0; w_b = 0.0; best = 0; thr = 200
    for t in range(256):
        w_b += hist[t]
        if w_b == 0: continue
        w_f = total - w_b
        if w_f == 0: break
        sum_b += t * hist[t]
        m_b = sum_b / w_b; m_f = (sum_all - sum_b) / w_f
        var = w_b * w_f * (m_b - m_f) ** 2
        if var > best: best = var; thr = t
    mask = g < min(thr, 235)
    ys, xs = np.where(mask)
    if len(xs) == 0:
        box = (0, 0, w, h)
    else:
        x0, x1 = xs.min() / scale, xs.max() / scale
        y0, y1 = ys.min() / scale, ys.max() / scale
        mx, my = 0.03 * (x1 - x0), 0.03 * (y1 - y0)
        box = (max(0, int(x0 - mx)), max(0, int(y0 - my)),
               min(w, int(x1 + mx)), min(h, int(y1 + my)))
    crop = im.crop(box)
    out = os.path.join(p["tissue"], "crop.tif"); os.makedirs(p["tissue"], exist_ok=True)
    mpp = cfg.get("mpp") or 0.5
    crop.save(out, tiffinfo={282: (int(10000 / mpp), 1), 283: (int(10000 / mpp), 1), 296: 3},
              resolution=(10000 / mpp, 10000 / mpp), resolution_unit=3)
    Image.fromarray((mask * 255).astype(np.uint8)).save(os.path.join(p["tissue"], "mask.png"))
    with open(os.path.join(p["tissue"], "crop.json"), "w") as f:
        json.dump({"box": box, "threshold": int(thr), "mpp": mpp,
                   "width": crop.size[0], "height": crop.size[1]}, f, indent=2)
    print(json.dumps({"ok": True, "stage": "01_tissue", "box": box, "mpp": mpp}))

if __name__ == "__main__":
    main()
