
// Assuming the slice clicked by the user is "slice"
// const slice = "436135e6-9f92-4e9c-97c5-fea3f0ec5199";
function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    return {
        slice: params.get('slice'),
    };
}

const slice = getUrlParams().slice;
const base_sourceport = (window.__HV_ORIGIN__ || (location.origin + "/"));
const base_dir = base_sourceport + "HistoVirOmics/";
// const base_dir = base_sourceport + "slices/";

// demo MIF channel ‌range
const demoslice = 'b1e6fdea-0ebc-49a0-b19c-5a5de7794313';
// CD45,5821-27740
// aSMA 949-39099
// DAPI 193-45118
// PanCK, 4330-18062
const channel_demoRange =
    [
        {
            "selection": { "c": 1 },
            "color": [255, 0, 0],
            "visible": true,
            "slider": [5821, 27740]
        },
        {
            "selection": { "c": 11 },
            "color": [0, 255, 0],
            "visible": true,
            "slider": [949,39099]
        },
        {
            "selection": { "c": 0 },
            "color": [0, 0, 255],
            "visible": true,
            "slider": [193, 45118]
        },
        {
            "selection": { "c": 8 },
            "color": [218, 112, 214],
            "visible": true,
            "slider": [4330, 18062]
        }
    ];

const channel_Range = [
    {
        "selection": { "c": 1 },
        "color": [255, 0, 0],
        "visible": true,
        "slider": [0, 100000]
        // "slider": [0, 65535]
    },
    {
        "selection": { "c": 11 },
        "color": [0, 255, 0],
        "visible": true,
        "slider": [0, 100000]
    },
    {
        "selection": { "c": 0 },
        "color": [0, 0, 255],
        "visible": true,
        "slider": [0, 100000]
    },
    {
        "selection": { "c": 8 },
        "color": [218, 112, 214],
        "visible": true,
        "slider": [0, 100000]
    }
];


// geneXprotein dys updata resolution
// dys-trans
const dys_urls = [
  base_dir + slice + "/geneXprotein/gene_protein_correlations.zarr",
  base_dir + slice + "/geneXprotein/gene_protein_correlations_0.1.zarr",
  base_dir + slice + "/geneXprotein/gene_protein_correlations_0.3.zarr",
  base_dir + slice + "/geneXprotein/gene_protein_correlations_0.5.zarr",
  base_dir + slice + "/geneXprotein/gene_protein_correlations_0.7.zarr"
];

// Wasserstein coupling stores. There is no unfiltered base store in
// geneXprotein_wa, so the threshold index is clamped to 0.1-0.7.
const dys_wa_urls = [
  base_dir + slice + "/geneXprotein_wa/gene_protein_correlations_wa_0.1.zarr",
  base_dir + slice + "/geneXprotein_wa/gene_protein_correlations_wa_0.3.zarr",
  base_dir + slice + "/geneXprotein_wa/gene_protein_correlations_wa_0.5.zarr",
  base_dir + slice + "/geneXprotein_wa/gene_protein_correlations_wa_0.7.zarr"
];

let dys_urls_used = 0; // Default 0->Resolution 1 (Euclidean)
let dys_distance_used = 0; // 0 Euclidean, 1 Wasserstein
let dysDistanceSelected = false;

// The correspondence between button display order and dys_urls index
const DYS_RES_CONFIG = [
  { index: 1, label: "0.1", title: "Threshold 0.1" },
  { index: 2, label: "0.3", title: "Threshold 0.3" },
  { index: 3, label: "0.5", title: "Threshold 0.5" },
  { index: 4, label: "0.7", title: "Threshold 0.7" },
  { index: 0, label: "1",   title: "Unfiltered default" }
];

const DYS_DISTANCE_OPTIONS = [
  { index: 0, label: "Euclidean distance" },
  { index: 1, label: "Wasserstein distance" }
];

function getDysUrl() {
  if (dys_distance_used === 1) {
    const waIndex = Math.min(Math.max(dys_urls_used - 1, 0), dys_wa_urls.length - 1);
    return dys_wa_urls[waIndex];
  }
  return dys_urls[dys_urls_used];
}

function applyDysUrlToConfigs() {
  const url = getDysUrl();
  [config_dys, config_dysh].forEach((cfg) => {
    if (cfg && cfg.datasets && cfg.datasets[0] && cfg.datasets[0].files && cfg.datasets[0].files[0]) {
      cfg.datasets[0].files[0].url = url;
    }
  });
}
// function body
if(1){
    function createDysResolutionButton(item, templateIcon) {
        const btn = document.createElement("button");
        btn.type = "button";

        const baseClasses = templateIcon
            ? Array.from(templateIcon.classList).filter(cls => cls !== "is-active").join(" ")
            : "vit-omlvij-toolIcon vit-13hz19j-toolButton";

        btn.className = `${baseClasses} dys-res-btn${item.index === dys_urls_used ? " is-active" : ""}`;
        btn.title = item.title;
        btn.dataset.resIndex = String(item.index);

        // SVG+resolution text for 24x24 viewBox
        btn.innerHTML = `
            <svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium vit-1ypegho" focusable="false" aria-hidden="true" viewBox="0 0 24 24">
            <rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"></rect>
            </svg>
            <span class="dys-res-label">${item.label}</span>
        `;

        btn.addEventListener("click", (e) => {
            e.stopPropagation();

            // Unactivated state blocks clicks
            const root4 = document.getElementById("root4");
            if (!root4 || !root4.classList.contains("activate")) return;

            dys_urls_used = Number(btn.dataset.resIndex);
            // Wasserstein has no unfiltered base store; map the default to 0.1.
            if (dys_distance_used === 1 && dys_urls_used === 0) {
                dys_urls_used = 1;
            }

            // Update selected status
            const group = btn.parentElement;
            if (group) {
            group.querySelectorAll(".dys-res-btn").forEach((el) => {
                el.classList.toggle("is-active", Number(el.dataset.resIndex) === dys_urls_used);
            });
            }

            // Replace the zarr path in config.sys and re render # root4
            applyDysUrlToConfigs();

            if (typeof window.activateDistanceVitessRoot === "function") {
                window.activateDistanceVitessRoot("root4", true);
            } else if (typeof renderVitessce === "function") {
                renderVitessce("root4", timestamp ? config_dysh : config_dys);
            }
        });

        return btn;
    }

    function getSecondSpatialAnchorIcon(root4) {
    //  [3] the second spatial window element
    const secondSpatialPanel = root4.querySelectorAll(
        '[class*="spatial"], [data-testid*="spatial"], .vitessce-item, .react-grid-item'
    )[3];

    if (!secondSpatialPanel) return null;

    const icons = Array.from(secondSpatialPanel.querySelectorAll(".vit-omlvij-toolIcon"));
    // the last (or third) toolIcon within the window as the insertion anchor point
    return icons[icons.length - 1] || null;
    }

    function mountDysResolutionButtons() {
    const root4 = document.getElementById("root4");
    if (!root4) return;
    if (root4.querySelector(".dys-res-btn-group")) return;

    const anchorIcon = getSecondSpatialAnchorIcon(root4);
    if (!anchorIcon) return;

    const group = document.createElement("span");
    group.className = "dys-res-btn-group";

    DYS_RES_CONFIG.forEach((item) => {
        group.appendChild(createDysResolutionButton(item, anchorIcon));
    });



    anchorIcon.insertAdjacentElement("afterend", group);
    }

    // ========== 2. Filter rows with a value of 'null correlation' in # root4 hover tooltip ==========
    function isHoveringRoot4(root4) {
    if (!root4) return false;
    if (root4.matches(":hover")) return true;
    return Array.from(document.querySelectorAll(":hover")).includes(root4);
    }

    function filterNullCorrelationRows(tooltipEl) {
    if (!tooltipEl) return;

    const rows = tooltipEl.querySelectorAll("table tr");
    rows.forEach((tr) => {
        if (tr.dataset.nullCorrHidden === "true") {
        tr.style.removeProperty("display");
        delete tr.dataset.nullCorrHidden;
        }

        const td = tr.querySelector("td");
        const valText = td ? (td.textContent || "").trim() : "";

        if (valText === "Null correlation") {
        tr.style.setProperty("display", "none", "important");
        tr.dataset.nullCorrHidden = "true";
        }
    });
    }

    function scanRoot4Tooltips() {
    const root4 = document.getElementById("root4");
    if (!root4) return;

    const hoveringR4 = isHoveringRoot4(root4);
    document.querySelectorAll('[role="tooltip"]').forEach((tip) => {
        if (root4.contains(tip) || hoveringR4) {
        filterNullCorrelationRows(tip);
        }
    });
    }

    // ========== 3. Start asynchronous DOM listening ==========
    function initRoot4Enhancements() {
        const root4 = document.getElementById("root4");
        if (!root4) return;

        // Monitor # root4 internal rendering, mount button group
        const panelObserver = new MutationObserver(() => {
            mountDysResolutionButtons();
        });
        panelObserver.observe(root4, { childList: true, subtree: true });
        mountDysResolutionButtons();

        // Monitor global tooltip pop ups/updates, filter 'null correlation' lines
        const tooltipObserver = new MutationObserver(() => {
            scanRoot4Tooltips();
        });
        tooltipObserver.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });
        }

        // Called after the # root4 node exists and Vitesce is initialized
        // initRoot4Enhancements();
}
// geneXprotein dys end

// lixue oushi / wa
// lixue
const lixue_urls = [
    base_dir + slice + "/lixue/lixue.zarr",
    base_dir + slice + "/lixue_wa/lixue.zarr"
];

let lixue_urls_used = 0; // Default 0->Euclidean distance

const LIXUE_DISTANCE_OPTIONS = [
    { index: 0, label: "Euclidean distance" },
    { index: 1, label: "Wasserstein distance" }
];
// function body
if(1){

    function applyLixueUrlToConfig(url) {
        if (typeof config_lx !== "object" || !config_lx) return;
        const dataset = config_lx.datasets?.[0];
        if (!dataset || !Array.isArray(dataset.files)) return;

        // searching for the anndata.arr file item
        const targetFile =
            dataset.files.find(f => f && f.fileType === "anndata.zarr") || dataset.files[0];

        if (targetFile) {
            targetFile.url = url;
        }
    }

    function syncLixueMenuActiveState() {
        const menu = document.querySelector("#elevator #lixue .lixue-distance-menu");
        if (!menu) return;

        menu.querySelectorAll(".lixue-distance-item").forEach(item => {
            const idx = Number(item.dataset.distIndex);
            item.classList.toggle("is-active", idx === lixue_urls_used);
        });
    }

    function switchLixueDistance(targetIndex) {
        // If the distance type is already displayed, skip it directly without re rendering
        if (targetIndex === lixue_urls_used) {
            return;
    }

    lixue_urls_used = targetIndex;
    syncLixueMenuActiveState();

    // Ensure that # root5 is activated
    if (typeof $ === "function") {
        $("#root5").addClass("activate");
    } else {
        document.getElementById("root5")?.classList.add("activate");
    }

    applyLixueUrlToConfig(lixue_urls[lixue_urls_used]);

    if (typeof renderVitessce === "function") {
        renderVitessce("root5", config_lx);
    }
    }

    function initLixueElevatorSubmenu() {
        const lixueBtn = document.querySelector("#elevator #lixue");
        if (!lixueBtn) return;

        // Avoid repeated insertion
        if (lixueBtn.querySelector(".lixue-distance-menu")) {
            syncLixueMenuActiveState();
            return;
        }

        const menu = document.createElement("div");
        menu.className = "lixue-distance-menu";

        LIXUE_DISTANCE_OPTIONS.forEach(opt => {
            const item = document.createElement("div");
            item.className = "lixue-distance-item";
            item.dataset.distIndex = String(opt.index);
            item.textContent = opt.label;

            item.addEventListener("click", (e) => {
            // Prevent bubbling and avoid accidentally triggering the parent # lixue's own click logic
            e.stopPropagation();
            switchLixueDistance(opt.index);
            });

            menu.appendChild(item);
        });

        lixueBtn.appendChild(menu);
        syncLixueMenuActiveState();
    }

    // Initialization (compatible with DOM ready or not yet ready)
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLixueElevatorSubmenu);
        } else {
        initLixueElevatorSubmenu();
    }
}
// lixue end

function switchDysDistance(targetIndex) {
    const changed = targetIndex !== dys_distance_used || dys_urls_used !== 0;
    dysDistanceSelected = true;
    dys_distance_used = targetIndex;
    // geneXprotein_wa has no unfiltered base store; use 0.1 for Wasserstein.
    dys_urls_used = targetIndex === 1 ? 1 : 0;

    document.querySelectorAll("#root4 .dys-res-btn").forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.resIndex) === dys_urls_used);
    });

    applyDysUrlToConfigs();
    syncDistanceMenuActiveState("dys-translation", dys_distance_used);
    activateDistanceTab("dys-translation", changed);
}

function syncDistanceMenuActiveState(parentId, activeIndex) {
    const parent = document.getElementById(parentId);
    if (!parent) return;
    parent.querySelectorAll(".lixue-distance-item").forEach((item) => {
        item.classList.toggle("is-active", Number(item.dataset.distIndex) === activeIndex);
    });
}

function initDysElevatorSubmenu() {
    const parent = document.getElementById("dys-translation");
    if (!parent) return;
    if (parent.querySelector(".lixue-distance-menu")) {
        syncDistanceMenuActiveState("dys-translation", dysDistanceSelected ? dys_distance_used : -1);
        return;
    }
    const menu = document.createElement("div");
    menu.className = "lixue-distance-menu";
    DYS_DISTANCE_OPTIONS.forEach((opt) => {
        const item = document.createElement("div");
        item.className = "lixue-distance-item";
        item.dataset.distIndex = String(opt.index);
        item.textContent = opt.label;
        item.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            switchDysDistance(opt.index);
        });
        menu.appendChild(item);
    });
    parent.appendChild(menu);
    syncDistanceMenuActiveState("dys-translation", dysDistanceSelected ? dys_distance_used : -1);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDysElevatorSubmenu);
} else {
    initDysElevatorSubmenu();
}

let timestamp; //  timestamp of the slice clicked by the user is "timestamp"
// permanent 3 
// expression profile
const config = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/gene_daixiepathway/output_adata.zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "featureValueColormap": {
            "A": "viridis"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "A1CF"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A",
                "featureValueColormap": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Gene)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 2
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        }
    ]
}
// pwy
const config1 = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/gene_daixiepathway/output_adata_pwy.zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "featureValueColormap": {
            "A": "jet"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "Lysine degradation"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A",
                "featureValueColormap": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Metabolism pathways)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 2
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        }
    ]
}
// ncluster
const config2 = {
    "version": "1.0.15",
    "name": "Human lymph node, 10X Genomics",
    "description": "Visium Spatial Gene Expression data from 10x Genomics",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/cluster/" + slice + ".zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        },
                        "obsSets": [
                            {
                                "name": "cluster_5",
                                "path": "obs/cluster_5"
                            },
                            {
                                "name": "cluster_8",
                                "path": "obs/cluster_8"
                            },
                            {
                                "name": "cluster_12",
                                "path": "obs/cluster_12"
                            },
                            {
                                "name": "cluster_15",
                                "path": "obs/cluster_15"
                            },
                        ]
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "cluster_5",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/5.zarr"
                            },
                            {
                                "name": "cluster_8",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/8.zarr"
                            },
                            {
                                "name": "cluster_12",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/12.zarr"
                            },
                            {
                                "name": "cluster_15",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/15.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "cellSetSelection",
        },
        "spatialZoom": {
            "A": -2.598
        },
        // "featureSelection": {
        //     "A": [
        //         "CR2"
        //     ]
        // },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 0.04,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.04,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.04,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 7,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 8,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 9,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                // "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 9,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A"
            },
            "props": { "title": "list (Texture feature clusters)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
    ]
}
// cellinfo
const config_c = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/cell/output_adata.zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "Cytoplasm: Eosin OD mean"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Cellular indicators)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 2
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        },
    ]
}
// dys-trans
const config_dys = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    // "url": base_dir + slice + "/geneXprotein/gene_protein_correlations.zarr",
                    "url": dys_urls[dys_urls_used],
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        },
                        "obsSets": [
                            {
                                "name": "aSMA_star_ACTA2",
                                "path": "obs/aSMA_star_ACTA2"
                            },
                            {
                                "name": "ATM_star_ATM",
                                "path": "obs/ATM_star_ATM"
                            },
                            {
                                "name": "BCL2_star_BCL2",
                                "path": "obs/BCL2_star_BCL2"
                            },
                            {
                                "name": "CD3e_star_CD3E",
                                "path": "obs/CD3e_star_CD3E"
                            },
                            {
                                "name": "CD4_star_CD4",
                                "path": "obs/CD4_star_CD4"
                            },
                            {
                                "name": "CD8_star_CD8A",
                                "path": "obs/CD8_star_CD8A"
                            },
                            {
                                "name": "CD11c_star_ITGAX",
                                "path": "obs/CD11c_star_ITGAX"
                            },
                            {
                                "name": "CD14_star_CD14",
                                "path": "obs/CD14_star_CD14"
                            },
                            {
                                "name": "CD20_star_MS4A1",
                                "path": "obs/CD20_star_MS4A1"
                            },
                            {
                                "name": "CD21_star_CR2",
                                "path": "obs/CD21_star_CR2"
                            },
                            {
                                "name": "CD31_star_PECAM1",
                                "path": "obs/CD31_star_PECAM1"
                            },
                            {
                                "name": "CD34_star_CD34",
                                "path": "obs/CD34_star_CD34"
                            },
                            {
                                "name": "CD38_star_CD38",
                                "path": "obs/CD38_star_CD38"
                            },
                            {
                                "name": "CD39_star_ENTPD1",
                                "path": "obs/CD39_star_ENTPD1"
                            },
                            {
                                "name": "CD40_star_CD40",
                                "path": "obs/CD40_star_CD40"
                            },
                            {
                                "name": "CD44_star_CD44",
                                "path": "obs/CD44_star_CD44"
                            },
                            {
                                "name": "CD45_star_PTPRC",
                                "path": "obs/CD45_star_PTPRC"
                            },
                            {
                                "name": "CD45RO_star_PTPRC",
                                "path": "obs/CD45RO_star_PTPRC"
                            },
                            {
                                "name": "CD66_star_CEACAM5",
                                "path": "obs/CD66_star_CEACAM5"
                            },
                            {
                                "name": "CD68_star_CD68",
                                "path": "obs/CD68_star_CD68"
                            },
                            {
                                "name": "CD79a_star_CD79A",
                                "path": "obs/CD79a_star_CD79A"
                            },
                            {
                                "name": "CD141_star_THBD",
                                "path": "obs/CD141_star_THBD"
                            },
                            {
                                "name": "CD163_star_CD163",
                                "path": "obs/CD163_star_CD163"
                            },
                            {
                                "name": "CollagenIV_star_COL4A1",
                                "path": "obs/CollagenIV_star_COL4A1"
                            },
                            {
                                "name": "CollagenIV_star_COL4A2",
                                "path": "obs/CollagenIV_star_COL4A2"
                            },
                            {
                                "name": "ECad_star_CDH1",
                                "path": "obs/ECad_star_CDH1"
                            },
                            {
                                "name": "EpCAM_star_EPCAM",
                                "path": "obs/EpCAM_star_EPCAM"
                            },
                            {
                                "name": "FoxP3_star_FOXP3",
                                "path": "obs/FoxP3_star_FOXP3"
                            },
                            {
                                "name": "Gal3_star_LGALS3",
                                "path": "obs/Gal3_star_LGALS3"
                            },
                            {
                                "name": "GATA3_star_GATA3",
                                "path": "obs/GATA3_star_GATA3"
                            },
                            {
                                "name": "GranzymeB_star_GZMB",
                                "path": "obs/GranzymeB_star_GZMB"
                            },
                            {
                                "name": "HLA-A_star_HLA-A",
                                "path": "obs/HLA-A_star_HLA-A"
                            },
                            {
                                "name": "HLA-DR_star_HLA-DRA",
                                "path": "obs/HLA-DR_star_HLA-DRA"
                            },
                            {
                                "name": "HLA-DR_star_HLA-DRB1",
                                "path": "obs/HLA-DR_star_HLA-DRB1"
                            },
                            {
                                "name": "HLA-E_star_HLA-E",
                                "path": "obs/HLA-E_star_HLA-E"
                            },
                            {
                                "name": "ICOS_star_ICOS",
                                "path": "obs/ICOS_star_ICOS"
                            },
                            {
                                "name": "IDO1_star_IDO1",
                                "path": "obs/IDO1_star_IDO1"
                            },
                            {
                                "name": "IFNg_star_IFNG",
                                "path": "obs/IFNg_star_IFNG"
                            },
                            {
                                "name": "Ki67_star_MKI67",
                                "path": "obs/Ki67_star_MKI67"
                            },
                            {
                                "name": "LAG3_star_LAG3",
                                "path": "obs/LAG3_star_LAG3"
                            },
                            {
                                "name": "PanCK_star_KRT8",
                                "path": "obs/PanCK_star_KRT8"
                            },
                            {
                                "name": "PanCK_star_KRT18",
                                "path": "obs/PanCK_star_KRT18"
                            },
                            {
                                "name": "PanCK_star_KRT19",
                                "path": "obs/PanCK_star_KRT19"
                            },
                            {
                                "name": "PCNA_star_PCNA",
                                "path": "obs/PCNA_star_PCNA"
                            },
                            {
                                "name": "PD1_star_PDCD1",
                                "path": "obs/PD1_star_PDCD1"
                            },
                            {
                                "name": "PDL1_star_CD274",
                                "path": "obs/PDL1_star_CD274"
                            },
                            {
                                "name": "Podoplanin_star_PDPN",
                                "path": "obs/Podoplanin_star_PDPN"
                            },
                            {
                                "name": "TIGIT_star_TIGIT",
                                "path": "obs/TIGIT_star_TIGIT"
                            },
                            {
                                "name": "TP63_star_TP63",
                                "path": "obs/TP63_star_TP63"
                            },
                            {
                                "name": "Vimentin_star_VIM",
                                "path": "obs/Vimentin_star_VIM"
                            },
                            {
                                "name": "VISTA_star_VSIR",
                                "path": "obs/VISTA_star_VSIR"
                            }
                        ]
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection",
            "B": "cellSetSelection"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "CD38*CD38"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 5,
            "h": 12
        },
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "B",
            },
            "x": 5,
            "y": 0,
            "w": 5,
            "h": 12
        },
        {
            "component": "layerController",
            "x": 10,
            "y": 6,
            "w": 2,
            "h": 6,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Gene * Protein -Correlations)" },
            "x": 10,
            "y": 0,
            "w": 2,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "B"
            },
            "props": { "title": "list (Gene * Protein -Clusters)" },
            "x": 10,
            "y": 3,
            "w": 2,
            "h": 3,
        }
    ]
}
// lixue_pressure_score
const config_lx = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    // "url": base_dir + slice + "/lixue/lixue.zarr",
                    "url": lixue_urls[lixue_urls_used],
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "Average_pressure"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "Pressure score" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 2
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 2,
            "w": 3,
            "h": 3
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 2,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        }
    ]
}

// The dynamic timestamp of config with organizational information needs to be obtained in real time
// Expression spectrum _ organization
const config3 = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/gene_daixiepathway/output_adata.zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Threshold_area",
                                "type": "ome-zarr",
                                // not automatically take effect, undefined will be assigned first, be generated later
                                "url": ""
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "featureValueColormap": {
            "A": "viridis"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "A1CF"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A",
                "featureValueColormap": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Gene)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 2
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        }
    ]
}
// Pwy_organization
const config4 = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/gene_daixiepathway/output_adata_pwy.zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Threshold_area",
                                "type": "ome-zarr",
                                "url": "" //Real time generation
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "featureValueColormap": {
            "A": "jet"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "Lysine degradation"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A",
                "featureValueColormap": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Metabolism pathways)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 2
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        }
    ]
}
// Ncluster_organization
const config5 = {
    "version": "1.0.15",
    "name": "Human lymph node, 10X Genomics",
    "description": "Visium Spatial Gene Expression data from 10x Genomics",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/cluster/" + slice + ".zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        },
                        "obsSets": [
                            {
                                "name": "cluster_5",
                                "path": "obs/cluster_5"
                            },
                            {
                                "name": "cluster_8",
                                "path": "obs/cluster_8"
                            },
                            {
                                "name": "cluster_12",
                                "path": "obs/cluster_12"
                            },
                            {
                                "name": "cluster_15",
                                "path": "obs/cluster_15"
                            },
                        ]
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Threshold_area",
                                "type": "ome-zarr",
                                "url": ""  //Real time generation
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "cluster_5",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/5.zarr"
                            },
                            {
                                "name": "cluster_8",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/8.zarr"
                            },
                            {
                                "name": "cluster_12",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/12.zarr"
                            },
                            {
                                "name": "cluster_15",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cluster/15.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "cellSetSelection",
        },
        "spatialZoom": {
            "A": -2.598
        },
        // "featureSelection": {
        //     "A": [
        //         "CR2"
        //     ]
        // },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.04,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.04,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 0.04,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 7,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 8,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 9,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 10,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                // "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 9,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A"
            },
            "props": { "title": "list (Texture feature clusters)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
    ]
}
// cellinfo_organization
const config_ch = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    "url": base_dir + slice + "/cell/output_adata.zarr",
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Threshold_area",
                                "type": "ome-zarr",
                                // Real time generation
                                "url": ""
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "Cytoplasm: Eosin OD mean"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Cellular indicators)" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 3,
            "w": 3,
            "h": 2
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        },
    ]
}
// dys-trans_organization
const config_dysh = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    // "url": base_dir + slice + "/geneXprotein/gene_protein_correlations.zarr",
                    "url": dys_urls[dys_urls_used],
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        },
                        "obsSets": [
                            {
                                "name": "aSMA_star_ACTA2",
                                "path": "obs/aSMA_star_ACTA2"
                            },
                            {
                                "name": "ATM_star_ATM",
                                "path": "obs/ATM_star_ATM"
                            },
                            {
                                "name": "BCL2_star_BCL2",
                                "path": "obs/BCL2_star_BCL2"
                            },
                            {
                                "name": "CD3e_star_CD3E",
                                "path": "obs/CD3e_star_CD3E"
                            },
                            {
                                "name": "CD4_star_CD4",
                                "path": "obs/CD4_star_CD4"
                            },
                            {
                                "name": "CD8_star_CD8A",
                                "path": "obs/CD8_star_CD8A"
                            },
                            {
                                "name": "CD11c_star_ITGAX",
                                "path": "obs/CD11c_star_ITGAX"
                            },
                            {
                                "name": "CD14_star_CD14",
                                "path": "obs/CD14_star_CD14"
                            },
                            {
                                "name": "CD20_star_MS4A1",
                                "path": "obs/CD20_star_MS4A1"
                            },
                            {
                                "name": "CD21_star_CR2",
                                "path": "obs/CD21_star_CR2"
                            },
                            {
                                "name": "CD31_star_PECAM1",
                                "path": "obs/CD31_star_PECAM1"
                            },
                            {
                                "name": "CD34_star_CD34",
                                "path": "obs/CD34_star_CD34"
                            },
                            {
                                "name": "CD38_star_CD38",
                                "path": "obs/CD38_star_CD38"
                            },
                            {
                                "name": "CD39_star_ENTPD1",
                                "path": "obs/CD39_star_ENTPD1"
                            },
                            {
                                "name": "CD40_star_CD40",
                                "path": "obs/CD40_star_CD40"
                            },
                            {
                                "name": "CD44_star_CD44",
                                "path": "obs/CD44_star_CD44"
                            },
                            {
                                "name": "CD45_star_PTPRC",
                                "path": "obs/CD45_star_PTPRC"
                            },
                            {
                                "name": "CD45RO_star_PTPRC",
                                "path": "obs/CD45RO_star_PTPRC"
                            },
                            {
                                "name": "CD66_star_CEACAM5",
                                "path": "obs/CD66_star_CEACAM5"
                            },
                            {
                                "name": "CD68_star_CD68",
                                "path": "obs/CD68_star_CD68"
                            },
                            {
                                "name": "CD79a_star_CD79A",
                                "path": "obs/CD79a_star_CD79A"
                            },
                            {
                                "name": "CD141_star_THBD",
                                "path": "obs/CD141_star_THBD"
                            },
                            {
                                "name": "CD163_star_CD163",
                                "path": "obs/CD163_star_CD163"
                            },
                            {
                                "name": "CollagenIV_star_COL4A1",
                                "path": "obs/CollagenIV_star_COL4A1"
                            },
                            {
                                "name": "CollagenIV_star_COL4A2",
                                "path": "obs/CollagenIV_star_COL4A2"
                            },
                            {
                                "name": "ECad_star_CDH1",
                                "path": "obs/ECad_star_CDH1"
                            },
                            {
                                "name": "EpCAM_star_EPCAM",
                                "path": "obs/EpCAM_star_EPCAM"
                            },
                            {
                                "name": "FoxP3_star_FOXP3",
                                "path": "obs/FoxP3_star_FOXP3"
                            },
                            {
                                "name": "Gal3_star_LGALS3",
                                "path": "obs/Gal3_star_LGALS3"
                            },
                            {
                                "name": "GATA3_star_GATA3",
                                "path": "obs/GATA3_star_GATA3"
                            },
                            {
                                "name": "GranzymeB_star_GZMB",
                                "path": "obs/GranzymeB_star_GZMB"
                            },
                            {
                                "name": "HLA-A_star_HLA-A",
                                "path": "obs/HLA-A_star_HLA-A"
                            },
                            {
                                "name": "HLA-DR_star_HLA-DRA",
                                "path": "obs/HLA-DR_star_HLA-DRA"
                            },
                            {
                                "name": "HLA-DR_star_HLA-DRB1",
                                "path": "obs/HLA-DR_star_HLA-DRB1"
                            },
                            {
                                "name": "HLA-E_star_HLA-E",
                                "path": "obs/HLA-E_star_HLA-E"
                            },
                            {
                                "name": "ICOS_star_ICOS",
                                "path": "obs/ICOS_star_ICOS"
                            },
                            {
                                "name": "IDO1_star_IDO1",
                                "path": "obs/IDO1_star_IDO1"
                            },
                            {
                                "name": "IFNg_star_IFNG",
                                "path": "obs/IFNg_star_IFNG"
                            },
                            {
                                "name": "Ki67_star_MKI67",
                                "path": "obs/Ki67_star_MKI67"
                            },
                            {
                                "name": "LAG3_star_LAG3",
                                "path": "obs/LAG3_star_LAG3"
                            },
                            {
                                "name": "PanCK_star_KRT8",
                                "path": "obs/PanCK_star_KRT8"
                            },
                            {
                                "name": "PanCK_star_KRT18",
                                "path": "obs/PanCK_star_KRT18"
                            },
                            {
                                "name": "PanCK_star_KRT19",
                                "path": "obs/PanCK_star_KRT19"
                            },
                            {
                                "name": "PCNA_star_PCNA",
                                "path": "obs/PCNA_star_PCNA"
                            },
                            {
                                "name": "PD1_star_PDCD1",
                                "path": "obs/PD1_star_PDCD1"
                            },
                            {
                                "name": "PDL1_star_CD274",
                                "path": "obs/PDL1_star_CD274"
                            },
                            {
                                "name": "Podoplanin_star_PDPN",
                                "path": "obs/Podoplanin_star_PDPN"
                            },
                            {
                                "name": "TIGIT_star_TIGIT",
                                "path": "obs/TIGIT_star_TIGIT"
                            },
                            {
                                "name": "TP63_star_TP63",
                                "path": "obs/TP63_star_TP63"
                            },
                            {
                                "name": "Vimentin_star_VIM",
                                "path": "obs/Vimentin_star_VIM"
                            },
                            {
                                "name": "VISTA_star_VSIR",
                                "path": "obs/VISTA_star_VSIR"
                            }
                        ]
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Threshold_area",
                                "type": "ome-zarr",
                                // Real time generation
                                "url": ""
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection",
            "B": "cellSetSelection"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "CD38*CD38"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 5,
            "h": 12
        },
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "B",
            },
            "x": 5,
            "y": 0,
            "w": 5,
            "h": 12
        },
        {
            "component": "layerController",
            "x": 10,
            "y": 6,
            "w": 2,
            "h": 6,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "list (Gene * Protein -Correlations)" },
            "x": 10,
            "y": 0,
            "w": 2,
            "h": 3
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "B"
            },
            "props": { "title": "list (Gene * Protein -Clusters)" },
            "x": 10,
            "y": 3,
            "w": 2,
            "h": 3,
        }
    ]
}
// lixue_pressure_score_organization
const config_lxh = {
    "version": "1.0.15",
    "name": "TName",
    "description": "TDescription",
    "initStrategy": "auto",
    "datasets": [
        {
            "uid": "visium",
            "files": [
                {
                    "fileType": "anndata.zarr",
                    // "url": base_dir + slice + "/lixue/lixue.zarr",
                    "url": lixue_urls[lixue_urls_used],
                    "coordinationValues": {
                        "obsType": "spot",
                        "featureType": "gene",
                        "featureValueType": "expression"
                    },
                    "options": {
                        "obsFeatureMatrix": {
                            "path": "X"
                        },
                        "obsLocations": {
                            "path": "obsm/spatial"
                        },
                        "obsSegmentations": {
                            "path": "obsm/segmentations"
                        }
                    }
                },
                {
                    "fileType": "raster.json",
                    "options": {
                        "schemaVersion": "0.0.2",
                        "images": [
                            {
                                "name": "HE",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/HE/" + slice + ".zarr"
                            },
                            {
                                "name": "Threshold_area",
                                "type": "ome-zarr",
                                // Real time generation
                                "url": ""
                            },
                            {
                                "name": "Cell segmentation",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/cell_contours.zarr"
                            },
                            // Contour maps of different resolutions
                            {
                                "name": "Contour lines of cell density -64",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_64/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "MIF",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -128",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_128/" + slice + "_contour_2d.zarr"
                            },
                            {
                                "name": "Contour lines of cell density -256",
                                "type": "ome-zarr",
                                "url": base_dir + slice + "/cell/grid_256/" + slice + "_contour_2d.zarr"
                            },
                        ],
                        "usePhysicalSizeScaling": true
                    }
                }
            ]
        }
    ],
    "coordinationSpace": {
        "obsType": {
            "A": "spot"
        },
        "obsColorEncoding": {
            "A": "geneSelection"
        },
        "spatialZoom": {
            "A": -2.598
        },
        "featureSelection": {
            "A": [
                "Average_pressure"
            ]
        },
        "spatialImageLayer": {
            "A": [
                {
                    "type": "raster",
                    "index": 0,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 1,
                    "opacity": 1,
                    "visible": true,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 2,
                    "opacity": 1,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 255]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 255]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 3,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 4,
                    "opacity": 0.8,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": slice === demoslice?channel_demoRange:channel_Range
                },
                {
                    "type": "raster",
                    "index": 5,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
                {
                    "type": "raster",
                    "index": 6,
                    "opacity": 0.25,
                    "visible": false,
                    "colormap": null,
                    "transparentColor": [0, 0, 0],
                    "channels": [
                        {
                            "selection": { "c": 0 },
                            "color": [255, 0, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 1 },
                            "color": [0, 255, 0],
                            "visible": true,
                            "slider": [0, 1000]
                        },
                        {
                            "selection": { "c": 2 },
                            "color": [0, 0, 255],
                            "visible": true,
                            "slider": [0, 1000]
                        }
                    ]
                },
            ]
        },
        "spatialSegmentationLayer": {
            "A": {
                "radius": 65,
                "stroked": true,
                "visible": true,
                "opacity": 1,
            }
        }
    },
    "layout": [
        {
            "component": "spatial",
            "coordinationScopes": {
                "obsType": "A",
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "x": 0,
            "y": 0,
            "w": 9,
            "h": 12
        },
        {
            "component": "featureList",
            "coordinationScopes": {
                "obsType": "A",
                "obsColorEncoding": "A",
                "featureSelection": "A"
            },
            "props": { "title": "Pressure score" },
            "x": 9,
            "y": 0,
            "w": 3,
            "h": 2
        },
        {
            "component": "obsSets",
            "coordinationScopes": {
                "obsType": "A",
            },
            "props": { "title": "Selections" },
            "x": 9,
            "y": 2,
            "w": 3,
            "h": 3
        },
        {
            "component": "layerController",
            "x": 9,
            "y": 5,
            "w": 3,
            "h": 7,
            "coordinationScopes": {
                "spatialImageLayer": "A",
                "spatialSegmentationLayer": "A",
            }
        }
    ]
}
/* ------------------------------------------------------------------ */
/* R2.1: fit the first view to the image, not to a fixed zoom          */
/* ------------------------------------------------------------------ */
/* The original configs hard-coded spatialZoom = -2.598, a value tuned
 * for one 2,000-px crop.  On a 1,200-px crop (or a 4,764 x 8,380
 * production slice) it opens on a small tile.  Removing the initial
 * coordination values lets Vitessce compute initialZoom/initialTarget
 * from the loaded image and spot extents, so the whole H&E is visible
 * at any slide size.  User pan/zoom still syncs through the FOV bridge. */
;(function () {
    const cfgs = [config, config1, config2, config_c, config_dys, config_lx,
        config3, config4, config5, config_ch, config_dysh, config_lxh];
    cfgs.forEach(function (cfg) {
        try {
            if (!cfg || !cfg.coordinationSpace) return;
            delete cfg.coordinationSpace.spatialZoom;
            delete cfg.coordinationSpace.spatialTargetX;
            delete cfg.coordinationSpace.spatialTargetY;
            delete cfg.coordinationSpace.spatialTargetZ;
        } catch (e) {
            console.warn('[HV] could not clear initial spatial FOV', e);
        }
    });
})();

/* ------------------------------------------------------------------ */
/* R2.1: keep the H&E readable under the spot overlay                  */
/* ------------------------------------------------------------------ */
/* The predicted spots are 100 x 100 px squares that tile the whole
 * crop.  At opacity 1 they hide the H&E image they were predicted from,
 * which looks like the viewer opened on a small H&E tile.  A translucent
 * overlay keeps the gene colour while the histology remains visible. */
;(function () {
    const cfgs = [config, config1, config2, config_c, config_dys, config_lx,
        config3, config4, config5, config_ch, config_dysh, config_lxh];
    cfgs.forEach(function (cfg) {
        try {
            const space = cfg && cfg.coordinationSpace &&
                cfg.coordinationSpace.spatialSegmentationLayer;
            if (!space) return;
            Object.keys(space).forEach(function (scope) {
                const layer = space[scope];
                if (layer && typeof layer === "object") {
                    layer.opacity = 0.45;
                    layer.stroked = true;
                }
            });
        } catch (e) {
            console.warn('[HV] could not soften spot overlay', e);
        }
    });
})();


/* ------------------------------------------------------------------ */
/* R2.1: keep cluster controls, hide the raster blocks by default       */
/* ------------------------------------------------------------------ */
/* The original project stored cluster assignments in cluster/<slice>.zarr
 * obsSets and drew the per-spot segmentation diamonds on top of the H&E.
 * The cluster_*.zarr rasters are low-resolution colour maps that render
 * as square blocks and cover the histology.  Keep the four cluster
 * entries in Spatial Layers for control, but hide them by default and
 * render them translucent if the user enables one; the diamonds and the
 * H&E remain the default view. */
;(function () {
    const cfgs = [config, config1, config2, config_c, config_dys, config_lx,
        config3, config4, config5, config_ch, config_dysh, config_lxh];
    cfgs.forEach(function (cfg) {
        try {
            const files = (cfg.datasets && cfg.datasets[0] && cfg.datasets[0].files) || [];
            let images = null;
            for (const f of files) {
                const imgs = f && f.options && f.options.images;
                if (Array.isArray(imgs) && imgs.some(function (im) {
                    return im && /^cluster_/.test(im.name);
                })) { images = imgs; break; }
            }
            if (!images) return;
            const clusterIdx = images.map(function (im, i) {
                return im && /^cluster_/.test(im.name) ? i : -1;
            }).filter(function (i) { return i >= 0; });
            const space = cfg.coordinationSpace && cfg.coordinationSpace.spatialImageLayer;
            if (!space) return;
            Object.keys(space).forEach(function (scope) {
                if (!Array.isArray(space[scope])) return;
                space[scope].forEach(function (layer) {
                    if (layer && clusterIdx.indexOf(layer.index) >= 0) {
                        layer.visible = false;
                        layer.opacity = 0.35;
                    }
                });
            });
        } catch (e) {
            console.warn('[HV] could not drop cluster raster layers', e);
        }
    });
})();
