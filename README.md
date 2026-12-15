# HistoVirOmics one-slide skill

Run the HistoVirOmics pipeline on one H&E slide and open the linked HistoVirOmics analysis interface locally.

## Features

- **Virtual spatial transcriptomics and proteomics** from one H&E slide (STPath + ROSIE, frozen weights).
- **Tissue and cell morphology**: tissue cropping, QuPath cell segmentation, H&E texture clustering, cell-density contours and mechanical stress.
- **Pathway and coupling analysis**: AUCell metabolic pathway scoring, gene–protein co-coupling with four thresholds (0.1/0.3/0.5/0.7) × Euclidean/Wasserstein, Moran's I and ROI weights.
- **Local interactive interface**: synchronized multi-layer viewing, ROI-level differential analysis, protein–cell heatmaps, GO enrichment, survival analysis against TCGA cohorts and candidate drug prioritization.
- **Portable skill workflow**: install/check, run one slide, verify all artifacts and serve the local UI; supports importing real spatial transcriptomics/protein data.
- **Cross-harness**: Claude Code, DeepSeek Harness (DSH) and Codex, including Windows via host adaptation or WSL2.

## Quick start

Claude Code:

```bash
claude plugin marketplace add Xuyjlab-codecenter/HistoVirOmics-skill
claude plugin install histoviriomics@histoviriomics
```

Then run on a slide:

```text
/histoviriomics:run /path/to/slide.tif
```

The first run checks the environment and asks before any download >1 GB; model weights are downloaded only after license acceptance. For manual installation, DSH/Codex paths, Windows PowerShell commands, flags and troubleshooting, see [`skills/run/SKILL.md`](skills/run/SKILL.md).

A test slide is included:

```text
/histoviriomics:run examples/example_HE_7895x3589_0.79um.tif
```

## Requirements

Linux x86_64 (tested), macOS arm64 (best effort), Windows via host adaptation or WSL2; Python 3.10+; NVIDIA GPU strongly recommended; ~40 GB free disk for the smoke profile. See [`skills/run/SKILL.md`](skills/run/SKILL.md) for details.

## License

MIT for the skill code; model weights, QuPath and the HistoVirOmics frontend retain their original licenses (see `THIRD_PARTY_LICENSES.md`).
