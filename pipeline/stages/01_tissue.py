#!/usr/bin/env python3
import argparse, json, os, re, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths


def _tag_ratio(value):
    """Normalize PIL TIFF rationals/tuples to a float."""
    try:
        if isinstance(value, (tuple, list)) and len(value) == 2:
            return float(value[0]) / float(value[1])
        return float(value)
    except Exception:
        return None


def detect_mpp(im, path):
    """Return (mpp_um_per_px, source) from TIFF metadata, or (None, reason).

    ImageJ TIFFs store XResolution as pixels per ImageJ unit (often `um`),
    so the standard TIFF ResolutionUnit conversion is deliberately not used
    when an ImageJ `unit=` field is present.  Standard TIFF resolution tags
    are used as a fallback, followed by an Aperio-style `MPP =` field.
    """
    tags = getattr(im, "tag_v2", {}) or {}
    desc = tags.get(270, "")
    if isinstance(desc, bytes):
        desc = desc.decode("utf-8", "ignore")
    desc = str(desc or "")
    xres = _tag_ratio(tags.get(282))
    yres = _tag_ratio(tags.get(283))
    unit = tags.get(296)
    try:
        unit = int(unit)
    except Exception:
        unit = None

    # Aperio / scanner metadata often carries an explicit MPP.
    m = re.search(r"\bMPP\s*=\s*([0-9]*\.?[0-9]+)", desc, re.I)
    if m:
        return float(m.group(1)), "ImageDescription MPP"

    # ImageJ: XResolution is pixels per `unit`, not pixels per TIFF unit.
    # ImageJ writes non-ASCII units as literal escapes, e.g. unit=µm.
    desc_norm = (desc.replace("\\u00B5", "u").replace("\\u00b5", "u")
                     .replace("\\u03BC", "u").replace("\\u03bc", "u"))
    m = re.search(r"\bunit\s*=\s*([A-Za-zµμ]+)", desc_norm, re.I)
    if m and xres:
        unit_name = m.group(1).lower().replace("μ", "u").replace("µ", "u")
        unit_um = {
            "nm": 0.001, "um": 1.0, "micron": 1.0, "microns": 1.0,
            "mm": 1000.0, "cm": 10000.0, "m": 1e6,
            "inch": 25400.0, "in": 25400.0,
        }.get(unit_name)
        if unit_um:
            mpp = unit_um / xres
            if 0.01 <= mpp <= 100:
                return mpp, "ImageJ unit=%s" % m.group(1)

    # Standard TIFF resolution: 2 = inch, 3 = centimetre.
    if xres and unit in (2, 3):
        mpp = (25400.0 if unit == 2 else 10000.0) / xres
        if 0.01 <= mpp <= 100:
            return mpp, "TIFF XResolution/unit=%d" % unit

    return None, "no usable TIFF resolution/MPP metadata"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    src_im = Image.open(p["input"])
    im = src_im.convert("RGB")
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
    if cfg.get("mpp"):
        mpp, mpp_source = float(cfg["mpp"]), "config --mpp"
    else:
        mpp, mpp_source = detect_mpp(src_im, p["input"])
        if mpp is None:
            mpp, mpp_source = 0.5, "default (no TIFF mpp; pass --mpp)"
    crop.save(out, tiffinfo={282: (int(10000 / mpp), 1), 283: (int(10000 / mpp), 1), 296: 3},
              resolution=(10000 / mpp, 10000 / mpp), resolution_unit=3)
    Image.fromarray((mask * 255).astype(np.uint8)).save(os.path.join(p["tissue"], "mask.png"))
    with open(os.path.join(p["tissue"], "crop.json"), "w") as f:
        json.dump({"box": box, "threshold": int(thr), "mpp": mpp, "mpp_source": mpp_source,
                   "width": crop.size[0], "height": crop.size[1]}, f, indent=2)
    print(json.dumps({"ok": True, "stage": "01_tissue", "box": box, "mpp": mpp,
                      "mpp_source": mpp_source}))

if __name__ == "__main__":
    main()
