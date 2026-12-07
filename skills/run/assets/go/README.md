# GO gene-set libraries

Bundled Enrichr libraries used by the local `GoAnalysis.action` implementation
(over-representation analysis; hypergeometric test with BH adjustment).

| File | Enrichr library |
|---|---|
| `GO_Biological_Process_2021.gmt.gz` | `GO_Biological_Process_2021` |
| `GO_Cellular_Component_2021.gmt.gz` | `GO_Cellular_Component_2021` |
| `GO_Molecular_Function_2021.gmt.gz` | `GO_Molecular_Function_2021` |

Source: https://maayanlab.cloud/Enrichr/ (gene-set library endpoint,
`mode=text`). Retrieved 2026-12-07. GO annotations are distributed under
CC BY 4.0; see `THIRD_PARTY_LICENSES.md`.

The server reads these files directly with the Python standard library; R and
clusterProfiler are not required.
