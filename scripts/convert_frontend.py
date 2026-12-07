#!/usr/bin/env python3
"""Convert the HistoVirOmics JSP frontend into static HTML for the local server."""
import os
import re
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "frontend")
ROOT = os.path.abspath(ROOT)

PAGE_DIRECTIVE = re.compile(r"<%@\s*page[^%]*%>\s*", re.S)
MATOMO = re.compile(r"<!--\s*Matomo\s*-->.*?<!--\s*End Matomo Code\s*-->", re.S | re.I)
CONTEXT = re.compile(r"\$\{pageContext\.request\.contextPath\}")

for name in os.listdir(ROOT):
    if not name.endswith(".jsp"):
        continue
    src = os.path.join(ROOT, name)
    text = open(src, encoding="utf-8", errors="replace").read()
    text = PAGE_DIRECTIVE.sub("", text)
    text = MATOMO.sub("", text)
    text = CONTEXT.sub("", text)
    text = text.replace(".jsp?", ".html?").replace(".jsp", ".html")
    out = os.path.join(ROOT, name[:-4] + ".html")
    open(out, "w", encoding="utf-8").write(text)
    os.remove(src)
    print("converted", name, "->", os.path.basename(out))

# Patch base URL: same origin, with an optional override for split deployments.
cfg = os.path.join(ROOT, "js", "moduleconfig.js")
if os.path.exists(cfg):
    text = open(cfg, encoding="utf-8").read()
    old = 'const base_sourceport = "http://localhost:8060/";'
    new = 'const base_sourceport = (window.__HV_ORIGIN__ || (location.origin + "/"));'
    if old in text:
        text = text.replace(old, new)
        open(cfg, "w", encoding="utf-8").write(text)
        print("patched moduleconfig.js base_sourceport")
    else:
        print("WARNING: base_sourceport pattern not found; check moduleconfig.js")

# Patch TCGA metadata lookup: local runs have no row in filtered_data_cleaned.csv.
mf = os.path.join(ROOT, "js", "moduleFunc.js")
if os.path.exists(mf):
    text = open(mf, encoding="utf-8").read()
    old = '''    $('[id="sample_name"]').text(targetRow[0]["sample_name"])'''
    new = '''    // Local single-slide runs have no TCGA metadata row; fall back to the slice id.
    const metaRow = targetRow[0] || {};
    $('[id="sample_name"]').text(metaRow["sample_name"] || slice)'''
    if old in text and "const metaRow = targetRow[0]" not in text:
        text = text.replace(old, new)
        text = text.replace('targetRow[0]["cases.primary_site"]', 'metaRow["cases.primary_site"] || ""')
        text = text.replace('targetRow[0]["age_at_diagnosis"]', 'metaRow["age_at_diagnosis"] || ""')
        text = text.replace('targetRow[0]["demographic.gender"]', 'metaRow["demographic.gender"] || ""')
        text = text.replace('targetRow[0]["demographic.vital_status"]', 'metaRow["demographic.vital_status"] || ""')
        text = text.replace('targetRow[0]["diagnoses.ajcc_clinical_stage"]', 'metaRow["diagnoses.ajcc_clinical_stage"] || ""')
        text = text.replace('targetRow[0]["diagnoses.metastasis_at_diagnosis"]', 'metaRow["diagnoses.metastasis_at_diagnosis"] || ""')
        text = text.replace('targetRow[0]["pathology_details.lymphatic_invasion_present"]', 'metaRow["pathology_details.lymphatic_invasion_present"] || ""')
        text = text.replace('targetRow[0]["cases.disease_type"]', 'metaRow["cases.disease_type"] || ""')
        text = text.replace('TCGA_cancer = targetRow[0]["survival"]', 'TCGA_cancer = metaRow["survival"]')
        open(mf, "w", encoding="utf-8").write(text)
        print("patched moduleFunc.js metadata fallback")
    else:
        print("moduleFunc.js metadata patch already applied or pattern missing")

print("done", ROOT)
