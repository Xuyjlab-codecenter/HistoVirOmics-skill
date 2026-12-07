# Local UI contract

The local server must reproduce the production `module.html?slice=<id>` interface with the same Vitessce bundle and the same `.action` response shapes.

## Routes

| Route | Serves |
|---|---|
| `/`, `/home.html`, `/module.html`, `/analysis.html`, `/download.html`, `/help.html` | converted static HTML |
| `/css/*`, `/js/*`, `/plugins/*`, `/favicon.ico` | `frontend/` |
| `/data/*` | `frontend/data/` (global CSV/static/thumbnail) |
| `/HistoVirOmics/*` | `$RUN/HistoVirOmics/` with HTTP Range/206 and correct MIME |
| `/zhushi_suolv/*` | `$RUN/zhushi_suolv/` |
| `POST /GetSpotsinfo.action` etc. | compatibility backend |

MIME requirements: `.mjs` and `.js` as JavaScript; `.zarr` metadata/chunks as `application/octet-stream`; OME-Zarr multiscale `0..4` readable; Range requests must return 206.

## Per-slice data

```
<slice>/
  HE/<slice>.zarr
  MIF/<slice>_ROSIE.ome.zarr
  MIF/MIF_expression_dynamic_radius.csv
  MIF/all_proteins_moran.csv
  protein_png/<50 names>.png
  cell/output_adata.zarr
  cell/cell_contours.zarr
  cell/<slice>_measurements.txt
  cell/<slice>_contours.png
  cell/grid_{64,128,256}/<slice>_contour_2d.zarr
  cell/grid_{64,128,256}/<slice>_3d_interactive.html
  cluster/<slice>.zarr
  cluster/{5,8,12,15}.zarr
  gene_daixiepathway/output_adata.zarr
  gene_daixiepathway/output_adata_pwy.zarr
  gene_daixiepathway/top25_moran_genes.csv
  geneXprotein/gene_protein_correlations.zarr
  geneXprotein/gene_protein_correlations_{0.1,0.3,0.5,0.7}.zarr
  geneXprotein_wa/gene_protein_correlations_wa_{0.1,0.3,0.5,0.7}.zarr
  lixue/lixue.zarr + 3D HTML + scores CSV
  lixue_wa/lixue.zarr + 3D HTML + scores CSV
  histo/multi_region_spot_{coords,weight}.csv
  three_histo_area_<timestamp>.zarr   (writable, generated)
```

## Threshold and distance controls

| Module | Control | Values | Data path |
|---|---|---|---|
| Coupling | Four correlation thresholds | 0.1, 0.3, 0.5, 0.7 (plus the unfiltered default) | `geneXprotein/gene_protein_correlations_{0.1,0.3,0.5,0.7}.zarr` |
| Stress | Distance selector | Euclidean, Wasserstein | `lixue/lixue.zarr`, `lixue_wa/lixue.zarr` |

The Coupling selector is rendered as threshold buttons in `geneXprotein`; the Stress selector is rendered from `LIXUE_DISTANCE_OPTIONS`. Both must switch without a full page reload and without a JavaScript error. The Wasserstein coupling stores (`geneXprotein_wa/...`) are written by `64_coupling_wa`; expose them only if a coupling-distance selector is enabled.

## Actions

| Action | Request | Response |
|---|---|---|
| `GetSpotsinfo` | `sliceid` | `{data:"<[{x,y}]>", patientInfo:"<[{mutation_status,...},{drug_status,...}]>"}` |
| `StatisticBoxplot` | `slice` | `{data:"<{data:{cluster5,cluster8,cluster12,cluster15}}>"}`; each cluster has `metric_names`, `echarts_series`, `outliers_series`, `test_results` |
| `LoadHistoBoxAnalysis` | `histo_type, threshold, slice_name` | `{data:"<{data:'<timestamp>'}>"}`; writes `three_histo_area_<timestamp>.zarr` |
| `FiveTypecurveAnalysis` | `slice, start, end` | `{data:"<{normal_distances, exp_array, pro_array, spot_mean_mat, metabolism_array, pressure_array}>"}`; spots are those inside the 160-px rectangle between the two endpoints, ordered along the trajectory, as in the production backend |
| `SpotDistinctAnalysis` | `taskId, sliceid, taridsjson` | `{data:"<{sigData,volcanoData,compareScatterData}>", deprodata:"<{code:0,data:{pointsAll:[]}}>"}` |
| `GoAnalysis` | `taskId, slice, geneJson` | `{data:"<[{ID,Description,pvalue,p.adjust,geneID,Count,type,GeneRatio,BgRatio}]>"}`; `type` is BP/CC/MF |
| `SurvivalAnalysis` | `taskId, tcga_cancer, geneJson` | `{status:"running", taskId}`; starts a background job. `tcga_cancer` may be omitted; the backend falls back to `config.json` (`--tcga-cancer`). |
| `CheckSurvivalStatus` | `taskId` | `{status:"running"}` or `{status:"completed", data:{success, can_plot, message, data:{survival:[...], p_value, cut_method, cut_value, group_counts, ...}}}` |
| `BoxplotAnalysis` | `taskId, sliceid, cellJson` | `{data:"<[9 objects {colIndex,colName,cellValues,otherValues,p_value,log2FC}]>"}` |
| `ProCellCorAnalysis` | `taskId, slice, spotRadius, spot` | `{data:"<{xAxis,yAxis,data:[{x,y,p_value,correlation,xName,yName,significant}],correlationType,pAdjustMethod}>"}` |
| `cancelTask` | `taskId` | any ack |
| `downloadSlice` | `slice` | binary archive |

The GO, boxplot and protein–cell actions are implemented in Python by the
local compatibility server, so R/clusterProfiler is not required. GO uses the
bundled Enrichr libraries in `skills/run/assets/go/`; the nine cell metrics and
the protein–cell Spearman/BH analysis read the run's QuPath measurements and
MIF tables directly.

## Survival data

ROI survival requires a TCGA cohort. The backend reads `tcga_cancer` from the
request (or `config.json`), maps the ROI up-genes to Ensembl IDs, downloads the
cohort from `jiang-tao1/HMU-HVO-tcga-requirements` when no local
`survival/` tree exists, and returns Kaplan–Meier rows plus a log-rank P value.
Ask the user for the cohort code before the run; see `references/survival.md`.

## Frontend conversion

- Remove the JSP page directive.
- Replace `${pageContext.request.contextPath}` with `""`.
- Rewrite `.jsp` links to `.html`.
- Remove Matomo blocks (offline).
- Patch `js/moduleconfig.js`:
  `const base_sourceport = (window.__HV_ORIGIN__ || (location.origin + "/"));`
- Keep the custom Vitessce bundle and its load order. The bundle calls the global `SpotDistinctAnalysis(o)` on lasso selection; provide a no-op stub if the action is not implemented.

## Known frontend traps

- `plugins/vitessce/dist/vitessce-local.es.js` imports sibling `.mjs` chunks; the server must serve `.mjs` as JavaScript.
- `base_dir` is derived from `base_sourceport`; if the app and data are on different origins, patch it or set `window.__HV_ORIGIN__`.
- `cell/<slice>_measurements.txt` is ~27 MB and is fetched at boot with retries; a missing file leaves Statistics partially blank but does not block the Vitessce views.
- `data/suolve/<slice>.png` is loaded by the czload animation; generate it.
- `three_histo_area_*.zarr` is generated on demand and must be writable/served from the same URL tree.
