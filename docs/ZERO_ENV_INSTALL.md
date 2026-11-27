# From-zero install (implementation notes)

The skill is a manual plus reproducible installers, not a claim that an agent
can improvise every system change. This document records the native path and
what was verified.

## Native path

```bash
DATA="${CLAUDE_PLUGIN_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/histoviriomics}"

# Python 3.10 is installed only if no 3.10/3.11/3.12 exists.
bash skills/run/scripts/bootstrap.sh --install --with-all --data-dir "$DATA" --json

# Weights are licensed separately; use a cache or accept the licenses.
bash skills/run/scripts/bootstrap.sh --install --with-weights \
  --accept-license --data-dir "$DATA" --json

bash skills/run/scripts/bootstrap.sh --check --data-dir "$DATA" --json
```

`--with-all` is user-space and never uses `sudo`:

| Component | Installer | Notes |
|---|---|---|
| Python 3.10 | `install_python.sh` via pinned uv 0.7.0 | checks the uv release SHA-256; no host Python needed |
| core venv | `bootstrap.sh` + `requirements-core.txt` | includes `huggingface_hub` so `--with-weights` works |
| model venv | `bootstrap.sh` + `requirements-models.txt` | torch/timm/torch_geometric; CPU wheel selected when no `nvidia-smi` |
| STPath/ROSIE | `fetch_sources.sh` + `sources.lock.json` | pinned commits; STPath archive fallback; seeds `gene_st.csv` and the memory-mapped ROSIE evaluator |
| QuPath 0.7.0 | `fetch_qupath.sh` + `qupath.lock.json` | 245 MB Linux x86_64 tar.xz, SHA-256 pinned; bundles its JRE |
| weights | `weights.sh` | HF cache or download; gated models need `HF_TOKEN` and license acceptance |

The container recipe in `docker/` bakes the same runtime and mounts weights at
runtime.

## What was verified in this environment

| Check | Result |
|---|---|
| `install_python.sh` fresh data dir | Python 3.10.17 installed via uv |
| `bootstrap --install --install-python` core venv | success, ~1m50s |
| `bootstrap --install --with-models` with CPU torch | success, ~2m54s; `torch 2.3.1+cpu`, `timm 1.0.28`, `torch_geometric 2.6.1` import |
| `fetch_sources.sh` | ROSIE clone + STPath archive fallback; `gene_st.csv` seeded (15,434 genes) |
| `fetch_qupath.sh` | QuPath 0.7.0 extracted and executable |
| full `bootstrap --check` with weights cache | `ready:true`, missing `[]` |
| `run_slide` preflight without system `python3` | reached `10_stpath` (then failed on a 64×64 image with "no tissue tiles", as expected) |

The full one-slide pipeline was not rerun after this installer change; the
pipeline code is unchanged. Run the acceptance contract on a real slide.

## Remaining non-package blockers

- **Model weights**: ROSIE is gated and CC BY-NC; GigaPath needs terms
  acceptance. No installer can bypass this.
- **GPU driver**: if the host has no NVIDIA driver, torch can be installed but
  GPU inference cannot start; the CPU wheel is selected and runs slowly.
- **`.svs`**: Tier A rejects it; convert to TIFF first.
- **Network**: native source fetching needs GitHub/GitLab access; GitLab may
  challenge archive downloads, so the ROSIE path uses `git clone` and falls
  back to `HISTOVIRIOMICS_ROSIE_SRC` for offline hosts.
- **macOS**: automatic QuPath is Linux-only; set `HISTOVIRIOMICS_QUPATH`.
