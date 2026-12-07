# Third-party components

This repository's own code is MIT-licensed. The installers fetch or reference
the following components; their licenses remain in force.

| Component | Source | License / terms |
|---|---|---|
| STPath | https://github.com/Graph-and-Geometric-Learning/STPath | see the repository; no separate LICENSE file in the pinned checkout |
| ROSIE | https://gitlab.com/enable-medicine-public/rosie | CC BY-NC 4.0 (non-commercial); `pipeline/vendor/rosie_evaluate_bucpu.py` is a memory-mapped derivative |
| QuPath 0.7.0 | https://github.com/qupath/qupath | GPL-3.0; portable bundle includes a JRE |
| CMAP/LINCS compound annotations (`frontend/data/compoundinfo_beta.txt`) | CLUE Connectivity Map / LINCS | research-use terms; see https://clue.io/terms — verify redistribution before public release |
| Enrichr GO gene-set libraries (`skills/run/assets/go/*.gmt.gz`) | Ma'ayan Lab, https://maayanlab.cloud/Enrichr/ | Enrichr library terms (GO annotations: CC BY 4.0); bundled for local over-representation analysis |
| GigaPath weights | https://huggingface.co/prov-gigapath/prov-gigapath | terms acceptance required |
| ROSIE weights | https://huggingface.co/ericwu09/ROSIE | gated, CC BY-NC 4.0 |
| STPath weights | https://huggingface.co/tlhuang/STPath | see model card |
| uv | https://github.com/astral-sh/uv | MIT/Apache-2.0 |
| CPython | https://www.python.org/ | PSF license |
| PyTorch, timm, torch-geometric, Scanpy, Vitessce, and other pip packages | PyPI | respective licenses |

Model weights are never bundled in this repository. The user must accept the
upstream terms and provide `HF_TOKEN` for gated models. QuPath is downloaded
from its official release and verified by SHA-256.
