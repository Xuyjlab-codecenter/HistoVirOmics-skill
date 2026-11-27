#!/usr/bin/env python3
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__)), "vendor"))
import lixue

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    lixue.process_sample(p["slice_root"])
    z = os.path.join(p["lixue"], "lixue.zarr")
    if not os.path.isdir(z):
        raise SystemExit("mechanical zarr not produced")
    print(json.dumps({"ok": True, "stage": "60_mechanical"}))

if __name__ == "__main__":
    main()
