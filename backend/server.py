#!/usr/bin/env python3
"""Local HistoVirOmics server: static frontend + data (Range) + .action compatibility.

Run:
  python server.py --frontend ../frontend --root /data2/chenzhe/slices --port 8060
"""
import argparse
import csv
import gzip
import hashlib
import io
import json
import os
import re
import shutil
import tempfile
import threading
import time
import zipfile
from datetime import datetime
from urllib.parse import parse_qs, urlparse

import numpy as np
import pandas as pd
import anndata as ad
import zarr
from PIL import Image, ImageDraw
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from scipy.stats import hypergeom, kruskal, mannwhitneyu, spearmanr
from starlette.applications import Starlette
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import MutableHeaders
from starlette.middleware import Middleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.responses import JSONResponse, FileResponse, Response, StreamingResponse
from starlette.routing import Route, Mount
from starlette.staticfiles import StaticFiles

import survival as survival_mod

Image.MAX_IMAGE_PIXELS = None

ARGS = None
CACHE = {}
THUMB_CACHE = {}
SLICES_CACHE = {"time": 0.0, "payload": None}

# Extensions that are already compressed (or streamed) and must not be gzipped.
_NO_GZIP_SUFFIXES = (
    ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".mp4", ".webm",
    ".zip", ".gz", ".bz2", ".xz", ".zst", ".woff", ".woff2", ".ttf",
    ".ome.tif", ".tif", ".tiff",
)


class CacheHeadersMiddleware:
    """Attach long-lived cache headers to static artifacts.

    The web UI is served by an origin (or CDN) that may be far away from the
    viewer.  Without Cache-Control every pane and every Vitessce instance
    revalidates every zarr chunk; with these headers repeated views are served
    from the browser cache and the first visit is the only one that pays RTT.
    """

    def __init__(self, app):
        self.app = app

    @staticmethod
    def _policy(path):
        if path.startswith("/api/"):
            return "no-cache"
        if path.endswith(".html") or path in ("/", "/module", "/healthz", "/readyz"):
            return "no-cache"
        if ".zarr/" in path:
            # Slice artifacts are content-addressed by the preprocessing run.
            return "public, max-age=31536000, immutable"
        if path.startswith(("/plugins/", "/js/", "/css/", "/data/static/",
                            "/data/suolve/", "/data/suolv/", "/zhushi_suolv/")):
            return "public, max-age=604800, stale-while-revalidate=86400"
        if path.startswith("/HistoVirOmics/"):
            # measurements.txt, contours.png, protein_png, per-slice CSV/JSON.
            return "public, max-age=86400, stale-while-revalidate=86400"
        if path.startswith("/data/"):
            return "public, max-age=86400"
        return None

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        policy = self._policy(scope.get("path", ""))
        if not policy:
            return await self.app(scope, receive, send)

        async def send_wrapper(message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                if int(message.get("status", 200)) >= 400:
                    # Never let a transient 404/500 stick in a browser cache for
                    # a week; a missing asset must be retried after it is fixed.
                    headers["Cache-Control"] = "no-store"
                elif "cache-control" not in headers:
                    headers["Cache-Control"] = policy
                message["headers"] = headers.raw
            await send(message)

        await self.app(scope, receive, send_wrapper)


class SelectiveGZipMiddleware:
    """Gzip text/JSON/JS payloads but leave already-compressed blobs alone."""

    def __init__(self, app, minimum_size=1024, compresslevel=6):
        self.raw = app
        self.gzip = GZipMiddleware(app, minimum_size=minimum_size,
                                   compresslevel=compresslevel)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.raw(scope, receive, send)
        path = scope.get("path", "")
        if ".zarr/" in path or path.lower().endswith(_NO_GZIP_SUFFIXES):
            return await self.raw(scope, receive, send)
        return await self.gzip(scope, receive, send)


def json_text(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


async def params(request):
    out = dict(request.query_params)
    body = await request.body()
    if body:
        try:
            out.update({k: v[0] for k, v in parse_qs(body.decode("utf-8", "replace")).items()})
        except Exception:
            pass
    return out


def slice_dir(slice_id):
    return os.path.join(ARGS.root, slice_id)


def zarr_path(slice_id, *parts):
    return os.path.join(slice_dir(slice_id), *parts)


def safe_slice(s):
    return bool(re.fullmatch(r"[A-Za-z0-9._-]+", s or ""))


# ---------------------------------------------------------------- static
async def homepage(request):
    return FileResponse(os.path.join(ARGS.frontend, "home.html"))


async def module_page(request):
    return FileResponse(os.path.join(ARGS.frontend, "module.html"))


_REQUIRED_FRONTEND_VIDEOS = (
    "data/static/Analysis_show/ROI_AnalysisShow.mp4",
    "data/static/Analysis_show/Trajectory_AnalysisShow.mp4",
    "data/static/Help_show/tools.mp4",
    "data/static/Help_show/Numericlayer.mp4",
    "data/static/Help_show/Viewlayer.mp4",
    "data/static/Help_show/MIF.mp4",
)


def _plugin_version():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    try:
        with open(os.path.join(root, ".claude-plugin", "plugin.json"),
                  "r", encoding="utf-8") as fh:
            return str(json.load(fh).get("version") or "unknown")
    except Exception:
        return "unknown"


def _missing_frontend_videos():
    return [rel for rel in _REQUIRED_FRONTEND_VIDEOS
            if not os.path.isfile(os.path.join(ARGS.frontend, rel))]


async def health(request):
    missing_videos = _missing_frontend_videos()
    ready = (os.path.isdir(ARGS.root) and os.path.isdir(ARGS.frontend)
             and not missing_videos)
    return JSONResponse({"ok": True, "ready": ready,
                         "version": _plugin_version(),
                         "videos": {"ok": not missing_videos,
                                    "missing": missing_videos},
                         "root": ARGS.root})


async def ready(request):
    missing_videos = _missing_frontend_videos()
    ok = (os.path.isdir(ARGS.root) and os.path.isdir(ARGS.frontend)
          and not missing_videos)
    return JSONResponse({"ok": ok, "ready": ok,
                         "videos": {"ok": not missing_videos,
                                    "missing": missing_videos}},
                        status_code=200 if ok else 503)


async def config(request):
    return JSONResponse({
        "root": ARGS.root,
        "frontend": ARGS.frontend,
        "slices": sorted([d for d in os.listdir(ARGS.root) if os.path.isdir(os.path.join(ARGS.root, d))])
        if os.path.isdir(ARGS.root) else [],
    })


def _slice_summary(sid):
    base = os.path.join(ARGS.root, sid)
    meta = {}
    try:
        with open(os.path.join(base, "slice_meta.json"), "r", encoding="utf-8") as fh:
            meta = json.load(fh)
    except Exception:
        meta = {}
    he_zarr = os.path.join(base, "HE", sid + ".zarr")
    mif_zarr = os.path.join(base, "MIF", sid + "_ROSIE.ome.zarr")
    cell_zarr = os.path.join(base, "cell", "cell_contours.zarr")
    cell_adata = os.path.join(base, "cell", "output_adata.zarr")
    gene_zarr = os.path.join(base, "gene_daixiepathway", "output_adata.zarr")
    cluster_dir = os.path.join(base, "cluster")
    thumb = None
    for kind in ("suolve", "suolv"):
        cand = os.path.join(ARGS.meta_root, kind, sid + ".png")
        if os.path.isfile(cand):
            prefix = "/data/suolve/" if kind == "suolve" else "/data/suolv/"
            thumb = prefix + sid + ".png"
            break
    try:
        mtime = os.path.getmtime(base)
    except Exception:
        mtime = 0
    return {
        "id": sid,
        "title": meta.get("organ") or meta.get("tech") or sid,
        "meta": meta,
        "thumb": thumb,
        "modified": mtime,
        "available": {
            "he": os.path.isdir(he_zarr),
            "mif": os.path.isdir(mif_zarr),
            "cell": os.path.isdir(cell_zarr) or os.path.isdir(cell_adata),
            "gene": os.path.isdir(gene_zarr),
            "cluster": os.path.isdir(cluster_dir),
            "protein_png": os.path.isdir(os.path.join(base, "protein_png")),
        },
    }


def _slice_ids():
    try:
        return sorted(entry.name for entry in os.scandir(ARGS.root)
                      if entry.is_dir() and safe_slice(entry.name))
    except Exception:
        return []


def _build_slice_details(names):
    return [_slice_summary(name) for name in names]


def _warm_slices_cache(names):
    try:
        details = _build_slice_details(names)
        SLICES_CACHE.update(
            time=time.time(), names=names, details=True,
            payload={"total": len(details), "slices": details, "root": ARGS.root,
                     "details": True},
        )
    except Exception:
        pass
    finally:
        SLICES_CACHE["warming"] = False


def _quick_slice_list(names):
    """Fast listing: no per-slice stat calls, so a 1,007-slice root answers
    immediately even when the shared filesystem metadata is cold."""
    out = []
    for name in names:
        out.append({
            "id": name,
            "title": name,
            "meta": {},
            "thumb": "/data/suolve/" + name + ".png",
            "modified": 0,
            "available": None,
        })
    return {"total": len(out), "slices": out, "root": ARGS.root, "details": False}


async def api_slices(request):
    """Sample catalogue used by samples.html and the module prev/next nav.

    The fast path returns ids immediately and refreshes the per-slice artifact
    availability in a background thread.  Small roots (<200 slices) are served
    with full details synchronously.
    """
    names = _slice_ids()
    now = time.time()
    cached = SLICES_CACHE.get("payload")
    if cached is not None and SLICES_CACHE.get("names") == names:
        fresh = now - SLICES_CACHE.get("time", 0) < 60
        # Keep serving a complete (details:true) catalogue even after the TTL;
        # refresh it in the background instead of flashing "loading..." again.
        if fresh or cached.get("details"):
            if not fresh and cached.get("details") and not SLICES_CACHE.get("warming"):
                SLICES_CACHE["warming"] = True
                threading.Thread(target=_warm_slices_cache, args=(names,), daemon=True).start()
            return JSONResponse(cached)

    if len(names) <= 200:
        details = _build_slice_details(names)
        payload = {"total": len(details), "slices": details, "root": ARGS.root,
                   "details": True}
        SLICES_CACHE.update(time=now, names=names, details=True, payload=payload)
        return JSONResponse(payload)

    base = _quick_slice_list(names)
    SLICES_CACHE.update(time=now, names=names, details=False, payload=base)
    if not SLICES_CACHE.get("warming"):
        SLICES_CACHE["warming"] = True
        threading.Thread(target=_warm_slices_cache, args=(names,), daemon=True).start()
    return JSONResponse(base)


def _make_protein_thumbnail(src, width):
    im = Image.open(src)
    im = im.convert("RGB")
    im.thumbnail((width, width), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=82, optimize=True)
    return buf.getvalue()


async def api_protein_thumbnail(request):
    """Downscale a (potentially huge) protein PNG for the Proteins tab cards.

    Production protein_png files can be full-slide resolution (several MB each).
    The cards only need a few hundred pixels; serving the original for 50 cards
    moves >100 MB.  Thumbnails are generated once and cached.
    """
    p = dict(request.query_params)
    sid = p.get("slice", "")
    name = os.path.basename(p.get("name", ""))
    if name.lower().endswith(".png"):
        name = name[:-4]
    if not safe_slice(sid) or not re.fullmatch(r"[A-Za-z0-9._+-]+", name or ""):
        return Response("bad request", status_code=400)
    try:
        width = max(32, min(1024, int(p.get("w", "320"))))
    except Exception:
        width = 320
    src = os.path.join(slice_dir(sid), "protein_png", name + ".png")
    if not os.path.isfile(src):
        return Response("not found", status_code=404)
    try:
        mtime = os.path.getmtime(src)
    except Exception:
        mtime = 0
    key = (sid, name, width, int(mtime))
    data = THUMB_CACHE.get(key)
    if data is None:
        try:
            data = await run_in_threadpool(_make_protein_thumbnail, src, width)
        except Exception as exc:
            return Response("thumbnail error: %s" % exc, status_code=500)
        if len(THUMB_CACHE) > 600:
            THUMB_CACHE.clear()
        THUMB_CACHE[key] = data
    headers = {
        "Cache-Control": "public, max-age=604800, immutable",
        "ETag": '"%s"' % hashlib.md5(data).hexdigest(),
    }
    return Response(data, media_type="image/jpeg", headers=headers)


# ---------------------------------------------------------------- actions
async def get_spotsinfo(request):
    p = await params(request)
    sid = p.get("sliceid", "")
    if not safe_slice(sid):
        return JSONResponse({"data": "[]", "patientInfo": "[]"})
    key = ("spots", sid)
    if key in CACHE:
        return JSONResponse(CACHE[key])
    z = zarr_path(sid, "gene_daixiepathway", "output_adata.zarr")
    spots = []
    try:
        arr = zarr.open_group(z, mode="r")["obsm"]["spatial"]
        xy = np.asarray(arr)
        spots = [{"x": float(a), "y": float(b)} for a, b in xy[:, :2]]
    except Exception:
        try:
            a = ad.read_zarr(z)
            xy = np.asarray(a.obsm["spatial"])
            spots = [{"x": float(x), "y": float(y)} for x, y in xy[:, :2]]
        except Exception:
            spots = []
    mut, drug = [], []
    mg = os.path.join(ARGS.meta_root, "sample_gene", sid + ".csv")
    md = os.path.join(ARGS.meta_root, "sample_drug", sid + ".csv")
    if os.path.isfile(mg):
        try:
            d = pd.read_csv(mg)
            if "molecular_tests.gene_symbol" in d:
                mut = [{"gene_symbol": str(r.get("molecular_tests.gene_symbol", "")),
                        "variant_type": str(r.get("molecular_tests.variant_type", ""))}
                       for _, r in d.iterrows()]
        except Exception:
            pass
    if os.path.isfile(md):
        try:
            d = pd.read_csv(md)
            col = "treatments.therapeutic_agents"
            if col in d:
                drug = [{"drug_treat": str(x)} for x in d[col].dropna().tolist()]
        except Exception:
            pass
    payload = {
        "data": json_text(spots),
        "patientInfo": json_text([
            {"mutation_status": bool(mut), "mutation_info": mut},
            {"drug_status": bool(drug), "drug_info": drug},
        ]),
    }
    CACHE[key] = payload
    return JSONResponse(payload)


def _measurement_metrics(df):
    candidates = [
        "Nucleus: Area", "Nucleus: Perimeter", "Nucleus: Circularity",
        "Nucleus: Eccentricity", "Nucleus: Hematoxylin OD mean", "Nucleus: Eosin OD mean",
        "Cell: Area", "Cell: Circularity", "Cell: Eccentricity",
    ]
    metrics = [c for c in candidates if c in df.columns]
    for c in df.columns:
        if len(metrics) >= 9:
            break
        if c not in metrics and pd.api.types.is_numeric_dtype(df[c]):
            metrics.append(c)
    return metrics[:9]


def _box(values):
    v = np.asarray(values, dtype=float)
    v = v[np.isfinite(v)]
    if len(v) == 0:
        return [0, 0, 0, 0, 0], [], []
    q1, med, q3 = np.percentile(v, [25, 50, 75])
    iqr = q3 - q1
    lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    upper = v[v > hi].tolist()
    lower = v[v < lo].tolist()
    return [float(v.min()), float(q1), float(med), float(q3), float(v.max())], upper, lower


def _bh(pvals):
    p = np.asarray(pvals, dtype=float)
    n = len(p)
    order = np.argsort(p)
    q = np.empty(n, dtype=float)
    prev = 1.0
    for rank, idx in enumerate(order[::-1], start=1):
        val = min(prev, p[idx] * n / (n - rank + 1))
        q[idx] = val
        prev = val
    return q.tolist()


def _statistic_boxplot_payload(sid):
    """CPU-heavy KMeans/statistics worker (run off the event loop).

    On a 30k-cell production slice this takes tens of seconds; doing it inside
    the async handler blocked every zarr chunk request queued behind it.
    """
    key = ("box", sid)
    if key in CACHE:
        return CACHE[key]
    empty = {"data": json_text({"data": {}})}
    txt = os.path.join(slice_dir(sid), "cell", sid + "_measurements.txt")
    if not os.path.isfile(txt):
        return empty
    df = pd.read_csv(txt, sep="\t", low_memory=False)
    metrics = _measurement_metrics(df)
    if len(metrics) < 9:
        return empty
    X = df[metrics].apply(pd.to_numeric, errors="coerce").fillna(0.0).to_numpy()
    Xs = StandardScaler().fit_transform(X)
    out = {"data": {}}
    for k in (5, 8, 12, 15):
        labels = KMeans(n_clusters=k, n_init=10, random_state=0).fit_predict(Xs)
        metric_names, echarts_series, outliers_series, test_results = [], {}, {}, []
        pvals = []
        for j, metric in enumerate(metrics):
            groups = [X[labels == c, j] for c in range(k)]
            series, upper, lower = [], [], []
            for g in groups:
                b, u, l = _box(g)
                series.append(b)
                upper.extend(u[:200])
                lower.extend(l[:200])
            metric_names.append(metric)
            echarts_series[metric] = {"xAxis": [f"C{i+1}" for i in range(k)], "seriesData": series}
            outliers_series[metric] = {"upper": upper, "lower": lower}
            try:
                pv = float(kruskal(*[g for g in groups if len(g) > 0]).pvalue)
            except Exception:
                pv = 1.0
            pvals.append(pv)
            test_results.append({"metric": metric, "p_adjust_BH": None})
        q = _bh(pvals)
        for tr, qv in zip(test_results, q):
            tr["p_adjust_BH"] = float(qv)
        out["data"][f"cluster{k}"] = {
            "metric_names": metric_names,
            "echarts_series": echarts_series,
            "outliers_series": outliers_series,
            "test_results": test_results,
        }
    payload = {"data": json_text(out)}
    CACHE[key] = payload
    return payload


async def statistic_boxplot(request):
    p = await params(request)
    sid = p.get("slice", "")
    if not safe_slice(sid):
        return JSONResponse({"data": json_text({"data": {}})})
    payload = await run_in_threadpool(_statistic_boxplot_payload, sid)
    return JSONResponse(payload)


def _load_histobox_sync(p):
    """Port of my-api/custom_threshold.py using sklearn HDBSCAN.

    Runs in a worker thread: HDBSCAN and writing the overlay zarr can take
    seconds and must not block the event loop serving zarr tiles.
    """
    sid = p.get("slice_name", "")
    histo_type = p.get("histo_type", "")
    histo_type = {"mesenchyme": "mesenchye"}.get(histo_type, histo_type)
    if not safe_slice(sid):
        return JSONResponse({"data": "Error: bad slice"})
    try:
        threshold = float(p.get("threshold", "0.5"))
    except Exception:
        return JSONResponse({"data": "Error: bad threshold"})
    base = slice_dir(sid)
    coord_path = os.path.join(base, "histo", "multi_region_spot_coords.csv")
    weight_path = os.path.join(base, "histo", "multi_region_spot_weight.csv")
    img_path = os.path.join(base, "cell", sid + "_contours.png")
    if not (os.path.isfile(coord_path) and os.path.isfile(weight_path) and os.path.isfile(img_path)):
        return JSONResponse({"data": "Error: missing histo inputs"})
    coord = pd.read_csv(coord_path)
    weight = pd.read_csv(weight_path)
    if "spot" not in coord or "spot" not in weight or histo_type not in weight:
        return JSONResponse({"data": "Error: bad histo columns"})
    coord["spot"] = coord["spot"].astype(str)
    weight["spot"] = weight["spot"].astype(str)
    sel = weight[weight[histo_type] > threshold].copy()
    if sel.empty:
        return JSONResponse({"data": "Error: no spots above threshold"})
    sc = coord[coord["spot"].isin(sel["spot"])].copy()
    if sc.empty:
        return JSONResponse({"data": "Error: no coords"})
    xs = np.sort(coord["X"].dropna().unique())
    if len(xs) < 2:
        return JSONResponse({"data": "Error: bad X spacing"})
    diffs = np.diff(xs)
    diffs = diffs[diffs > 0]
    if len(diffs) == 0:
        return JSONResponse({"data": "Error: bad X spacing"})
    half = float(diffs.min()) / 2.0
    pts = sc[["X", "Y"]].to_numpy(dtype=float)
    if len(pts) < 5:
        return JSONResponse({"data": f"Error: only {len(pts)} spots"})
    try:
        from sklearn.cluster import HDBSCAN
        labels = HDBSCAN(min_cluster_size=5).fit_predict(pts)
    except Exception:
        from sklearn.cluster import DBSCAN
        labels = DBSCAN(eps=half * 2.5, min_samples=3).fit_predict(pts)
    sc["cluster"] = labels
    valid = [c for c in pd.Series(labels).value_counts().index if c != -1 and (labels == c).sum() >= 3]
    if not valid:
        return JSONResponse({"data": "Error: no valid clusters"})
    ref = Image.open(img_path)
    iw, ih = ref.size
    img = Image.new("RGBA", (iw, ih), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for cid in valid:
        sub = sc[sc["cluster"] == cid]
        corners = []
        for _, row in sub.iterrows():
            x, y = float(row["X"]), float(row["Y"])
            corners.extend([(x - half, y - half), (x - half, y + half),
                            (x + half, y - half), (x + half, y + half)])
        try:
            from scipy.spatial import ConvexHull
            hull = ConvexHull(np.asarray(corners, dtype=float))
            poly = [corners[i] for i in hull.vertices]
        except Exception:
            poly = [(sub["X"].min() - half, sub["Y"].min() - half),
                    (sub["X"].max() + half, sub["Y"].min() - half),
                    (sub["X"].max() + half, sub["Y"].max() + half),
                    (sub["X"].min() - half, sub["Y"].max() + half)]
        poly = [(min(max(x, 0), iw - 1), min(max(y, 0), ih - 1)) for x, y in poly]
        draw.polygon(poly, outline=(255, 0, 0, 255), width=15)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    out = os.path.join(base, f"three_histo_area_{ts}.zarr")
    arr = np.transpose(np.array(img.convert("RGB")), (2, 0, 1))
    try:
        from vitessce.data_utils import rgb_img_to_ome_zarr
        rgb_img_to_ome_zarr(arr, out, axes="cyx", chunks=(1, 256, 256), img_name="ROI")
    except Exception as e:
        return JSONResponse({"data": f"Error: {e}"})
    # remove older generated overlays, keep the new one
    for d in os.listdir(base):
        if d.startswith("three_histo_area_") and d.endswith(".zarr") and d != os.path.basename(out):
            shutil.rmtree(os.path.join(base, d), ignore_errors=True)
    return JSONResponse({"data": json_text({"data": ts})})


async def load_histobox(request):
    p = await params(request)
    return await run_in_threadpool(_load_histobox_sync, p)


def _trajectory_indices(xy, start, end, box_width=160.0):
    """Spots inside the rectangle swept between two trajectory endpoints.

    Port of ``get_points_in_rectangle`` in FiveTypecurveAnalysis.java: the
    rectangle has the requested width and is bounded by the start/end points;
    spots are ordered by their projection along the start-to-end vector.
    """
    n = xy.shape[0]
    if not (0 <= start < n and 0 <= end < n) or start == end:
        return []
    p1 = xy[start]
    p2 = xy[end]
    vector = p2 - p1
    length = float(np.linalg.norm(vector))
    if length <= 0:
        return []
    unit = vector / length
    normal = np.array([-unit[1], unit[0]], dtype=float)
    relative = xy - p1
    proj_u = relative @ unit
    proj_n = relative @ normal
    half = box_width / 2.0
    eps = 1e-9
    inside = ((proj_u >= -eps) & (proj_u <= length + eps)
              & (np.abs(proj_n) <= half + eps))
    indices = np.where(inside)[0]
    indices = indices[np.argsort(proj_u[indices])]
    return indices.tolist()


def _five_type_curve_payload(sid, start, end):
    base = slice_dir(sid)
    gz = os.path.join(base, "gene_daixiepathway", "output_adata.zarr")
    if not os.path.isdir(gz):
        return {"data": json_text({})}
    try:
        g = zarr.open_group(gz, mode="r")
        X = np.asarray(g["X"][:], dtype=np.float32)
        xy = np.asarray(g["obsm"]["spatial"][:], dtype=float)
        genes = [str(x) for x in g["var"]["_index"][:]]
    except Exception:
        return {"data": json_text({})}
    n = min(X.shape[0], xy.shape[0], len(genes))
    indices = _trajectory_indices(xy[:n], start, end, 160.0)
    if not indices:
        return {"data": json_text({})}
    idx = np.asarray(indices, dtype=int)
    spots = [f"spot_{i}" for i in indices]

    def dataset(features, values, default=None, spot_names=None):
        return {
            "features": features,
            "spots": spot_names if spot_names is not None else spots,
            "default_selected": (default if default is not None
                                 else features[:min(5, len(features))]),
            "values": values,
        }

    # Distance from the first selected spot, as in the production backend
    # (not cumulative path length).
    distances = np.sqrt(np.sum((xy[idx] - xy[idx[0]]) ** 2, axis=1))
    out = {"normal_distances": np.round(distances).astype(int).tolist()}

    # Genes: all predicted genes, matching the production frontend contract.
    exp_vals = {genes[j]: X[idx, j].round(4).tolist() for j in range(len(genes))}
    out["exp_array"] = dataset(genes, exp_vals)

    # Proteins
    prot_csv = os.path.join(base, "MIF", "MIF_expression_dynamic_radius.csv")
    out["pro_array"] = dataset([], {}, [])
    if os.path.isfile(prot_csv):
        try:
            d = pd.read_csv(prot_csv, index_col=0).reindex(
                columns=[f"spot_{i}" for i in indices])
            pv = d.to_numpy(np.float32)
            feats = [str(x) for x in d.index]
            out["pro_array"] = dataset(
                feats, {f: pv[i].round(4).tolist() for i, f in enumerate(feats)})
        except Exception:
            pass

    # Cell indicators: mean over cells inside a 112-px square around each spot.
    txt = os.path.join(base, "cell", sid + "_measurements.txt")
    out["spot_mean_mat"] = dataset([], {}, [])
    cell_metric_indices = (9, 27, 49, 11, 32, 29, 15, 45, 17)
    if os.path.isfile(txt):
        try:
            df = pd.read_csv(txt, sep="\t", low_memory=False)
            metric_cols = [df.columns[i - 1] for i in cell_metric_indices]
            metrics = [str(c) for c in metric_cols]
            cell_x = pd.to_numeric(df.iloc[:, 6], errors="coerce").to_numpy(float)
            cell_y = pd.to_numeric(df.iloc[:, 7], errors="coerce").to_numpy(float)
            cell_stats = np.column_stack([
                pd.to_numeric(df[c], errors="coerce").to_numpy(float)
                for c in metric_cols
            ])
            half = 112.0 / 2.0
            means = np.full((len(indices), len(metrics)), np.nan, dtype=float)
            for row, spot_id in enumerate(indices):
                cx, cy = xy[spot_id]
                inside = ((cell_x >= cx - half) & (cell_x <= cx + half) &
                          (cell_y >= cy - half) & (cell_y <= cy + half))
                if inside.any():
                    means[row] = np.nanmean(cell_stats[inside], axis=0)
            values = {}
            for j, metric in enumerate(metrics):
                values[metric] = [None if not np.isfinite(v) else round(float(v), 4)
                                  for v in means[:, j]]
            out["spot_mean_mat"] = dataset(metrics, values)
        except Exception:
            pass

    # Metabolism pathways
    pz = os.path.join(base, "gene_daixiepathway", "output_adata_pwy.zarr")
    out["metabolism_array"] = dataset([], {}, [])
    if os.path.isdir(pz):
        try:
            pg = zarr.open_group(pz, mode="r")
            P = np.asarray(pg["X"][:], dtype=np.float32)
            pf = [str(x) for x in pg["var"]["_index"][:]]
            if P.shape[0] >= n:
                out["metabolism_array"] = dataset(
                    pf, {f: P[idx, j].round(4).tolist() for j, f in enumerate(pf)})
        except Exception:
            pass

    # Mechanical pressure: the lixue zarr has its own obs index and spatial
    # coordinates in the production backend, so map the endpoints there.
    out["pressure_array"] = dataset([], {}, [])
    lz = os.path.join(base, "lixue", "lixue.zarr")
    if os.path.isdir(lz):
        try:
            lg = zarr.open_group(lz, mode="r")
            L = np.asarray(lg["X"][:], dtype=np.float32)
            lf = [str(x) for x in lg["var"]["_index"][:]]
            lobs = [str(x) for x in lg["obs"]["_index"][:]]
            lxy = np.asarray(lg["obsm"]["spatial"][:], dtype=float)
            l_start = lobs.index(f"spot_{start}") if f"spot_{start}" in lobs else start
            l_end = lobs.index(f"spot_{end}") if f"spot_{end}" in lobs else end
            lidx = _trajectory_indices(lxy, l_start, l_end, 160.0)
            if not lidx:
                lidx = [lobs.index(s) for s in spots if s in lobs]
            if len(lidx) == len(indices):
                pressure_spots = [lobs[i] for i in lidx]
                out["pressure_array"] = dataset(
                    lf,
                    {f: L[np.asarray(lidx), j].round(4).tolist()
                     for j, f in enumerate(lf)},
                    lf, pressure_spots)
        except Exception:
            pass

    return {"data": json_text(out)}



async def five_type_curve(request):
    p = await params(request)
    sid = p.get("slice", "")
    if not safe_slice(sid):
        return JSONResponse({"data": json_text({})})
    try:
        start = max(0, int(float(p.get("start", 0))))
        end = int(float(p.get("end", start + 50)))
    except Exception:
        start, end = 0, 50
    payload = await run_in_threadpool(_five_type_curve_payload, sid, start, end)
    return JSONResponse(payload)


def _pathway_compare(sid, ids, mask):
    """Differential metabolic pathways for the DEMs scatter.

    Mirrors SpotDistinctAnalysis.java: pathway means in the selected spots vs
    the rest, log2 fold-change with a 1e-6 pseudo-count, two-sided Wilcoxon
    test per pathway, BH adjustment and the up/down/ns grouping used by the
    frontend.
    """
    pz = zarr_path(sid, "gene_daixiepathway", "output_adata_pwy.zarr")
    try:
        g = zarr.open_group(pz, mode="r")
        X = np.asarray(g["X"][:], dtype=np.float64)
        names = [str(x) for x in g["var"]["_index"][:]]
    except Exception:
        return []
    if X.ndim != 2 or X.shape[1] != len(names) or X.shape[0] != len(mask):
        return []
    target = X[mask]
    other = X[~mask]
    if target.shape[0] == 0 or other.shape[0] == 0:
        return []
    target_mean = np.nanmean(target, axis=0)
    other_mean = np.nanmean(other, axis=0)
    pseudo = 1e-6
    logfc = np.log2((target_mean + pseudo) / (other_mean + pseudo))
    p_values = []
    for j in range(X.shape[1]):
        x = target[:, j]
        y = other[:, j]
        if not np.isfinite(x).all() or not np.isfinite(y).all():
            p_values.append(1.0)
            continue
        if len(np.unique(np.concatenate([x, y]))) <= 1:
            p_values.append(1.0)
            continue
        try:
            p_values.append(float(mannwhitneyu(x, y, alternative="two-sided").pvalue))
        except Exception:
            p_values.append(1.0)
    padj = np.asarray(_bh(p_values), dtype=float)
    rows = []
    for j, name in enumerate(names):
        p = float(p_values[j])
        q = float(padj[j])
        if q < 0.05 and logfc[j] > 0.25:
            group = "up"
        elif q < 0.05 and logfc[j] < -0.25:
            group = "down"
        else:
            group = "ns"
        rows.append({
            "gene": name,
            "x": round(float(np.log2(other_mean[j] + 1.0)), 6),
            "y": round(float(np.log2(target_mean[j] + 1.0)), 6),
            "raw_x": round(float(other_mean[j]), 6),
            "raw_y": round(float(target_mean[j]), 6),
            "logFC": round(float(logfc[j]), 6),
            "pvalue": p,
            "padj": q,
            "group": group,
        })
    return rows


def _spot_distinct_payload(sid, ids):
    empty = {"data": json_text({"sigData": {}, "volcanoData": [], "compareScatterData": []}),
             "deprodata": json_text({"code": 0, "data": {"pointsAll": []}})}
    if not safe_slice(sid) or len(ids) < 2:
        return empty
    gz = zarr_path(sid, "gene_daixiepathway", "output_adata.zarr")
    try:
        g = zarr.open_group(gz, mode="r")
        X = np.asarray(g["X"][:], dtype=np.float32)
        genes = [str(x) for x in g["var"]["_index"][:]]
    except Exception:
        return empty
    n = X.shape[0]
    ids = [i for i in ids if 0 <= i < n]
    if len(ids) < 2 or len(ids) >= n:
        return empty
    mask = np.zeros(n, dtype=bool); mask[ids] = True
    a, b = X[mask], X[~mask]
    keep = np.argsort(X.var(axis=0))[::-1][:2000]
    from scipy.stats import ttest_ind
    ma, mb = a[:, keep].mean(axis=0), b[:, keep].mean(axis=0)
    logfc = np.log2((ma + 1e-6) / (mb + 1e-6))
    try:
        pv = ttest_ind(a[:, keep], b[:, keep], axis=0, equal_var=False).pvalue
    except Exception:
        pv = np.ones(len(keep))
    pv = np.nan_to_num(pv, nan=1.0, posinf=1.0, neginf=1.0)
    q = np.asarray(_bh(pv.tolist()))
    sig = (q < 0.05) & (np.abs(logfc) > 0.25)
    volcano = [{"_row": genes[i], "logFC": round(float(lf), 4),
                "p_val": round(float(-np.log10(max(float(qq), 1e-300))), 4),
                "pvalue": float(qq), "sig": "Sig" if bool(ss) else "Not"}
               for i, lf, qq, ss in zip(keep, logfc, q, sig)]
    sigdata = {"n_sig": int(sig.sum()), "n_up": int(((logfc > 0) & sig).sum()),
               "n_down": int(((logfc < 0) & sig).sum())}
    scatter = _pathway_compare(sid, ids, mask)
    return {"data": json_text({"sigData": sigdata, "volcanoData": volcano,
                               "compareScatterData": scatter}),
            "deprodata": json_text({"code": 0, "data": {"pointsAll": []}})}


async def spot_distinct(request):
    p = await params(request)
    sid = p.get("sliceid", "")
    try:
        ids = [int(float(x)) for x in json.loads(p.get("taridsjson", "[]"))]
    except Exception:
        ids = []
    payload = await run_in_threadpool(_spot_distinct_payload, sid, ids)
    return JSONResponse(payload)


_GO_LIB_FILES = (
    ("BP", "GO_Biological_Process_2021.gmt.gz"),
    ("CC", "GO_Cellular_Component_2021.gmt.gz"),
    ("MF", "GO_Molecular_Function_2021.gmt.gz"),
)
_GO_LIB_CACHE = {}
_PANEL_CACHE = {}


def _go_asset_dir():
    """Locate the bundled Enrichr GO GMT libraries."""
    override = os.environ.get("HISTOVIRIOMICS_GO_GMT_DIR")
    if override and os.path.isdir(override):
        return override
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(root, "skills", "run", "assets", "go")


def _load_go_library(filename):
    path = os.path.join(_go_asset_dir(), filename)
    if not os.path.isfile(path):
        return {}
    try:
        stamp = os.path.getmtime(path)
    except OSError:
        return {}
    cached = _GO_LIB_CACHE.get(path)
    if cached and cached[0] == stamp:
        return cached[1]
    gene_sets = {}
    opener = gzip.open if path.endswith(".gz") else open
    try:
        with opener(path, "rt", encoding="utf-8", errors="replace") as fh:
            for line in fh:
                parts = line.rstrip("\n").split("\t")
                if len(parts) < 3:
                    continue
                genes = {g.strip() for g in parts[2:] if g.strip()}
                if genes:
                    gene_sets[parts[0].strip()] = genes
    except Exception:
        return {}
    _GO_LIB_CACHE[path] = (stamp, gene_sets)
    return gene_sets


def _panel_genes(sid):
    """Return the predicted gene vocabulary used as the GO background."""
    cached = _PANEL_CACHE.get(sid)
    if cached:
        return cached
    genes = []
    try:
        g = zarr.open_group(zarr_path(sid, "gene_daixiepathway", "output_adata.zarr"),
                            mode="r")
        genes = [str(x) for x in g["var"]["_index"][:]]
    except Exception:
        genes = []
    _PANEL_CACHE[sid] = genes
    return genes


def _go_analysis_payload(sid, query):
    """GO over-representation for the ROI up-genes (BP/CC/MF).

    Mirrors the production enrichGO call: BH adjustment within each ontology,
    p < 0.05 and q < 0.2, gene-set size 10-500, top 10 terms per ontology.
    """
    panel = _panel_genes(sid)
    if not panel:
        return []
    panel_set = set(panel)
    upper = {g.upper(): g for g in panel}
    mapped = set()
    for gene in query or []:
        gene = str(gene).strip()
        if not gene:
            continue
        if gene in panel_set:
            mapped.add(gene)
        elif gene.upper() in upper:
            mapped.add(upper[gene.upper()])
    if not mapped:
        return []

    n_query = len(mapped)
    n_background = len(panel_set)
    result = []
    for ontology, filename in _GO_LIB_FILES:
        library = _load_go_library(filename)
        if not library:
            continue
        rows = []
        for term, genes in library.items():
            overlap_set = genes & panel_set
            n_term = len(overlap_set)
            if n_term < 10 or n_term > 500:
                continue
            hits = overlap_set & mapped
            n_hits = len(hits)
            if n_hits < 2:
                continue
            p_value = float(hypergeom.sf(n_hits - 1, n_background, n_term, n_query))
            if not np.isfinite(p_value):
                p_value = 1.0
            rows.append((term, n_hits, p_value, hits))
        if not rows:
            continue
        q_values = _bh([row[2] for row in rows])
        terms = []
        for (term, n_hits, p_value, hits), q_value in zip(rows, q_values):
            if p_value >= 0.05 or q_value >= 0.2:
                continue
            go_id = re.search(r"GO:\d+", term)
            terms.append({
                "ID": go_id.group(0) if go_id else "",
                "Description": re.sub(r"\s*\(GO:\d+\)\s*$", "", term).strip(),
                "pvalue": p_value,
                "p.adjust": float(q_value),
                "geneID": "/".join(sorted(hits)),
                "Count": int(n_hits),
                "type": ontology,
                "GeneRatio": f"{n_hits}/{n_query}",
                "BgRatio": f"{n_term}/{n_background}",
            })
        terms.sort(key=lambda x: x["p.adjust"])
        result.extend(terms[:10])
    result.sort(key=lambda x: x["p.adjust"])
    return result


def _active_slice_id():
    sid = str(_run_config().get("slice") or "").strip()
    if sid:
        return sid
    try:
        names = _slice_ids()
        return names[0] if names else ""
    except Exception:
        return ""


async def go_analysis(request):
    p = await params(request)
    try:
        genes = json.loads(p.get("geneJson") or "[]")
    except Exception:
        genes = []
    if not isinstance(genes, list):
        genes = []
    sid = (p.get("slice") or p.get("sliceid") or "").strip() or _active_slice_id()
    payload = await run_in_threadpool(_go_analysis_payload, sid, genes)
    return JSONResponse({"data": json_text(payload)})



_SAMPLE_METADATA_COLUMNS = [
    "sample_name", "cases.primary_site", "age_at_diagnosis", "demographic.gender",
    "demographic.vital_status", "diagnoses.ajcc_clinical_stage",
    "diagnoses.metastasis_at_diagnosis",
    "pathology_details.lymphatic_invasion_present", "cases.disease_type",
    "preservation_method", "Source", "survival",
]


def _run_config():
    """Return the run config written by run_slide.sh, if present."""
    for name in ("config.json", "slice_meta.json"):
        path = os.path.join(ARGS.meta_root, name)
        if not os.path.isfile(path):
            continue
        try:
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            if isinstance(data, dict):
                return data
        except Exception:
            continue
    return {}


def sample_metadata_csv(request):
    """One-row, patient-free metadata table for the local single-slide UI.

    Only fields supplied by the user/run are populated; clinical columns are
    intentionally blank.  A production deployment may serve a fuller table
    separately, but the skill never ships patient-level data.
    """
    cfg = _run_config()
    sid = str(cfg.get("slice") or "").strip()
    if not sid:
        try:
            names = _slice_ids()
            sid = names[0] if names else ""
        except Exception:
            sid = ""
    row = {
        "sample_name": sid,
        "cases.primary_site": cfg.get("primary_site") or cfg.get("organ") or "",
        "cases.disease_type": cfg.get("disease_type") or "",
        "preservation_method": cfg.get("preservation") or "",
        "Source": cfg.get("source") or "user",
        "survival": cfg.get("tcga_cancer") or "",
    }
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(_SAMPLE_METADATA_COLUMNS)
    writer.writerow([row.get(k, "") for k in _SAMPLE_METADATA_COLUMNS])
    return Response(buf.getvalue(), media_type="text/csv")


def _configured_tcga_cancer():
    """Read the cohort code written by run_slide.sh (or slice_meta.json)."""
    for name in ("config.json", "slice_meta.json"):
        path = os.path.join(ARGS.meta_root, name)
        if not os.path.isfile(path):
            continue
        try:
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
        except Exception:
            continue
        for key in ("tcga_cancer", "survival", "cancer"):
            value = data.get(key)
            if value and str(value).strip().lower() not in ("--", "na", "none", "null", "undefined"):
                return str(value).strip()
    return None


async def survival_analysis(request):
    p = await params(request)
    task_id = p.get("taskId") or f"surv_{int(time.time() * 1000)}"
    cancer = (p.get("tcga_cancer") or "").strip() or _configured_tcga_cancer()
    try:
        genes = json.loads(p.get("geneJson") or "[]")
    except Exception:
        genes = []
    survival_mod.start_task(task_id, cancer, genes)
    return JSONResponse({"status": "running", "taskId": task_id})


async def check_survival(request):
    p = await params(request)
    task_id = p.get("taskId") or ""
    task = survival_mod.get_task(task_id)
    if task is None:
        return JSONResponse({"status": "failed",
                             "message": "survival task not found"})
    return JSONResponse(task)


_BOXPLOT_METRIC_COLS = (9, 27, 49, 11, 32, 29, 15, 45, 17)
_PROCEL_METRIC_COLS = (9, 27, 49, 11, 32, 29, 15, 45, 17)


def _measurements_frame(sid):
    """Load the QuPath measurement table for a slice."""
    txt = os.path.join(slice_dir(sid), "cell", sid + "_measurements.txt")
    if not os.path.isfile(txt):
        return None
    try:
        return pd.read_csv(txt, sep="\t", low_memory=False)
    except Exception:
        return None


def _boxplot_payload(sid, cell_ids):
    """Wilcoxon comparison of selected-cell metrics against the rest.

    Mirrors BoxplotAnalysis.java: nine QuPath metrics, selected cells vs the
    remaining cells, two-sided Wilcoxon rank-sum test and log2 fold-change of
    the means.  The frontend expects a JSON string in ``data``.
    """
    df = _measurements_frame(sid)
    if df is None or df.shape[1] < 49:
        return {"data": "[]"}
    id_col = df.columns[2]
    selected = {str(v) for v in cell_ids if str(v)}
    if not selected:
        return {"data": "[]"}
    is_selected = df[id_col].astype(str).isin(selected).to_numpy()
    if not is_selected.any():
        return {"data": "[]"}

    out = []
    for r_index in _BOXPLOT_METRIC_COLS:
        col_name = df.columns[r_index - 1]
        values = pd.to_numeric(df[col_name], errors="coerce")
        finite = values.notna().to_numpy()
        cell_mask = is_selected & finite
        other_mask = (~is_selected) & finite
        cell_values = values[cell_mask]
        other_values = values[other_mask]
        cell_dict = {str(k): float(v) for k, v in
                     zip(df[id_col][cell_mask], cell_values)}
        other_dict = {str(k): float(v) for k, v in
                      zip(df[id_col][other_mask], other_values)}
        p_value = None
        log2fc = None
        if len(cell_values) and len(other_values):
            try:
                p_value = float(mannwhitneyu(cell_values, other_values,
                                             alternative="two-sided").pvalue)
            except Exception:
                p_value = None
            mean_cell = float(np.mean(cell_values))
            mean_other = float(np.mean(other_values))
            if mean_cell > 0 and mean_other > 0:
                log2fc = float(np.log2(mean_cell / mean_other))
        out.append({
            "colIndex": r_index,
            "colName": col_name,
            "cellValues": cell_dict,
            "otherValues": other_dict,
            "p_value": p_value,
            "log2FC": log2fc,
        })
    return {"data": json_text(out)}


async def boxplot_analysis(request):
    p = await params(request)
    sid = (p.get("sliceid") or p.get("slice") or "").strip()
    try:
        cell_ids = json.loads(p.get("cellJson") or "[]")
    except Exception:
        cell_ids = []
    if not safe_slice(sid) or not isinstance(cell_ids, list):
        return JSONResponse({"data": "[]"})
    key = ("roi_box", sid, hashlib.md5(
        "\x1f".join(sorted(str(x) for x in cell_ids)).encode("utf-8")).hexdigest())
    if key in CACHE:
        return JSONResponse(CACHE[key])
    payload = await run_in_threadpool(_boxplot_payload, sid, cell_ids)
    if payload.get("data") != "[]":
        CACHE[key] = payload
    return JSONResponse(payload)


def _procellcor_payload(sid, spot_radius, spot_ids):
    """Protein-by-cell-metric Spearman heatmap for the selected ROI.

    Mirrors ProCellCorAnalysis.java: each selected spot covers a square of
    ``spotRadius`` pixels; a cell is assigned to the first spot that covers it.
    Protein values are rounded to two decimals before Spearman correlation and
    BH adjustment, as in the production R code.
    """
    empty = {"data": json_text({"xAxis": [], "yAxis": [], "data": [],
                                "correlationType": "spearman",
                                "pAdjustMethod": "fdr"})}
    if not safe_slice(sid):
        return empty
    base = slice_dir(sid)
    mif_path = os.path.join(base, "MIF", "MIF_expression_dynamic_radius.csv")
    cell_path = os.path.join(base, "cell", sid + "_measurements.txt")
    spatial_path = os.path.join(base, "gene_daixiepathway",
                                "output_adata.zarr", "obsm", "spatial")
    if not (os.path.isfile(mif_path) and os.path.isfile(cell_path)
            and os.path.exists(spatial_path)):
        return empty
    try:
        mif = pd.read_csv(mif_path, index_col=0)
        cells = pd.read_csv(cell_path, sep="\t", low_memory=False)
        spatial = np.asarray(zarr.open(spatial_path, mode="r")[:], dtype=float)
    except Exception:
        return empty
    if cells.shape[1] < 49 or mif.shape[0] == 0:
        return empty

    ids = []
    try:
        for value in spot_ids:
            value = int(float(value))
            if value not in ids and 0 <= value < spatial.shape[0]:
                ids.append(value)
    except Exception:
        pass
    ids = [i for i in ids if f"spot_{i}" in mif.columns]
    if not ids:
        return empty

    cell_ids = cells.iloc[:, 2].astype(str).to_numpy()
    cell_x = pd.to_numeric(cells.iloc[:, 6], errors="coerce").to_numpy(dtype=float)
    cell_y = pd.to_numeric(cells.iloc[:, 7], errors="coerce").to_numpy(dtype=float)
    metric_names = [str(cells.columns[i - 1]) for i in _PROCEL_METRIC_COLS]
    metric_values = np.column_stack([
        pd.to_numeric(cells.iloc[:, i - 1], errors="coerce").to_numpy(dtype=float)
        for i in _PROCEL_METRIC_COLS
    ])

    radius = float(spot_radius)
    protein_vectors = []
    stat_vectors = []
    seen = set()
    for spot_id in ids:
        x, y = spatial[spot_id, 0], spatial[spot_id, 1]
        in_box = np.where((cell_x >= x - radius) & (cell_x <= x + radius) &
                          (cell_y >= y - radius) & (cell_y <= y + radius))[0]
        if in_box.size == 0:
            continue
        vector = pd.to_numeric(mif[f"spot_{spot_id}"], errors="coerce").to_numpy(dtype=float)
        vector = np.round(vector, 2)
        for idx in in_box:
            name = cell_ids[idx]
            if name in seen:
                continue
            seen.add(name)
            protein_vectors.append(vector)
            stat_vectors.append(metric_values[idx])
    if not protein_vectors:
        return empty

    protein_matrix = np.vstack(protein_vectors).T
    stat_matrix = np.vstack(stat_vectors)
    proteins = [str(x) for x in mif.index]
    n_prot = protein_matrix.shape[0]
    n_metrics = stat_matrix.shape[1]

    correlations = np.zeros((n_prot, n_metrics), dtype=float)
    p_values = np.ones((n_prot, n_metrics), dtype=float)
    for i in range(n_prot):
        x = protein_matrix[i]
        if not np.isfinite(x).all() or np.nanstd(x) == 0:
            continue
        for j in range(n_metrics):
            y = stat_matrix[:, j]
            if not np.isfinite(y).all() or np.nanstd(y) == 0:
                continue
            try:
                rho, pv = spearmanr(x, y)
            except Exception:
                continue
            if np.isfinite(rho):
                correlations[i, j] = float(rho)
            if np.isfinite(pv):
                p_values[i, j] = float(pv)
    adjusted = np.asarray(_bh(p_values.ravel().tolist()), dtype=float).reshape(
        p_values.shape)

    items = []
    for j, stat_name in enumerate(metric_names):
        for i, protein in enumerate(proteins):
            q = float(adjusted[i, j])
            items.append({
                "x": j,
                "y": i,
                "xName": stat_name,
                "yName": protein,
                "correlation": round(float(correlations[i, j]), 6),
                "p_value": q,
                "significant": bool(q < 0.05),
            })
    return {"data": json_text({
        "xAxis": metric_names,
        "yAxis": proteins,
        "data": items,
        "correlationType": "spearman",
        "pAdjustMethod": "fdr",
    })}


async def procellcor_analysis(request):
    p = await params(request)
    sid = (p.get("slice") or p.get("sliceid") or "").strip()
    try:
        radius = float(p.get("spotRadius") or 0)
        spot_ids = json.loads(p.get("spot") or "[]")
    except Exception:
        radius, spot_ids = 0.0, []
    if not safe_slice(sid) or radius <= 0 or not isinstance(spot_ids, list):
        return JSONResponse({"data": "[]"})
    key = ("roi_procell", sid, round(radius, 3),
           hashlib.md5(json_text(spot_ids).encode("utf-8")).hexdigest())
    if key in CACHE:
        return JSONResponse(CACHE[key])
    payload = await run_in_threadpool(_procellcor_payload, sid, radius, spot_ids)
    CACHE[key] = payload
    return JSONResponse(payload)



async def cancel_task(request):
    return JSONResponse({"ok": True})


async def download_slice(request):
    sid = request.query_params.get("slice", "")
    if not safe_slice(sid):
        return Response("bad slice", status_code=400)
    base = slice_dir(sid)
    if not os.path.isdir(base):
        return Response("not found", status_code=404)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED, allowZip64=True) as zf:
        for root, dirs, files in os.walk(base):
            for f in files:
                full = os.path.join(root, f)
                zf.write(full, os.path.relpath(full, base))
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/zip",
                             headers={"Content-Disposition": f'attachment; filename="{sid}.zip"'})


async def root_thumb(request):
    """Serve root-level preview thumbnails (suolv/suolve/zhushi_suolv)."""
    p = request.url.path
    for kind in ("zhushi_suolv", "suolve", "suolv"):
        prefix = f"/{kind}/" if kind == "zhushi_suolv" else f"/data/{kind}/"
        if p.startswith(prefix):
            rel = p[len(prefix):]
            break
    else:
        return JSONResponse({"error": "not found"}, status_code=404)
    parts = [x for x in rel.split("/") if x not in ("", ".", "..")]
    if not parts:
        return JSONResponse({"error": "not found"}, status_code=404)
    base = os.path.join(ARGS.meta_root, kind)
    full = os.path.abspath(os.path.join(base, *parts))
    if full.startswith(os.path.abspath(base) + os.sep) and os.path.isfile(full):
        return FileResponse(full)
    # Fall back to the bundled frontend assets (demo thumbnail) when the run has none.
    alt = os.path.abspath(os.path.join(ARGS.frontend, p.lstrip("/")))
    froot = os.path.abspath(ARGS.frontend)
    if alt.startswith(froot + os.sep) and os.path.isfile(alt):
        return FileResponse(alt)
    return JSONResponse({"error": "not found"}, status_code=404)


def app_factory():
    routes = [
        Route("/healthz", health),
        Route("/readyz", ready),
        Route("/api/config", config),
        Route("/api/slices", api_slices),
        Route("/api/protein_thumbnail", api_protein_thumbnail),
        Route("/data/sample_metadata.csv", sample_metadata_csv),
        Route("/module", module_page),
        Route("/", homepage),
        Route("/GetSpotsinfo.action", get_spotsinfo, methods=["POST"]),
        Route("/StatisticBoxplot.action", statistic_boxplot, methods=["POST"]),
        Route("/LoadHistoBoxAnalysis.action", load_histobox, methods=["POST"]),
        Route("/FiveTypecurveAnalysis.action", five_type_curve, methods=["POST"]),
        Route("/SpotDistinctAnalysis.action", spot_distinct, methods=["POST"]),
        Route("/GoAnalysis.action", go_analysis, methods=["POST"]),
        Route("/SurvivalAnalysis.action", survival_analysis, methods=["POST"]),
        Route("/CheckSurvivalStatus.action", check_survival, methods=["POST"]),
        Route("/BoxplotAnalysis.action", boxplot_analysis, methods=["POST"]),
        Route("/ProCellCorAnalysis.action", procellcor_analysis, methods=["POST"]),
        Route("/cancelTask.action", cancel_task, methods=["POST"]),
        Route("/downloadSlice.action", download_slice, methods=["GET"]),
        Route("/zhushi_suolv/{path:path}", root_thumb, methods=["GET"]),
        Route("/data/suolve/{path:path}", root_thumb, methods=["GET"]),
        Route("/data/suolv/{path:path}", root_thumb, methods=["GET"]),
        Mount("/HistoVirOmics", app=StaticFiles(directory=ARGS.root, html=False, follow_symlink=True)),
        Mount("/", app=StaticFiles(directory=ARGS.frontend, html=True, follow_symlink=True)),
    ]
    middleware = [
        Middleware(CacheHeadersMiddleware),
        Middleware(SelectiveGZipMiddleware, minimum_size=1024, compresslevel=6),
    ]
    return Starlette(routes=routes, middleware=middleware)


def main():
    global ARGS
    ap = argparse.ArgumentParser()
    ap.add_argument("--frontend", required=True)
    ap.add_argument("--root", required=True, help="slice root containing <slice>/...")
    ap.add_argument("--meta-root", default=None, help="root containing sample_gene/sample_drug")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8060)
    ARGS = ap.parse_args()
    ARGS.frontend = os.path.abspath(ARGS.frontend)
    ARGS.root = os.path.abspath(ARGS.root)
    ARGS.meta_root = os.path.abspath(ARGS.meta_root or ARGS.root)
    # Warm the sample-catalogue availability in the background so the first
    # samples.html visitor does not wait for thousands of cold filesystem stats.
    try:
        names = _slice_ids()
        if len(names) > 200:
            SLICES_CACHE["warming"] = True
            threading.Thread(target=_warm_slices_cache, args=(names,), daemon=True).start()
    except Exception:
        pass
    import uvicorn
    uvicorn.run(app_factory(), host=ARGS.host, port=ARGS.port, log_level="info")


if __name__ == "__main__":
    main()
