#!/usr/bin/env python3
"""Import real spatial transcriptomics / protein data into the skill contract.

This stage is deliberately explicit about coordinates and channel identities.
It converts:

  gene   h5ad or (expression CSV + spatial CSV) -> stpath/real_gene_expression.h5ad
  protein OME-TIFF or OME-Zarr                 -> MIF/<slice>_ROSIE.tiff (50-channel target)

The target filenames are the existing compatibility names so stages 11/12/21/
22/23 and the downstream coupling stages keep working.  A sidecar
``real_data_state.json`` marks which modalities are real; stages 10 and 20
skip themselves when their prediction is replaced.

Manifest schema: see skills/run/references/real-data.md.
"""
import argparse
import csv
import json
import os
import re
import shutil
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

CANONICAL_CHANNELS = [
    "DAPI", "CD45", "CD68", "CD14", "PD1", "FoxP3", "CD8", "HLA-DR", "PanCK", "CD3e",
    "CD4", "aSMA", "CD31", "Vimentin", "CD45RO", "Ki67", "CD20", "CD11c", "Podoplanin", "PDL1",
    "GranzymeB", "CD38", "CD141", "CD21", "CD163", "BCL2", "LAG3", "EpCAM", "CD44", "ICOS",
    "GATA3", "Gal3", "CD39", "CD34", "TIGIT", "ECad", "CD40", "VISTA", "HLA-A", "MPO",
    "PCNA", "ATM", "TP63", "IFNg", "Keratin8/18", "IDO1", "CD79a", "HLA-E", "CollagenIV", "CD66",
]
CANONICAL = {name.lower(): i for i, name in enumerate(CANONICAL_CHANNELS)}


def fail(msg, code=3):
    raise SystemExit(msg)


def read_manifest(path):
    with open(path) as f:
        m = json.load(f)
    if m.get("schema") not in (None, "histoviriomics-real-data/1"):
        fail("unsupported manifest schema: %s" % m.get("schema"))
    base = os.path.dirname(os.path.abspath(path))
    for key in ("gene", "protein", "cell"):
        block = m.get(key)
        if not block:
            continue
        for field in ("path", "spatial", "channel_map", "gene_map"):
            value = block.get(field)
            if value and not os.path.isabs(value):
                block[field] = os.path.join(base, value)
    return m


def crop_info(p):
    path = os.path.join(p["tissue"], "crop.json")
    if not os.path.isfile(path):
        fail("missing tissue/crop.json; run 01_tissue before importing real data")
    with open(path) as f:
        c = json.load(f)
    box = c.get("box") or [0, 0, c["width"], c["height"]]
    return int(c["width"]), int(c["height"]), [float(x) for x in box[:4]], float(c.get("mpp") or 0)


def _affine_xy(xy, matrix):
    m = np.asarray(matrix, dtype=float)
    if m.shape != (2, 3):
        fail("transform must be a 2x3 affine matrix")
    return xy @ m[:, :2].T + m[:, 2]


def align_xy(xy, spec, cw, ch, box, mpp, label):
    xy = np.asarray(xy, dtype=np.float64)
    if xy.ndim != 2 or xy.shape[1] < 2:
        fail("%s spatial coordinates must be N x 2" % label)
    xy = xy[:, :2].copy()
    space = (spec.get("coordinate_space") or "crop_pixels").lower()
    if spec.get("transform"):
        xy = _affine_xy(xy, spec["transform"])
        space = "he_pixels"
    if space in ("he_pixels", "full_pixels", "slide_pixels"):
        xy[:, 0] -= box[0]
        xy[:, 1] -= box[1]
    elif space in ("microns", "um", "µm"):
        if mpp <= 0 and not spec.get("mpp"):
            fail("%s uses microns but no mpp is available" % label)
        scale = float(spec.get("mpp") or mpp)
        xy[:, 0] = xy[:, 0] / scale - box[0]
        xy[:, 1] = xy[:, 1] / scale - box[1]
    elif space in ("crop_pixels", "pixels", "crop"):
        pass
    else:
        fail("%s has unsupported coordinate_space: %s" % (label, space))
    if spec.get("flip_y"):
        xy[:, 1] = ch - xy[:, 1]
    if spec.get("flip_x"):
        xy[:, 0] = cw - xy[:, 0]
    bad = (xy[:, 0] < -0.5) | (xy[:, 0] > cw + 0.5) | (xy[:, 1] < -0.5) | (xy[:, 1] > ch + 0.5)
    if bad.any():
        frac = float(bad.mean())
        examples = xy[bad][:3].round(2).tolist()
        fail("%s has %d/%d coordinates outside the H&E crop (%.1f%%), e.g. %s; "
             "check coordinate_space/crop transform" % (label, int(bad.sum()), len(xy), frac * 100, examples))
    return np.clip(xy, 0, [cw - 1, ch - 1]).astype(np.float32)


def gene_symbols(adata, spec):
    """Return gene symbols and optionally map Ensembl IDs through var/gene map."""
    kind = (spec.get("gene_id_type") or "symbol").lower()
    if kind in ("symbol", "gene_symbol", "hgnc"):
        names = [str(x) for x in adata.var_names]
    elif kind in ("ensembl", "ensembl_id"):
        if "gene_symbol" in adata.var.columns:
            names = [str(x) for x in adata.var["gene_symbol"]]
        elif spec.get("gene_map"):
            mapping = {}
            with open(spec["gene_map"]) as f:
                for row in csv.DictReader(f):
                    mapping[row.get("ensembl") or row.get("id")] = row.get("symbol") or row.get("gene_symbol")
            names = [mapping.get(str(x), "") for x in adata.var_names]
        else:
            fail("gene_id_type=ensembl but no var['gene_symbol'] or gene_map was supplied")
    else:
        fail("unsupported gene_id_type: %s" % kind)
    names = [n.strip() for n in names]
    if not all(names):
        fail("some genes have no symbol after mapping; supply var['gene_symbol'] or gene_map")
    # AnnData requires unique var names; preserve first occurrence.
    seen, unique = set(), []
    for n in names:
        base = n
        k = 1
        while n in seen:
            n = "%s__%d" % (base, k)
            k += 1
        seen.add(n)
        unique.append(n)
    return unique


def import_gene(p, spec):
    fmt = (spec.get("format") or "h5ad").lower()
    if fmt in ("h5ad", "anndata"):
        import anndata as ad
        adata = ad.read_h5ad(spec["path"])
    elif fmt == "csv":
        import anndata as ad
        expr = pd.read_csv(spec["path"], index_col=0)
        if not spec.get("spatial"):
            fail("gene format=csv requires a spatial CSV path in the manifest")
        spatial = pd.read_csv(spec["spatial"], index_col=0)
        common = [x for x in expr.index.astype(str) if x in set(spatial.index.astype(str))]
        if not common:
            fail("gene CSV and spatial CSV have no common spot IDs")
        expr = expr.loc[common]
        spatial = spatial.loc[common]
        adata = ad.AnnData(
            X=expr.to_numpy(dtype=np.float32),
            obs=pd.DataFrame(index=[str(x) for x in common]),
            var=pd.DataFrame(index=[str(x) for x in expr.columns]),
        )
        adata.obsm["spatial"] = spatial.to_numpy(dtype=np.float32)[:, :2]
    else:
        fail("unsupported gene format: %s" % fmt)
    if adata.n_obs == 0 or adata.n_vars == 0:
        fail("gene matrix is empty")
    X = adata.X.toarray() if hasattr(adata.X, "toarray") else np.asarray(adata.X)
    X = np.nan_to_num(np.asarray(X, dtype=np.float32), nan=0.0, posinf=0.0, neginf=0.0)
    X[X < 0] = 0.0
    adata.X = X
    adata.var_names = gene_symbols(adata, spec)
    cw, ch, box, mpp = crop_info(p)
    if "spatial" not in adata.obsm:
        fail("gene data has no obsm['spatial']")
    coords = align_xy(adata.obsm["spatial"], spec, cw, ch, box, mpp, "gene")
    adata.obsm["spatial"] = coords
    adata.obsm["coordinates"] = coords.copy()
    adata.obs_names = [str(x) for x in adata.obs_names]
    adata.uns["source"] = "real"
    adata.uns["real_manifest"] = {k: spec.get(k) for k in
                                  ("format", "coordinate_space", "normalization", "gene_id_type")}
    os.makedirs(p["stpath"], exist_ok=True)
    h5 = os.path.join(p["stpath"], "pred_gene_expression.h5ad")
    adata.write_h5ad(h5, compression="gzip")
    expr = pd.DataFrame(adata.X, index=adata.obs_names, columns=adata.var_names)
    expr.to_csv(os.path.join(p["stpath"], "pred_gene_expression.csv"))
    pd.DataFrame(coords, columns=["x", "y"], index=adata.obs_names).to_csv(
        os.path.join(p["stpath"], "pred_coords.csv"))
    return {"spots": int(adata.n_obs), "genes": int(adata.n_vars),
            "h5ad": h5, "coordinate_space": spec.get("coordinate_space", "crop_pixels")}


def _tiff_channel_names(tf):
    try:
        desc = tf.pages[0].description or ""
    except Exception:
        desc = ""
    names = re.findall(r'<Channel[^>]*\bName="([^"]+)"', desc)
    return [n for n in names if n]


def _read_protein_array(path, fmt):
    fmt = (fmt or "ome-tiff").lower()
    if fmt in ("ome-tiff", "tiff", "tif"):
        import tifffile
        with tifffile.TiffFile(path) as tf:
            arr = tf.asarray()
            names = _tiff_channel_names(tf)
    elif fmt in ("ome-zarr", "zarr"):
        import zarr
        g = zarr.open(path, mode="r")
        # OME-Zarr stores the full-resolution array at "0".
        arr = np.asarray(g["0"][:])
        names = []
        try:
            names = [str(c.get("label") or c.get("name") or "") for c in
                     g.attrs.get("omero", {}).get("channels", [])]
        except Exception:
            names = []
    else:
        fail("unsupported protein format: %s" % fmt)
    arr = np.asarray(arr)
    if arr.ndim == 2:
        arr = arr[None]
    if arr.ndim == 4:
        if arr.shape[0] != 1:
            fail("protein array has 4 dimensions but the first axis is not singleton: %s" % (arr.shape,))
        arr = arr[0]
    if arr.ndim != 3:
        fail("protein array must be C x Y x X, got %s" % (arr.shape,))
    return arr.astype(np.float32, copy=False), names


def _channel_map(spec, source_names, n_source):
    """Map source channels to canonical indices. Returns {source_idx: canon_idx}."""
    path = spec.get("channel_map")
    if path:
        rows = list(csv.DictReader(open(path)))
        mapping = {}
        for row in rows:
            src = row.get("source") or row.get("index") or row.get("channel")
            dst = row.get("canonical") or row.get("marker") or row.get("target")
            if src is None or dst is None:
                fail("channel_map needs source/index and canonical/marker columns")
            try:
                si = int(src)
            except ValueError:
                if src not in source_names:
                    fail("channel_map source not found: %s" % src)
                si = source_names.index(src)
            di = CANONICAL.get(str(dst).lower())
            if di is None:
                fail("channel_map target is not one of the 50 canonical channels: %s" % dst)
            mapping[si] = di
        return mapping
    # No map: accept exact canonical names, or the canonical order for C=50.
    if source_names:
        mapping = {}
        for i, name in enumerate(source_names):
            di = CANONICAL.get(name.lower())
            if di is not None:
                mapping[i] = di
        if mapping:
            return mapping
    if n_source == len(CANONICAL_CHANNELS) and spec.get("assume_canonical_order"):
        return {i: i for i in range(n_source)}
    fail("protein channels cannot be mapped automatically; supply channel_map.csv "
         "(or set assume_canonical_order=true only if the 50-channel order is known)")


def _resize_plane(plane, cw, ch):
    from PIL import Image
    im = Image.fromarray(np.asarray(plane, dtype=np.float32), mode="F")
    if im.size != (cw, ch):
        im = im.resize((cw, ch), Image.BILINEAR)
    return np.asarray(im, dtype=np.float32)


def _ome_xml(h, w, names):
    channels = "\n".join(
        f'      <Channel ID="Channel:{i}" Name="{n}" SamplesPerPixel="1"/>'
        for i, n in enumerate(names))
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<OME xmlns="http://www.openmicroscopy.org/Schemas/OME/2016-06"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="http://www.openmicroscopy.org/Schemas/OME/2016-06 http://www.openmicroscopy.org/Schemas/OME/2016-06/ome.xsd">
  <Image ID="Image:0" Name="Real-protein-HistoVirOmics">
    <Pixels ID="Pixels:0" DimensionOrder="ZCYX" Type="float32"
            SizeC="{len(names)}" SizeZ="1" SizeY="{h}" SizeX="{w}" SizeT="1"
            PhysicalSizeX="1.0" PhysicalSizeY="1.0" PhysicalSizeZ="1.0">
{channels}
      <Plane TheZ="0" TheC="0" TheT="0"/>
    </Pixels>
  </Image>
</OME>'''


def import_protein(p, spec):
    arr, source_names = _read_protein_array(spec["path"], spec.get("format"))
    cw, ch, box, mpp = crop_info(p)
    height, width = arr.shape[1], arr.shape[2]

    # Apply an explicit source-pixel -> H&E full-pixel affine transform.
    if spec.get("transform"):
        import cv2
        M = np.asarray(spec["transform"], dtype=np.float32)
        if M.shape != (2, 3):
            fail("protein transform must be a 2x3 affine matrix")
        M = M.copy()
        M[0, 2] -= box[0]
        M[1, 2] -= box[1]
        warped = np.zeros((arr.shape[0], ch, cw), dtype=np.float32)
        for i in range(arr.shape[0]):
            warped[i] = cv2.warpAffine(arr[i], M, (cw, ch), flags=cv2.INTER_LINEAR)
        arr = warped
        height, width = ch, cw
    # Crop a full-slide protein image to the H&E crop before resampling.
    crop_box = spec.get("crop_box") if not spec.get("transform") else None
    if crop_box:
        x0, y0, x1, y1 = [int(round(float(v))) for v in crop_box[:4]]
        if x1 <= x0 or y1 <= y0 or x1 > width or y1 > height:
            fail("protein crop_box %s is outside source image %sx%s" % (crop_box, width, height))
        arr = arr[:, y0:y1, x0:x1]
        height, width = arr.shape[1], arr.shape[2]

    if (width, height) != (cw, ch):
        if not spec.get("resize"):
            fail("protein image is %dx%d but crop is %dx%d; supply crop_box or set resize=true"
                 % (width, height, cw, ch))
        out = np.zeros((arr.shape[0], ch, cw), dtype=np.float32)
        for i in range(arr.shape[0]):
            out[i] = _resize_plane(arr[i], cw, ch)
        arr = out
    mapping = _channel_map(spec, source_names, arr.shape[0])
    seen = {}
    for si, di in mapping.items():
        if si < 0 or si >= arr.shape[0]:
            fail("channel_map source index %d is outside the %d source channels" % (si, arr.shape[0]))
        if di in seen:
            fail("channel_map maps both source %d and source %d to canonical %s"
                 % (seen[di], si, CANONICAL_CHANNELS[di]))
        seen[di] = si
    # A mapped source plane that is entirely zero means the map (or the image)
    # is wrong. This is the failure mode that silently produced 45/50 empty
    # canonical channels when a map was written against the wrong channel order.
    zero_sources = [si for si in sorted(mapping) if not np.any(arr[si])]
    if zero_sources and not spec.get("allow_empty_channels"):
        nonzero = [i for i in range(arr.shape[0]) if np.any(arr[i])]
        fail("channel_map maps all-zero source channel(s) %s to %s; "
             "non-zero source channels are %s. Fix channel_map.csv, or set "
             "allow_empty_channels=true if a blank marker is expected."
             % (zero_sources, [CANONICAL_CHANNELS[mapping[s]] for s in zero_sources], nonzero))
    out = np.zeros((len(CANONICAL_CHANNELS), ch, cw), dtype=np.float32)
    for si, di in mapping.items():
        out[di] = arr[si]
    if not np.any(out):
        fail("protein output is all zero; check channel mapping and source data")
    os.makedirs(p["mif"], exist_ok=True)
    target = os.path.join(p["mif"], p["slice"] + "_ROSIE.tiff")
    import tifffile
    with tifffile.TiffWriter(target, bigtiff=True) as writer:
        writer.write(out, dtype="float32",
                     metadata={"ImageDescription": _ome_xml(ch, cw, CANONICAL_CHANNELS)},
                     photometric=None, compression=None)
    present = int(sum(1 for c in range(out.shape[0]) if np.any(out[c])))
    unmapped_nonzero = [i for i in range(arr.shape[0]) if np.any(arr[i]) and i not in mapping]
    return {"channels": int(out.shape[0]), "present_channels": present,
            "mapped": {CANONICAL_CHANNELS[di]: int(si) for si, di in sorted(mapping.items())},
            "unmapped_nonzero_sources": unmapped_nonzero,
            "shape": [int(out.shape[0]), int(ch), int(cw)], "tiff": target}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    ap.add_argument("--manifest", default="")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    cfg = load(a.config)
    p = paths(cfg)
    manifest_path = a.manifest or cfg.get("real_data")
    state_path = os.path.join(p["run"], "real_data_state.json")
    if not manifest_path:
        if os.path.isfile(state_path):
            os.remove(state_path)
        print(json.dumps({"ok": True, "stage": "05_import_real", "skipped": "no real_data manifest"}))
        return
    if not os.path.isfile(manifest_path):
        fail("real-data manifest not found: %s" % manifest_path)
    manifest = read_manifest(manifest_path)
    if manifest.get("slice") and str(manifest["slice"]) != str(p["slice"]):
        fail("manifest slice %r does not match run slice %r" % (manifest["slice"], p["slice"]))
    state = {"schema": "histoviriomics-real-data-state/1",
             "manifest": os.path.abspath(manifest_path), "gene": None, "protein": None}
    if manifest.get("gene"):
        state["gene"] = import_gene(p, manifest["gene"])
    if manifest.get("protein"):
        state["protein"] = import_protein(p, manifest["protein"])
    out = state_path
    with open(out, "w") as f:
        json.dump(state, f, indent=2)
    print(json.dumps({"ok": True, "stage": "05_import_real", "state": out,
                      "gene": state["gene"], "protein": state["protein"]}, indent=2))


if __name__ == "__main__":
    main()
