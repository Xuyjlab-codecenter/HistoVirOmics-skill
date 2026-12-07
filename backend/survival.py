"""TCGA survival analysis for the skill compatibility server.

The production Java backend delegates to R/AUCell.  The portable skill keeps
the same request/response contract but implements a small, dependency-light
Python equivalent:

* download the clinical, FPKM and HGNC->Ensembl files from the public
  HuggingFace dataset ``jiang-tao1/HMU-HVO-tcga-requirements`` (or use a local
  ``survival/`` tree);
* map the ROI up-genes to Ensembl IDs;
* score each TCGA sample with a mean z-scored gene-set score (a portable approximation of the production AUCell score);
* split at the median and compute Kaplan-Meier curves plus a log-rank P value.

The output shape matches what ``moduleFunc.js`` expects from
``CheckSurvivalStatus.action``.
"""
from __future__ import annotations

import json
import math
import os
import threading
from typing import Any

import numpy as np
import pandas as pd
from scipy.stats import chi2, rankdata

HF_REPO = "jiang-tao1/HMU-HVO-tcga-requirements"
HF_REVISION = "main"
CACHE_DIR = os.environ.get(
    "HISTOVIRIOMICS_HF_CACHE",
    os.path.join(os.path.expanduser("~"), ".cache", "histoviriomics", "hf"),
)

TASKS: dict[str, dict[str, Any]] = {}
_LOCK = threading.Lock()

SUPPORTED_COHORTS = {
    "BLCA", "BRCA", "CHOL", "COAD", "DLBC", "ESCA", "GBM", "KICH", "KIRC",
    "LIHC", "LUAD", "LUSC", "OV", "PAAD", "PRAD", "READ", "SARC", "SKCM",
    "STAD", "UCEC",
}


def cancer_code(value: str | None) -> str | None:
    """Accept ``TCGA-BRCA``, ``BRCA`` or ``brca`` and return ``BRCA``."""
    if not value:
        return None
    text = str(value).strip().upper()
    if not text or text in {"--", "NA", "NONE", "NULL", "UNKNOWN", "UNDEFINED"}:
        return None
    if text.startswith("TCGA-"):
        text = text.split("-")[-1]
    text = text.replace("_", "-").split("-")[-1]
    return text or None


def _local_roots() -> list[str]:
    roots = []
    env = os.environ.get("HISTOVIRIOMICS_SURVIVAL_ROOT")
    if env:
        roots.append(env)
    roots.append(os.path.join(os.getcwd(), "survival"))
    return roots


def _resolve(relpath: str) -> str | None:
    for root in _local_roots():
        candidate = os.path.join(root, relpath)
        if os.path.isfile(candidate):
            return candidate
    # Prefer an already-populated HuggingFace cache before touching the
    # network.  This keeps survival working offline and avoids a HEAD request
    # on every ROI when HuggingFace is slow or blocked.
    try:
        from huggingface_hub import hf_hub_download

        try:
            return hf_hub_download(
                repo_id=HF_REPO,
                repo_type="dataset",
                revision=HF_REVISION,
                filename=f"survival/{relpath}",
                cache_dir=CACHE_DIR,
                local_files_only=True,
            )
        except Exception:
            pass
        # Fall back to the public HuggingFace dataset.  hf_hub_download caches
        # the file, so repeated ROI analyses do not re-download the cohort.
        return hf_hub_download(
            repo_id=HF_REPO,
            repo_type="dataset",
            revision=HF_REVISION,
            filename=f"survival/{relpath}",
            cache_dir=CACHE_DIR,
        )
    except Exception:
        return None


def _read_clinical(cancer: str) -> pd.DataFrame | None:
    path = _resolve(os.path.join("TCGA", f"{cancer}_clin.txt"))
    if not path:
        return None
    df = pd.read_csv(path, sep="\t")
    if not {"SID", "Survival", "Events"}.issubset(df.columns):
        return None
    df = df[["SID", "Survival", "Events"]].copy()
    df["SID"] = df["SID"].astype(str)
    df["Survival"] = pd.to_numeric(df["Survival"], errors="coerce")
    df["Events"] = pd.to_numeric(df["Events"], errors="coerce")
    return df.dropna(subset=["SID", "Survival", "Events"]).query("Events in [0, 1] and Survival >= 0")


def _read_expression(cancer: str) -> pd.DataFrame | None:
    path = _resolve(os.path.join("gene_FPKM_exp", f"{cancer}_exp.txt"))
    if not path:
        return None
    df = pd.read_csv(path, sep="\t", index_col=0)
    if df.empty:
        return None
    # Columns are ``Tumor-TCGA-...``; clinical SIDs are ``TCGA-...``.
    df.columns = [
        str(c).replace("Tumor-", "", 1).replace(".", "-")
        for c in df.columns
    ]
    return df


def _read_mapping() -> pd.DataFrame | None:
    path = _resolve("hgnc_to_ensembl.tsv")
    if not path:
        return None
    df = pd.read_csv(path, sep="\t", dtype=str)
    if not {"hgnc_symbol", "ensembl_gene_id"}.issubset(df.columns):
        return None
    df = df[["hgnc_symbol", "ensembl_gene_id"]].dropna()
    df["hgnc_symbol"] = df["hgnc_symbol"].str.strip()
    df["ensembl_gene_id"] = df["ensembl_gene_id"].str.strip()
    return df[(df.hgnc_symbol != "") & (df.ensembl_gene_id != "")]


def _km(times: np.ndarray, events: np.ndarray) -> list[dict[str, Any]]:
    order = np.argsort(times, kind="mergesort")
    times = times[order]
    events = events[order]
    rows: list[dict[str, Any]] = []
    surv = 1.0
    n = len(times)
    i = 0
    while i < n:
        t = float(times[i])
        j = i
        d = 0
        while j < n and times[j] == t:
            d += int(events[j] == 1)
            j += 1
        at_risk = n - i
        if d > 0 and at_risk > 0:
            surv *= 1.0 - d / at_risk
            rows.append({"time": t, "surv": float(surv), "n.risk": int(at_risk),
                         "n.event": int(d)})
        i = j
    return rows


def _logrank(groups: dict[str, tuple[np.ndarray, np.ndarray]]) -> float:
    names = list(groups)
    if len(names) < 2:
        return float("nan")
    all_times = np.unique(np.concatenate([groups[k][0] for k in names]))
    observed = {k: 0.0 for k in names}
    expected = {k: 0.0 for k in names}
    variance = 0.0
    for t in all_times:
        at_risk = {k: int(np.sum(groups[k][0] >= t)) for k in names}
        events = {k: int(np.sum((groups[k][0] == t) & (groups[k][1] == 1))) for k in names}
        n_total = sum(at_risk.values())
        d_total = sum(events.values())
        if n_total <= 1 or d_total == 0:
            continue
        for k in names:
            observed[k] += events[k]
            expected[k] += d_total * at_risk[k] / n_total
        factor = d_total * (n_total - d_total) / (n_total - 1)
        for k in names:
            variance += factor * (at_risk[k] / n_total) * (1 - at_risk[k] / n_total)
    if variance <= 0:
        return float("nan")
    chisq = sum((observed[k] - expected[k]) ** 2 for k in names) / variance
    return float(chi2.sf(chisq, df=len(names) - 1))


def _concordance_index(times: np.ndarray, events: np.ndarray,
                       risk: np.ndarray) -> float | None:
    """Harrell's C-index for a continuous risk score."""
    concordant = 0
    comparable = 0
    n = len(times)
    for i in range(n):
        for j in range(i + 1, n):
            if times[i] == times[j]:
                continue
            if times[i] < times[j]:
                earlier, later = i, j
            else:
                earlier, later = j, i
            if events[earlier] != 1:
                continue
            comparable += 1
            if risk[earlier] > risk[later]:
                concordant += 1
            elif risk[earlier] == risk[later]:
                concordant += 0.5
    if comparable == 0:
        return None
    return float(concordant / comparable)


def run_survival(tcga_cancer: str | None, genes: list[str]) -> dict[str, Any]:
    cancer = cancer_code(tcga_cancer)
    if not cancer:
        return {
            "success": False,
            "can_plot": False,
            "message": "Cancer type not set. Ask the user for the TCGA cohort code (for example BRCA) and pass --tcga-cancer.",
            "warnings": [],
        }
    if cancer not in SUPPORTED_COHORTS:
        return {
            "success": False,
            "can_plot": False,
            "message": f"TCGA cohort {cancer} is not in the bundled survival list: {', '.join(sorted(SUPPORTED_COHORTS))}.",
            "warnings": [],
        }
    genes = [str(g).strip() for g in genes if str(g).strip()]
    genes = list(dict.fromkeys(genes))
    if not genes:
        return {"success": False, "can_plot": False,
                "message": "No ROI up-genes were provided.", "warnings": []}

    clinical = _read_clinical(cancer)
    expression = _read_expression(cancer)
    mapping = _read_mapping()
    if clinical is None or expression is None or mapping is None:
        return {
            "success": False,
            "can_plot": False,
            "message": f"TCGA {cancer} survival files are not available. Check the HuggingFace dataset or HISTOVIRIOMICS_SURVIVAL_ROOT.",
            "warnings": [],
        }

    # Map HGNC symbols to Ensembl IDs; keep the first mapping per symbol.
    lookup = {}
    for _, row in mapping.iterrows():
        lookup.setdefault(str(row["hgnc_symbol"]).upper(), str(row["ensembl_gene_id"]))
    mapped = []
    unmapped = []
    for g in genes:
        ens = lookup.get(g.upper())
        if ens and ens in expression.index:
            mapped.append((g, ens))
        else:
            unmapped.append(g)
    if not mapped:
        return {"success": False, "can_plot": False,
                "message": "ROI genes did not map to the TCGA expression matrix.",
                "warnings": [f"unmapped: {', '.join(unmapped[:20])}"]}

    ens_ids = list(dict.fromkeys([e for _, e in mapped]))
    warnings = []
    if len(ens_ids) < 5:
        warnings.append("fewer than five usable genes; the gene-set score is unstable")
    if unmapped:
        warnings.append(f"unmapped genes: {', '.join(unmapped[:20])}")

    # Gene-set score: mean z-scored expression of the mapped genes.  A pure
    # top-rank/AUCell score becomes 1.0 for every sample when the ROI set has
    # only a few highly expressed genes, so it cannot be split at the median.
    sub = expression.loc[ens_ids]
    values = sub.to_numpy(dtype=float)
    # z-score each gene across samples, then average genes within a sample.
    means = np.nanmean(values, axis=1, keepdims=True)
    stds = np.nanstd(values, axis=1, keepdims=True)
    stds[~np.isfinite(stds) | (stds == 0)] = 1.0
    z = (values - means) / stds
    score = np.nanmean(z, axis=0)

    merged = pd.DataFrame({"SID": list(expression.columns), "AUC": score})
    merged = merged.merge(clinical, on="SID", how="inner")
    merged = merged.dropna(subset=["AUC", "Survival", "Events"])
    if len(merged) < 10:
        return {"success": False, "can_plot": False,
                "message": "Too few matched samples for a stable survival analysis.",
                "warnings": warnings}
    if int(merged["Events"].sum()) < 2:
        return {"success": False, "can_plot": False,
                "message": "Too few events for a survival curve.",
                "warnings": warnings}

    # Univariate Cox proportional-hazards model on the continuous score,
    # matching the continuous covariate used by the production backend.
    cox = {"coef": None, "hr": None, "p_value": None, "c_index": None}
    try:
        from statsmodels.duration.hazard_regression import PHReg

        cox_fit = PHReg(
            merged["Survival"].to_numpy(float),
            merged[["AUC"]].to_numpy(float),
            status=merged["Events"].to_numpy(int),
            ties="efron",
        ).fit(disp=False)
        coef = float(cox_fit.params[0])
        cox = {
            "coef": coef,
            "hr": float(math.exp(coef)),
            "p_value": float(cox_fit.pvalues[0]),
            "c_index": _concordance_index(
                merged["Survival"].to_numpy(float),
                merged["Events"].to_numpy(int),
                merged["AUC"].to_numpy(float),
            ),
        }
    except Exception:
        pass

    cut = float(merged["AUC"].median())
    merged["RiskGroup"] = np.where(merged["AUC"] >= cut, "High", "Low")
    groups = {}
    for name in ("Low", "High"):
        g = merged[merged["RiskGroup"] == name]
        if len(g):
            groups[name] = (g["Survival"].to_numpy(float), g["Events"].to_numpy(int))
    if len(groups) < 2:
        groups = {"All Samples": (merged["Survival"].to_numpy(float),
                                  merged["Events"].to_numpy(int))}

    survival = []
    for name, (times, events) in groups.items():
        for row in _km(times, events):
            survival.append({"strata": name, **row})
    p_value = _logrank(groups)
    counts = {k: int(v) for k, v in merged["RiskGroup"].value_counts().items()}
    return {
        "success": True,
        "can_plot": bool(survival),
        "message": "Analysis completed",
        "warnings": warnings,
        "data": {
            "tcga_cancer": tcga_cancer,
            "cancer": cancer,
            "cut_method": "median",
            "cut_value": cut,
            "input_gene_count": len(genes),
            "mapped_symbol_count": len(mapped),
            "usable_gene_count": len(ens_ids),
            "mapped_symbols": [g for g, _ in mapped],
            "unmapped_symbols": unmapped,
            "n": int(len(merged)),
            "events": int(merged["Events"].sum()),
            "group_counts": counts,
            "p_value": p_value,
            "cox": cox,
            "survival": survival,
        },
    }


def run_task(task_id: str, tcga_cancer: str | None, genes: list[str]) -> None:
    try:
        result = run_survival(tcga_cancer, genes)
    except Exception as exc:  # keep the poll endpoint alive with a useful message
        result = {"success": False, "can_plot": False,
                  "message": f"Survival analysis failed: {exc}", "warnings": []}
    with _LOCK:
        TASKS[task_id] = {"status": "completed", "data": result}


def start_task(task_id: str, tcga_cancer: str | None, genes: list[str]) -> None:
    with _LOCK:
        TASKS[task_id] = {"status": "running"}
    threading.Thread(target=run_task, args=(task_id, tcga_cancer, genes),
                     daemon=True).start()


def get_task(task_id: str) -> dict[str, Any] | None:
    with _LOCK:
        return TASKS.get(task_id)
