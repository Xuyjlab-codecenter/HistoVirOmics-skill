/*
 * R2.1: make the full-resolution proteomics layer discoverable.
 * The Proteins tab cards are 600 px previews (protein_png).  This script adds
 * an explicit "Full-res" action to every card and a channel picker in the
 * toolbar, both of which show the full-resolution MIF / ROSIE OME-Zarr layer
 * in the spatial view and keep the current field of view.
 */
(function () {
    "use strict";

    function bridge() {
        return window.__HV_BRIDGE__ || null;
    }

    function setStatus(text) {
        var el = document.getElementById("mifStatus");
        if (el) el.textContent = text || "";
    }

    function showByIndex(index) {
        var api = bridge();
        if (!api) { setStatus("Viewer is still loading; please try again in a moment."); return; }
        api.showMifChannel(Number(index)).catch(function () { /* status set by bridge */ });
    }

    function addCardButtons() {
        var items = document.querySelectorAll("#proteinContainer .protein_item");
        if (!items.length) return;
        items.forEach(function (item) {
            if (item.querySelector(".protein_fullres_btn")) return;
            var nameEl = item.querySelector(".protein_item_pro_name");
            var name = nameEl ? nameEl.textContent.trim() : "";
            if (!name) return;
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "protein_fullres_btn";
            btn.textContent = "Full-res MIF";
            btn.title = "Show " + name + " at full resolution in the spatial view";
            btn.addEventListener("click", function (event) {
                event.preventDefault();
                event.stopPropagation();
                var api = bridge();
                if (!api) { setStatus("Viewer is still loading; please try again in a moment."); return; }
                setStatus("Opening " + name + " at full resolution...");
                api.showMifChannel(name).catch(function (err) {
                    setStatus("Could not open " + name + ": " + err.message);
                });
            });
            item.appendChild(btn);
        });
    }

    function initToolbar() {
        var openBtn = document.getElementById("openFullResMif");
        var toggleBtn = document.getElementById("toggleMifOverlay");
        var select = document.getElementById("mifChannelSelect");
        var api = bridge();
        if (api) api.populateChannelSelect();
        if (openBtn) {
            openBtn.addEventListener("click", function () {
                if (select && select.value !== "") showByIndex(select.value);
            });
        }
        if (toggleBtn) {
            toggleBtn.addEventListener("click", function () {
                var api2 = bridge();
                if (!api2) { setStatus("Viewer is still loading; please try again in a moment."); return; }
                api2.toggleMifOverlay().catch(function (err) {
                    setStatus("Could not toggle MIF: " + err.message);
                });
            });
        }
        if (select) {
            select.addEventListener("change", function () {
                if (select.value !== "") showByIndex(select.value);
            });
        }
    }

    function boot() {
        addCardButtons();
        initToolbar();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
    // The preview list is static, but keep this idempotent for late DOM updates.
    window.addEventListener("load", function () { setTimeout(boot, 1500); });
})();
