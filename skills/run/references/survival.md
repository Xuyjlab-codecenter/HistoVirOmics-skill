# ROI survival analysis

The survival tab takes the up-regulated genes from the selected ROI, scores each
TCGA sample with a mean z-scored gene-set score (a portable approximation of
the production AUCell score), splits at the median, and plots
Kaplan–Meier curves with a log-rank P value. It is an exploratory association
analysis, not a validated clinical model.

## Cancer type is required

Ask the user for the TCGA cohort code before the run and pass it to
`run_slide.sh`:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/run_slide.sh" \
  --slide slide.tif --tcga-cancer BRCA \
  --out "$DATA/runs/one-slide" --data-dir "$DATA" --profile smoke --resume --json
```

The code is written to `config.json` as `tcga_cancer`; the backend uses it when
the frontend metadata has no `survival` field.

## Supported cohorts

The public dataset is
`jiang-tao1/HMU-HVO-tcga-requirements` on HuggingFace, under `survival/`.
It mirrors the production layout:

```text
survival/
  TCGA/BRCA_clin.txt          # SID, Survival, Events
  gene_FPKM_exp/BRCA_exp.txt  # Ensembl x sample FPKM
  hgnc_to_ensembl.tsv         # hgnc_symbol, ensembl_gene_id
```

Cohorts currently present (20): BLCA, BRCA, CHOL, COAD, DLBC, ESCA, GBM, KICH,
KIRC, LIHC, LUAD, LUSC, OV, PAAD, PRAD, READ, SARC, SKCM, STAD, UCEC. Use the
exact code printed by the dataset; `TCGA-BRCA`, `BRCA` and `brca` are accepted.

## Local cache / offline use

The backend first looks for a local `survival/` tree, then reuses an existing
HuggingFace cache without a network request, then downloads from HuggingFace
into `~/.cache/histoviriomics/hf`. To reuse a local copy:

```bash
export HISTOVIRIOMICS_SURVIVAL_ROOT=/path/to/survival
```

If HuggingFace is blocked, download the three files with a proxy-enabled
`curl` (or any downloader) into that tree before starting the server, or set
`HTTPS_PROXY` / `ALL_PROXY` in the environment that runs `serve.sh`. A failure
to reach HuggingFace is reported as “survival files are not available”, not as
an empty chart.

## Interpretation boundary

- The score is a **mean z-scored gene-set expression score**, a portable
  approximation of the production AUCell score; it is not a validated
  prognostic signature.
- The P value is a log-rank association in TCGA; it is not a clinical
  validation and does not establish treatment benefit.
- Small cohorts or few events should be reported with the n/event counts and
  the warning returned by the backend.
