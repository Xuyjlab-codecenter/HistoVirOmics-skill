# Implementation status

Updated: 2026-11-26

## Tier A — one-slide pipeline and local UI

Working end to end on `/tmp/slide_test.tif` (2000×2000 kidney H&E crop):

- `00_ingest`, `01_tissue`, `10_stpath` (289 spots × 15,414 genes), `11_aucell` (85 KEGG pathways), `12_gene_zarr`
- `20_rosie` (official `evaluate.py` command), `21_mif_zarr` (standard OME-TIFF + Blosc-Zstd OME-Zarr), `22_protein_csv`, `23_protein_png`
- `40_qupath` (4,860 cells), `41_cell_zarr`, `42_density_contours` (`grid_64/128/256`)
- `50_cluster` (H&E texture KMeans, k=5/8/12/15), `55_roi_weights` (tumour/immunity/mesenchyme)
- `60_mechanical` (`lixue`), `61_coupling` (53 pairs), `70_moran` (gene + protein Moran's I)
- `62_lixue_wa`, `63_thresholds` (0.1/0.3/0.5/0.7), `64_coupling_wa` (base + four thresholds)
- `80_thumbnails`, `90_manifest` (existence + zarr readability)

Local UI: `/module.html?slice=<id>` loads the same six linked views and Statistics panel; H&E render was fixed by generating the density-contour zarrs required by `raster.json`. `/module` is an alias.

Environment: `bootstrap.sh --check/--install` can create a user-space Python 3.10 via uv (`--install-python`), the core venv from `requirements-core.txt`, the Tier A model venv from `requirements-models.txt` (`--with-models`), pinned STPath/ROSIE checkouts (`--with-sources`), and portable QuPath (`--with-qupath`). `--with-all` runs the runtime installers; weights are still linked from `--weights-source` or downloaded via `weights.sh` after license acceptance. SHA-256 is checked and interpreters are recorded in `state/interpreters.json`. The container recipe in `docker/` is the reproducible zero-host path.

## Tier B — deferred model stages

- `30_loki.py` is implemented against a local Loki runner/atlas; it is not in the default stage list yet.
- `50_s2omics.py` runs the vendored S2Omics/UNI script when source, UNI checkpoint and interpreter are available; otherwise it delegates to the texture KMeans fallback and labels `mode: texture_fallback`.
- `LoadHistoBoxAnalysis`, `FiveTypecurveAnalysis` and `SpotDistinctAnalysis` are implemented; `GoAnalysis`, `BoxplotAnalysis` and `ProCellCorAnalysis` still return empty compatibility payloads.
- Tier B acceptance rows T1/T2/T6 are deferred in `tests/ACCEPTANCE.md`.

## Known constraints

- `.svs` input is not supported yet; convert to TIFF or use a TIFF crop. `run_slide.sh` rejects `.svs` before starting.
- Native `--with-sources` clones pinned STPath/ROSIE checkouts; on a network that blocks GitHub/GitLab, set `HISTOVIRIOMICS_*_SRC` to a local checkout or use the container.
- ROSIE runs the upstream `evaluate.py --input_dir ... --output_dir ... --model_path ...` command unchanged; a 2000×2000 crop takes roughly 1–3 hours on this shared host.
