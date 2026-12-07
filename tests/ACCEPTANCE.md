# HistoVirOmics skill — acceptance contract

Version: 0.1.0
This document is the source of truth for acceptance. It describes observable behavior only. The tester must not read `tests/acceptance.sh`, the pipeline source, or the git history before running the checklist.

## Inputs

- `REPO`: git URL of the skill repository (a local bare clone is acceptable for CI)
- `REF`: tag or commit SHA to test
- `SLIDE`: one H&E slide (`.tif`, `.tiff`); `.svs` is Tier B and is rejected by Tier A
- `PROFILE`: `smoke` (default for acceptance) or `full`
- `WEIGHTS_SOURCE` (optional): host directory laid out as `<weights>/<model>/<file>` for offline model reuse

## Isolation

The tester works in a new `mktemp -d` with fresh `HOME`, `CLAUDE_CONFIG_DIR`, `XDG_*`, `TMPDIR`, and caches. It never writes to the developer checkout, never uses `sudo`, and never kills a process it did not start. Credentials are copied only if needed, with mode 0600; no secret is printed.

**Fresh HOME is not a fresh machine.** C1-C5 test isolation of configuration, not a host with no Python/Java/QuPath/model source. The from-zero claim requires a separate run in a fresh container/VM (no host Python, Java, R, QuPath, or `/data3` paths), or the `docker/` recipe. Record `which python3`, `which QuPath`, and the absence of host source paths in that evidence.

## Checks

### A. Preflight

| ID | Check | Pass condition | Evidence |
|---|---|---|---|
| A1 | Clean environment | all paths under one temp root; host config not visible | `env.json` |
| A2 | Toolchain recorded | `claude --version`, `git --version`, `uname -a`, `nvidia-smi` (or "no GPU"), free disk | `preflight.json` |
| A3 | Slide readable | file exists, non-zero, format recognized | `slide.json` |

### B. Install

| ID | Check | Pass condition | Evidence |
|---|---|---|---|
| B1 | Clone pinned ref | `git rev-parse HEAD` equals `REF` | `commit.txt` |
| B2 | Plugin validates | `claude plugin validate --strict` exits 0 | `validate.json` |
| B3 | Marketplace install | `claude plugin marketplace add` + `claude plugin install` exit 0; `claude plugin details histoviriomics` lists `run` | `install-marketplace.log` |
| B4 | Skills-dir fallback | separate temp home: clone the repo, symlink `<repo>/skills/run` to `~/.claude/skills/histoviriomics`, then init lists the skill (`histoviriomics`, or namespaced `histoviriomics:run` where the client namespaces skills-dir skills) | `init-skillsdir.json` |
| B5 | Skill fires | a `Skill` call for `histoviriomics:run` occurs when the tester asks to run the slide | `trace.json` |

### C. Bootstrap

| ID | Check | Pass condition | Evidence |
|---|---|---|---|
| C1 | Cold check | `bootstrap.sh --check --json` returns `ready:false` with a concrete missing list | `check-cold.json` |
| C2 | Cold install | `bootstrap.sh --install --profile smoke --json` exits 0 | `install-cold.json` |
| C3 | Warm install | second install returns `changed:false`, `downloaded_bytes:0`, exit 0 | `install-warm.json` |
| C4 | Model integrity | each model present in the local cache has a `READY` marker and SHA-256 in `state/installed.json`; missing models are listed explicitly | `models.json` |
| C5 | Disk preflight | `bootstrap.sh --install --min-free-gb 100000 --json` exits 6 with required/available GB | `disk-fail.json` |
| C6 | Full readiness | after `--install --with-all` (without weights), `bootstrap.sh --check --json` reports `ready:false` and `missing` contains only `model:*` entries; after a valid `--weights-source`, it reports `ready:true` | `ready.json` |
| C7 | No host mutation | install used no `sudo`, no `apt/yum/dnf` and left no files outside `DATA` | `install-hygiene.json` |
| C8 | GPU/torch parity | if `nvidia-smi` reports a GPU, the model venv has `torch.cuda.is_available() == True`; if the host is CPU-only, the report says so explicitly | `gpu.json` |

### D. One-slide pipeline — Tier A

Tier A covers ingest through the linked local UI. Loki/S2Omics model stages are
Tier B and are listed separately below. The four-threshold `geneXprotein`
stores and both distance variants (`lixue_wa`, `geneXprotein_wa`) are produced
by Tier A stages 62–64 and are required by D2/D3; they are not deferred.

| ID | Check | Pass condition | Evidence |
|---|---|---|---|
| D1 | Run completes | `run_slide.sh --profile smoke --resume` exits 0 | `run.json` |
| D2 | All Tier A stages | `00_ingest, 01_tissue, 10_stpath, 11_aucell, 12_gene_zarr, 20_rosie, 21_mif_zarr, 22_protein_csv, 23_protein_png, 40_qupath, 41_cell_zarr, 42_density_contours, 50_cluster, 55_roi_weights, 60_mechanical, 61_coupling, 62_lixue_wa, 63_thresholds, 64_coupling_wa, 70_moran, 80_thumbnails, 90_manifest` each have `done.json` | `stages.json` |
| D3 | Required artifacts | HE zarr, MIF zarr + CSV + protein Moran, gene zarr + pwy zarr, cell zarr + contours + `grid_{64,128,256}`, cluster zarr + four k maps, histo CSVs, `lixue/lixue.zarr` + `lixue_wa/lixue.zarr`, `geneXprotein/gene_protein_correlations.zarr` + four thresholds + `geneXprotein_wa` four stores, protein PNGs, thumbnails | `artifacts.json` |
| D4 | Zarr readable | `anndata.read_zarr` / `zarr.open` succeeds for each required zarr; obs/var/spatial present | `zarr-check.json` |
| D5 | Verify | `verify.sh --json` exits 0 and reports `ok:true` | `verify.json` |
| D6 | Resume | rerun with `--resume`; completed stages are skipped and final `verify.json` matches | `resume.json` |

### D2. Tier B — deferred model stages

These are required for the final publication release but are not part of the
Tier A acceptance result. They are reported separately as `DEFERRED` with a
reason, never as PASS without evidence.

| ID | Check | Pass condition | Evidence |
|---|---|---|---|
| T1 | Loki stage | `30_loki` writes a Loki prediction artifact and `done.json` | `loki.json` |
| T2 | S2Omics stage | `50_s2omics` consumes UNI features and writes `cluster/<slice>.zarr` + four k maps; the Tier A texture fallback must be labelled as fallback | `s2omics.json` |
| T6 | ROI actions | tissue-type/threshold ROI draws a polygon overlay and returns a timestamp | `roi.json` |

### E. Local UI

| ID | Check | Pass condition | Evidence |
|---|---|---|---|
| E1 | Server health | `GET /healthz` 200 with `ok:true, ready:true` | `health.json` |
| E2 | Module page | `GET /module?slice=<slice>` 200 and contains the Vitessce root/tab labels | `module.html` |
| E3 | Data routes | `GET /HistoVirOmics/<slice>/HE/<slice>.zarr/.zgroup` 200; a chunk request returns 206 | `http.json` |
| E4 | Screenshot | 1440×900 non-blank PNG; tab labels visible | `module.png` |
| E5 | Linked views | switching Gene/Metabolism/Texture/Cell/Coupling/Stress does not produce a JS error; at least three canvases render | `console.json`, `tabs.png` |
| E6 | Loopback only | listener bound to `127.0.0.1` | `ss.txt` |
| E7 | Clean shutdown | `serve.sh --stop` closes the port and reaps the pid | `stop.json` |
| E8 | Threshold/distance selectors | The Coupling tab exposes four thresholds × Euclidean/Wasserstein (8 views) and the Stress tab exposes Euclidean/Wasserstein; each selector switches without a JS error | `selectors.json`, `selectors.png` |
| E9 | ROI survival | a run with `--tcga-cancer BRCA` returns a completed survival payload with `n > 0` and at least one KM row | `survival.json` |
| E10 | ROI enrichment and cell metrics | `GoAnalysis.action` returns at least one BP/CC/MF term with `Description` and `p.adjust`; `SpotDistinctAnalysis.action` returns 85 pathway rows in `compareScatterData` with `group` in up/down/ns; `BoxplotAnalysis.action` returns 9 metric objects with `cellValues`/`otherValues`; `ProCellCorAnalysis.action` returns `xAxis` of 9 metrics, `yAxis` of the protein panel, and non-empty correlation rows; no JavaScript error | `roi_actions.json`, `roi_actions.png` |
| E11 | Tutorial videos | all six referenced mp4 files exist; `/healthz` reports `videos.ok:true`; each returns 200 or 206 with `video/mp4` | `health.json`, `videos.json` |
| E12 | Trajectory analysis | `FiveTypecurveAnalysis.action` for two endpoints returns the same rectangle-selected spots in either direction; `gene`, `protein`, `cell`, `metabolism` and `pressure` curves each render at least two points; no JavaScript error | `trajectory.json`, `trajectory.png` |

### F. Failure modes

| ID | Check | Pass condition |
|---|---|---|
| F1 | Missing prerequisite | exit 3 with package name and install hint |
| F2 | Bad model checksum | exit 5 with file and expected hash |
| F3 | Lock contention | exit 7, no partial writes |
| F4 | Missing slide | exit 2 with usage |

### G. Hygiene

| ID | Check | Pass condition |
|---|---|---|
| G1 | No repo mutation | `git status --porcelain` empty after the run |
| G2 | No host writes | no new files under the original `HOME` outside known logs |
| G3 | No orphans | no server/installer process remains |

## Result JSON

The tester writes `acceptance.json`:

```json
{
  "schema": "histoviriomics-acceptance/1",
  "repo": "...",
  "ref": "...",
  "commit": "...",
  "os": "...",
  "claude_version": "...",
  "slide": "...",
  "profile": "smoke",
  "checks": [
    {"id": "A1", "status": "PASS", "evidence": "env.json"},
    {"id": "E4", "status": "FAIL", "evidence": "module.png", "detail": "blank screenshot"}
  ],
  "overall": "PASS"
}
```

A check passes only with observed evidence: command, exit code, and an evidence path. "It should work" is a FAIL. The tester does not fix the skill; it reports defects.

## Independent tester brief

You are an independent acceptance tester. You did not write this skill. Work only inside a new `mktemp -d`; never write to the developer checkout. Do not read `tests/acceptance.sh` or the pipeline source before running the checklist. Do not use `sudo`. Do not print credentials. Do not kill a process you did not start. Record the exact commit SHA. At the end, return a PASS/FAIL table with one evidence path per row.
