#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd -P)"
SKILL_DIR="$(cd "$HERE/.." && pwd -P)"
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$SKILL_DIR/../.." && pwd -P)}"
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"
SLIDE=""; OUT=""; PROFILE="smoke"; ORGAN="Others"; PRIMARY_SITE=""; DISEASE_TYPE=""; PRESERVATION=""; SOURCE="user"; TCGA_CANCER=""; MPP=""; RESUME=0; REAL_DATA=""
STAGES="00_ingest 01_tissue 05_import_real 10_stpath 11_aucell 12_gene_zarr 20_rosie 21_mif_zarr 22_protein_csv 23_protein_png 40_qupath 41_cell_zarr 42_density_contours 50_cluster 55_roi_weights 60_mechanical 61_coupling 62_lixue_wa 63_thresholds 64_coupling_wa 70_moran 80_thumbnails 90_manifest"
while [ $# -gt 0 ]; do
  case "$1" in
    --slide) SLIDE="$2"; shift 2;;
    --out) OUT="$2"; shift 2;;
    --data-dir) DATA="$2"; shift 2;;
    --profile) PROFILE="$2"; shift 2;;
    --organ) ORGAN="$2"; shift 2;;
    --primary-site) PRIMARY_SITE="$2"; shift 2;;
    --disease-type) DISEASE_TYPE="$2"; shift 2;;
    --preservation) PRESERVATION="$2"; shift 2;;
    --source) SOURCE="$2"; shift 2;;
    --tcga-cancer) TCGA_CANCER="$2"; shift 2;;
    --mpp) MPP="$2"; shift 2;;
    --real-data) REAL_DATA="$2"; shift 2;;
    --resume) RESUME=1; shift;;
    --stages) STAGES="$2"; shift 2;;
    --json) shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done
[ -n "$SLIDE" ] || { echo "missing --slide" >&2; exit 2; }
[ -n "$PRIMARY_SITE" ] || PRIMARY_SITE="$ORGAN"
[ -f "$SLIDE" ] || { echo "slide not found: $SLIDE" >&2; exit 2; }
[ -z "$REAL_DATA" ] || [ -f "$REAL_DATA" ] || { echo "real-data manifest not found: $REAL_DATA" >&2; exit 2; }
if [ -n "$REAL_DATA" ]; then
  case " $STAGES " in *" 05_import_real "*) ;; *) echo "--real-data requires 05_import_real in --stages" >&2; exit 2;; esac
fi
case "$SLIDE" in
  *.svs|*.SVS) echo "Tier A does not read .svs directly; convert it to TIFF first (QuPath/Bio-Formats)" >&2; exit 2;;
esac
[ -n "$OUT" ] || OUT="$DATA/runs/one-slide"
SLICE="$(basename "$SLIDE" | sed 's/\.[^.]*$//' | sed 's/[^A-Za-z0-9._-]/_/g')"
RUN="$OUT"
mkdir -p "$RUN/HistoVirOmics/$SLICE" "$RUN/logs" "$RUN/stages"
CONFIG="$RUN/config.json"
CORE_PY="${HISTOVIRIOMICS_CORE_PYTHON:-${HISTOVIRIOMICS_PYTHON:-$DATA/venv/bin/python}}"
if [ ! -x "$CORE_PY" ] && [ -f "$DATA/state/python.path" ]; then
  CORE_PY="$(cat "$DATA/state/python.path" 2>/dev/null || true)"
fi
[ -x "$CORE_PY" ] || CORE_PY="$(command -v python3.10 2>/dev/null || command -v python3 2>/dev/null || true)"
[ -x "$CORE_PY" ] || { echo "Python runtime not found; run bootstrap.sh --install --with-all --data-dir $DATA" >&2; exit 3; }
"$CORE_PY" - "$CONFIG" "$SLIDE" "$SLICE" "$RUN" "$DATA" "$ORGAN" "$TCGA_CANCER" "$MPP" "$PROFILE" "$REAL_DATA" "$PRIMARY_SITE" "$DISEASE_TYPE" "$PRESERVATION" "$SOURCE" <<'PY'
import json,sys,os
cfg,slide,sid,run,data,organ,tcga_cancer,mpp,profile,real_data,primary_site,disease_type,preservation,source=sys.argv[1:]
json.dump({"slice":sid,"input":os.path.abspath(slide),"run_root":os.path.abspath(run),
           "weights":os.path.join(data,"weights"),"src":os.path.join(data,"src"),
           "organ":organ or "Others","tcga_cancer":tcga_cancer or None,
           "primary_site":primary_site or organ or "Others",
           "disease_type":disease_type or "","preservation":preservation or "","source":source or "user",
           "tech":"Visium","mpp":float(mpp) if mpp else None,
           "profile":profile,"real_data":os.path.abspath(real_data) if real_data else None},
          open(cfg,"w"),indent=2)
PY
# Reuse interpreters recorded by bootstrap.sh when no explicit override is set.
if [ -f "$DATA/state/interpreters.json" ]; then
  while IFS='=' read -r k v; do
    [ -n "$k" ] && [ -n "$v" ] || continue
    case "$k" in
      stpath) [ -n "${HISTOVIRIOMICS_STPATH_PYTHON:-}" ] || export HISTOVIRIOMICS_STPATH_PYTHON="$v";;
      rosie) [ -n "${HISTOVIRIOMICS_ROSIE_PYTHON:-}" ] || export HISTOVIRIOMICS_ROSIE_PYTHON="$v";;
      s2omics) [ -n "${HISTOVIRIOMICS_S2OMICS_PYTHON:-}" ] || export HISTOVIRIOMICS_S2OMICS_PYTHON="$v";;
      loki) [ -n "${HISTOVIRIOMICS_LOKI_PYTHON:-}" ] || export HISTOVIRIOMICS_LOKI_PYTHON="$v";;
      qupath) [ -n "${HISTOVIRIOMICS_QUPATH:-}" ] || export HISTOVIRIOMICS_QUPATH="$v";;
      core) [ -n "${HISTOVIRIOMICS_CORE_PYTHON:-}" ] || export HISTOVIRIOMICS_CORE_PYTHON="$v";;
    esac
  done < <("$CORE_PY" - "$DATA/state/interpreters.json" <<'PY'
import json,sys
try: d=json.load(open(sys.argv[1]))
except Exception: d={}
for k,v in d.items(): print(f"{k}={v}")
PY
)
  if [ -n "${HISTOVIRIOMICS_CORE_PYTHON:-}" ] && [ -x "$HISTOVIRIOMICS_CORE_PYTHON" ]; then
    CORE_PY="$HISTOVIRIOMICS_CORE_PYTHON"
  fi
fi
[ -x "$CORE_PY" ] || { echo "Python runtime not found: $CORE_PY; run bootstrap.sh --install --data-dir $DATA" >&2; exit 3; }
REAL_GENE=0; REAL_PROTEIN=0
if [ -n "$REAL_DATA" ]; then
  eval "$("$CORE_PY" - "$REAL_DATA" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
print("REAL_GENE=%d" % (1 if d.get("gene") else 0))
print("REAL_PROTEIN=%d" % (1 if d.get("protein") else 0))
PY
)"
fi
# Make explicit source overrides visible to stage scripts, which read $DATA/src.
mkdir -p "$DATA/src"
if [ -n "${HISTOVIRIOMICS_STPATH_SRC:-}" ] && [ ! -e "$DATA/src/STPath-main" ] && [ ! -L "$DATA/src/STPath-main" ]; then
  ln -s "$HISTOVIRIOMICS_STPATH_SRC" "$DATA/src/STPath-main"
fi
if [ -n "${HISTOVIRIOMICS_ROSIE_SRC:-}" ] && [ ! -e "$DATA/src/rosie-main" ] && [ ! -L "$DATA/src/rosie-main" ]; then
  ln -s "$HISTOVIRIOMICS_ROSIE_SRC" "$DATA/src/rosie-main"
fi
if ! "$CORE_PY" - <<'PY' 2>/dev/null
import numpy, pandas, anndata, zarr, scanpy, vitessce
PY
then
  echo "missing core Python packages in $CORE_PY; run: bash skills/run/scripts/bootstrap.sh --check --data-dir $DATA --json" >&2
  exit 3
fi

# Fail before a multi-hour STPath/ROSIE run if a requested stage is missing its
# runtime. bootstrap.sh --check reports the same categories.
has_stage() { case " $STAGES " in *" $1 "*) return 0;; *) return 1;; esac; }
if has_stage 10_stpath && [ "$REAL_GENE" = 0 ]; then
  SP_PY="${HISTOVIRIOMICS_STPATH_PYTHON:-$CORE_PY}"
  [ -x "$SP_PY" ] || { echo "STPath Python not found: $SP_PY; run bootstrap.sh --install --with-all --data-dir $DATA" >&2; exit 3; }
  "$SP_PY" -c 'import torch, timm' 2>/dev/null || { echo "STPath runtime is missing torch/timm in $SP_PY; run bootstrap.sh --install --with-models --data-dir $DATA" >&2; exit 3; }
  SP_SRC="${HISTOVIRIOMICS_STPATH_SRC:-$DATA/src/STPath-main}"
  [ -d "$SP_SRC/stpath" ] && [ -f "$SP_SRC/gene_st.csv" ] || { echo "STPath source not found at $SP_SRC; run bootstrap.sh --install --with-sources --data-dir $DATA" >&2; exit 3; }
fi
if has_stage 20_rosie && [ "$REAL_PROTEIN" = 0 ]; then
  RO_PY="${HISTOVIRIOMICS_ROSIE_PYTHON:-$CORE_PY}"
  [ -x "$RO_PY" ] || { echo "ROSIE Python not found: $RO_PY; run bootstrap.sh --install --with-all --data-dir $DATA" >&2; exit 3; }
  "$RO_PY" -c 'import torch' 2>/dev/null || { echo "ROSIE runtime is missing torch in $RO_PY; run bootstrap.sh --install --with-models --data-dir $DATA" >&2; exit 3; }
  RO_SRC="${HISTOVIRIOMICS_ROSIE_SRC:-$DATA/src/rosie-main}"
  { [ -f "$RO_SRC/evaluate.py" ] || [ -f "$RO_SRC/evaluate_bucpu.py" ]; } || { echo "ROSIE source not found at $RO_SRC; run bootstrap.sh --install --with-sources --data-dir $DATA" >&2; exit 3; }
fi
if has_stage 40_qupath; then
  QP="${HISTOVIRIOMICS_QUPATH:-}"
  [ -n "$QP" ] || [ ! -f "$DATA/state/qupath.path" ] || QP="$(cat "$DATA/state/qupath.path")"
  [ -n "$QP" ] || QP="$(command -v QuPath 2>/dev/null || true)"
  [ -n "$QP" ] && [ -x "$QP" ] || { echo "QuPath not found; run bootstrap.sh --install --with-qupath --data-dir $DATA or set HISTOVIRIOMICS_QUPATH" >&2; exit 3; }
fi
for st in $STAGES; do
  marker="$RUN/stages/$st/done.json"
  if [ "$RESUME" = 1 ] && [ -f "$marker" ]; then echo "skip $st"; continue; fi
  mkdir -p "$RUN/stages/$st"
  log="$RUN/logs/$st.log"
  echo "== $st =="
  case "$st" in
    10_stpath) PY="${HISTOVIRIOMICS_STPATH_PYTHON:-$CORE_PY}";;
    20_rosie) PY="${HISTOVIRIOMICS_ROSIE_PYTHON:-$CORE_PY}";;
    50_s2omics) PY="${HISTOVIRIOMICS_S2OMICS_PYTHON:-$CORE_PY}";;
    *) PY="$CORE_PY";;
  esac
  if ! "$PY" "$ROOT/pipeline/stages/$st.py" --config "$CONFIG" >"$log" 2>&1; then
    echo "stage $st failed; tail:" >&2; tail -n 40 "$log" >&2; exit 9
  fi
  cp "$CONFIG" "$RUN/stages/$st/config.json"
  echo '{"ok":true}' > "$marker"
  tail -n 2 "$log"
done
echo "run complete: $RUN"
