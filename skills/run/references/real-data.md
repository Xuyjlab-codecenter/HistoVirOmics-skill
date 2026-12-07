# Real-data import contract

Use this when a user wants real spatial transcriptomics or real multiplex
protein data to replace the STPath / ROSIE predictions for one slide.

```bash
bash skills/run/scripts/run_slide.sh \
  --slide H&E.tif \
  --real-data real_data.json \
  --out "$DATA/runs/one-slide" \
  --data-dir "$DATA" \
  --profile smoke --resume --json
```

`05_import_real` runs after `01_tissue`, writes the compatibility artifacts,
and marks the modalities in `real_data_state.json`. `10_stpath` and/or
`20_rosie` skip themselves when their prediction is replaced. The remaining
stages (`11`, `12`, `21`, `22`, `23`, downstream) run unchanged.

## Manifest

```json
{
  "schema": "histoviriomics-real-data/1",
  "slice": "case123",
  "gene": {
    "path": "gene.h5ad",
    "format": "h5ad",
    "coordinate_space": "crop_pixels",
    "normalization": "log1p_cp10k",
    "gene_id_type": "symbol",
    "species": "human"
  },
  "protein": {
    "path": "protein.ome.tif",
    "format": "ome-tiff",
    "channel_map": "channels.csv",
    "coordinate_space": "crop_pixels"
  }
}
```

Only include `gene` and/or `protein`. If a block is omitted, the corresponding
prediction stage still runs (hybrid mode).

## Gene input

Preferred: AnnData `.h5ad`.

| Field | Meaning |
|---|---|
| `X` | spots/cells × genes, numeric, non-negative |
| `obs_names` | unique spot/cell IDs |
| `var_names` | gene symbols (default) or Ensembl IDs |
| `obsm["spatial"]` | N × 2 coordinates |
| `var["gene_symbol"]` | required when `gene_id_type` is `ensembl` and no `gene_map` is supplied |

CSV fallback requires `format: "csv"` plus a separate `spatial` CSV path:

```json
"gene": {
  "format": "csv",
  "path": "gene_expression.csv",
  "spatial": "spatial.csv",
  "coordinate_space": "crop_pixels"
}
```

`gene_expression.csv` is spots × genes with the first column as spot ID;
`spatial.csv` is spot ID, x, y.

The importer writes:

```text
stpath/pred_gene_expression.h5ad
stpath/pred_gene_expression.csv
stpath/pred_coords.csv
```

The compatibility names are intentional: stages 11 and 12 already read them,
and `adata.uns["source"] = "real"` records the provenance.

Normalization is not silently changed. Supply values in the normalization
declared in the manifest. AUCell uses ranks, but downstream coupling and
thresholds are not calibrated for arbitrary real distributions.

## Protein input

Supported formats: OME-TIFF and OME-Zarr. The array must be `C × Y × X`.

Channel names are read from OME metadata (`<Channel Name="...">`) or supplied
through `channel_map`:

```csv
source,canonical
0,DAPI
1,CD45
2,PanCK
3,Vimentin
4,aSMA
```

`source` can be an index or an exact source channel name. `canonical` must be
one of the 50 HistoVirOmics channel names. If the source has no channel names and
exactly 50 channels, set `"assume_canonical_order": true` only when you know the
order is the canonical HistoVirOmics order; otherwise the importer refuses. Missing canonical channels are
written as zeros; extra source channels are ignored. The importer writes
`MIF/<slice>_ROSIE.tiff` with 50 pages, so the existing `21_mif_zarr`,
`22_protein_csv` and `23_protein_png` stages work unchanged.

The map is validated against the image, not just against the list of names:

- a source index outside the image is an error
- two sources mapped to the same canonical channel is an error
- a mapped source plane that is entirely zero is an error, because this is the
  signature of a map written against the wrong channel order. The error names
  the zero planes and the actually non-zero source channels. If a blank marker
  is genuinely expected, set `"allow_empty_channels": true`.

`real_data_state.json` reports the applied `mapped` pairs and any
`unmapped_nonzero_sources` (non-zero source planes that were ignored).

If the image is not already on the H&E crop grid, supply either:

```json
"crop_box": [x0, y0, x1, y1]
```

or set `"resize": true` to bilinear-resize the whole image to the crop. For
more general registration, pre-register the image and pass `coordinate_space:
"crop_pixels"` with matching dimensions.

## Coordinate spaces

| Value | Meaning |
|---|---|
| `crop_pixels` | already in `tissue/crop.json` pixel coordinates |
| `he_pixels` | H&E full-slide pixel coordinates; importer subtracts the crop box |
| `microns` | physical microns; importer divides by `mpp` (manifest or crop) and subtracts the crop box |

Optional `transform` is a 2×3 affine matrix mapping input coordinates to H&E
full-slide pixels. Optional `flip_x` / `flip_y` are applied after the transform.

The importer rejects coordinates outside the H&E crop instead of silently
zeroing them. This is the same class of error as the fixed `22_protein_csv`
width/height bug.

## Deliberate non-goals

- **Real cell segmentation** is not imported yet. Leave the `cell` block out and
  QuPath still segments the H&E. A real cell table would need to supply the
  QuPath-compatible columns and a contour PNG.
- **Serial-section registration / non-rigid alignment** is not inferred. Provide
  a pre-registered image or a transform.
- **Any arbitrary format** is not promised. Add a reader for a new format and
  keep the manifest contract.
- **Biological normalization/threshold calibration** is not automatic. Real
  values are imported as supplied; the downstream `geneXprotein` threshold and
  mechanical scores are not recalibrated.

## Validation performed

`05_import_real` checks:

- coordinates are finite and inside the H&E crop
- gene names are non-empty and unique
- protein channel mapping is known, in range, one-to-one, and does not map an
  all-zero source plane (unless `allow_empty_channels` is set)
- output protein is not all zero
- source formats/shapes are readable

`90_manifest` still checks artifact existence and zarr readability. It does not
prove biological correctness; inspect the reported `present_channels` and
coordinate bounds before trusting a hybrid run.
