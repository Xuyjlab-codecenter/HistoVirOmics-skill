#!/usr/bin/env python3
"""STPath zero-shot inference for one cropped H&E slide.

Portable adaptation of slide_segmentation.py + extract_img_features.py +
stpath_inference.py from the STPath repository.
"""
import argparse
import json
import os
import sys

import numpy as np
if not hasattr(np, "float_"):
    np.float_ = np.float64
if not hasattr(np, "complex_"):
    np.complex_ = np.complex128
import pandas as pd
import torch
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from config import load, paths

TILE = 112
BATCH = 32


def load_gigapath(weight_path, device):
    import timm
    from torch.nn import functional as F
    model = timm.create_model(
        "vit_giant_patch14_dinov2", img_size=TILE, in_chans=3, patch_size=16,
        embed_dim=1536, depth=40, num_heads=24, init_values=1e-5,
        mlp_ratio=5.33334, num_classes=0,
    ).to(device)
    ckpt = torch.load(weight_path, map_location="cpu")
    sd = ckpt.get("model", ckpt) if isinstance(ckpt, dict) else ckpt
    sd = {k.replace("module.", ""): v for k, v in sd.items()}
    if "pos_embed" in sd and model.pos_embed.shape != sd["pos_embed"].shape:
        pe = sd["pos_embed"][:, 1:, :]
        side = int(pe.shape[1] ** 0.5)
        pe = pe.reshape(1, side, side, 1536).permute(0, 3, 1, 2)
        pe = F.interpolate(pe, size=(TILE // 16, TILE // 16), mode="bicubic", align_corners=False)
        pe = pe.permute(0, 2, 3, 1).reshape(1, -1, 1536)
        sd["pos_embed"] = torch.cat([sd["pos_embed"][:, :1, :], pe], dim=1)
    model.load_state_dict(sd, strict=True)
    model.eval()
    return model


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    a = ap.parse_args()
    cfg = load(a.config); p = paths(cfg)
    state_path = os.path.join(p["run"], "real_data_state.json")
    if os.path.isfile(state_path):
        try:
            state = json.load(open(state_path))
        except Exception:
            state = {}
        if state.get("gene"):
            print(json.dumps({"ok": True, "stage": "10_stpath", "skipped": "real STPath gene supplied by 05_import_real"}))
            return
    src = p["src"]
    if not os.path.isfile(os.path.join(src, "gene_st.csv")):
        alt = os.path.join(src, "STPath-main")
        if os.path.isdir(alt):
            src = alt
    sys.path.insert(0, src)
    from stpath.app.pipeline.inference import STPathInference
    from stpath.data.dataset import rescale_coords
    from stpath.hest_utils.encoder import get_constants
    from stpath.hest_utils.utils import get_eval_transforms

    device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
    crop_path = os.path.join(p["tissue"], "crop.tif")
    if not os.path.isfile(crop_path):
        crop_path = p["input"]
    im = Image.open(crop_path).convert("RGB")
    w, h = im.size
    coords, tiles = [], []
    for y in range(0, h - TILE + 1, TILE):
        for x in range(0, w - TILE + 1, TILE):
            t = im.crop((x, y, x + TILE, y + TILE))
            arr = np.asarray(t)
            if arr.mean() > 240:
                continue
            # Store the tile centre, not its top-left corner.  The UI draws
            # spot segmentations around obsm["spatial"]; using the top-left
            # shifted every spot up-left by half a tile (~56 px) relative to
            # the H&E.
            coords.append([x + TILE / 2.0, y + TILE / 2.0])
            tiles.append(t)
    if not tiles:
        raise SystemExit("no tissue tiles found")
    coords = np.asarray(coords, dtype=np.float32)

    weight = os.path.join(p["weights"], "gigapath", "pytorch_model.bin")
    model = load_gigapath(weight, device)
    mean, std = get_constants("imagenet")
    tf = get_eval_transforms(mean, std, target_img_size=TILE, center_crop=True)
    feats = []
    with torch.no_grad():
        for i in range(0, len(tiles), BATCH):
            batch = torch.stack([tf(t) for t in tiles[i:i + BATCH]]).to(device)
            feats.append(model(batch).cpu().numpy())
    feats = np.concatenate(feats, axis=0).astype(np.float32)
    os.makedirs(p["stpath"], exist_ok=True)
    np.save(os.path.join(p["stpath"], "coords.npy"), coords)
    np.save(os.path.join(p["stpath"], "img_features.npy"), feats)

    gene_voc = os.path.join(src, "utils_data", "symbol2ensembl.json")
    gene_st = os.path.join(src, "gene_st.csv")
    stfm = os.path.join(p["weights"], "stpath", "stfm.pth")
    if not (os.path.isfile(gene_voc) and os.path.isfile(gene_st) and os.path.isfile(stfm)):
        raise SystemExit("missing gene_st.csv/symbol2ensembl.json/stfm.pth")
    vocab = set(json.load(open(gene_voc)).keys())
    df = pd.read_csv(gene_st)
    raw = df[df.columns[1]].dropna().unique().tolist()
    genes = [g for g in raw if g in vocab]
    if not genes:
        raise SystemExit("no valid genes in gene_st.csv")

    # Upstream STPathInference calls torch.load() without map_location, which
    # fails on a CPU-only host when stfm.pth was serialized from CUDA tensors.
    # Scope a default map_location override to the constructor; the model is
    # then moved to the requested device by upstream code.
    _orig_torch_load = torch.load

    def _torch_load_to_device(*args, **kwargs):
        kwargs.setdefault("map_location", device)
        return _orig_torch_load(*args, **kwargs)

    torch.load = _torch_load_to_device
    try:
        agent = STPathInference(gene_voc_path=gene_voc, model_weight_path=stfm, device=device)
    finally:
        torch.load = _orig_torch_load
    organ = cfg.get("organ") or "Others"
    if organ not in agent.tokenizer.organ_tokenizer.token2id:
        raise SystemExit(f"organ {organ!r} not in STPath vocabulary: "
                         f"{list(agent.tokenizer.organ_tokenizer.token2id.keys())}")
    tech = cfg.get("tech") or "Visium"
    if tech not in agent.tokenizer.tech_tokenizer.token2id:
        tech = "Visium"
    adata = agent.inference(
        coords=rescale_coords(torch.from_numpy(coords)).numpy(),
        img_features=feats,
        organ_type=organ,
        tech_type=tech,
        save_gene_names=genes,
    )
    adata.obs_names = [f"spot_{i}" for i in range(adata.n_obs)]
    # STPath rescales coordinates internally for the model; store the tile
    # centres in crop pixels so every downstream viewer aligns with the H&E.
    adata.obsm["coordinates"] = coords.copy()
    adata.obsm["spatial"] = coords.copy()
    h5 = os.path.join(p["stpath"], "pred_gene_expression.h5ad")
    adata.write_h5ad(h5, compression="gzip")
    expr = pd.DataFrame(adata.X, index=adata.obs_names, columns=adata.var_names)
    expr.to_csv(os.path.join(p["stpath"], "pred_gene_expression.csv"))
    pd.DataFrame(adata.obsm["coordinates"], columns=["x", "y"],
                 index=adata.obs_names).to_csv(os.path.join(p["stpath"], "pred_coords.csv"))
    print(json.dumps({"ok": True, "stage": "10_stpath", "spots": int(adata.n_obs),
                      "genes": int(adata.n_vars), "device": str(device)}))


if __name__ == "__main__":
    main()
