/*
 * HistoVirOmics R2.1 bridge
 * -------------------------
 * The module page mounts six independent Vitessce instances (Gene, Metabolism,
 * Texture, Cell, Coupling, Stress).  Each instance owns its own coordination
 * store, so panning/zooming one tab did not move the others: switching tab
 * snapped back to that tab's default field of view.  The Vitessce bundle
 * exposes each root's store on window.__HV_STORES__ (see the small patch in
 * plugins/vitessce/dist/index-*.mjs).  This file keeps one shared FOV/layer
 * state and copies it to the tab that becomes active.
 *
 * It also exposes helpers used by the Proteins tab to reveal the
 * full-resolution 50-channel MIF / ROSIE OME-Zarr layer and to select a
 * single protein channel.  The 600 px protein_png cards remain previews.
 */
(function () {
    "use strict";

    var TAB_TO_ROOT = {
        gene: "root",
        path: "root1",
        ncluster: "root2",
        cellinfo: "root3",
        "dys-translation": "root4",
        lixue: "root5"
    };
    var ROOT_IDS = ["root", "root1", "root2", "root3", "root4", "root5"];
    var FOV_PARAMS = [
        "spatialZoom",
        "spatialTargetX", "spatialTargetY", "spatialTargetZ",
        "spatialRotationX", "spatialRotationY", "spatialRotationZ"
    ];
    var FALLBACK_CHANNELS = [
        "DAPI", "CD45", "CD68", "CD14", "PD1", "FoxP3", "CD8", "HLA-DR", "PanCK", "CD3e",
        "CD4", "aSMA", "CD31", "Vimentin", "CD45RO", "Ki67", "CD20", "CD11c", "Podoplanin", "PDL1",
        "GranzymeB", "CD38", "CD141", "CD21", "CD163", "BCL2", "LAG3", "EpCAM", "CD44", "ICOS",
        "GATA3", "Gal3", "CD39", "CD34", "TIGIT", "ECad", "CD40", "VISTA", "HLA-A", "MPO",
        "PCNA", "ATM", "TP63", "IFNg", "Keratin8/18", "IDO1", "CD79a", "HLA-E", "CollagenIV", "CD66"
    ];

    var activeRootId = "root";
    var sharedFov = null;      // {spatialZoom: {scope, value}, ...}
    var sharedLayers = null;   // full spatialImageLayer array captured from active root
    var applyingUntil = 0;
    var mifMetaPromise = null;
    var mifMeta = null;

    function now() { return Date.now(); }
    function getStore(rootId) {
        var stores = window.__HV_STORES__ || {};
        return stores[rootId] || null;
    }
    function getViewConfig(rootId) {
        var store = getStore(rootId);
        if (!store || !store.getState) return null;
        return store.getState().viewConfig || null;
    }

    function findScope(viewConfig, parameter) {
        if (!viewConfig || !Array.isArray(viewConfig.layout)) return null;
        for (var i = 0; i < viewConfig.layout.length; i++) {
            var entry = viewConfig.layout[i];
            if (!entry || entry.component !== "spatial") continue;
            var scopes = entry.coordinationScopes || {};
            if (scopes[parameter]) return scopes[parameter];
        }
        return null;
    }

    function readFov(viewConfig) {
        if (!viewConfig || !viewConfig.coordinationSpace) return null;
        var out = {};
        var found = false;
        FOV_PARAMS.forEach(function (param) {
            var scope = findScope(viewConfig, param);
            if (!scope) return;
            var values = viewConfig.coordinationSpace[param];
            var value = values && values[scope];
            if (typeof value === "number" && isFinite(value)) {
                out[param] = { scope: scope, value: value };
                found = true;
            }
        });
        return found ? out : null;
    }

    function fovEqual(a, b) {
        if (!a || !b) return a === b;
        var keys = Object.keys(a);
        if (keys.length !== Object.keys(b).length) return false;
        for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            if (!b[k] || a[k].scope !== b[k].scope) return false;
            if (Math.abs(a[k].value - b[k].value) > 1e-6) return false;
        }
        return true;
    }

    function applyFov(rootId, fov) {
        var store = getStore(rootId);
        var viewConfig = getViewConfig(rootId);
        if (!store || !viewConfig || !fov) return false;
        var target = {};
        var any = false;
        FOV_PARAMS.forEach(function (param) {
            if (!fov[param]) return;
            var scope = findScope(viewConfig, param);
            if (!scope) return;
            target[param] = { scope: scope, value: fov[param].value };
            any = true;
        });
        if (!any) return false;
        applyingUntil = now() + 800;
        Object.keys(target).forEach(function (param) {
            try {
                store.getState().setCoordinationValue({
                    parameter: param,
                    value: target[param].value,
                    coordinationScopes: (function () {
                        var o = {};
                        o[param] = target[param].scope;
                        return o;
                    })()
                });
            } catch (e) {
                console.warn("[HV bridge] could not apply", param, e);
            }
        });
        return true;
    }

    function cloneLayers(layers) {
        if (!Array.isArray(layers)) return null;
        return layers.map(function (layer) {
            if (!layer || typeof layer !== "object") return layer;
            var copy = Object.assign({}, layer);
            if (Array.isArray(layer.channels)) {
                copy.channels = layer.channels.map(function (ch) {
                    return Object.assign({}, ch, { selection: Object.assign({}, ch.selection || {}) });
                });
            }
            if (Array.isArray(layer.transparentColor)) copy.transparentColor = layer.transparentColor.slice();
            return copy;
        });
    }

    function readLayers(viewConfig) {
        if (!viewConfig) return null;
        var scope = findScope(viewConfig, "spatialImageLayer");
        if (!scope) return null;
        var values = viewConfig.coordinationSpace && viewConfig.coordinationSpace.spatialImageLayer;
        return values && Array.isArray(values[scope]) ? cloneLayers(values[scope]) : null;
    }

    function rasterImages(viewConfig) {
        if (!viewConfig || !Array.isArray(viewConfig.datasets)) return [];
        for (var i = 0; i < viewConfig.datasets.length; i++) {
            var files = viewConfig.datasets[i].files || [];
            for (var j = 0; j < files.length; j++) {
                var ft = files[j] && files[j].fileType || "";
                // Validated/initialized configs expose image.raster.json and
                // obsSegmentations.raster.json rather than the raw raster.json.
                if (ft.indexOf("raster.json") >= 0) {
                    var options = files[j].options || {};
                    if (Array.isArray(options.images) && options.images.length) return options.images;
                }
            }
        }
        return [];
    }

    function mifImageIndex(viewConfig) {
        var images = rasterImages(viewConfig);
        for (var i = 0; i < images.length; i++) {
            if (images[i] && images[i].name === "MIF") return i;
        }
        return -1;
    }

    function upsertMifLayer(layers, viewConfig, mifLayer) {
        var idx = mifImageIndex(viewConfig);
        if (idx < 0) return false;
        if (!Array.isArray(layers)) return false;
        var pos = -1;
        for (var i = 0; i < layers.length; i++) {
            if (layers[i] && layers[i].index === idx) { pos = i; break; }
        }
        var layer = Object.assign({
            type: "raster",
            index: idx,
            opacity: 0.9,
            visible: true,
            colormap: null,
            transparentColor: [0, 0, 0]
        }, mifLayer || {});
        if (pos >= 0) layers[pos] = layer;
        else layers.push(layer); // appended last => drawn above H&E
        return true;
    }

    function mergeLayers(current, incoming) {
        if (!Array.isArray(current)) return cloneLayers(incoming);
        if (!Array.isArray(incoming)) return cloneLayers(current);
        var out = cloneLayers(current);
        // Merge by image index, preserving target-only extra layers
        // (e.g. cluster_5..15 in Texture) and appending layers that the target
        // config does not have yet (the deferred MIF layer).
        incoming.forEach(function (inLayer) {
            if (!inLayer) return;
            var pos = -1;
            for (var i = 0; i < out.length; i++) {
                if (out[i] && out[i].index === inLayer.index) { pos = i; break; }
            }
            if (pos >= 0) out[pos] = cloneLayers([inLayer])[0];
            else out.push(cloneLayers([inLayer])[0]);
        });
        return out;
    }

    function applyLayers(rootId, layers, merge) {
        var store = getStore(rootId);
        var viewConfig = getViewConfig(rootId);
        if (!store || !viewConfig || !Array.isArray(layers)) return false;
        var scope = findScope(viewConfig, "spatialImageLayer");
        if (!scope) return false;
        var current = readLayers(viewConfig) || [];
        // Never copy a layer that references an image the target config does
        // not have (e.g. Texture adds cluster_5..15 that Gene has no image for).
        var imageCount = rasterImages(viewConfig).length;
        var safeLayers = layers.filter(function (layer) {
            return layer && typeof layer.index === "number" && layer.index >= 0 &&
                (!imageCount || layer.index < imageCount);
        });
        var value = merge ? mergeLayers(current, safeLayers) : cloneLayers(safeLayers);
        applyingUntil = now() + 800;
        try {
            store.getState().setCoordinationValue({
                parameter: "spatialImageLayer",
                value: value,
                coordinationScopes: { spatialImageLayer: scope }
            });
            return true;
        } catch (e) {
            console.warn("[HV bridge] could not apply image layers", e);
            return false;
        }
    }

    function setLayersEverywhere(layers) {
        sharedLayers = cloneLayers(layers);
        ROOT_IDS.forEach(function (rootId) {
            if (getStore(rootId)) applyLayers(rootId, layers, true);
        });
    }

    var mifWindowsSynced = Object.create(null);
    function syncMifWindows(rootId) {
        // The local UI keeps the MIF layer in the layer controller.  Its
        // config sliders are 0..100000, which is correct for predicted ROSIE
        // but makes real multiplex intensities (hundreds to thousands) look
        // black.  Replace them with the per-channel omero windows written by
        // 21_mif_zarr.
        if (mifWindowsSynced[rootId]) return;
        var vc = getViewConfig(rootId);
        if (!vc) return;
        var idx = mifImageIndex(vc);
        if (idx < 0) return;
        loadMifMeta().then(function (meta) {
            var layers = readLayers(vc);
            if (!layers) return;
            var changed = false;
            layers.forEach(function (layer) {
                if (!layer || layer.index !== idx || !Array.isArray(layer.channels)) return;
                layer.channels.forEach(function (ch) {
                    var sel = ch.selection || {};
                    var c = sel.c != null ? sel.c : sel.channel;
                    var win = meta.windows[c];
                    if (win && isFinite(win.min) && isFinite(win.max)) {
                        ch.slider = [win.min, win.max];
                        changed = true;
                    }
                });
            });
            if (changed) {
                mifWindowsSynced[rootId] = true;
                applyLayers(rootId, layers, false);
            }
        }).catch(function (err) {
            console.warn("[HV bridge] MIF window sync failed", err);
        });
    }

    function onConfigChange(rootId, viewConfig) {
        if (now() < applyingUntil) return;
        if (rootId !== activeRootId) return; // only the visible tab drives shared state
        var fov = readFov(viewConfig);
        if (fov && !fovEqual(fov, sharedFov)) sharedFov = fov;
        var layers = readLayers(viewConfig);
        if (layers) sharedLayers = layers;
        syncMifWindows(rootId);
    }

    function setActiveRoot(rootId) {
        if (!rootId || ROOT_IDS.indexOf(rootId) < 0) return;
        activeRootId = rootId;
        // A tab that has not been mounted yet may need a beat before its store exists.
        var tries = 0;
        (function sync() {
            if (!getStore(rootId) && tries++ < 40) {
                setTimeout(sync, 100);
                return;
            }
            if (sharedFov) applyFov(rootId, sharedFov);
            if (sharedLayers) applyLayers(rootId, sharedLayers, true);
            syncMifWindows(rootId);
        })();
    }

    // ---------------------------------------------------------------- MIF
    function normalizeProteinName(name) {
        return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function loadMifMeta() {
        if (mifMetaPromise) return mifMetaPromise;
        var url = base_dir + slice + "/MIF/" + slice + "_ROSIE.ome.zarr/.zattrs";
        mifMetaPromise = fetch(url, { cache: "force-cache" })
            .then(function (resp) {
                if (!resp.ok) throw new Error("MIF .zattrs HTTP " + resp.status);
                return resp.json();
            })
            .then(function (attrs) {
                var channels = (attrs.omero && attrs.omero.channels) || [];
                var labels = channels.map(function (c) { return String(c.label || ""); });
                var windows = channels.map(function (c) {
                    var w = c.window || {};
                    var max = Number(w.max);
                    if (!isFinite(max) || max <= 0) max = 1;
                    return { min: Number(w.min) || 0, max: max };
                });
                if (labels.length < 2) throw new Error("no channel labels");
                mifMeta = { labels: labels, windows: windows };
                return mifMeta;
            })
            .catch(function (err) {
                console.warn("[HV bridge] MIF metadata unavailable, using fallback", err);
                var windows = FALLBACK_CHANNELS.map(function () { return { min: 0, max: 65535 }; });
                mifMeta = { labels: FALLBACK_CHANNELS.slice(), windows: windows };
                return mifMeta;
            });
        return mifMetaPromise;
    }

    function findChannelIndex(labels, name) {
        var wanted = normalizeProteinName(name);
        for (var i = 0; i < labels.length; i++) {
            if (normalizeProteinName(labels[i]) === wanted) return i;
        }
        // Keratin8/18 is stored as Keratin8_18 in the protein_png folder.
        for (var j = 0; j < labels.length; j++) {
            var norm = normalizeProteinName(labels[j]);
            if (norm.indexOf(wanted) === 0 || wanted.indexOf(norm) === 0) return j;
        }
        return -1;
    }

    function baseChannels(selected, windows) {
        // Only list the channel being viewed.  Vitessce still fetches tiles for
        // channels that are in the list but hidden; sending all 50 would move
        // ~50x more MIF chunks than needed for a single-protein view.
        var win = windows[selected] || { min: 0, max: 65535 };
        return [{
            selection: { c: selected },
            color: [255, 255, 255],
            visible: true,
            slider: [win.min, win.max]
        }];
    }

    function currentRootLayers() {
        var layers = readLayers(getViewConfig("root"));
        if (!layers) layers = readLayers(getViewConfig(activeRootId));
        return layers;
    }

    function showMifChannel(name, opts) {
        opts = opts || {};
        return loadMifMeta().then(function (meta) {
            var idx = typeof name === "number" ? name : findChannelIndex(meta.labels, name);
            if (idx < 0) throw new Error("protein channel not found: " + name);
            var layers = currentRootLayers();
            var vc = getViewConfig("root") || getViewConfig(activeRootId);
            if (!layers || !vc) throw new Error("spatial layers not ready yet");
            if (mifImageIndex(vc) < 0) throw new Error("MIF image missing from config");
            if (opts.heVisible === false) {
                for (var i = 0; i < layers.length; i++) {
                    if (layers[i] && layers[i].index === 0) {
                        layers[i] = Object.assign({}, layers[i], { visible: false });
                    }
                }
            }
            upsertMifLayer(layers, vc, {
                visible: true,
                opacity: opts.opacity != null ? opts.opacity : 1,
                channels: baseChannels(idx, meta.windows)
            });
            setLayersEverywhere(layers);
            // Show the Gene tab where the spatial view lives.
            var geneTab = document.getElementById("gene");
            if (geneTab && !geneTab.classList.contains("active")) geneTab.click();
            var status = document.getElementById("mifStatus");
            if (status) {
                status.textContent = "Full-resolution MIF: " + meta.labels[idx] +
                    " (channel " + idx + "). Scroll to zoom; layer controls can blend H&E.";
            }
            return { index: idx, label: meta.labels[idx], window: meta.windows[idx] };
        }).catch(function (err) {
            console.warn("[HV bridge] showMifChannel failed", err);
            var status = document.getElementById("mifStatus");
            if (status) status.textContent = "Could not open MIF channel: " + err.message;
            throw err;
        });
    }

    function toggleMifOverlay() {
        return loadMifMeta().then(function (meta) {
            var layers = currentRootLayers();
            var vc = getViewConfig("root") || getViewConfig(activeRootId);
            if (!layers || !vc) throw new Error("spatial layers not ready yet");
            var idx = mifImageIndex(vc);
            if (idx < 0) throw new Error("MIF image missing from config");
            var existing = null;
            for (var i = 0; i < layers.length; i++) {
                if (layers[i] && layers[i].index === idx) { existing = layers[i]; break; }
            }
            var makeVisible = !existing || !existing.visible;
            var channels = existing && existing.channels;
            var hasVisible = (channels || []).some(function (ch) { return ch.visible; });
            if (makeVisible && (!hasVisible || !channels || channels.length < 2)) {
                // Default blend: DAPI (blue), CD45 (red), aSMA (green), PanCK (magenta)
                var defaults = [
                    { name: "DAPI", color: [0, 0, 255] },
                    { name: "CD45", color: [255, 0, 0] },
                    { name: "aSMA", color: [0, 255, 0] },
                    { name: "PanCK", color: [218, 112, 214] }
                ];
                channels = defaults.map(function (d) {
                    var i = findChannelIndex(meta.labels, d.name);
                    var win = meta.windows[i] || { min: 0, max: 65535 };
                    return {
                        selection: { c: i < 0 ? 0 : i },
                        color: d.color,
                        visible: i >= 0,
                        slider: [win.min, win.max]
                    };
                });
            }
            upsertMifLayer(layers, vc, {
                visible: makeVisible,
                opacity: (existing && existing.opacity) || 0.8,
                channels: channels
            });
            setLayersEverywhere(layers);
            var status = document.getElementById("mifStatus");
            if (status) status.textContent = "Full-resolution MIF overlay " + (makeVisible ? "on" : "off") + ".";
            return makeVisible;
        });
    }

    function populateChannelSelect() {
        var select = document.getElementById("mifChannelSelect");
        if (!select) return;
        loadMifMeta().then(function (meta) {
            select.innerHTML = "";
            meta.labels.forEach(function (label, i) {
                var option = document.createElement("option");
                option.value = String(i);
                option.textContent = label;
                select.appendChild(option);
            });
        });
    }

    function clickHandlerForTabCapture() {
        if (typeof document === "undefined") return;
        document.addEventListener("click", function (event) {
            var item = event.target && event.target.closest ? event.target.closest("#elevator>div") : null;
            if (!item || !item.id) return;
            var rootId = TAB_TO_ROOT[item.id];
            if (rootId) {
                // Mount lazily on first visit, then copy the current FOV.
                if (window.ensureVitessceRoot) window.ensureVitessceRoot(rootId);
                setTimeout(function () { setActiveRoot(rootId); }, 0);
            }
        }, true);
    }
    clickHandlerForTabCapture();

    // Read the FOV straight from a mounted root (used by verification/tests and
    // by the protein toolbar to keep the current region of interest).
    function getFov(rootId) {
        return readFov(getViewConfig(rootId || activeRootId));
    }

    window.__HV_BRIDGE__ = {
        onConfigChange: onConfigChange,
        setActiveRoot: setActiveRoot,
        getFov: getFov,
        getViewConfig: getViewConfig,
        getStore: getStore,
        getSharedFov: function () { return sharedFov; },
        getSharedLayers: function () { return cloneLayers(sharedLayers); },
        showMifChannel: showMifChannel,
        toggleMifOverlay: toggleMifOverlay,
        loadMifMeta: loadMifMeta,
        populateChannelSelect: populateChannelSelect,
        activeRootId: function () { return activeRootId; }
    };
})();
