/*
 * R2.1 sample discovery: prev/next and "Samples" links on the module page.
 * Uses /api/slices when the Starlette/Java backend exposes it, and falls back
 * to the shipped metadata CSV so the static frontend keeps working.
 */
(function () {
    "use strict";

    var current = (typeof slice !== "undefined" && slice) ? String(slice) : "";
    var ids = [];

    function setDisabled(el, disabled) {
        if (!el) return;
        if (disabled) el.classList.add("disabled");
        else el.classList.remove("disabled");
    }

    function render() {
        var prev = document.getElementById("samplePrev");
        var next = document.getElementById("sampleNext");
        var pos = document.getElementById("samplePos");
        var list = document.getElementById("sampleList");
        if (!prev || !next) return;
        var idx = ids.indexOf(current);
        if (idx < 0) {
            setDisabled(prev, true);
            setDisabled(next, true);
            if (pos) pos.textContent = ids.length ? "(" + ids.length + " available)" : "";
            return;
        }
        if (pos) pos.textContent = "(" + (idx + 1) + " / " + ids.length + ")";
        if (idx > 0) {
            prev.href = "module.html?slice=" + encodeURIComponent(ids[idx - 1]);
            setDisabled(prev, false);
        } else {
            setDisabled(prev, true);
        }
        if (idx < ids.length - 1) {
            next.href = "module.html?slice=" + encodeURIComponent(ids[idx + 1]);
            setDisabled(next, false);
        } else {
            setDisabled(next, true);
        }
        if (list) list.href = "samples.html";
    }

    function loadFromApi() {
        var url = (typeof base_sourceport !== "undefined" ? base_sourceport : "/") + "api/slices";
        return fetch(url, { cache: "no-cache" }).then(function (resp) {
            if (!resp.ok) throw new Error("HTTP " + resp.status);
            return resp.json();
        }).then(function (payload) {
            if (!payload || !Array.isArray(payload.slices)) throw new Error("bad payload");
            return payload.slices.map(function (s) { return s.id; }).filter(Boolean);
        });
    }

    function loadFromCsv() {
        var url = (typeof base_sourceport !== "undefined" ? base_sourceport : "/") + "data/filtered_data_cleaned.csv";
        return fetch(url, { cache: "force-cache" }).then(function (resp) {
            if (!resp.ok) throw new Error("HTTP " + resp.status);
            return resp.text();
        }).then(function (text) {
            var lines = text.split(/\r?\n/);
            var out = [];
            for (var i = 1; i < lines.length; i++) {
                if (!lines[i].trim()) continue;
                var first = lines[i].split(",")[0].replace(/^"|"$/g, "").trim();
                if (first) out.push(first);
            }
            return out;
        });
    }

    function boot() {
        loadFromApi().catch(function (err) {
            console.info("[sampleNav] /api/slices unavailable, using CSV fallback:", err.message);
            return loadFromCsv();
        }).then(function (list) {
            ids = list || [];
            render();
        }).catch(function (err) {
            console.warn("[sampleNav] sample list unavailable:", err);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
