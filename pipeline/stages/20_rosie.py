#!/usr/bin/env python3
"""Run ROSIE H&E -> 50 protein channels with the official evaluate.py command."""
import argparse
import json
import os
import subprocess
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths


def find_rosie(cfg, src):
    for c in [cfg.get("rosie_src"), os.path.join(src, "rosie-main", "rosie-main"),
              os.path.join(src, "rosie-main"), src]:
        if c and os.path.isfile(os.path.join(c, "evaluate_bucpu.py")):
            return c
        if c and os.path.isfile(os.path.join(c, "evaluate.py")):
            return c
    raise SystemExit("ROSIE source not found (evaluate.py/evaluate_bucpu.py)")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    state_path = os.path.join(p["run"], "real_data_state.json")
    if os.path.isfile(state_path):
        try:
            state = json.load(open(state_path))
        except Exception:
            state = {}
        if state.get("protein"):
            print(json.dumps({"ok": True, "stage": "20_rosie", "skipped": "real ROSIE protein supplied by 05_import_real"}))
            return
    src = p["src"]
    rosie = find_rosie(cfg, src)
    model = os.path.join(p["weights"], "rosie", "best_model_single.pth")
    if not os.path.isfile(model):
        raise SystemExit(f"missing ROSIE weights: {model}")
    crop = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(crop):
        crop = p["input"]
    im = Image.open(crop).convert("RGB")
    size = im.size
    os.makedirs(p["mif"], exist_ok=True)
    # Keep the intermediate as TIFF. The upstream evaluate.py extension gate
    # only lists png/jpg/jpeg, so pass it a .png alias pointing at the TIFF;
    # Pillow opens the file by content, and the inference command is unchanged.
    tif = os.path.join(p["mif"], p["slice"] + ".tif")
    im.save(tif, compression="tiff_lzw")
    alias = os.path.join(p["mif"], p["slice"] + ".png")
    if os.path.lexists(alias):
        os.remove(alias)
    os.symlink(tif, alias)

    # Only the model/runtime environment is adjusted here; the ROSIE command is
    # exactly the three-argument command from the upstream README.  The
    # memory-mapped evaluate_bucpu.py variant is preferred when present because
    # the plain evaluate.py allocates the full 50-channel volume in RAM.
    env = os.environ.copy()
    # DataParallel over two GPUs leaks host pinned memory in this upstream
    # script; one visible device keeps RSS flat without changing the command.
    env.setdefault("CUDA_VISIBLE_DEVICES", "0")
    if os.path.isfile("/etc/ssl/certs/ca-bundle.crt"):
        env.setdefault("SSL_CERT_FILE", "/etc/ssl/certs/ca-bundle.crt")
    torch_home = os.path.join(os.path.dirname(p["weights"]), "cache", "torch")
    os.makedirs(os.path.join(torch_home, "hub", "checkpoints"), exist_ok=True)
    env.setdefault("TORCH_HOME", torch_home)
    for cache in [os.path.join(p["weights"], "rosie"), os.path.expanduser("~/.cache/torch/hub/checkpoints")]:
        if not os.path.isdir(cache):
            continue
        for fn in os.listdir(cache):
            if fn.startswith("convnext_small-") and fn.endswith(".pth"):
                dst = os.path.join(torch_home, "hub", "checkpoints", fn)
                if not os.path.exists(dst):
                    try:
                        os.symlink(os.path.join(cache, fn), dst)
                    except OSError:
                        pass

    py = cfg.get("rosie_python") or os.environ.get("HISTOVIRIOMICS_ROSIE_PYTHON") or sys.executable
    script = ("evaluate_bucpu.py" if os.path.isfile(os.path.join(rosie, "evaluate_bucpu.py"))
              else "evaluate.py")
    cmd = [py, os.path.join(rosie, script),
           "--input_dir", alias, "--output_dir", p["mif"], "--model_path", model]
    r = subprocess.run(cmd, cwd=rosie, env=env, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"ROSIE failed: {r.stderr[-2000:]}")
    out = os.path.join(p["mif"], p["slice"] + "_ROSIE.tiff")
    if not os.path.isfile(out):
        raise SystemExit("ROSIE did not produce the expected TIFF")
    for tmp in (out + ".raw", out + ".weight.raw"):
        try:
            if os.path.isfile(tmp):
                os.remove(tmp)
        except Exception:
            pass
    print(json.dumps({"ok": True, "stage": "20_rosie", "tiff": out,
                      "size": list(size)}))


if __name__ == "__main__":
    main()
