import json, os

def load(path):
    with open(path) as f:
        return json.load(f)

def paths(cfg):
    sid = cfg["slice"]
    root = cfg["run_root"]
    sroot = os.path.join(root, "HistoVirOmics", sid)
    return {
        "run": root,
        "slice": sid,
        "slice_root": sroot,
        "logs": os.path.join(root, "logs"),
        "weights": cfg["weights"],
        "src": cfg["src"],
        "input": cfg["input"],
        "he": os.path.join(sroot, "HE", sid + ".zarr"),
        "tissue": os.path.join(sroot, "tissue"),
        "stpath": os.path.join(sroot, "stpath"),
        "gene": os.path.join(sroot, "gene_daixiepathway"),
        "mif": os.path.join(sroot, "MIF"),
        "cell": os.path.join(sroot, "cell"),
        "cluster": os.path.join(sroot, "cluster"),
        "histo": os.path.join(sroot, "histo"),
        "lixue": os.path.join(sroot, "lixue"),
        "lixue_wa": os.path.join(sroot, "lixue_wa"),
        "coupling": os.path.join(sroot, "geneXprotein"),
        "coupling_wa": os.path.join(sroot, "geneXprotein_wa"),
        "protein_png": os.path.join(sroot, "protein_png"),
    }
