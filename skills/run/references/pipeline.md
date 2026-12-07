# One-slide pipeline reference

This is the portable contract. The original HistoVirOmics scripts are research code with hardcoded paths; the skill runs adapted copies under a single run root.

## Runtime surfaces

| Surface | Version | Used by |
|---|---|---|
| `hv-core` | Python 3.10 | backend, zarr, plotting, orchestration |
| `hv-models` | Python 3.10, torch 2.3.1, torchvision 0.18.1, timm 1.0.28, torch_geometric 2.6.1 | STPath/STFM, GigaPath, ROSIE, Loki annotation |
| `hv-s2omics` | Python 3.10 + torch, scanpy, timm (Tier B) | S2Omics/UNI clustering |
| AUCell | Python rank-AUC implementation (R optional via `HISTOVIRIOMICS_USE_R_AUCELL=1`) | pathway scoring |
| QuPath | 0.7.0 portable bundle (bundled JRE) | cell segmentation |

GPU is strongly recommended. CPU fallback is supported but slow (ROSIE is the bottleneck).

## Stages

| Stage | Input | Output | Notes |
|---|---|---|---|
| `00_ingest` | `.tif/.tiff` (`.svs` via QuPath/Bio-Formats in Tier B) | `HE/<id>.zarr` | RGB OME-Zarr, chunks (1,256,256) |
| `01_tissue` | HE TIFF | `tissue/mask.png`, `tissue/crop.tif` | one shared Otsu mask; all models use it |
| `05_import_real` | real h5ad/CSV/OME-TIFF | compatibility gene/protein artifacts + `real_data_state.json` | optional; replaces STPath/ROSIE for declared modalities |
| `10_stpath` | cropped HE | `stpath/pred_gene_expression.h5ad`, `pred_gene_expression.csv`, `coords.npy` | 112 px tiles; GigaPath features; STFM zero-shot |
| `11_aucell` | STPath CSV + `kegg_metabolic_genesets_hsa.csv` | `auc_scores.csv` | Python rank-AUC; R AUCell optional, aucMaxRank=5% |
| `12_gene_zarr` | h5ad + AUC CSV | `gene_daixiepathway/output_adata.zarr`, `output_adata_pwy.zarr` | pwy zarr is rebuilt when its producer is unavailable |
| `20_rosie` | cropped HE | `*_ROSIE.tiff` (50 channels) | official upstream three-argument command (`evaluate_bucpu.py` memory-mapped variant when present, otherwise `evaluate.py`): `--input_dir <image> --output_dir <MIF> --model_path <weights>` |
| `21_mif_zarr` | ROSIE TIFF | `MIF/<id>_ROSIE_standard.ome.tif`, `MIF/<id>_ROSIE.ome.zarr` | standard 50-channel OME-TIFF with channel names, then OME-Zarr (Blosc zstd, 5×512×512 chunks), axes normalised to c/y/x |
| `22_protein_csv` | MIF zarr + gene zarr | `MIF_expression_dynamic_radius.csv` | 112 px square; writes the DB-compatible filename |
| `23_protein_png` | MIF zarr | `protein_png/*.png` | 50 channel images |
| `30_loki` | cropped HE | `histo/multi_region_spot_{coords,weight}.csv` | marker-set annotation path only; gene-prediction path needs missing training data |
| `40_qupath` | cropped HE | `cell/<id>_measurements.txt`, `_contours.png` | headless `QuPath script -i`; 0.5 µm/px |
| `41_cell_zarr` | measurements + contours | `cell/output_adata.zarr`, `cell_contours.zarr` | circle segmentations |
| `42_density_contours` | measurements + HE shape | `cell/grid_{64,128,256}/<id>_contour_2d.{png,zarr}` | required by `raster.json`; missing → black spatial view |
| `50_cluster` | cropped HE + STPath coords | `cluster/<id>.zarr`, `cluster/{5,8,12,15}.zarr` | Tier A H&E-texture KMeans fallback; Tier B replaces the features with S2Omics/UNI |
| `55_roi_weights` | gene zarr | `histo/multi_region_spot_{coords,weight}.csv` | tumour/immunity/mesenchyme marker scores for ROI panel |
| `60_mechanical` | gene zarr + measurements + protein CSV | `lixue/*`, `lixue_wa/*` | Euclidean + Wasserstein |
| `61_coupling` | gene zarr + protein CSV + map | `geneXprotein/*` (base + 0.1/0.3/0.5/0.7), `geneXprotein_wa/*` | local Spearman k=9 |
| `62_lixue_wa` | lixue + cell measurements | `lixue_wa/lixue.zarr` | morphology-Wasserstein neighbourhood; exploratory |
| `63_thresholds` | base geneXprotein | `geneXprotein/gene_protein_correlations_{0.1,0.3,0.5,0.7}.zarr` | string obs patched; X unchanged |
| `64_coupling_wa` | base geneXprotein + cells | `geneXprotein_wa/*_wa_{0.1,0.3,0.5,0.7}.zarr` | v2 morphology-W; exploratory |
| `70_moran` | gene/protein zarr/CSV | `top25_moran_genes.csv`, `all_proteins_moran.csv` | descriptive ranking only |
| `80_thumbnails` | HE/annotation | `suolv`, `suolve`, `zhushi_suolv` | 512/300 px |
| `90_manifest` | all outputs | `manifest.json`, `sample_summary.csv` row | verifier input |

## Portable layout

```
$RUN/
  HistoVirOmics/<slice>/        # served at /HistoVirOmics/<slice>/
  sample_gene/<slice>.csv       # optional metadata
  sample_drug/<slice>.csv
  survival/                     # optional, for ROI survival
  logs/
  state.json
  stages/<stage>/done.json
```

## Hard blockers to resolve before a fresh-machine install

1. **Gated weights**: ROSIE (`ericwu09/ROSIE`), UNI (`MahmoodLab/UNI`); GigaPath terms; STPath has no LICENSE. The installer must require `HF_TOKEN` and explicit license acceptance; it must not silently download.
2. **No orchestrator in the original code**: this repository provides one; every absolute path is replaced by `$RUN`.
3. **`.svs`**: Tier B adds `svs→TIFF` via QuPath/Bio-Formats; Tier A requires TIFF.
4. **No shared tissue crop**: add `01_tissue`; do not rely on the three different white thresholds.
5. **Spot/patch join**: STPath `spot_*` (112 px stride) and Loki `patch_*` (112 px patch, 56 px stride) need a nearest-coordinate join table; do not assume equal IDs.
6. **`output_adata_pwy.zarr` producer missing**: rebuild from `output_adata.zarr` obs pathway columns (X = pathway scores, var/_index = pathway names).
7. **AUCell/Rarr**: `11_aucell` uses the Python rank-AUC implementation by default; R AUCell is optional.
8. **Wasserstein/4-threshold coupling**: implemented in `62_lixue_wa`, `63_thresholds` and `64_coupling_wa` using the vendored R1.3 scripts. Tier A requires the `geneXprotein` base + four threshold stores, `lixue_wa`, and the four `geneXprotein_wa` stores. The underlying Wasserstein variants remain labelled exploratory in the Methods, but they are not a deferred stage.
9. **Licensing**: ROSIE CC BY-NC, Loki/S2Omics/UNI non-commercial, GigaPath terms. The skill is for academic use; do not claim commercial redistribution.

## Real-data replacement

`05_import_real` accepts a `real_data.json` manifest (gene h5ad/CSV, protein
OME-TIFF/OME-Zarr) and writes the compatibility artifacts. It rejects
out-of-crop coordinates and requires an explicit channel map when channels
cannot be matched. See `references/real-data.md`; real cell segmentation and
serial-section registration are not implemented yet.

## From-zero install

`bootstrap.sh --install --with-all` installs a user-space Python 3.10 via uv,
the core and model venvs, pinned STPath/ROSIE source checkouts, and the portable
QuPath bundle. It does not download weights (license acceptance is separate).
`bootstrap.sh --check` must report `ready:true` before `run_slide.sh`; the model
source checkouts are pinned in `skills/run/assets/sources.lock.json`, the
QuPath archive in `qupath.lock.json`, and the model dependencies in
`requirements-models.txt`. The `docker/` recipe is the reproducible alternative
when the host has no `bash`/`git`/`curl` at all.

## Runtime / disk

- One 60 Mpx slide: ~6–7 GB (MIF dominates); larger slides 10–11 GB.
- ROSIE: 2–6 h; STPath 5–15 min; Loki 5–15 min; QuPath 10–40 min; S2Omics 10–30 min; AUCell <1 min; zarr/derived 10–30 min.
- Full one-slide run: roughly 3–8 h on a 4090, depending on slide size and ROSIE.
