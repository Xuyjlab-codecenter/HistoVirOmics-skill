#!/usr/bin/env python3
"""Run headless QuPath cell detection on the cropped H&E."""
import argparse, json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    crop = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(crop):
        crop = p["input"]
    os.makedirs(p["cell"], exist_ok=True)
    qupath = cfg.get("qupath") or os.environ.get("HISTOVIRIOMICS_QUPATH")
    if not qupath or not os.path.isfile(qupath):
        raise SystemExit("QuPath not found; set HISTOVIRIOMICS_QUPATH")
    groovy = os.path.join(os.path.dirname(os.path.dirname(__file__)), "vendor", "cell_detection.groovy")
    qhome = os.path.join(os.path.dirname(p["weights"]), "state", "qupath-home")
    os.makedirs(os.path.join(qhome, ".javacpp", "cache"), exist_ok=True)
    env = os.environ.copy()
    env["HOME"] = qhome
    env["JAVACPP_CACHE"] = os.path.join(qhome, ".javacpp", "cache")
    jopts = env.get("JAVA_TOOL_OPTIONS", "")
    env["JAVA_TOOL_OPTIONS"] = (jopts + " -Duser.home=" + qhome).strip()
    cmd = [qupath, "script", "-i", crop, "-a", p["cell"], "-a", p["slice"], groovy]
    r = subprocess.run(cmd, capture_output=True, text=True, env=env)
    if r.returncode != 0:
        raise SystemExit(f"QuPath failed: {r.stderr[-2000:]}")
    txt = os.path.join(p["cell"], p["slice"] + "_measurements.txt")
    png = os.path.join(p["cell"], p["slice"] + "_contours.png")
    if not (os.path.isfile(txt) and os.path.isfile(png)):
        raise SystemExit("QuPath did not produce measurements/contours")
    with open(txt) as f:
        n = sum(1 for _ in f) - 1
    print(json.dumps({"ok": True, "stage": "40_qupath", "cells": n}))

if __name__ == "__main__":
    main()
