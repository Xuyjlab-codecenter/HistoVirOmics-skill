#!/usr/bin/env python3
"""Convert ROSIE output exactly as the HistoVirOmics preprocessing scripts do:
50-channel TIFF -> standard OME-TIFF with channel names -> OME-Zarr (Blosc zstd,
chunks 5x512x512).  The Zarr axes are normalised to c/y/x for the frontend.
"""
import argparse
import json
import os
import shutil
import sys

import numpy as np
import tifffile
import zarr
from numcodecs import Blosc
from ome_zarr.io import parse_url
from ome_zarr.writer import write_image

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

CHANNELS = [
    "DAPI", "CD45", "CD68", "CD14", "PD1", "FoxP3", "CD8", "HLA-DR", "PanCK", "CD3e",
    "CD4", "aSMA", "CD31", "Vimentin", "CD45RO", "Ki67", "CD20", "CD11c", "Podoplanin", "PDL1",
    "GranzymeB", "CD38", "CD141", "CD21", "CD163", "BCL2", "LAG3", "EpCAM", "CD44", "ICOS",
    "GATA3", "Gal3", "CD39", "CD34", "TIGIT", "ECad", "CD40", "VISTA", "HLA-A", "MPO",
    "PCNA", "ATM", "TP63", "IFNg", "Keratin8/18", "IDO1", "CD79a", "HLA-E", "CollagenIV", "CD66",
]


def ome_xml(h, w):
    channels = "\n".join(
        f'      <Channel ID="Channel:{i}" Name="{name}" SamplesPerPixel="1"/>'
        for i, name in enumerate(CHANNELS))
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<OME xmlns="http://www.openmicroscopy.org/Schemas/OME/2016-06"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="http://www.openmicroscopy.org/Schemas/OME/2016-06 http://www.openmicroscopy.org/Schemas/OME/2016-06/ome.xsd">
  <Image ID="Image:0" Name="50-Channel-HistoVirOmics">
    <Pixels ID="Pixels:0" DimensionOrder="ZCYX" Type="float32"
            SizeC="50" SizeZ="1" SizeY="{h}" SizeX="{w}" SizeT="1"
            PhysicalSizeX="1.0" PhysicalSizeY="1.0" PhysicalSizeZ="1.0">
{channels}
      <Plane TheZ="0" TheC="0" TheT="0"/>
    </Pixels>
  </Image>
</OME>'''


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    tif = os.path.join(p["mif"], p["slice"] + "_ROSIE.tiff")
    if not os.path.isfile(tif):
        raise SystemExit("missing ROSIE TIFF")
    with tifffile.TiffFile(tif) as tf:
        arr = tf.asarray()
    if arr.ndim == 2:
        arr = arr[None]
    if arr.shape[0] != 50:
        raise SystemExit(f"expected 50 channels, got {arr.shape[0]}")
    arr = np.asarray(arr, dtype=np.float32)
    _, h, w = arr.shape

    # Step 1: standardised OME-TIFF with the 50 channel names (user pipeline).
    ome_tif = os.path.join(p["mif"], p["slice"] + "_ROSIE_standard.ome.tif")
    with tifffile.TiffWriter(ome_tif, bigtiff=True) as writer:
        writer.write(np.expand_dims(arr, axis=0), dtype="float32",
                     metadata={"ImageDescription": ome_xml(h, w)},
                     photometric=None, compression=None)

    # Step 2: OME-Zarr with Blosc-Zstd and 5x512x512 chunks (user pipeline).
    out = os.path.join(p["mif"], p["slice"] + "_ROSIE.ome.zarr")
    if os.path.isdir(out):
        shutil.rmtree(out)
    comp = Blosc(cname="zstd", clevel=9, shuffle=Blosc.BITSHUFFLE)
    store = parse_url(out, mode="w").store
    root = zarr.group(store=store)
    write_image(image=arr, group=root, axes="zyx",
                chunks=(5, 512, 512),
                storage_options={"compressor": comp})

    # Normalise the axis metadata to c/y/x and attach omero channel names so the
    # Vitessce layer and the protein CSV use the same 50 labels.
    g = zarr.open_group(out, mode="a")
    ms = dict(g.attrs.get("multiscales", [{}])[0])
    axes = list(ms.get("axes", []))
    if axes:
        axes[0] = {"name": "c", "type": "channel"}
        ms["axes"] = axes
    g.attrs["multiscales"] = [ms]
    # Display windows.  Predicted ROSIE values are already ~[0, 1], but real
    # multiplex protein intensities can span several orders of magnitude; a
    # fixed 0..1 window would saturate every real channel in the Vitessce
    # overlay.  Use robust per-channel percentiles when the run imported real
    # protein, and keep the historical 0..1 window for predictions.
    real_protein = False
    state_path = os.path.join(p["run"], "real_data_state.json")
    if os.path.isfile(state_path):
        try:
            with open(state_path) as f:
                real_protein = bool(json.load(f).get("protein"))
        except Exception:
            real_protein = False
    windows = []
    for i in range(arr.shape[0]):
        lo, hi = 0.0, 1.0
        if real_protein:
            plane = arr[i][np.isfinite(arr[i])]
            nz = plane[plane != 0]
            if nz.size:
                lo = float(np.percentile(nz, 1))
                hi = float(np.percentile(nz, 99.5))
            if not hi > lo:
                hi = lo + 1.0
        windows.append((lo, hi))
    g.attrs["omero"] = {"channels": [
        {"label": name, "color": "FFFFFF",
         "window": {"start": lo, "end": hi, "min": lo, "max": hi}}
        for name, (lo, hi) in zip(CHANNELS, windows)]}
    print(json.dumps({"ok": True, "stage": "21_mif_zarr", "shape": list(arr.shape),
                      "ome_tiff": ome_tif, "out": out, "real_data_window": real_protein}))


if __name__ == "__main__":
    main()
