/*
 * R2.1 sample browser.
 * Lists every slice known to the server (/api/slices) and joins the clinical
 * metadata shipped in data/filtered_data_cleaned.csv.  When the page is hosted
 * statically (no API), the CSV alone is used so the browser still works.
 */
(function () {
    "use strict";

    var PAGE_SIZE = 40;
    var all = [];
    var filtered = [];
    var page = 0;
    var csvMeta = {};
    var apiAvailable = false;
    var detailsAvailable = false;
    var sitesPopulated = false;

    function $(id) { return document.getElementById(id); }

    function parseCsv(text) {
        var rows = [];
        var row = [];
        var field = "";
        var inQuotes = false;
        for (var i = 0; i < text.length; i++) {
            var ch = text[i];
            if (inQuotes) {
                if (ch === '"') {
                    if (text[i + 1] === '"') { field += '"'; i++; }
                    else inQuotes = false;
                } else field += ch;
            } else if (ch === '"') {
                inQuotes = true;
            } else if (ch === ",") {
                row.push(field); field = "";
            } else if (ch === "\n") {
                row.push(field); field = "";
                if (row.length > 1 || row[0] !== "") rows.push(row);
                row = [];
            } else if (ch !== "\r") {
                field += ch;
            }
        }
        if (field !== "" || row.length) { row.push(field); rows.push(row); }
        return rows;
    }

    function loadCsv() {
        return fetch("data/filtered_data_cleaned.csv", { cache: "force-cache" })
            .then(function (r) {
                if (!r.ok) throw new Error("CSV HTTP " + r.status);
                return r.text();
            })
            .then(function (text) {
                var rows = parseCsv(text);
                if (!rows.length) return {};
                var header = rows[0];
                var out = {};
                for (var i = 1; i < rows.length; i++) {
                    var obj = {};
                    for (var j = 0; j < header.length; j++) obj[header[j]] = rows[i][j] || "";
                    var id = obj.sample_name || rows[i][0];
                    if (id) out[id] = obj;
                }
                return out;
            });
    }

    function loadApi() {
        return fetch("api/slices", { cache: "no-cache" }).then(function (r) {
            if (!r.ok) throw new Error("API HTTP " + r.status);
            return r.json();
        }).then(function (payload) {
            if (!payload || !Array.isArray(payload.slices)) throw new Error("bad payload");
            return { slices: payload.slices, details: payload.details !== false };
        });
    }

    function chooseThumb(id, thumb) {
        if (thumb) return thumb;
        return "data/suolve/" + encodeURIComponent(id) + ".png";
    }

    function merge(catalog, hasDetails) {
        var out = [];
        if (catalog && catalog.length) {
            apiAvailable = true;
            catalog.forEach(function (item) {
                out.push({
                    id: item.id,
                    meta: csvMeta[item.id] || {},
                    available: hasDetails ? (item.available || {}) : null,
                    thumb: chooseThumb(item.id, item.thumb),
                    title: item.title && item.title !== item.id ? item.title : ""
                });
            });
        } else {
            Object.keys(csvMeta).forEach(function (id) {
                out.push({ id: id, meta: csvMeta[id], available: null, thumb: chooseThumb(id), title: "" });
            });
        }
        out.sort(function (a, b) { return a.id.localeCompare(b.id); });
        return out;
    }

    function siteOf(item) {
        return item.meta["cases.primary_site"] || item.meta["Primary Site"] || "";
    }
    function diseaseOf(item) {
        return item.meta["cases.disease_type"] || item.meta["Disease"] || "";
    }
    function sourceOf(item) {
        return item.meta["Source"] || item.meta["source"] || "";
    }

    function textOf(item) {
        return [item.id, siteOf(item), diseaseOf(item), sourceOf(item), item.meta["sample_name"] || ""]
            .join(" ").toLowerCase();
    }

    function availabilityBadges(item) {
        if (!item.available) return '<span class="badges"><span class="missing">metadata only</span></span>';
        var a = item.available;
        var parts = [];
        function add(key, label) {
            parts.push('<span class="' + (a[key] ? "" : "missing") + '">' + label + '</span>');
        }
        add("he", "H&E");
        add("mif", "MIF");
        add("gene", "ST");
        add("cell", "cells");
        add("cluster", "texture");
        add("protein_png", "proteins");
        return '<span class="badges">' + parts.join("") + '</span>';
    }

    function rowHtml(item) {
        var meta = item.meta || {};
        var site = siteOf(item) || "—";
        var disease = diseaseOf(item) || "—";
        var source = sourceOf(item) || "";
        var diseaseCell = escapeHtml(disease) + (source ? '<br><span style="color:#777">' + escapeHtml(source) + '</span>' : "");
        return '<tr>' +
            '<td><img class="thumb" loading="lazy" decoding="async" src="' + escapeAttr(item.thumb) +
            '" onerror="this.style.visibility=\'hidden\'" alt=""></td>' +
            '<td class="mono">' + escapeHtml(item.id) + (item.title ? '<br><span style="color:#777">' + escapeHtml(item.title) + '</span>' : '') + '</td>' +
            '<td>' + escapeHtml(site) + '</td>' +
            '<td>' + diseaseCell + '</td>' +
            '<td>' + availabilityBadges(item) + '</td>' +
            '<td class="row-actions">' +
            '<a class="btn" href="module.html?slice=' + encodeURIComponent(item.id) + '">Open viewer</a>' +
            '<a class="btn secondary" href="downloadSlice.action?slice=' + encodeURIComponent(item.id) + '">Download</a>' +
            '</td></tr>';
    }

    function escapeHtml(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function escapeAttr(s) { return escapeHtml(s).replace(/"/g, "&quot;"); }

    function populateSites() {
        var select = $("siteFilter");
        var sites = {};
        all.forEach(function (item) { if (siteOf(item)) sites[siteOf(item)] = 1; });
        Object.keys(sites).sort().forEach(function (site) {
            var opt = document.createElement("option");
            opt.value = site; opt.textContent = site;
            select.appendChild(opt);
        });
    }

    function applyFilters() {
        var q = ($("sampleSearch").value || "").trim().toLowerCase();
        var site = $("siteFilter").value;
        var avail = $("availabilityFilter").value;
        filtered = all.filter(function (item) {
            if (q && textOf(item).indexOf(q) < 0) return false;
            if (site && siteOf(item) !== site) return false;
            if (avail && (!item.available || !item.available[avail])) return false;
            return true;
        });
        page = 0;
        renderPage();
    }

    function renderPage() {
        var start = page * PAGE_SIZE;
        var slice = filtered.slice(start, start + PAGE_SIZE);
        $("sampleRows").innerHTML = slice.map(rowHtml).join("");
        var total = filtered.length;
        var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        $("pageInfo").textContent = "Page " + (page + 1) + " / " + pages;
        $("prevPage").disabled = page <= 0;
        $("nextPage").disabled = page >= pages - 1;
        var meta = "Showing " + (total ? start + 1 : 0) + "–" + Math.min(start + PAGE_SIZE, total) +
            " of " + total + " samples";
        if (!apiAvailable) meta += " (static metadata only; run the HistoVirOmics server for availability)";
        else if (!detailsAvailable) meta += " (loading availability...)";
        $("samplesMeta").textContent = meta;
    }

    function boot() {
        var retries = 0;
        loadCsv().catch(function (err) { console.warn("CSV:", err); return {}; }).then(function (meta) {
            csvMeta = meta || {};
            function loadCatalogue() {
                loadApi().then(function (payload) {
                    all = merge(payload.slices, payload.details);
                    detailsAvailable = payload.details;
                    if (!sitesPopulated) { populateSites(); sitesPopulated = true; }
                    applyFilters();
                    if (!detailsAvailable && retries++ < 20) {
                        // Availability is being built on the server; refresh soon.
                        // The first scan of a 1,007-slice shared filesystem can
                        // take a while when its metadata cache is cold.
                        setTimeout(loadCatalogue, 2000);
                    }
                }).catch(function (err) {
                    console.info("sample API unavailable:", err.message);
                    all = merge([], false);
                    apiAvailable = false;
                    $("availabilityFilter").disabled = true;
                    $("availabilityFilter").value = "";
                    if (!sitesPopulated) { populateSites(); sitesPopulated = true; }
                    applyFilters();
                });
            }
            loadCatalogue();
        }).catch(function (err) {
            $("samplesError").textContent = "Could not load samples: " + err.message;
        });
    }

    $("sampleSearch").addEventListener("input", applyFilters);
    $("siteFilter").addEventListener("change", applyFilters);
    $("availabilityFilter").addEventListener("change", applyFilters);
    $("clearFilters").addEventListener("click", function () {
        $("sampleSearch").value = "";
        $("siteFilter").value = "";
        $("availabilityFilter").value = "";
        applyFilters();
    });
    $("prevPage").addEventListener("click", function () { if (page > 0) { page--; renderPage(); } });
    $("nextPage").addEventListener("click", function () {
        if ((page + 1) * PAGE_SIZE < filtered.length) { page++; renderPage(); }
    });

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
})();
