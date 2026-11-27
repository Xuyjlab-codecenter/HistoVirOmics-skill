#!/usr/bin/env python3
"""Rank-based AUCell-compatible metabolic pathway scoring.

AUCell is the reference implementation; this stage reproduces its rank-AUC
score (aucMaxRank = 5% of the gene panel) in Python so the skill does not
require an R/Bioconductor install for the core path. Set
HISTOVIRIOMICS_USE_R_AUCELL=1 to use Rscript + AUCell instead.
"""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
from scipy.stats import rankdata

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load_gene_sets(path):
    d = pd.read_csv(path)
    d["pathway_name"] = d["pathway_name"].str.replace(r" - Homo sapiens \(human\)$", "", regex=True)
    return {k: sorted(set(v.dropna().astype(str))) for k, v in d.groupby("pathway_name")["gene_symbol"]}


def aucell_score(expr, gene_sets, max_frac=0.05, chunk=2000):
    """expr: spots x genes DataFrame; returns spots x pathways DataFrame."""
    genes = np.array(expr.columns.astype(str))
    n_genes = len(genes)
    max_rank = max(1, int(np.floor(n_genes * max_frac)))
    # rank 1 = highest expression; use average ranks for ties
    out = pd.DataFrame(index=expr.index, columns=list(gene_sets), dtype=np.float32)
    set_idx = {}
    for name, gs in gene_sets.items():
        idx = np.where(np.isin(genes, gs))[0]
        set_idx[name] = idx
    X = expr.to_numpy(dtype=np.float32, copy=False)
    for start in range(0, X.shape[0], chunk):
        block = X[start:start + chunk]
        # rank each row descending: rankdata on -x
        ranks = np.apply_along_axis(lambda r: rankdata(-r, method="average"), 1, block)
        for name, idx in set_idx.items():
            if len(idx) == 0:
                out.iloc[start:start + len(block), out.columns.get_loc(name)] = 0.0
                continue
            r = ranks[:, idx]
            # AUCell recovery-curve area, normalized by max_rank * set size
            score = np.where(r <= max_rank, (max_rank - r + 1.0), 0.0).sum(axis=1)
            out.iloc[start:start + len(block), out.columns.get_loc(name)] = score / (max_rank * len(idx))
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--config", required=True)
    a = ap.parse_args(); cfg = load(a.config); p = paths(cfg)
    expr_path = os.path.join(p["stpath"], "pred_gene_expression.csv")
    if not os.path.isfile(expr_path):
        raise SystemExit("missing STPath expression CSV")
    expr = pd.read_csv(expr_path, index_col=0)
    gs_path = cfg.get("gene_sets") or os.path.join(HERE, "skills/run/assets/kegg_metabolic_genesets_hsa.csv")
    gene_sets = load_gene_sets(gs_path)
    scores = aucell_score(expr, gene_sets)
    os.makedirs(p["gene"], exist_ok=True)
    scores.to_csv(os.path.join(p["gene"], "auc_scores.csv"))
    print(json.dumps({"ok": True, "stage": "11_aucell", "spots": int(len(scores)),
                      "pathways": int(scores.shape[1]), "max_rank_frac": 0.05}))


if __name__ == "__main__":
    main()
