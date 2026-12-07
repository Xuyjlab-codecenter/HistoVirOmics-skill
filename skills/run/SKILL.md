---
name: run
description: Run the HistoVirOmics Tier A pipeline on one H&E slide (environment check/install, tissue crop, STPath, ROSIE, QuPath, AUCell, texture clustering, mechanical stress, gene–protein coupling, zarr/thumbnails), optionally importing real spatial transcriptomics/protein data instead of predictions, then launch the local linked analysis interface, including ROI survival against a TCGA cohort when `--tcga-cancer` is set. Tier B Loki/S2Omics stages are documented separately; the four coupling thresholds (0.1/0.3/0.5/0.7) × Euclidean/Wasserstein (eight views) and both mechanical-stress distances are part of Tier A. Use when the user asks to run HistoVirOmics on a slide, reproduce the HistoVirOmics UI locally, replace predicted modalities with real data, or diagnose a one-slide HistoVirOmics run.
when_to_use: Trigger phrases include "run HistoVirOmics on this slide", "build a HistoVirOmics slice", "launch the HistoVirOmics interface", "one-slide HistoVirOmics smoke test", "HistoVirOmics local UI".
argument-hint: "<slide.tif|slide.tiff> [--tcga-cancer BRCA] [--real-data real_data.json] [--out DIR] [--profile smoke|full] [--resume]"
allowed-tools: "Bash(${CLAUDE_SKILL_DIR}/scripts/bootstrap.sh *) Bash(${CLAUDE_SKILL_DIR}/scripts/install_python.sh *) Bash(${CLAUDE_SKILL_DIR}/scripts/fetch_sources.sh *) Bash(${CLAUDE_SKILL_DIR}/scripts/fetch_qupath.sh *) Bash(${CLAUDE_SKILL_DIR}/scripts/run_slide.sh *) Bash(${CLAUDE_SKILL_DIR}/scripts/verify.sh *) Bash(${CLAUDE_SKILL_DIR}/scripts/serve.sh *) Read"
license: MIT
compatibility: Linux x86_64 (tested), macOS arm64 best-effort (the automatic QuPath bundle is Linux-only). Python 3.10+ is required; bootstrap --install-python installs a user-space Python 3.10 via uv if the host has none. Native full install also needs git, curl/wget, and tar. Java/Node/R are not required for the Tier A path (QuPath bundles its JRE; AUCell has a Python implementation). GPU strongly recommended for STPath/ROSIE; CPU fallback is slow. About 40 GB free disk for the smoke profile, 90 GB for full.
metadata:
  version: "0.1.3"
  repository: "https://github.com/Xuyjlab-codecenter/HistoVirOmics-skill"
---

# HistoVirOmics one-slide runner

Arguments: `$ARGUMENTS`

The first argument is the input slide (`.tif`, `.tiff`). `.svs` is Tier B; convert it to TIFF first. Optional flags: `--tcga-cancer BRCA`, `--out DIR`, `--profile smoke|full`, `--resume`, `--data-dir DIR`, `--detach`.

## Rules that always apply

1. Use the provided scripts as the default path; do not replace them with untested ad-hoc pipelines. Supported flags (for example `--with-all`, `--install-python`, `--weights-source`) are there to adapt to the host.
2. Use `${CLAUDE_SKILL_DIR}` for scripts. Do not copy scripts elsewhere.
3. Ask the user before the first `bootstrap.sh --install` if it will download more than 1 GB. The installers are user-space (`--install-python`, `--with-models`, `--with-qupath`, `--with-weights`); never use `sudo`. If a prerequisite cannot be installed without root, report the exact package instead of attempting it.
4. Keep all durable state under the data directory. Never install a venv or weights under `${CLAUDE_SKILL_DIR}` or `${CLAUDE_PLUGIN_ROOT}`.
5. Do not delete a partial install or a run directory. Use `--repair` or `--resume`.
6. A run succeeds only when `verify.sh` exits 0. Report its JSON, the run directory, and the UI URL.
7. Do not leave the web server running after a non-interactive run. Use `serve.sh --stop` unless the user asked to keep it open.
8. Do not use WebFetch for `localhost`/`127.0.0.1`; use `curl` in Bash.
9. If an installer cannot handle the host (missing `curl`/`git`, no GPU driver, macOS QuPath), report the exact missing prerequisite or command. The user may install it; do not use `sudo`.
10. Reuse host resources when they already exist: pass `HISTOVIRIOMICS_*_PYTHON`, `HISTOVIRIOMICS_*_SRC`, or `HISTOVIRIOMICS_QUPATH` instead of reinstalling. The installers are a reproducible default, not the only way to satisfy the contract.

## Resolve the data directory

Run this block verbatim first. In a plugin install `${CLAUDE_PLUGIN_DATA}` is substituted; in a skills-directory install the fallback applies.

```bash
DATA="${CLAUDE_PLUGIN_DATA}"
[ -n "$DATA" ] || DATA="${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics"
mkdir -p "$DATA"
printf '%s\n' "$DATA"
```

Pass `--data-dir "$DATA"` to every script.

## 1. Check readiness

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/bootstrap.sh" --check --data-dir "$DATA" --json
```

If `"ready": true`, go to step 2.

Otherwise report the `missing` array and the disk requirement, then install after the user agrees. The installer is user-space and never uses sudo:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/bootstrap.sh" --install --with-all --data-dir "$DATA" --profile smoke --json
```

`--with-all` installs a user-space Python 3.10 (only if no 3.10/3.11/3.12 exists), the core venv, the Tier A model venv (torch/timm/torch_geometric), pinned STPath/ROSIE source checkouts, and the portable QuPath bundle. It does **not** download model weights, because they need license acceptance.

Model weights are licensed separately. Either reuse a local model cache:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/bootstrap.sh" --install --with-weights --data-dir "$DATA" --profile smoke --weights-source /path/to/weights --json
```

or download them after accepting the licenses (needs `HF_TOKEN` for gated models):

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/bootstrap.sh" --install --with-weights --data-dir "$DATA" --profile smoke --accept-license --json
```

After installing, run `bootstrap.sh --check --json` again. **If `ready` is still false, stop and report `missing`; do not start step 2.** The most common remaining items are gated ROSIE weights (`HF_TOKEN` + license acceptance), a user-provided QuPath path on macOS, or a model source checkout that the network could not fetch.


## 2. Ask for the cancer type, then run one slide

The ROI survival module needs a TCGA cohort. Before running, ask the user:

> "What cancer type is this slide? Please give a TCGA code (for example BRCA, KIRC, LUAD, COAD, PRAD)."

Pass the answer as `--tcga-cancer`. If the user does not know or the cohort is not in `references/survival.md`, run without it and tell them ROI survival will be unavailable; do not guess.

Optional metadata flags populate the local one-row metadata table and never include patient-level fields: `--primary-site`, `--disease-type`, `--preservation`, `--source`. The skill does not bundle clinical tables; the local server builds this one-row table from the run configuration.

The tissue-crop stage auto-detects micrometres per pixel (mpp) from TIFF metadata. After the first `00_ingest`/`01_tissue` pass, read `HistoVirOmics/<slice>/tissue/crop.json`: if `mpp_source` starts with `default`, the slide had no usable metadata. In that case ask the user for the mpp and rerun with `--mpp <value>`; do not silently accept the 0.5 µm/px fallback for a quantitative run.

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/run_slide.sh" --slide SLIDE --tcga-cancer BRCA --out "$DATA/runs/one-slide" --data-dir "$DATA" --profile smoke --resume --json
```

Long runs (ROSIE/STPath/QuPath) can take hours; run this command in the background with your agent's own background-execution facility and poll `stages/*/done.json` or `logs/*.log`.

Stages: `00_ingest`, `01_tissue`, `05_import_real`, `10_stpath`, `11_aucell`, `12_gene_zarr`, `20_rosie`, `21_mif_zarr`, `22_protein_csv`, `23_protein_png`, `40_qupath`, `41_cell_zarr`, `42_density_contours`, `50_cluster`, `55_roi_weights`, `60_mechanical`, `61_coupling`, `62_lixue_wa`, `63_thresholds`, `64_coupling_wa`, `70_moran`, `80_thumbnails`, `90_manifest`. Each stage writes `stages/<name>/done.json`; `--resume` skips completed stages (marker-based).

## 2a. GPU / torch preflight (do this before a predicted run)

If `nvidia-smi` shows a GPU, the model venv must have a CUDA-enabled torch. Do not assume the host Python or another project's environment is visible to the skill; the skill uses its own venv.

```bash
"$DATA/venvs/models/bin/python" - <<'PY'
import torch
print(torch.__version__, torch.cuda.is_available(), torch.version.cuda, torch.cuda.device_count())
PY
```

- If `torch.cuda.is_available()` is `True`, continue.
- If it is `False` while `nvidia-smi` works, the venv has a CPU-only wheel. Reinstall the CUDA wheel before ROSIE:

```bash
"$DATA/venvs/models/bin/pip" install \
  --index-url https://download.pytorch.org/whl/cu121 \
  --force-reinstall \
  torch==2.3.1 torchvision==0.18.1
```

- Do not silently run ROSIE on CPU when a GPU is present: the CUDA checkpoint will fail to deserialize without `map_location`, and a CPU run can take hours.
- If the host has no GPU, say so explicitly; CPU ROSIE needs `map_location='cpu'` and a reduced smoke input, and is not a quick smoke test.

## 2b. Real data instead of predictions (optional)

If the user has real spatial transcriptomics and/or multiplex protein data, pass
a manifest with `--real-data`:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/run_slide.sh" --slide SLIDE \
  --real-data /path/to/real_data.json \
  --out "$DATA/runs/one-slide" --data-dir "$DATA" --profile smoke --resume --json
```

`05_import_real` converts the declared modalities and writes
`real_data_state.json`; `10_stpath` and/or `20_rosie` skip themselves. The
manifest must declare coordinates, gene IDs/normalization, and protein channel
mapping. Read `references/real-data.md` for the schema.

Do not promise "any format". Supported readers are h5ad/CSV for genes and
OME-TIFF/OME-Zarr for protein; other formats need a new reader. If the manifest
is missing coordinate-space or channel-map information, stop and ask for it
instead of guessing.

## 3. Verify

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/verify.sh" --run "$DATA/runs/one-slide" --json
```

The verifier checks the required zarr/CSV/HTML artifacts, zarr readability, and the frontend contract. Exit 0 is required.

## 4. Serve the local interface

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/serve.sh" --run "$DATA/runs/one-slide" --data-dir "$DATA" --detach --json
bash "${CLAUDE_SKILL_DIR}/scripts/serve.sh" --status --data-dir "$DATA" --json
```

`serve.sh` writes `$DATA/state/web.json` with `pid`, `host`, `port`, `url`, `health`. It binds `127.0.0.1` by default. Report the URL to the user. In the interface, the Coupling tab exposes a Euclidean/Wasserstein distance submenu and four thresholds (0.1/0.3/0.5/0.7); the Stress tab exposes Euclidean/Wasserstein. Confirm both distance selectors switch without a JavaScript error. ROI GO enrichment, the nine cell-metric boxplots, and the protein–cell correlation heatmap are computed locally by the compatibility server from the run artifacts; R is not required.

Stop it when done unless the user wants it left open:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/serve.sh" --stop --data-dir "$DATA" --json
```

## 5. Report

Return:

- run id and run directory;
- `verify.json`;
- `web.json` if served;
- the first failing check and its log path, if any;
- the exact slide path and profile used.

## Troubleshooting

- Exit 3: missing prerequisite. Run `bootstrap.sh --check --json` and report the `missing` array; do not bypass it with ad-hoc installs.
- Exit 5: checksum mismatch. Re-run `bootstrap.sh --install --weights-source <cache> --json` or download the affected model again.
- Exit 6: disk shortfall. Report required vs available; do not delete user files.
- Exit 7: another bootstrap holds `$DATA/state/bootstrap.lock`. Wait for it to finish.
- UI 404 for `/HistoVirOmics/<slice>/...`: check `verify.sh` and `$DATA/state/web.json`.
- Browser blank: confirm the server is on `127.0.0.1`; probe `/healthz` and `/module?slice=<slice>` with `curl` in the same Bash call.

Read `references/pipeline.md` only when a stage fails; read `references/ui-contract.md` only when the UI does not render.
