#!/usr/bin/env python3
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

REQUIRED = [
    "HE/{sid}.zarr", "tissue/crop.tif", "stpath/pred_gene_expression.h5ad",
    "gene_daixiepathway/output_adata.zarr", "gene_daixiepathway/output_adata_pwy.zarr",
    "MIF/{sid}_ROSIE.ome.zarr", "MIF/MIF_expression_dynamic_radius.csv", "MIF/all_proteins_moran.csv",
    "protein_png/DAPI.png",
    "cell/{sid}_measurements.txt", "cell/output_adata.zarr",
    "cell/cell_contours.zarr", "cell/grid_64/{sid}_contour_2d.zarr",
    "cell/grid_128/{sid}_contour_2d.zarr", "cell/grid_256/{sid}_contour_2d.zarr",
    "histo/multi_region_spot_coords.csv", "histo/multi_region_spot_weight.csv",
    "cluster/{sid}.zarr", "cluster/5.zarr", "cluster/8.zarr",
    "cluster/12.zarr", "cluster/15.zarr", "lixue/lixue.zarr", "geneXprotein/gene_protein_correlations.zarr",
    "geneXprotein/gene_protein_correlations_0.1.zarr",
    "geneXprotein/gene_protein_correlations_0.3.zarr",
    "geneXprotein/gene_protein_correlations_0.5.zarr",
    "geneXprotein/gene_protein_correlations_0.7.zarr",
    "lixue_wa/lixue.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.1.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.3.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.5.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.7.zarr",
]

ANNDATA = {
    "gene_daixiepathway/output_adata.zarr",
    "gene_daixiepathway/output_adata_pwy.zarr",
    "cell/output_adata.zarr",
    "lixue/lixue.zarr",
    "geneXprotein/gene_protein_correlations.zarr",
    "geneXprotein/gene_protein_correlations_0.1.zarr",
    "geneXprotein/gene_protein_correlations_0.3.zarr",
    "geneXprotein/gene_protein_correlations_0.5.zarr",
    "geneXprotein/gene_protein_correlations_0.7.zarr",
    "lixue_wa/lixue.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.1.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.3.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.5.zarr",
    "geneXprotein_wa/gene_protein_correlations_wa_0.7.zarr",
}


def check_zarr(full, rel):
    import zarr
    try:
        g = zarr.open_group(full, mode="r")
    except Exception as e:
        return f"{rel}: cannot open ({e.__class__.__name__}: {e})"
    keys = set(g.keys())
    if rel.endswith((".ome.zarr",)) or rel.startswith(("HE/", "cell/cell_contours", "cell/grid_", "cluster/5", "cluster/8", "cluster/12", "cluster/15")):
        if "0" not in keys:
            return f"{rel}: missing level 0"
        try:
            shape = g["0"].shape
            if len(shape) != 3:
                return f"{rel}: level 0 is not (c,y,x): {shape}"
        except Exception as e:
            return f"{rel}: bad level 0 ({e})"
    if rel in ANNDATA:
        if "X" not in keys:
            return f"{rel}: missing X"
        if "obsm" in keys and "spatial" not in set(g["obsm"].keys()):
            return f"{rel}: missing obsm/spatial"
    return None


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    sid = p["slice"]
    present, missing, errors = [], [], []
    for rel in REQUIRED:
        rel = rel.format(sid=sid)
        full = os.path.join(p["slice_root"], rel)
        if not os.path.exists(full):
            missing.append(rel)
            continue
        present.append(rel)
        if rel.endswith(".zarr"):
            err = check_zarr(full, rel)
            if err:
                errors.append(err)
    out = {"schema": "histoviriomics-manifest/1", "slice": sid, "present": present,
           "missing": missing, "zarr_errors": errors, "ok": not missing and not errors}
    with open(os.path.join(p["run"], "manifest.json"), "w") as f:
        json.dump(out, f, indent=2)
    print(json.dumps(out, indent=2))
    sys.exit(0 if out["ok"] else 9)


if __name__ == "__main__":
    main()
