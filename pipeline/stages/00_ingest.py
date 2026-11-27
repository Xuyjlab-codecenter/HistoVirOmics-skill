#!/usr/bin/env python3
import argparse, json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

Image.MAX_IMAGE_PIXELS = None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    a = ap.parse_args()
    cfg = load(a.config); p = paths(cfg)
    os.makedirs(os.path.dirname(p["he"]), exist_ok=True)
    src = p["input"]
    if src.lower().endswith(".svs"):
        raise SystemExit("SVS input is Tier B; convert to TIFF first")
    im = Image.open(src).convert("RGB")
    w, h = im.size
    arr = np.transpose(np.asarray(im), (2, 0, 1))
    from vitessce.data_utils import rgb_img_to_ome_zarr
    if os.path.isdir(p["he"]):
        import shutil; shutil.rmtree(p["he"])
    rgb_img_to_ome_zarr(arr, p["he"], axes="cyx", chunks=(1, 256, 256), img_name="HE")
    meta = {"slice": p["slice"], "input": src, "width": w, "height": h,
            "mpp": cfg.get("mpp"), "organ": cfg.get("organ", "Others"),
            "tech": cfg.get("tech", "Visium")}
    with open(os.path.join(p["slice_root"], "slice_meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    print(json.dumps({"ok": True, "stage": "00_ingest", "width": w, "height": h}))

if __name__ == "__main__":
    main()
