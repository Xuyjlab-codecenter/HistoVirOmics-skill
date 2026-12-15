# HistoVirOmics one-slide skill

Run the HistoVirOmics pipeline on one H&E slide and open the same linked analysis interface locally.

## What it does

Given one H&E slide (`.tif`/`.tiff`; `.svs` needs conversion to TIFF first), the skill:

1. installs a user-space Python 3.10 via uv when needed, creates the core and model venvs, fetches pinned STPath/ROSIE source code, installs a portable QuPath, and downloads model weights after license acceptance;
2. runs tissue cropping, STPath, ROSIE, QuPath segmentation, AUCell pathway scoring, H&E texture clustering, mechanical stress, gene–protein coupling, Moran's I, density contours, ROI weights, and zarr/thumbnail conversion;
3. verifies every artifact;
4. starts a local server that serves the HistoVirOmics frontend and the generated slice with HTTP Range support;
5. prints the local URL and a verification report. The Coupling tab exposes a Euclidean/Wasserstein distance submenu and the four thresholds; the Stress tab exposes Euclidean/Wasserstein.

The local interface includes ROI survival analysis. On a non-TCGA slide, the agent asks for the TCGA cohort code (e.g. BRCA) and the backend downloads the matching clinical/FPKM files from the public HuggingFace dataset `jiang-tao1/HMU-HVO-tcga-requirements` (see `skills/run/references/survival.md`).

If HuggingFace is slow or blocked, pre-download the three files into a local tree (`survival/TCGA/<COHORT>_clin.txt`, `survival/gene_FPKM_exp/<COHORT>_exp.txt`, `survival/hgnc_to_ensembl.tsv`) and set `HISTOVIRIOMICS_SURVIVAL_ROOT` to that tree before `serve.sh`; the server also reuses an existing HuggingFace cache without a network request. Otherwise set `HTTPS_PROXY`/`ALL_PROXY` in the server environment if the network requires a proxy.

ROI analyses in the same interface run locally without R: GO biological process, cellular component and molecular function over-representation use bundled Enrichr gene-set libraries; the nine QuPath cell metrics compare selected cells with the rest of the section by two-sided Wilcoxon rank-sum test; the protein–cell heatmap reports Spearman correlations with BH FDR.

All tutorial videos used by the home, module and help pages are bundled under `frontend/data/static/Help_show/` and `frontend/data/static/Analysis_show/`; a normal clone or plugin install serves them locally, and no separate video download is required.

Patient-level clinical data are not bundled in this repository or the skill. The local server exposes a one-row, patient-free metadata table built from the run's `--primary-site`, `--disease-type`, `--preservation`, `--source` and `--tcga-cancer` values; the clinical columns are blank by design. A production deployment may serve a fuller metadata table separately.

Tier B stages (Loki annotation and real S2Omics/UNI clustering) are tracked
separately in `tests/ACCEPTANCE.md` and are not claimed as complete by the
Tier A acceptance run. The coupling module exposes four thresholds (`0.1`, `0.3`, `0.5`, `0.7`) ×
Euclidean/Wasserstein (eight views), and the mechanical-stress module exposes
both distance variants; all are part of Tier A and are selectors in the local
interface.

## Install

Primary (marketplace):

```bash
claude plugin marketplace add Xuyjlab-codecenter/HistoVirOmics-skill
claude plugin install histoviriomics@histoviriomics
```

Fallback (skills directory), after cloning anywhere:

```bash
git clone --depth 1 https://github.com/Xuyjlab-codecenter/HistoVirOmics-skill.git ~/histoviriomics-skill
mkdir -p ~/.claude/skills
ln -s ~/histoviriomics-skill/skills/run ~/.claude/skills/histoviriomics
```

Then in a Claude Code session:

```text
/histoviriomics:run /path/to/slide.tif
```

The first run asks before downloading more than 1 GB. Durable state lives in `${CLAUDE_PLUGIN_DATA}` (plugin) or `${XDG_DATA_HOME:-~/.local/share}/histoviriomics` (skills-dir fallback), never in the plugin directory.

### DSH, Codex and Windows

`skills/run/` is a folder-based skill: `SKILL.md` must sit directly inside the installed skill folder (do not nest it one level deeper). Install the contents of `skills/run/` at:

| Harness | Skill folder |
|---|---|
| DSH (DeepSeek Harness) | `$DSH_HOME\skills\histoviriomics` (default `%USERPROFILE%\.dsh\skills\histoviriomics`) or `$DSH_AGENTS_HOME\skills\histoviriomics` (default `%USERPROFILE%\.agents\skills\histoviriomics`); project scope `.dsh\skills\histoviriomics` or `.agents\skills\histoviriomics` |
| Codex | `$CODEX_HOME\skills\histoviriomics` (default `%USERPROFILE%\.codex\skills\histoviriomics`) or `%USERPROFILE%\.agents\skills\histoviriomics`; project scope `.codex\skills\histoviriomics` or `.agents\skills\histoviriomics` |

On Windows, use the PowerShell path-resolution block in `skills/run/SKILL.md` and either run the existing bash scripts through WSL2/Git Bash or let the agent adapt the host/orchestration layer to native Windows as described under "Host adaptation" in `SKILL.md`. The algorithms, pinned versions, checksums, license gates, artifact schema and verifier acceptance rules stay unchanged. DSH uses `$DSH_HOME\data\histoviriomics` and Codex uses `$CODEX_HOME\histoviriomics` as durable data directories unless `--data-dir` is passed explicitly.

## Requirements

- Linux x86_64 (tested) or macOS arm64 (best effort); Windows 10/11 native (agent may adapt the host/orchestration layer; see Host adaptation in skills/run/SKILL.md) or via WSL2
- Python 3.10+; if missing, `bootstrap.sh --install-python` installs a user-space Python 3.10 via uv (no sudo)
- NVIDIA GPU strongly recommended (STPath/ROSIE); CPU fallback is supported but slow. Before a predicted run, check `$DATA/venvs/models/bin/python -c "import torch; print(torch.cuda.is_available())"`. If a GPU is present but this is `False`, reinstall the CUDA wheel (`--index-url https://download.pytorch.org/whl/cu121 --force-reinstall torch==2.3.1 torchvision==0.18.1`); a CPU-only wheel makes ROSIE fail on CUDA checkpoints and turns a smoke run into hours of CPU work.
- ~40 GB free disk for the smoke profile, ~90 GB for full
- `git`, `curl` or `wget`, and `tar` for the user-space downloads
- Java/Node/R are not required for the Tier A path (QuPath bundles its JRE; AUCell has a Python implementation)

Model weights are downloaded from their official sources and keep their original licenses. They are not bundled in this repository. `bootstrap.sh --weights-source <dir>` reuses a pre-populated `<dir>/<model>/<file>` cache offline.

## From zero

On a machine with no Python/QuPath/model checkout (user-space, no sudo):

```bash
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
bash skills/run/scripts/bootstrap.sh --install --with-all --data-dir "$DATA" --json
bash skills/run/scripts/bootstrap.sh --install --with-weights --accept-license --data-dir "$DATA" --json
```

The first command installs Python 3.10 (via uv), the core and model venvs, pinned STPath/ROSIE sources, and QuPath. The second downloads licensed weights; gated ROSIE/GigaPath weights need `HF_TOKEN` and license acceptance. On a CPU-only host the installer selects the small CPU torch wheel automatically; override with `HISTOVIRIOMICS_TORCH_INDEX_URL` if needed. Run `bootstrap.sh --check --json` afterwards and require `"ready": true` before `run_slide.sh`. Existing checkouts can be reused by setting `HISTOVIRIOMICS_STPATH_SRC` / `HISTOVIRIOMICS_ROSIE_SRC` (and `HISTOVIRIOMICS_QUPATH` for QuPath) instead of downloading.

## Bundled example slide

A 7,895 × 3,589 H&E crop (0.7903 µm/pixel) is included for a smoke run:

```bash
/histoviriomics:run examples/example_HE_7895x3589_0.79um.tif
```

The TIFF is losslessly Deflate-compressed (pixel-identical to the source),
contains no patient identifiers in its metadata, and is intended only as a
pipeline test input. See `examples/README.md`.

## Physical pixel size (mpp)

The tissue-crop stage reads the slide's micrometres-per-pixel value from TIFF metadata (ImageJ `unit=` / `XResolution`, Aperio `MPP =`, or standard TIFF resolution tags). If no usable value is present it falls back to 0.5 µm/px and records `"mpp_source": "default (no TIFF mpp; pass --mpp)"` in `tissue/crop.json`. Pass `--mpp <value>` to override; the crop stage and downstream physical coordinates then use that value.

## Real data instead of predictions

Pass `--real-data real_data.json` to `run_slide.sh` to use real spatial
transcriptomics (`.h5ad` or expression/spatial CSV) and/or real multiplex
protein (OME-TIFF/OME-Zarr) instead of STPath/ROSIE predictions. The importer
requires explicit coordinate space, gene identifiers/normalization, and a
protein channel map; it rejects coordinates outside the H&E crop instead of
silently zeroing them. See `skills/run/references/real-data.md`.

This is a first version: real cell segmentation and serial-section
registration are not imported yet, and "any format" is not claimed.

## Repository layout

```text
.claude-plugin/          plugin + marketplace manifests
skills/run/SKILL.md      the agent-facing contract
skills/run/scripts/      bootstrap.sh, install_python.sh, fetch_sources.sh,
                         fetch_qupath.sh, run_slide.sh, verify.sh, serve.sh
skills/run/assets/       core/model requirements, source/QuPath/model locks,
                         STPath gene vocabulary
skills/run/references/   pipeline.md, ui-contract.md, troubleshooting.md
pipeline/                portable wrappers around the original HistoVirOmics scripts
frontend/                trimmed WebContent + JSP→HTML conversion
backend/                 Starlette compatibility server for the .action endpoints
docker/                  optional from-zero container recipe
examples/                example H&E slide for a smoke run
docs/                    zero-environment install notes
evals/                   plugin eval case
tests/                   ACCEPTANCE.md (acceptance contract)
```

## Acceptance

The published acceptance contract is `tests/ACCEPTANCE.md`. It must be run by an independent agent with a fresh context and a fresh `HOME`; a *from-zero* claim additionally requires a fresh container/VM or the `docker/` recipe, because fresh HOME does not remove host Python/QuPath/model sources. The agent records a PASS/FAIL table with one evidence path per row and does not read the implementation before running the checklist.

## Authors

HistoVirOmics (Xuyjlab-codecenter) and [chenzhe-tj](https://github.com/chenzhe-tj).

## License

Skill code: MIT. Model weights, QuPath, and the HistoVirOmics frontend retain their original licenses; see `THIRD_PARTY_LICENSES.md`.
