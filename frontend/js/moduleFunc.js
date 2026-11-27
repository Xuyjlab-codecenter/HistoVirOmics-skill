
const TXT_URL = base_dir + slice + "/cell/" + slice + "_measurements.txt" 

// style.js Lixueplay Lixueplay =  $("#Lixueplay");
const lixue_ave_src = base_dir + slice + "/lixue/mechanical_pressure_3d_original.html";
const lixue_gus_src = base_dir + slice + "/lixue/mechanical_pressure_3d_gaussian.html";
// lixue_3d rewrite

// The two 3D stress iframes are ~6 MB each.  Loading them eagerly delayed the
// module page even when the user never opened the Stress tab; they are now
// fetched on first use (see ensureLixueIframes).
let lixueIframesLoaded = false;
function ensureLixueIframes() {
    if (lixueIframesLoaded) return;
    lixueIframesLoaded = true;
    reloadLixueIframes();
}
window.ensureLixueIframes = ensureLixueIframes;

const reloadLixueTimes = 3;
let reloadLixueCount = 0; 
async function reloadLixueIframes() {
    try {
        await loadIframeAsync($("#lixue_ave"), lixue_ave_src);
        await loadIframeAsync($("#lixue_gus"), lixue_gus_src);
    } catch (e) {
        console.error('Sequential loading iframe error:', err);
        reloadLixueCount++;
        if (reloadLixueCount < reloadLixueTimes) {
            reloadLixueIframes();
        } else {
            console.error('Failed to load iframe after ' + reloadLixueTimes + ' attempts.');
        }
    }
}
function loadIframeWithStyles(iframeJQ, url) {
    iframeJQ.attr("src", url + "?t=" + new Date().getTime());
}
function loadIframeAsync(iframeJQ, url) {
    return new Promise((resolve, reject) => {
        const iframe = iframeJQ[0];
        const fullUrl = url + '?t=' + Date.now();

        const onLoad = () => {
            cleanup();
            resolve();
        };
        const onError = () => {
            cleanup();
            reject(new Error('iframe loading error: ' + fullUrl));
        };
        const cleanup = () => {
            iframe.removeEventListener('load', onLoad);
            iframe.removeEventListener('error', onError);
        };

        iframe.addEventListener('load', onLoad);
        iframe.addEventListener('error', onError);
        iframeJQ.attr('src', fullUrl);
    });
}
$pressureBox_container.click(function (event) {

    const lxplayStatus = $Lixueplay.hasClass("active");
    const lx_aveStatus = $("#lixue_ave").hasClass("active");
    const lixue_gusStatus = $("#lixue_gus").hasClass("active");
    const targetid = event.target.id;
    if (targetid == "pressure_ave") {
        if (lxplayStatus) {
            lx_aveStatus ? $Lixueplay.removeClass("active") : showpressureBox($("#lixue_ave"));
        } else {
            lx_aveStatus ? $Lixueplay.addClass("active") : showpressureBox($("#lixue_ave")), $Lixueplay.addClass("active");
        }
    } else if (targetid == "pressure_gus") {
        if (lxplayStatus) {
            lixue_gusStatus ? $Lixueplay.removeClass("active") : showpressureBox($("#lixue_gus"));
        } else {
            lixue_gusStatus ? $Lixueplay.addClass("active") : showpressureBox($("#lixue_gus")), $Lixueplay.addClass("active");
        }
    }
})

function showpressureBox($target) {
    $Lixueplay.children().removeClass("active");
    $target.addClass("active");
}

const top25_moran_genes = base_dir + slice + "/gene_daixiepathway/top25_moran_genes.csv" // 25_gene
const top25_moran_proteins = base_dir + slice + "/MIF/all_proteins_moran.csv" // 25_protein
const spots_pressure_score = base_dir + slice + "/lixue/mechanical_pressure_scores.csv" // 25_protein

let spotRadius;
let CELL_CACHE = [];
let SPOT_CACHE = [];
let patientInfo = [];
let compoundinfo = [];
let spots_prescore_Ave = [];
let spots_prescore_Gus = [];

let MAX_VAL = 77; 
function splitLine(line) {
    if (line.includes("\t")) return line.split("\t");
    if (/\s{2,}/.test(line)) return line.trim().split(/\s{2,}/);
    return line.trim().split(/\s+/);
}

async function preloadTxtFile(maxRetry = 5) {
    for (let attempt = 0; attempt < maxRetry; attempt++) {
        try {
            await loadOnce();   
            return;            
        } catch (err) {
            console.error(`❌ attempt ${attempt + 1} failed:`, err);

            if (attempt === maxRetry - 1) {
                CELL_CACHE = [];
                console.log("❌ txt loading failed after retries");
                return;
            }

            await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        }
    }
}
async function loadOnce() {
    // Allow the HTTP cache: measurements.txt can be tens of MB and was
    // previously re-downloaded on every visit (cache: "no-store").
    const resp = await fetch(TXT_URL);

    if (!resp.ok) {
        throw new Error(`load txt error: ${resp.status} ${resp.statusText}`);
    }

    if (!resp.body) {
        throw new Error("ReadableStream not supported or response body is empty");
    }

    CELL_CACHE = [];

    const reader = resp.body.getReader();
    const decoder = new TextDecoder("utf-8");

    let buffer = "";
    let lineNumber = 0;

    while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";

        for (const line of lines) {
            lineNumber++;

            if (line.trim() === "") continue;

            const cols = splitLine(line);

            if (cols.length < 8) continue;

            const x = Number(cols[6]);
            const y = Number(cols[7]);

            if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

            CELL_CACHE.push({
                lineNumber,
                raw: line,
                columns: cols,
                x,
                y
            });
        }
    }
    $("#Cell_counts").text(new Intl.NumberFormat('en-US').format(CELL_CACHE.length));
    const indexes = [8, 26, 48, 10, 31, 28, 14, 44, 16];

    const [
        cellchartdata1,
        cellchartdata2,
        cellchartdata3,
        cellchartdata4,
        cellchartdata5,
        cellchartdata6,
        cellchartdata7,
        cellchartdata8,
        cellchartdata9
    ] = indexes.map(() => []);

    const targetArrays = [
        cellchartdata1,
        cellchartdata2,
        cellchartdata3,
        cellchartdata4,
        cellchartdata5,
        cellchartdata6,
        cellchartdata7,
        cellchartdata8,
        cellchartdata9
    ];

    for (const item of CELL_CACHE) {
        const cols = item.columns;
        if (!cols) continue;

        for (let i = 0; i < indexes.length; i++) {
            const idx = indexes[i];
            targetArrays[i].push(cols[idx]);
        }
    }
    targetArrays.forEach((data, index) => {
        renderDensityChart(`cellchart${index + 1}`, data); 
    })
}

async function preloadSpotZarr() {
    try {
        $.ajax({
            url: "GetSpotsinfo.action",
            method: "post",
            dataType: "json",
            data: {
                sliceid: slice
            },
            success: function (data) {
                const spot_data = JSON.parse(data.data);
                const p_info = JSON.parse(data.patientInfo);
                SPOT_CACHE = spot_data;
                patientInfo = p_info;

                MAX_VAL = SPOT_CACHE.length - 1;

                $("#Spot_counts").text(new Intl.NumberFormat('en-US').format(SPOT_CACHE.length));

                spotRadius = minAdjacentDifference(SPOT_CACHE.map(spot => spot.x));
                console.log("spotRadius: " + spotRadius);

                const $gene_mutation = $("#gene_mutation");
                const $drug_history = $("#drug_history");
                if (!patientInfo[0].mutation_status) {
                    $gene_mutation.css("display", "none");
                } else {
                    patientInfo[0].mutation_info.forEach(item => {
                        const dom = `
                            <div class='sliceInfo_line'>
                                <div class='line_left'>${item.gene_symbol}</div>
                                <div class='line_right'>${item.variant_type}</div>
                            </div>
                        `;
                        $gene_mutation.append(dom);
                    });
                }
                if (!patientInfo[1].drug_status) {
                    $drug_history.css("display", "none");
                } else {
                    patientInfo[1].drug_info.forEach((item, index) => {
                        const dom = `
                            <div class='sliceInfo_line'>
                                <div class='line_left'>Drug${index + 1}:</div>
                                <div class='line_right'>${item.drug_treat}</div>
                            </div>
                        `;
                        $drug_history.append(dom);
                    });
                }
            }
        });
    } catch (err) {
        console.error("❌ preloadSpotZarr error:", err.responseText || err);
    }
}
async function loadCompoundInfo() {
    try {
        const response = await fetch('data/compoundinfo_beta.txt');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        if (!response.body) {
            throw new Error("ReadableStream not supported or response body is empty");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        let buffer = "";
        let isFirstLine = true; 

        compoundinfo = [];
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split('\n');
            buffer = lines.pop() || ""; 

            for (const line of lines) {
                if (line.trim() === '') continue;

                if (isFirstLine) {
                    isFirstLine = false;
                    continue;
                }

                const columns = line.split('\t');

                if (columns.length >= 3) {
                    const rawGene = columns[2].trim();      

                    const gene = rawGene.replace(/^"|"$/g, '');

                    if (gene !== '') {                  
                        compoundinfo.push({
                            cmap_name: columns[1].trim(),   
                            gene: gene,
                            smiles: columns[4]?.trim(),     
                        });
                    }
                }
            }
        }

        buffer += decoder.decode();
        if (buffer.trim() !== '') {
            if (!isFirstLine) {
                const columns = buffer.split('\t');

                if (columns.length >= 3) {
                    const rawGene = columns[2].trim();
                    const gene = rawGene.replace(/^"|"$/g, '');

                    if (gene !== '') {
                        compoundinfo.push({
                            cmap_name: columns[1].trim(),
                            gene: gene,
                            smiles: columns[4]?.trim(),
                        });
                    }
                }
            }
        }

        return compoundinfo;

    } catch (error) {
        console.error('load CompoundInfo question:', error);
        return [];
    }
}

let compoundInfoPromise = null;
function ensureCompoundInfo() {
    if (compoundinfo && compoundinfo.length) return Promise.resolve(compoundinfo);
    if (!compoundInfoPromise) {
        compoundInfoPromise = loadCompoundInfo().then(function (data) {
            compoundInfoPromise = null;
            return data;
        }, function (err) {
            compoundInfoPromise = null;
            throw err;
        });
    }
    return compoundInfoPromise;
}

let spotCachePromise = null;
function ensureSpotCache() {
    if (SPOT_CACHE && SPOT_CACHE.length) {
        return Promise.resolve(SPOT_CACHE);
    }
    if (!spotCachePromise) {
        spotCachePromise = preloadSpotZarr().then(() => SPOT_CACHE);
    }
    return spotCachePromise;
}

let statisticBoxdata;
let statisticBoxplotRequest = null;
async function loadStatisticBoxplot() {
    try {
        statisticBoxplotRequest = $.ajax({
            url: 'StatisticBoxplot.action',
            method: 'post',
            dataType: 'json',
            data: {
                slice: slice,
            },
            success: function (data) {
                data = JSON.parse(data.data);
                statisticBoxdata = data.data;
                const cluster5 = statisticBoxdata.cluster5;
                renderStatisticBoxplot(cluster5);
                enableClusterSelect();
            }, complete: function () {
                if (statisticBoxplotRequest) {
                    statisticBoxplotRequest = null;
                }
            }
        })
    } catch (error) {
        console.error('load StatisticBoxplot question:', error);
    }
}



const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
        if (mutation.addedNodes.length) {
            bindEvents();
        }
    });
});
observer.observe(document.body, {
    childList: true,
    subtree: true
});


function bindEvents() {
    $(".vitessce-container div[role='button'][aria-label='Toggle layer visibility']").off('click');
    $("#root2 .rc-tree.rc-tree-icon-hide.rc-tree-block-node input[type='checkbox']").off('click');

    $(".vitessce-container div[role='button'][aria-label='Toggle layer visibility']").on('click', function (e) {
        setTimeout(() => {
            const $nextDiv = $(this).next('div');
            const text = $nextDiv.text();
            console.log(e.target)
            if (text.includes("Contour lines of cell density -64")) {
                contourn("contour64");
            } else if (text.includes("Contour lines of cell density -128")) {
                contourn("contour128");
            } else if (text.includes("Contour lines of cell density -256")) {
                contourn("contour256");
            }
        }, 100);
    });

    $("#root2 .rc-tree.rc-tree-icon-hide.rc-tree-block-node input[type='checkbox']").each(function (index) {
        $(this).on("click", () => {
            changeStatus(index);
        })
    })
}

let contour64visible = false;
let contour128visible = false;
let contour256visible = false;
let src = "";
const htplay = $("#Htplay");
function contourn(n) {
    switch (n) {
        case "contour64": contour64visible = !contour64visible;
            break;
        case "contour128": contour128visible = !contour128visible;
            break;
        case "contour256": contour256visible = !contour256visible;
            break;
    }
    renderContourn()
}
function renderContourn() {
    htplay.css({
        'opacity': '0',
        'visibility': 'hidden'
    });
    if (contour64visible || contour128visible || contour256visible) {
        if (contour64visible) {
            loadIframeWithStyles(htplay, base_dir + slice + "/cell/grid_64/" + slice + "_3d_interactive.html");
        } else if (contour128visible) {
            loadIframeWithStyles(htplay, base_dir + slice + "/cell/grid_128/" + slice + "_3d_interactive.html");
        } else if (contour256visible) {
            loadIframeWithStyles(htplay, base_dir + slice + "/cell/grid_256/" + slice + "_3d_interactive.html");
        }
        htplay.css({
            'opacity': '1',
            'visibility': 'visible'
        });
    }
}

let originalIndex = 0
let Openstatus = [true, false, false, false]
let openIndex, closeIndex
function changeStatus(index) {
    if (index === originalIndex) {
        return;
    }

    closeIndex = Openstatus.findIndex(status => status === true);
    Openstatus = [false, false, false, false];
    Openstatus[index] = true;
    openIndex = index;

    renderVisualcluster(closeIndex, openIndex);

    originalIndex = index;
}
function renderVisualcluster(closeIndex, openIndex) {
    const thisindex = $("#root2 .layer-controller-container>div").length - 4;

    const closeBtnSelector = `#root2 .layer-controller-container>div:nth-child(${thisindex + closeIndex}) .MuiBox-root.vit-gj0ue4-accordionVisibilityIconBox[role= 'button']`;
    const openBtnSelector = `#root2 .layer-controller-container>div:nth-child(${thisindex + openIndex}) .MuiBox-root.vit-gj0ue4-accordionVisibilityIconBox[role= 'button']`;

    setTimeout(() => {
        $(closeBtnSelector).click();
    }, 100)

    function waitForClose() {
        return new Promise((resolve) => {
            const checkInterval = 50; 
            const maxAttempts = 50;    
            let attempts = 0;

            const check = () => {
                attempts++;

                const isClosed = $("#root2 ul.rc-tree.rc-tree-icon-hide.rc-tree-block-node[role = 'tree'] li[role = 'treeitem']").eq(openIndex).hasClass('rc-tree-treenode-checkbox-checked')

                if (isClosed || attempts >= maxAttempts) {
                    resolve(); 
                } else {
                    setTimeout(check, checkInterval);
                }
            };
            check();
        });
    }

    waitForClose().then(() => {
        setTimeout(() => {
            $(openBtnSelector).click();
        }, 100)
    });
}


$("#threshold").on("input keydown paste", function (e) {
    let val = $(this).val().replace(/[^0-9.]/g, '');
    if (val.indexOf('.') !== val.lastIndexOf('.')) {
        val = val.substring(0, val.lastIndexOf('.'));
    }
    $(this).val(val);

    if (val !== '') {
        const num = parseFloat(val);
        if (num < 0) $(this).val(0);
        if (num > 1) $(this).val(1);
    }

    const invalidKeys = ['e', 'E', '+', '-', ','];
    if (invalidKeys.includes(e.key)) {
        e.preventDefault();
    }
});

$("#threshold").on('keypress', function (e) {
    if (e.which === 13) {  
        e.preventDefault(); 
        loadHistoBox();
    }
});

/*
 * R2.1: lazy-mount the six Vitessce views.
 * Previously all six instances were created on page load, so five hidden tabs
 * downloaded their zarr chunks and spent CPU decoding them before the user
 * ever opened them.  On a high-RTT link this dominated the "minutes" load.
 * Now only the visible tab is mounted; each other tab mounts on first click.
 * Shared zarr chunks are then served from the immutable HTTP cache.
 */
const VITESS_CONFIGS = Object.create(null);
const VITESS_MOUNTED = Object.create(null);
const ELEVATOR_TO_ROOT = {
    gene: 'root',
    path: 'root1',
    ncluster: 'root2',
    cellinfo: 'root3',
    'dys-translation': 'root4',
    lixue: 'root5'
};
function activeVitessRootId() {
    const id = $("#elevator>div.active").attr("id");
    return ELEVATOR_TO_ROOT[id] || 'root';
}
function deferMifLayerForConfig(cfg) {
    // Vitessce fetches tiles for every layer in spatialImageLayer, even when
    // visible:false.  Remove the hidden 50-channel MIF layer before mounting;
    // vitessceBridge.js re-inserts it on demand.
    try {
        const files = (cfg.datasets && cfg.datasets[0] && cfg.datasets[0].files) || [];
        let images = null;
        for (const f of files) {
            const imgs = f && f.options && f.options.images;
            if (Array.isArray(imgs) && imgs.some(im => im && im.name === 'MIF')) { images = imgs; break; }
        }
        if (!images) return;
        const mifIndex = images.findIndex(im => im && im.name === 'MIF');
        if (mifIndex < 0) return;
        const space = cfg.coordinationSpace && cfg.coordinationSpace.spatialImageLayer;
        if (!space) return;
        Object.keys(space).forEach(scope => {
            if (Array.isArray(space[scope])) {
                space[scope] = space[scope].filter(layer => !layer || layer.index !== mifIndex);
            }
        });
    } catch (e) {
        console.warn('[HV] could not defer MIF layer', e);
    }
}

function mountVitessRoot(rootId) {
    const cfg = VITESS_CONFIGS[rootId];
    if (!cfg || VITESS_MOUNTED[rootId] || !document.getElementById(rootId)) return false;
    VITESS_MOUNTED[rootId] = true;
    deferMifLayerForConfig(cfg);
    renderVitessce(rootId, cfg);
    // The UI-specific labels ("cells", "pathways", "correlations", ...) are
    // applied once this lazily mounted tab has produced its info texts.
    if (rootId !== 'root') {
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            try {
                // Re-apply on every tick: Vitessce updates these info texts
                // when more data arrives, which can overwrite our labels.
                if (window.relabelVitessRootText) window.relabelVitessRootText(rootId);
            } catch (e) { }
            if (tries > 240) clearInterval(timer); // stop after ~2 minutes
        }, 500);
    }
    return true;
}
function ensureVitessceRoot(rootId) {
    if (!rootId) return;
    mountVitessRoot(rootId);
}
window.ensureVitessceRoot = ensureVitessceRoot;

function rendervite(config, config1, config2, config_c, config_dys, config_lx) {
    VITESS_CONFIGS.root = config;
    VITESS_CONFIGS.root1 = config1;
    VITESS_CONFIGS.root2 = config2;
    VITESS_CONFIGS.root3 = config_c;
    VITESS_CONFIGS.root4 = config_dys;
    VITESS_CONFIGS.root5 = config_lx;
    // Only the active tab is mounted up front; the rest mount on first use.
    mountVitessRoot(activeVitessRootId());
    watchStatisticTextChange();
}

function resetContainer(containerId) {
    const oldNode = document.getElementById(containerId);
    if (!oldNode || !oldNode.parentNode) return;

    const newNode = oldNode.cloneNode(false);
    oldNode.parentNode.replaceChild(newNode, oldNode);
    if (window.__HV_STORES__) delete window.__HV_STORES__[containerId];
}
function resetAllVitessceRoots() {
    ['root', 'root1', 'root2', 'root3', 'root4', 'root5'].forEach(id => {
        delete VITESS_MOUNTED[id];
        resetContainer(id);
    });
}
function rerenderAllVitessce(config, config1, config2, config_c, config_dys, config_lx) {
    resetAllVitessceRoots();
    rendervite(config, config1, config2, config_c, config_dys, config_lx);
}

function loadHistoBox() {
    $histo.trigger("click");

    $Lixueplay.removeClass("active");
    $lixueSwitch_container.removeClass("activate");
    contour64visible = false;
    contour128visible = false;
    contour256visible = false;
    renderContourn();
    $(".wait_loading").css("padding-top", "0rem");
    $("#wait_loading_description").css("display", "none");
    $("#waitloading_container").show();
    startProgressTo56();
    spotRender = false;
    onlycellRender = false;
    const histoType = $("#tis_type").text();
    const threshold = $("#threshold").val();
    const $histoBoxImg = $("#histoBoxImg");
    $histoBoxImg.parent().css("display", "block");
    switch (histoType) {
        case "tumor": $histoBoxImg.attr("src", base_sourceport + "zhushi_suolv/" + slice + "/tumor.png"); break;
        case "immunity": $histoBoxImg.attr("src", base_sourceport + "zhushi_suolv/" + slice + "/immunity.png"); break;
        case "mesenchye":
        case "mesenchyme": $histoBoxImg.attr("src", base_sourceport + "zhushi_suolv/" + slice + "/mesenchye.png"); break;
    }
    if (histoType != "" && threshold != "" && threshold.length != 0) {
        try {
            $.ajax({
                url: "LoadHistoBoxAnalysis.action",
                type: "post",
                data: {
                    histo_type: histoType,  //  tumor / immunity  / mesenchye
                    threshold: threshold,
                    slice_name: slice
                },
                dataType: "json",
                success: async function (data) {
                    data = data.data;
                    if (data.startsWith("Error") || data === "Internal Server Error") {
                        console.log(data); 
                        finishProgressTo66();
                        setTimeout(function () {
                            $('#waitloading_container').hide();
                        }, 1800); // 1.8
                        return;
                    } else {
                        data = JSON.parse(data);  
                        console.log("New custom organization box generated");
                        timestamp = data.data;
                        config3.datasets[0].files[1].options.images[1].url = base_dir + slice + "/three_histo_area_" + timestamp + ".zarr?ts=" + Date.now();
                        config4.datasets[0].files[1].options.images[1].url = base_dir + slice + "/three_histo_area_" + timestamp + ".zarr?ts=" + Date.now();
                        config5.datasets[0].files[1].options.images[1].url = base_dir + slice + "/three_histo_area_" + timestamp + ".zarr?ts=" + Date.now();
                        config_ch.datasets[0].files[1].options.images[1].url = base_dir + slice + "/three_histo_area_" + timestamp + ".zarr?ts=" + Date.now();
                        config_dysh.datasets[0].files[1].options.images[1].url = base_dir + slice + "/three_histo_area_" + timestamp + ".zarr?ts=" + Date.now();
                        config_lxh.datasets[0].files[1].options.images[1].url = base_dir + slice + "/three_histo_area_" + timestamp + ".zarr?ts=" + Date.now();
                        rerenderAllVitessce(config3, config4, config5, config_ch, config_dysh, config_lxh);

                        reloadLixueIframes();
                    }
                }
            }
            )
        } catch (e) {
            console.log("loadHistoBox error: loadHistoBox");
            console.log(e);
            finishProgressTo66();
            setTimeout(function () {
                $('#waitloading_container').hide();
            }, 1800); // 1.8
        }
    } else {
        alert("Please select the organization and threshold");
        finishProgressTo66();
        setTimeout(function () {
            $('#waitloading_container').hide();
        }, 1800); // 1.8
    }
}


// loading HE slices info
let TCGA_cancer;
d3.csv('data/filtered_data_cleaned.csv').then(function (data) {
    const firstColumnName = Object.keys(data[0])[0];

    const targetRow = data.filter(function (row) {
        return row[firstColumnName] === slice;
    });

    // console.log(targetRow[0]);
    // Local single-slide runs have no TCGA metadata row; fall back to the slice id.
    const metaRow = targetRow[0] || {};
    $('[id="sample_name"]').text(metaRow["sample_name"] || slice)
    $('[id="cases.primary_site"]').text(metaRow["cases.primary_site"] || "")
    $('[id="age_at_diagnosis"]').text(metaRow["age_at_diagnosis"] || "")
    $('[id="demographic.gender"]').text(metaRow["demographic.gender"] || "")
    $('[id="demographic.vital_status"]').text(metaRow["demographic.vital_status"] || "")
    $('[id="diagnoses.ajcc_clinical_stage"]').text(metaRow["diagnoses.ajcc_clinical_stage"] || "")
    $('[id="diagnoses.metastasis_at_diagnosis"]').text(metaRow["diagnoses.metastasis_at_diagnosis"] || "")
    $('[id="pathology_details.lymphatic_invasion_present"]').text(metaRow["pathology_details.lymphatic_invasion_present"] || "")
    $('[id="cases.disease_type"]').text(metaRow["cases.disease_type"] || "")
    TCGA_cancer = metaRow["survival"]
});

let pwy_descript = [];
d3.csv('data/unique_pathway_names.csv').then(data => {
    const rows = data.slice(1);
    pwy_descript = rows.map(item => ({
        name: item.pathway_name.trim(),
        description: item.Description.trim()
    }));
});
const Pwytext = setInterval(() => {
    if ($("#root1 .vit-xpdch8-selectableTable [aria-rowcount='84'] [role='rowgroup'] [role='row']").length > 0) {
        $(document).off('click', "#root1 .vit-xpdch8-selectableTable [aria-rowcount='84'] [role='rowgroup'] [role='row']").on('click', "#root1 .vit-xpdch8-selectableTable [aria-rowcount='84'] [role='rowgroup'] [role='row']", function () {

            const text = $(this)
                .find('.row-checked .vit-1e3foqv-tableCell')
                .text()
                .trim();
            renderPwyDescript(text);
        });

        clearInterval(Pwytext);
    }
}, 200)
let firstRenderPwy = false;
function renderPwyDescript(text) {
    firstRenderPwy = true;
    if (!$pwy_descripContainer.hasClass("active")) {
        $pwy_descripContainer.addClass("active");
    };
    $("#pwy_name").text(text);
    const descText = pwy_descript.find(item => item.name === text);
    $("#pwy_description").text(descText.description);
}

// loading top25 genes && proteins under Moran's I
d3.csv(top25_moran_genes).then(function (data) {
    const tableData = data.map(item => ({
        gene: item.Gene || '',
        moran: parseFloat(item["Moran's I"] || 0).toFixed(3)
    }));
    const gene25color = [
        '#81D4FA', '#78B4DF', '#79B8E3', '#7ABCE7', '#7BC1EB',
        '#7CC5EF', '#7DC9F3', '#7ECEF7', '#80D2FB', '#84D8FF',
        '#8ADEFF', '#90E5FF', '#96EBFF', '#9CF2FF', '#A2F8FF',
        '#A8F9FF', '#AEF4FF', '#B4ECFF', '#BAE3FF', '#C1DBFF',
        '#C7D2FF', '#CDCAFF', '#D3C1FF', '#DAB9FF', '#E0B0FF'
    ];
    renderMoranScatterChart(tableData, 't25g', gene25color, true);
    renderMorRankTable(tableData, 'morgenrank', 'Gene');
});
d3.csv(top25_moran_proteins).then(function (data) {
    const tableData = data.map(item => ({
        protein: item.Protein || '',
        moran: parseFloat(item["Moran's I"] || 0).toFixed(3)
    }));
    // 
    const pro25color = [
        '#2B1B54', '#302463', '#352E72', '#3A3981', '#3F4490',
        '#444F9F', '#495AAE', '#4E65BD', '#5370CC', '#587BDB',
        '#5D86EA', '#6291F9', '#689CFF', '#73A8FF', '#7FB4FF',
        '#8BC0FF', '#97CCFF', '#A3D8FF', '#AFE4F8', '#BBF0F0',
        '#C7F8E8', '#D3FFE0', '#DFFFDA', '#EFFFF0', '#7FFFD4'
    ];
    renderMoranScatterChart(tableData, 't25p', pro25color, false);
    renderMorRankTable(tableData, 'morprorank', 'Protein');
});

// limit input value of spot curve
function validateAndLimit(inputEl) {
    inputEl.value = inputEl.value.replace(/[^0-9]/g, '');
    let num = parseFloat(inputEl.value);
    if (isNaN(num)) {
        inputEl.value = '';
        return;
    }
    if (num < 1) num = 1;
    if (num > MAX_VAL) num = MAX_VAL;

    inputEl.value = num;
}
const startInput = document.getElementById('startInput');
const endInput = document.getElementById('endInput');
startInput.addEventListener('input', function () {
    validateAndLimit(this);
});
endInput.addEventListener('input', function () {
    validateAndLimit(this);
});
// enter 
$('#startInput, #endInput').on('keypress', function (e) {
    if (e.which === 13) {  
        e.preventDefault(); 
        loadCurrentSpotCurves();
    }
});
// submit curve request
let curveRequest = null;
$("#tra_SE_btn").click(loadCurrentSpotCurves);

const $dnaloading = $(".resultArea_mask");
let allData = {};
let chartMap = {};
let chartStates = {};
let chartInstances = {};
let chartEventsBound = false;
function loadCurrentSpotCurves() {
    const start = $("[name='spot_start_value']").val();
    const end = $("[name='spot_end_value']").val();
    if (start == end) {
        alert("The start point and the end point must not be the same");
        return;
    } else if (start == "" || start.length == 0 || end == "" || end.length == 0) {
        alert("Please enter both start and end spots");
        return;
    }
    $dnaloading.eq(2).show();
    if (curveRequest != null) {
        curveRequest.abort();
        curveRequest = null;
    }
    curveRequest = $.ajax({
        url: "FiveTypecurveAnalysis.action",
        type: "post",
        data: {
            slice: slice,
            start: start,
            end: end
        },
        success: function (data) {
            console.log("✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅", JSON.parse(data.data));
            allData = JSON.parse(data.data);

            chartMap = {
                gene: {
                    datasetKey: 'exp_array',
                    containerId: '#genecurve_container',
                    chartId: 'genecurve',
                    title: 'genecurve',
                    maxSelect: 5
                },
                protein: {
                    datasetKey: 'pro_array',
                    containerId: '#procurve_container',
                    chartId: 'procurve',
                    title: 'procurve',
                    maxSelect: 5
                },
                cell: {
                    datasetKey: 'spot_mean_mat',
                    containerId: '#cellcurve_container',
                    chartId: 'cellcurve',
                    title: 'cellcurve',
                    maxSelect: 5
                },
                metabolism: {
                    datasetKey: 'metabolism_array',
                    containerId: '#metabocurve_container',
                    chartId: 'metabocurve',
                    title: 'metabocurve',
                    maxSelect: 5
                },
                pressure: {
                    datasetKey: 'pressure_array',
                    containerId: '#presscurve_container',
                    chartId: 'presscurve',
                    title: 'presscurve',
                    maxSelect: allData.pressure_array.features.length
                }
            };

            chartStates = {};
            chartInstances = {};

            Object.keys(chartMap).forEach(function (panelName) {
                initOnePanel(panelName);
            });

            bindChartEvents();

            if (!$TrackArea.hasClass("flow")) {
                $TrackArea.addClass("flow");
            }
            $("#Analysis2shows").addClass("over");

            $dnaloading.eq(2).hide();
        }, complete: function () {
            if (curveRequest) {
                curveRequest = null;
            };
        }
    });
}

// loading mechanical_pressure_score
d3.csv(spots_pressure_score).then(function (data) {
    spots_prescore_Ave = data.map(item => ({
        spot_id: item.spot || '',
        score: item.Average_pressure || 0
    }));
    spots_prescore_Gus = data.map(item => ({
        spot_id: item.spot || '',
        score: item.Gauss_pressure || 0
    }));
    // console.log("spots_prescore_Ave: ", spots_prescore_Ave);
    // console.log("spots_prescore_Gus: ", spots_prescore_Gus);
});
function getTwoGroupScores(spotIds, spots_prescore) {
    let experiment = [];
    let control = [];

    spots_prescore.forEach(item => {
        let score = parseFloat(item.score);

        if (spotIds.includes(item.spot_id)) {
            experiment.push(score);
        } else {
            control.push(score);
        }
    });

    return { experiment, control };
}

// loading 50 protein images
const pro_arr = [
    "aSMA",
    "ATM",
    "BCL2",
    "CD11c",
    "CD14",
    "CD141",
    "CD163",
    "CD20",
    "CD21",
    "CD31",
    "CD34",
    "CD38",
    "CD39",
    "CD3e",
    "CD4",
    "CD40",
    "CD44",
    "CD45",
    "CD45RO",
    "CD66",
    "CD68",
    "CD79a",
    "CD8",
    "CollagenIV",
    "ECad",
    "EpCAM",
    "FoxP3",
    "Gal3",
    "GATA3",
    "GranzymeB",
    "HLA-A",
    "HLA-DR",
    "HLA-E",
    "ICOS",
    "IDO1",
    "IFNg",
    //   "Keratin8/18",
    "Keratin8_18",
    "Ki67",
    "LAG3",
    "MPO",
    "PanCK",
    "PCNA",
    "PD1",
    "PDL1",
    "Podoplanin",
    "TIGIT",
    "TP63",
    "Vimentin",
    "VISTA",
    "DAPI"
];
$("#proteinContainer .protein_img_container .protein_img").each(function (index) {
    const $img = $(this);
    const fullSrc = base_dir + slice + "/protein_png/" + pro_arr[index] + ".png";
    // Production protein_png files can be full-slide resolution (2-4 MB each).
    // The cards only need a small preview; ask the server for a cached
    // thumbnail and transparently fall back to the original file when the
    // frontend is hosted statically (no /api route).
    const thumbSrc = base_sourceport + "api/protein_thumbnail?slice=" +
        encodeURIComponent(slice) + "&name=" + encodeURIComponent(pro_arr[index]) + "&w=320";
    let retries = 0;
    const maxRetries = 3;
    let usedFallback = false;

    $img.on('error', function () {
        if (!usedFallback) {
            usedFallback = true;
            $img.attr('src', fullSrc);
            return;
        }
        if (++retries <= maxRetries) {
            $img.attr('src', fullSrc + '?_=' + Date.now());
        }
    });
    $img.attr('src', thumbSrc);
});

// 50 proimgs axis
const proimg = document.querySelectorAll('.protein_img');
const containers = document.querySelectorAll('.protein_img_container');
let pixels;

function waitImageLoaded(img) {
    return new Promise((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0) {
            resolve(img);
        } else {
            img.onload = () => resolve(img);
            img.onerror = reject;
        }
    });
}

const contourImg = new Image();
contourImg.src = base_dir + slice + '/cell/' + slice + '_contours.png';

Promise.all([
    waitImageLoaded(contourImg),
    waitImageLoaded(proimg[0])
]).then(([contour, firstImg]) => {
    const firstContainer = containers[0];

    const naturalWidth = contour.naturalWidth;
    const naturalHeight = contour.naturalHeight;
    pixels = naturalWidth * naturalHeight;
    $("#Pixel_counts").text(new Intl.NumberFormat('en-US').format(pixels));

    const imgRect = firstImg.getBoundingClientRect();
    const containerRect = firstContainer.getBoundingClientRect();

    const left = imgRect.left - containerRect.left;
    const top = imgRect.top - containerRect.top;
    const width = imgRect.width;
    const height = imgRect.height;

    const right = containerRect.width - left - width;
    const bottom = containerRect.height - top - height;

    const baseOption = {
        animation: false,
        grid: {
            left,
            right: right + 14,
            top: top + 5,
            bottom,
            containLabel: false
        },
        xAxis: {
            type: 'value',
            min: 0,
            max: naturalWidth, 
            splitNumber: 3,
            axisLine: {
                show: true,
                lineStyle: { color: '#7a7a7a', width: 1 }
            },
            axisTick: {
                show: true,
                lineStyle: { color: '#7a7a7a' }
            },
            axisLabel: {
                show: true,
                color: '#8a8a8a',
                fontSize: 11,
                margin: 6,
                showMaxLabel: true,
            },
            splitLine: { show: false }
        },
        yAxis: {
            type: 'value',
            min: 0,
            max: naturalHeight,  
            splitNumber: 6,
            axisLine: {
                show: true,
                lineStyle: { color: '#7a7a7a', width: 1 }
            },
            axisTick: {
                show: true,
                lineStyle: { color: '#7a7a7a' }
            },
            axisLabel: {
                show: true,
                color: '#8a8a8a',
                fontSize: 11,
                margin: 6,
                showMaxLabel: true,
            },
            splitLine: { show: false }
        },
        series: []
    };

    containers.forEach(container => {
        let axisDom = container.querySelector('.echart_axis');
        if (!axisDom) {
            axisDom = document.createElement('div');
            axisDom.className = 'echart_axis';
            container.appendChild(axisDom);
        }
        const chart = echarts.init(axisDom);
        axischarts.push(chart);
        chart.setOption(baseOption);
    });
}).catch(err => {
    console.warn('Image load error', err);
});



let selectedSpots;
let upGene;
const $boxloading = $("#spot_ReArea #Cellanalysis .celldiffer .mask");
$boxloading.hide();
// does boxplot has content. once
let boxplotNotEmpty = false;
let vol_3_Request = null;
let boxRequest = null;
let box2Request = null;

let survival_Request = null;
let Go_request = null;
let ProCellCorRequest = null;

const TaskManager = {
    tasks: {}, // {taskId: {xhr, type}}

    createTask(type) {
        const taskId = type + "_" + Date.now() + "_" + Math.random();
        this.tasks[taskId] = { xhr: null, type };
        return taskId;
    },

    setXHR(taskId, xhr) {
        if (this.tasks[taskId]) {
            this.tasks[taskId].xhr = xhr;
        }
    },

    cancelTask(taskId) {
        const task = this.tasks[taskId];
        if (!task) return;

        // 1️⃣ abort frontend
        if (task.xhr) {
            task.xhr.abort();
        }

        // 2️⃣ inform Backend
        navigator.sendBeacon("cancelTask.action", new URLSearchParams({
            taskId: taskId
        }));

        delete this.tasks[taskId];
    },

    cancelAll() {
        Object.keys(this.tasks).forEach(taskId => {
            this.cancelTask(taskId);
        });
    }
};
let taskId_vol;
let taskId_Go;
let taskId_survival;
let taskId_box;
let taskId_procell; // taskId
function SpotDistinctAnalysis(spotIds) {
    // typeof spotIds: object
    const pointtype = $("#elevator>div.active").attr("id");
    const excludeTypes = ["ncluster", "cellinfo"];
    const isGene = !excludeTypes.includes(pointtype)
        && spotIds !== null
        && spotIds !== ""
        && spotIds.length > 0;

    if (boxplotNotEmpty) { $boxloading.hide(); }

    if (isGene) {
        // TaskManager.cancelAll();
        TaskManager.cancelTask(taskId_vol);
        TaskManager.cancelTask(taskId_Go);
        TaskManager.cancelTask(taskId_survival);
        TaskManager.cancelTask(taskId_box);
        TaskManager.cancelTask(taskId_procell);

        spotRender = true;
        toggleActiveById("spot_ReArea");
        $("#resultArea_tab>div:nth-child(2)").css("display", "block");
        $tabs.eq(1).click();
        $dnaloading.eq(0).show();

        // loading2 begin
        const $survival_mask = $(".survival_mask");
        $survival_mask.show();
        const $Go_mask = $('#Go_analy ~ .mask');
        $Go_mask.show();
        const $Violin_mask = $('#Violin_ave_analy ~ .mask');
        $Violin_mask.show();
        const $ProCellCor_mask = $('#ProCellCor_analy ~ .mask');
        $ProCellCor_mask.show();


        $boxloading.show();

        let pressure_data_Ave = getTwoGroupScores(spotIds, spots_prescore_Ave);
        let pressureViolin_AveData = [
            { name: "target", data: pressure_data_Ave.experiment },
            { name: "others", data: pressure_data_Ave.control }
        ];
        renderViolinChart('Violin_analy', pressureViolin_AveData);
        let pressure_data_Gus = getTwoGroupScores(spotIds, spots_prescore_Gus);
        let pressureViolin_GusData = [
            { name: "target", data: pressure_data_Gus.experiment },
            { name: "others", data: pressure_data_Gus.control }
        ];
        renderViolinChart('Violin_analy_2', pressureViolin_GusData);
        $Violin_mask.hide();

        // vitessce special spot_0
        // spotIds[0], spotIds[1], spotIds[2]: spot_0, spot_1, spot_2
        spotIds = NumericSpotIds1(spotIds);  //spotIds[0], spotIds[1], spotIds[2]: 0, 1, 2

        taskId_vol = TaskManager.createTask("vol"); 
        try {
            vol_3_Request = $.ajax({
                url: "SpotDistinctAnalysis.action",
                type: "post",
                data: {
                    taskId: taskId_vol, // id
                    // p<0.05 abslogFC>0.25
                    sliceid: slice,
                    taridsjson: JSON.stringify(spotIds),
                },
                dataType: "json",
                success: function (result) {
                    let deprodata = JSON.parse(result.deprodata);
                    deProtrin(deprodata);
                    // return 0;
                    let sigData = JSON.parse(result.data).sigData;
                    let volcanoData = JSON.parse(result.data).volcanoData;
                    let compareScatterData = JSON.parse(result.data).compareScatterData;
                    const sigGene = volcanoData.filter(item => item.sig === 'Sig');
                    upGene = sigGene.filter(item => item.logFC > 0).map(item => item._row);
                    const downGene = sigGene.filter(item => item.logFC < 0).map(item => item._row);
                    // The compound library is several MB; load it only when
                    // an ROI analysis actually needs drug candidates.
                    ensureCompoundInfo().then(function () {
                        const upList = extractDrugsByUpGenes(compoundinfo, upGene);
                        renderUpGeneDrugs(upList);
                    }).catch(function (err) {
                        console.warn('compound library unavailable:', err);
                    });

                    try {
                        taskId_Go = TaskManager.createTask("Go");
                        Go_request = $.ajax({
                            url: "GoAnalysis.action",
                            type: "POST",
                            data: {
                                taskId: taskId_Go, 
                                geneJson: JSON.stringify(upGene)
                            },
                            success: function (result) {
                                let data = result.data;
                                if (data && data.length > 0) {
                                    data = JSON.parse(data);
                                    console.log("GoAnalysis data:", data);
                                }
                                renderGoEnrichment(data);
                            },
                            complete: function () {
                                $Go_mask.hide();
                                delete TaskManager.tasks[taskId_Go]; 
                            }
                        });

                        TaskManager.setXHR(taskId_Go, Go_request); 
                    } catch (e) {
                        prompt(e);
                    }

                    // Valcono  adj.P.Val < 0.05 & abs(logFC) > 0.25
                    // target <- green
                    if (volcanoChart) volcanoChart.clear();
                    volcanoChart = echarts.init(document.getElementById('volcano'));
                    const chartData = volcanoData.map(d => [
                        d.logFC,
                        d.p_val,
                        d.sig,
                        d._row
                    ]);
                    const option = {
                        backgroundColor: 'transparent',
                        grid: {
                            left: 30,
                            right: 30,
                            top: 20,
                            bottom: 20,
                            show: false,
                            containLabel: true
                        },
                        toolbox: {
                            show: true,
                            right: 5,
                            top: 0,
                            feature: {
                                myDownloadCSV: {
                                    show: true,
                                    title: 'csv',
                                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                                    onclick: () => downloadCSV(volcanoData, [1, 2, 4])
                                }
                            },
                            iconStyle: {
                                color: '#666',
                                borderColor: 'transparent',
                                borderWidth: 0,
                                opacity: 1
                            },
                            emphasis: {
                                iconStyle: {
                                    color: '#999',
                                    borderColor: 'transparent',
                                    borderWidth: 0,
                                    opacity: 1
                                }
                            }
                        },
                        tooltip: {
                            trigger: 'item',
                            backgroundColor: 'rgba(20,20,20,0.95)',
                            borderColor: '#666',
                            textStyle: {
                                color: '#fff',
                                fontSize: 12
                            },
                            formatter: function (params) {
                                return [
                                    `<b>gene：${params.data[3]}</b>`, 
                                    `logFC：${params.data[0]}`,
                                    `-lg(adj.P)：${params.data[1]}`,
                                ].join('<br/>');
                            }
                        },
                        xAxis: {
                            type: 'value',
                            axisTick: { show: true },
                            axisLabel: { show: true },
                            axisLine: { show: true },
                            splitLine: { show: false }
                        },
                        yAxis: {
                            type: 'value',
                            axisTick: { show: true },
                            axisLabel: { show: true },
                            axisLine: { show: true },
                            splitLine: { show: false }
                        },
                        series: [
                            {
                                type: 'scatter',
                                data: chartData, 
                                symbolSize: 6,
                                itemStyle: {
                                    opacity: 0.7,
                                    borderColor: 'rgba(255,255,255,0.7)', 
                                    borderWidth: 1,
                                    color: function (params) {
                                        const sig = params.data[2]; 
                                        const x = params.data[0];   
                                        if (sig === 'Sig') {
                                            return x > 0 ? '#00cc66' : '#2da7ff'; 
                                        }
                                        return '#cccccc'; 
                                    },
                                    borderColor: 'rgba(255,255,255,0.5)', 
                                    borderWidth: 1
                                },
                                emphasis: {
                                    focus: 'series',
                                    itemStyle: {
                                        opacity: 1,
                                        borderColor: '#fff',
                                        borderWidth: 2 
                                    }
                                },
                                blur: {
                                    itemStyle: {
                                        opacity: 0.1
                                    }
                                }
                            }
                        ]
                    };
                    volcanoChart.setOption(option);

                    if (MetabolicChart) MetabolicChart.clear();
                    MetabolicChart = echarts.init(document.getElementById('Metabolic'));
                    renderCompareScatter(compareScatterData);

                    // survival  
                    try {
                        taskId_survival = TaskManager.createTask("survival"); 

                        const $survival_mask = $(".survival_mask");
                        $survival_mask.show();

                        survival_Request = $.ajax({
                            url: "SurvivalAnalysis.action",
                            type: "post",
                            timeout: 10000, 
                            data: {
                                taskId: taskId_survival,
                                tcga_cancer: TCGA_cancer,
                                geneJson: JSON.stringify(upGene)
                            },
                            dataType: "json",
                            success: function (result) {
                                console.log("✅ [step3-A] succ return（normal，computing）:", result);
                            },
                            error: function (xhr, textStatus, errorThrown) {
                                console.log("⚠️ [step3-B] Disconnect/timeout（normal，computing）: status = " + textStatus + ", error = " + errorThrown);
                            }
                        });

                        TaskManager.setXHR(taskId_survival, survival_Request);

                        if (window.survivalPollTimer) {
                            console.log("🧹 clean old timer: window.survivalPollTimer = " + window.survivalPollTimer);
                            clearInterval(window.survivalPollTimer);
                        }

                        let pollCount = 0; 
                        window.survivalPollTimer = setInterval(function () {
                            pollCount++;
                            console.log("🔄  " + pollCount + " time]  CheckSurvivalStatus.action， taskId: " + taskId_survival);

                            $.ajax({
                                url: "CheckSurvivalStatus.action",
                                type: "post",
                                timeout: 5000,
                                data: { taskId: taskId_survival },
                                dataType: "json",
                                success: function (res) {
                                    if (!res) {
                                        console.warn("timer return res null！");
                                        return;
                                    }

                                    const currentStatus = res.status || res.Status || "running";
                                    console.log("📥  currentStatus = [" + currentStatus + "]", res);

                                    if (currentStatus === "running" || currentStatus === "PROCESSING") {
                                        console.log("⏳  (running/PROCESSING)，wait next timer...");
                                        return; 
                                    }

                                    if (currentStatus === "completed" || currentStatus === "SUCCESS") {
                                        console.log("🎉 completed/SUCCESS！");
                                        clearInterval(window.survivalPollTimer);
                                        window.survivalPollTimer = null;
                                        
                                        $survival_mask.hide(); 

                                        let rawData = res.data || res.Data;
                                        if (typeof rawData === 'string') {
                                            try {
                                                rawData = JSON.parse(rawData);
                                            } catch (e) {
                                                console.error("❌ JSON ：", e);
                                            }
                                        }
                                        
                                        renderKmChart(rawData); 
                                        delete TaskManager.tasks[taskId_survival];
                                        console.log("🧹clear TaskManager Cache.");
                                    } 
                                    else if (currentStatus === "failed" || currentStatus === "FAILED") {
                                        console.error("❌ return status failed / FAILED！");
                                        clearInterval(window.survivalPollTimer);
                                        window.survivalPollTimer = null;
                                        $survival_mask.hide();

                                        console.error("❌  (res):", res);
                                        console.log("❌ ：" + (res.message || res.Message || "未知错误（message为空，可能后台直接抛了异常但未写进message）"));
                                        
                                        delete TaskManager.tasks[taskId_survival];
                                    }
                                    else {
                                        console.warn("⚠️ unknown status: ", currentStatus);
                                    }
                                },
                                error: function (xhr, textStatus, errorThrown) {
                                    console.warn("⚠️ network fluctuation retrying status: " + textStatus);
                                }
                            });
                        }, 4000);

                    } catch (e) {
                        console.error("💥 [Front end capture exception] Code execution crashes：", e);
                    }
                    


                },
                complete: function () {
                    $dnaloading.eq(0).hide();
                    delete TaskManager.tasks[taskId_vol];  
                }
            });
            TaskManager.setXHR(taskId_vol, vol_3_Request);  
        } catch (e) {
            prompt(e);
        } finally {
            console.log("Spot: vol_3_Request finally");
        }

        // boxplot cell * 9       
        ensureSpotCache().then(() => {
            selectedSpots = spotIds.map(id => SPOT_CACHE[id]);
            const a = selectedSpots.map(spot => boundingBox(spot));
            const b = a.flat();
            const bUnique = Array.from(
                b.reduce((map, bCell) => {
                    const key = bCell?.columns?.[2];
                    if (key !== undefined && key !== null && !map.has(key)) {
                        map.set(key, bCell);
                    }
                    return map;
                }, new Map()).values()
            );
            const bCol2UniqueSet = new Set(
                Array.from(bUnique, cell => cell.columns[2])
            );
            const tarArray = [...bCol2UniqueSet];
            try {
                taskId_box = TaskManager.createTask("box");
                boxRequest = $.ajax({
                    url: "BoxplotAnalysis.action",
                    type: "post",
                    data: {
                        taskId: taskId_box, // taskId
                        sliceid: slice,
                        cellJson: JSON.stringify(tarArray)
                    },
                    dataType: "json",
                    success: function (data) {
                        data = JSON.parse(data.data);

                        if (data != null && data.length > 0) {
                            if (BoxChart1) BoxChart1.clear();
                            if (BoxChart2) BoxChart2.clear();
                            if (BoxChart3) BoxChart3.clear();
                            if (BoxChart4) BoxChart4.clear();
                            if (BoxChart5) BoxChart5.clear();
                            if (BoxChart6) BoxChart6.clear();
                            if (BoxChart7) BoxChart7.clear();
                            if (BoxChart8) BoxChart8.clear();
                            if (BoxChart9) BoxChart9.clear();

                            BoxChart1 = echarts.init(document.getElementById('cellresult1'));
                            BoxChart2 = echarts.init(document.getElementById('cellresult2'));
                            BoxChart3 = echarts.init(document.getElementById('cellresult3'));
                            BoxChart4 = echarts.init(document.getElementById('cellresult4'));
                            BoxChart5 = echarts.init(document.getElementById('cellresult5'));
                            BoxChart6 = echarts.init(document.getElementById('cellresult6'));
                            BoxChart7 = echarts.init(document.getElementById('cellresult7'));
                            BoxChart8 = echarts.init(document.getElementById('cellresult8'));
                            BoxChart9 = echarts.init(document.getElementById('cellresult9'));

                            const celldata1 = data[0];
                            const celldata2 = data[1];
                            const celldata3 = data[2];
                            const celldata4 = data[3];
                            const celldata5 = data[4];
                            const celldata6 = data[5];
                            const celldata7 = data[6];
                            const celldata8 = data[7];
                            const celldata9 = data[8];
                            BoxChart1.setOption(createBoxplotOption(celldata1));
                            BoxChart2.setOption(createBoxplotOption(celldata2));
                            BoxChart3.setOption(createBoxplotOption(celldata3));
                            BoxChart4.setOption(createBoxplotOption(celldata4));
                            BoxChart5.setOption(createBoxplotOption(celldata5));
                            BoxChart6.setOption(createBoxplotOption(celldata6, alldata = data));
                            BoxChart7.setOption(createBoxplotOption(celldata7));
                            BoxChart8.setOption(createBoxplotOption(celldata8));
                            BoxChart9.setOption(createBoxplotOption(celldata9, alldata = data));

                            const $BoxPmark = $("#Cellanalysis .celldiffer .notablePmark");
                            data.forEach((item, index) => {
                                const p = item.p_value;
                                let stars = '';
                                if (p < 0.001) stars = '***';
                                else if (p < 0.01) stars = '**';
                                else if (p < 0.05) stars = '*';

                                $BoxPmark.eq(index).text(stars).attr('title', `p:${p}`);
                            });


                            // loading2 end
                            boxplotNotEmpty = true;
                        }
                    },
                    complete: function () {
                        $boxloading.hide();
                        delete TaskManager.tasks[taskId_box]; 
                    }
                });

                TaskManager.setXHR(taskId_box, boxRequest);
            } catch (e) {
                prompt(e);
            }

            try {
                if (spotIds.length < 2) {
                    $("#ProCellCor_analy").empty();
                    $("#ProCellCor_analy").text("try more spots to analysis");
                    $ProCellCor_mask.hide();
                } else {
                    taskId_procell = TaskManager.createTask("procell");
                    ProCellCorRequest = $.ajax({
                        url: 'ProCellCorAnalysis.action',
                        type: 'POST',
                        data: {
                            taskId: taskId_procell, // id
                            slice: slice,   //name
                            spotRadius: spotRadius, 
                            spot: JSON.stringify(spotIds), 
                        },
                        dataType: 'json',
                        success: function (result) {
                            data = JSON.parse(result.data);
                            renderProCellCorChart(data);
                        },
                        complete: function () {
                            $ProCellCor_mask.hide();
                            delete TaskManager.tasks[taskId_procell]; 
                        }
                    });

                    TaskManager.setXHR(taskId_procell, ProCellCorRequest); 
                }

            } catch (e) {
                prompt(e);
            }


        });



    } else {
        onlycellRender = true;
        toggleActiveById("onlycell_ReArea");
        $("#resultArea_tab>div:nth-child(2)").css("display", "block");
        $tabs.eq(1).click();
        $dnaloading.eq(1).show();
        console.log("/spot_id_id/ type,only boxplot and pie")
        let tarArray;
        if (pointtype == excludeTypes[0]) {
            selectedSpots = TransSpotIdsToCellCoordinates(spotIds);
            spotRadius = 112;
            const a = selectedSpots.map(spot => boundingBox(spot));
            const b = a.flat();
            const bUnique = Array.from(
                b.reduce((map, bCell) => {
                    const key = bCell?.columns?.[2];
                    if (key !== undefined && key !== null && !map.has(key)) {
                        map.set(key, bCell);
                    }
                    return map;
                }, new Map()).values()
            );
            console.log(`${excludeTypes[0]} Number of selected cells：`, bUnique.length);
            const bCol2UniqueSet = new Set(
                Array.from(bUnique, cell => cell.columns[2])
            );
            tarArray = [...bCol2UniqueSet];
            console.log(`${excludeTypes[0]}✅✅✅✅✅✅✅✅tarArray: `, tarArray);
        } else {
            tarArray = spotIds;
            console.log(`${excludeTypes[1]}✅✅✅✅✅✅✅✅tarArray: `, tarArray);
        }
        try {
            const taskId_box2 = TaskManager.createTask("box2"); 
            box2Request = $.ajax({
                url: "BoxplotAnalysis.action",
                type: "post",
                data: {
                    taskId: taskId_box2, // id
                    sliceid: slice,
                    cellJson: JSON.stringify(tarArray)
                },
                dataType: "json",
                success: function (data) {
                    data = JSON.parse(data.data);

                    if (data != null && data.length > 0) {
                        if (BoxChart1_1) BoxChart1_1.clear();
                        if (BoxChart2_2) BoxChart2_2.clear();
                        if (BoxChart3_3) BoxChart3_3.clear();
                        if (BoxChart4_4) BoxChart4_4.clear();
                        if (BoxChart5_5) BoxChart5_5.clear();
                        if (BoxChart6_6) BoxChart6_6.clear();
                        if (BoxChart7_7) BoxChart7_7.clear();
                        if (BoxChart8_8) BoxChart8_8.clear();
                        if (BoxChart9_9) BoxChart9_9.clear();

                        BoxChart1_1 = echarts.init(document.getElementById('cellresult1_1'));
                        BoxChart2_2 = echarts.init(document.getElementById('cellresult2_2'));
                        BoxChart3_3 = echarts.init(document.getElementById('cellresult3_3'));
                        BoxChart4_4 = echarts.init(document.getElementById('cellresult4_4'));
                        BoxChart5_5 = echarts.init(document.getElementById('cellresult5_5'));
                        BoxChart6_6 = echarts.init(document.getElementById('cellresult6_6'));
                        BoxChart7_7 = echarts.init(document.getElementById('cellresult7_7'));
                        BoxChart8_8 = echarts.init(document.getElementById('cellresult8_8'));
                        BoxChart9_9 = echarts.init(document.getElementById('cellresult9_9'));

                        const celldata1 = data[0];
                        const celldata2 = data[1];
                        const celldata3 = data[2];
                        const celldata4 = data[3];
                        const celldata5 = data[4];
                        const celldata6 = data[5];
                        const celldata7 = data[6];
                        const celldata8 = data[7];
                        const celldata9 = data[8];
                        console.log(celldata1);
                        console.log(data);
                        BoxChart1_1.setOption(createBoxplotOption(celldata1));
                        BoxChart2_2.setOption(createBoxplotOption(celldata2));
                        BoxChart3_3.setOption(createBoxplotOption(celldata3));
                        BoxChart4_4.setOption(createBoxplotOption(celldata4));
                        BoxChart5_5.setOption(createBoxplotOption(celldata5));
                        BoxChart6_6.setOption(createBoxplotOption(celldata6, alldata = data));
                        BoxChart7_7.setOption(createBoxplotOption(celldata7));
                        BoxChart8_8.setOption(createBoxplotOption(celldata8));
                        BoxChart9_9.setOption(createBoxplotOption(celldata9, alldata = data));

                        const $BoxPmark = $("#onlycell_ReArea .celldiffer .notablePmark");
                        data.forEach((item, index) => {
                            const p = item.p_value;
                            let stars = '';
                            if (p < 0.001) stars = '***';
                            else if (p < 0.01) stars = '**';
                            else if (p < 0.05) stars = '*';

                            $BoxPmark.eq(index).text(stars).attr('title', `p:${p}`);
                        });

                    }

                    $dnaloading.eq(1).hide();
                },
                complete: function () {
                    delete TaskManager.tasks[taskId_box2]; 
                }
            });

            TaskManager.setXHR(taskId_box2, ProCellCorRequest);
        } catch (e) {
            prompt(e);
        }

        const TarArea = CELL_CACHE.reduce((sum, cell) => {
            return tarArray.includes(cell.columns[2]) ? sum + (Number(cell.columns[26]) || 0) : sum;
        }, 0);
        // TarArea
        const TarCount = tarArray.length;
        // TarCount

        const totalArea = CELL_CACHE.reduce((sum, cell) => sum + (Number(cell.columns[26]) || 0), 0).toFixed(2);
        //  totalArea
        const totalCount = CELL_CACHE.length;
        //  totalCount

        const otherArea = Number((totalArea - TarArea).toFixed(2));
        const otherCount = totalCount - TarCount;

        if (AreaChart1_1) {
            AreaChart1_1.dispose();
        }
        if (AreaChart2_2) {
            AreaChart2_2.dispose();
        }
        AreaChart1_1 = echarts.init(document.getElementById('cellresult10_10'));
        AreaChart2_2 = echarts.init(document.getElementById('cellresult11_11'));
        const AreaOption1 = {
            tooltip: {
                trigger: 'item',
                formatter: '{b}: {c} ({d}%)' 
            },
            title: {
                show: false,
            },
            legend: {
                show: false
            },
            series: [
                {
                    name: 'Area Distribution',
                    type: 'pie',
                    radius: ['0%', '90%'], 
                    color: ['#91CC75', '#5470C6'], 
                    avoidLabelOverlap: false,
                    itemStyle: {
                        borderRadius: 5,
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 0.5
                    },
                    label: {
                        show: false
                    },
                    emphasis: {
                        label: {
                            show: false
                        }
                    },
                    data: [
                        { value: TarArea, name: 'current area' },
                        { value: otherArea, name: 'rest area' }
                    ]
                }
            ]
        };
        const AreaOption2 = {
            tooltip: {
                trigger: 'item',
                formatter: '{b}: {c} ({d}%)' 
            },
            title: {
                show: false,
            },
            legend: {
                show: false
            },
            series: [
                {
                    name: 'Area Distribution',
                    type: 'pie',
                    radius: ['0%', '90%'],
                    color: ['#91CC75', '#5470C6'], 
                    avoidLabelOverlap: false,
                    itemStyle: {
                        borderRadius: 5,
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 0.5
                    },
                    label: {
                        show: false
                    },
                    emphasis: {
                        label: {
                            show: false
                        }
                    },
                    data: [
                        { value: TarCount, name: 'current count' },
                        { value: otherCount, name: 'rest count' }
                    ]
                }
            ]
        };
        AreaChart1_1.setOption(AreaOption1);
        AreaChart2_2.setOption(AreaOption2);
    }

}

function NumericSpotIds1(spotIds) {
    return spotIds.map(id => parseInt(id.split('_')[1], 10));
}
// TransSpotIdsToCellCoordinates: spotIds spot_x_y ，
function TransSpotIdsToCellCoordinates(spotIds) {
    return spotIds.map(id => {
        const parts = id.split('_');
        return { x: parseInt(parts[1], 10), y: parseInt(parts[2], 10) };
    });
}

function minAdjacentDifference(arr) {
    if (arr.length < 2) throw new Error(`The array length needs to be at least 2, and the current length is${arr.length}`);
    const uniqueSortedArr = [...new Set(arr)].sort((a, b) => a - b);
    if (uniqueSortedArr.length < 2) return 112;
    const diffs = uniqueSortedArr.slice(0, -1).map((val, i) => Math.abs(uniqueSortedArr[i + 1] - val));
    return Math.min(...diffs);
};
function boundingBox(spot) {
    if (!spot.x || !spot.y || !spotRadius) {
        console.log("spot.x or spot.y or spotRadius is null");
        return null
    };
    xMin = spot.x - spotRadius;
    xMax = spot.x + spotRadius;
    yMin = spot.y - spotRadius;
    yMax = spot.y + spotRadius;

    const result = [];
    for (let i = 0; i < CELL_CACHE.length; i++) {
        const cell = CELL_CACHE[i];
        const x = cell.columns[6];
        const y = cell.columns[7];
        if (x >= xMin && x <= xMax && y >= yMin && y <= yMax) {
            result.push(cell);
        }
    }
    return result;
}


function formatPValue(p) {
    const num = Number(p);
    if (num === 0 || num < 1e-300) {
        return '< 1e-300';
    }
    return num.toExponential(2);
}
// survival analysis related
function buildKmSeriesData(survival) {
    const grouped = {};

    if (!Array.isArray(survival)) return grouped;

    survival.forEach(item => {
        const group = item.strata || "Unknown";
        const time = Number(item.time);
        const survProb = Number(item.surv);

        if (!Number.isFinite(time) || !Number.isFinite(survProb)) return;

        if (!grouped[group]) grouped[group] = [];
        grouped[group].push([time, survProb]);
    });

    Object.keys(grouped).forEach(group => {
        grouped[group].sort((a, b) => a[0] - b[0]);

        if (grouped[group].length === 0 || grouped[group][0][0] > 0) {
            grouped[group].unshift([0, 1]);
        } else if (grouped[group][0][0] === 0 && grouped[group][0][1] !== 1) {
            grouped[group].unshift([0, 1]);
        }
    });

    return grouped;
}

function renderKmChart0(res) {

    if (kmChart) {
        kmChart.dispose();
    }

    kmChart = echarts.init(document.getElementById('survival'));

    if (!res || !res.success || !res.can_plot || !res.data || !Array.isArray(res.data.survival)) {
        kmChart.clear();
        kmChart.setOption({
            backgroundColor: 'transparent',
            title: {
                text: res?.message || 'Area has no SigupGene or No data available',
                left: 'center',
                top: 'middle',
                textStyle: {
                    color: '#fff',
                    fontSize: 16
                }
            }
        });
        return;
    }

    const survivaldata = res.data;
    const survival = res.data.survival;
    const grouped = buildKmSeriesData(survival);
    const groupNames = Object.keys(grouped);

    const pValue = Number(res.data.p_value);
    const cutMethod = res.data.cut_method || 'median';
    const cutValue = Number(res.data.cut_value);

    const groupCounts = res.data.group_counts || {};

    const series = groupNames.map(groupName => ({
        name: `${groupName}${groupCounts[groupName] ? ` (n=${groupCounts[groupName]})` : ''}`,
        type: 'line',
        step: 'end',
        symbol: 'none',
        showSymbol: false,
        smooth: false,
        connectNulls: false,
        data: grouped[groupName],
        lineStyle: {
            width: 2
        },
        emphasis: {
            focus: 'series'
        }
    }));

    const maxTime = Math.max(
        ...survival.map(d => Number(d.time)).filter(v => Number.isFinite(v)),
        0
    );

    const Title = [
        `p-value: ${Number.isFinite(pValue) ? pValue.toExponential(2) : 'NA'}`,
        `${cutMethod} AUC: ${Number.isFinite(cutValue) ? cutValue.toFixed(4) : 'NA'}`
    ];

    const option = {
        backgroundColor: 'transparent',
        animation: false,

        title: {
            text: Title.join('\t'),
            left: 'center',
            top: 5,
            textStyle: {
                color: '#ccc',
                fontSize: 12,
                lineHeight: 18
            }
        },

        legend: {
            top: 35,
            textStyle: {
                color: '#fff'
            }
        },

        grid: {
            left: 70,
            right: 30,
            top: 70,
            bottom: 35
        },

        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(survivaldata.survival)
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },

        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: {
                color: '#fff'
            },
            formatter: function (params) {
                if (!params || !params.length) return '';

                const x = params[0].value[0];
                let html = `Time: ${x}<br/>`;

                params.forEach(item => {
                    const surv = Number(item.value[1]);
                    html += `${item.marker}${item.seriesName}: ${Number.isFinite(surv) ? (surv * 100).toFixed(1) : 'NA'
                        }%<br/>`;
                });

                html += `<br/>p-value: ${Number.isFinite(pValue) ? pValue.toExponential(2) : 'NA'
                    }`;

                html += `<br/>${cutMethod} AUC: ${Number.isFinite(cutValue) ? cutValue.toFixed(4) : 'NA'
                    }`;

                return html;
            }
        },

        xAxis: {
            type: 'value',
            name: 'Time',
            nameLocation: 'middle',
            nameGap: 35,
            min: 0,
            max: maxTime,
            axisLine: {
                lineStyle: { color: '#aaa' }
            },
            axisLabel: {
                color: '#ddd'
            },
            splitLine: {
                show: false
            }
        },

        yAxis: {
            type: 'value',
            name: 'Survival probability',
            nameLocation: 'middle',
            nameGap: 50,
            min: 0,
            max: 1,
            axisLine: {
                lineStyle: { color: '#aaa' }
            },
            axisLabel: {
                color: '#ddd',
                formatter: function (value) {
                    return value.toFixed(1);
                }
            },
            splitLine: {
                lineStyle: {
                    color: 'rgba(255,255,255,0.08)'
                }
            }
        },

        series
    };

    kmChart.clear();
    kmChart.setOption(option);

}
function renderKmChart(res) {

    if (kmChart) {
        kmChart.dispose();
    }

    kmChart = echarts.init(document.getElementById('survival'));

    if (!res || !res.success || !res.can_plot || !res.data || !Array.isArray(res.data.survival)) {
        kmChart.clear();
        kmChart.setOption({
            backgroundColor: 'transparent',
            title: {
                text: res?.message || 'Area has no SigupGene or No data available',
                left: 'center',
                top: 'middle',
                textStyle: {
                    color: '#fff',
                    fontSize: 16
                }
            }
        });
        return;
    }

    const survivaldata = res.data;
    const survival = res.data.survival;
    const grouped = buildKmSeriesData(survival);
    const groupNames = Object.keys(grouped);

    const pValue = Number(res.data.p_value);
    const cutMethod = res.data.cut_method || 'median';
    const cutValue = Number(res.data.cut_value);

    const coxData = res.data.cox || {};
    const hrVal = Number(coxData.hr);
    const coxPVal = Number(coxData.p_value);

    const groupCounts = res.data.group_counts || {};

    const series = groupNames.map(groupName => ({
        name: `${groupName}${groupCounts[groupName] ? ` (n=${groupCounts[groupName]})` : ''}`,
        type: 'line',
        step: 'end',
        symbol: 'none',
        showSymbol: false,
        smooth: false,
        connectNulls: false,
        data: grouped[groupName],
        lineStyle: {
            width: 2
        },
        emphasis: {
            focus: 'series'
        }
    }));

    const maxTime = Math.max(
        ...survival.map(d => Number(d.time)).filter(v => Number.isFinite(v)),
        0
    );

    const Title = [
        `p-value: ${Number.isFinite(pValue) ? pValue.toExponential(2) : 'NA'}`,
        `HR: ${Number.isFinite(hrVal) ? hrVal.toFixed(3) : 'NA'}`,
        `${cutMethod} AUC: ${Number.isFinite(cutValue) ? cutValue.toFixed(4) : 'NA'}`
    ];

    const option = {
        backgroundColor: 'transparent',
        animation: false,

        title: {
            text: Title.join('\t'),
            left: 'center',
            top: 5,
            textStyle: {
                color: '#ccc',
                fontSize: 12,
                lineHeight: 18
            }
        },

        legend: {
            top: 35,
            textStyle: {
                color: '#fff'
            }
        },

        grid: {
            left: 70,
            right: 30,
            top: 70,
            bottom: 35
        },

        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(survivaldata.survival)
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },

        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: {
                color: '#fff'
            },
            formatter: function (params) {
                if (!params || !params.length) return '';

                const x = params[0].value[0];
                let html = `Time: ${x}<br/>`;

                params.forEach(item => {
                    const surv = Number(item.value[1]);
                    html += `${item.marker}${item.seriesName}: ${Number.isFinite(surv) ? (surv * 100).toFixed(1) : 'NA'}%<br/>`;
                });

                html += `<br/>p-value: ${Number.isFinite(pValue) ? pValue.toExponential(2) : 'NA'}`;
                html += `<br/>HR: ${Number.isFinite(hrVal) ? hrVal.toFixed(3) : 'NA'}`;
                html += `<br/>${cutMethod} AUC: ${Number.isFinite(cutValue) ? cutValue.toFixed(4) : 'NA'}`;

                return html;
            }
        },

        xAxis: {
            type: 'value',
            name: 'Time',
            nameLocation: 'middle',
            nameGap: 35,
            min: 0,
            max: maxTime,
            axisLine: {
                lineStyle: { color: '#aaa' }
            },
            axisLabel: {
                color: '#ddd'
            },
            splitLine: {
                show: false
            }
        },

        yAxis: {
            type: 'value',
            name: 'Survival probability',
            nameLocation: 'middle',
            nameGap: 50,
            min: 0,
            max: 1,
            axisLine: {
                lineStyle: { color: '#aaa' }
            },
            axisLabel: {
                color: '#ddd',
                formatter: function (value) {
                    return value.toFixed(1);
                }
            },
            splitLine: {
                lineStyle: {
                    color: 'rgba(255,255,255,0.08)'
                }
            }
        },

        series
    };

    kmChart.clear();
    kmChart.setOption(option);
}

function quantile(sortedArr, q) {
    const n = sortedArr.length;
    if (!n) return null;
    const pos = (n - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return sortedArr[base + 1] !== undefined
        ? sortedArr[base] + rest * (sortedArr[base + 1] - sortedArr[base])
        : sortedArr[base];
}

function computeBoxStats(dataObj) {
    const entries = Object.entries(dataObj || {})
        .map(([cellId, value]) => ({
            cellId,
            value: Number(value)
        }))
        .filter(d => !Number.isNaN(d.value));

    if (!entries.length) {
        return {
            boxData: [0, 0, 0, 0, 0],
            outliers: [],
            raw: []
        };
    }

    const sorted = entries.map(d => d.value).sort((a, b) => a - b);

    const q1 = quantile(sorted, 0.25);
    const median = quantile(sorted, 0.5);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;

    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;

    const normalPoints = entries.filter(d => d.value >= lowerFence && d.value <= upperFence);
    const outliers = entries.filter(d => d.value < lowerFence || d.value > upperFence);

    const normalSorted = normalPoints.map(d => d.value).sort((a, b) => a - b);

    const whiskerMin = normalSorted.length ? normalSorted[0] : sorted[0];
    const whiskerMax = normalSorted.length ? normalSorted[normalSorted.length - 1] : sorted[sorted.length - 1];

    return {
        // [low, q1, median, q3, high]
        boxData: [whiskerMin, q1, median, q3, whiskerMax],
        outliers,
        raw: entries
    };
}

function buildJitterScatterData(dataObj, categoryName, color, jitterPx = 14) {
    return Object.entries(dataObj || {})
        .map(([cellId, value]) => ({
            value: [categoryName, Number(value)],
            cellId,
            rawValue: Number(value),
            itemStyle: { color },
            symbolOffset: [(Math.random() - 0.5) * jitterPx, 0]
        }))
        .filter(d => !Number.isNaN(d.rawValue));
}

function buildOutlierScatterData(outliers, categoryName, color, jitterPx = 10) {
    return (outliers || []).map(d => ({
        value: [categoryName, d.value],
        cellId: d.cellId,
        rawValue: d.value,
        itemStyle: { color },
        symbolOffset: [(Math.random() - 0.5) * jitterPx, 0]
    }));
}

function prepareBoxplotData(cellData) {
    const otherStats = computeBoxStats(cellData.otherValues);
    const cellStats = computeBoxStats(cellData.cellValues);

    return {
        title: cellData.colName || "",
        categories: ["otherValues", "cellValues"],

        boxplotData: [
            {
                name: "otherValues",
                value: otherStats.boxData,
                itemStyle: {
                    color: "transparent",
                    borderColor: "#4C78A8",
                    borderWidth: 1.5
                }
            },
            {
                name: "cellValues",
                value: cellStats.boxData,
                itemStyle: {
                    color: "transparent",
                    borderColor: "#54C571",
                    borderWidth: 1.5
                }
            }
        ],

        otherRawScatter: buildJitterScatterData(cellData.otherValues, "otherValues", "#4C78A8"),
        cellRawScatter: buildJitterScatterData(cellData.cellValues, "cellValues", "#54C571"),

        otherOutlierScatter: buildOutlierScatterData(otherStats.outliers, "otherValues", "#4C78A8"),
        cellOutlierScatter: buildOutlierScatterData(cellStats.outliers, "cellValues", "#54C571")
    };
}

function createBoxplotOption(cellData, allData = null) {
    const p = prepareBoxplotData(cellData);

    const customBoxData = p.boxplotData.map((item, idx) => {
        const color =
            item.name === "otherValues" ? "#4C78A8" : "#54C571";

        return [
            idx,                 // x category index
            item.value[0],       // low
            item.value[1],       // q1
            item.value[2],       // median
            item.value[3],       // q3
            item.value[4],       // high
            color
        ];
    });

    return {
        // backgroundColor: "transparent",
        backgroundColor: "#24242496",
        animation: false,

        grid: {
            left: "8%",
            right: "8%",
            top: "4%",
            bottom: "4%",
            containLabel: false
        },

        toolbox: {
            // show:true,
            show: cellData.colIndex == '29' || cellData.colIndex == '17',
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(allData, [2, 5, 6])
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },

        tooltip: {
            trigger: "item",
            backgroundColor: "rgba(20,20,20,0.92)",
            borderWidth: 0,
            textStyle: {
                color: "#fff",
                fontSize: 12
            },
            formatter(params) {
                if (params.seriesType === "scatter") {
                    return `cellId: ${params.data.cellId}<br/>value: ${params.data.rawValue}`;
                }
                if (params.seriesName === "custom box") {
                    // const pVal = cellData.p_value?.toFixed(4) || "0.00";
                    // const fcVal = cellData.log2FC?.toFixed(4) || "0.00";
                    const pVal = cellData.p_value || "0.00";
                    const fcVal = cellData.log2FC || "0.00";
                    return `p: ${pVal}<br/>log2FC: ${fcVal}`;
                }
                return "";
            }
        },

        xAxis: {
            type: "category",
            data: p.categories,
            boundaryGap: true,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { show: false },
            splitLine: { show: false }
        },

        yAxis: {
            type: "value",
            scale: true,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { show: false },
            splitLine: { show: false }
        },

        series: [
            {
                name: "other points",
                type: "scatter",
                data: p.otherRawScatter.slice(0, 20),
                symbolSize: 3,
                z: 1,
                emphasis: {
                    scale: 1.2
                }
            },

            {
                name: "cell points",
                type: "scatter",
                data: p.cellRawScatter.slice(0, 20),
                symbolSize: 3,
                z: 1,
                emphasis: {
                    scale: 1.2
                }
            },

            {
                name: "custom box",
                type: "custom",
                z: 3,
                silent: false,
                tooltip: {
                    // show: false
                    show: true
                },
                renderItem(params, api) {
                    const xIndex = api.value(0);
                    const low = api.value(1);
                    const q1 = api.value(2);
                    const median = api.value(3);
                    const q3 = api.value(4);
                    const high = api.value(5);
                    const color = api.value(6);

                    const xCenter = api.coord([xIndex, median])[0];
                    const q1Point = api.coord([xIndex, q1]);
                    const q3Point = api.coord([xIndex, q3]);
                    const medianPoint = api.coord([xIndex, median]);

                    const lowPoint = api.coord([xIndex, low]);
                    const highPoint = api.coord([xIndex, high]);

                    const bandWidth = api.size([1, 0])[0];
                    const boxWidth = bandWidth * 0.32;

                    const left = xCenter - boxWidth / 2;
                    const right = xCenter + boxWidth / 2;
                    const top = q3Point[1];
                    const bottom = q1Point[1];
                    const medianY = medianPoint[1];

                    return {
                        type: "group",
                        children: [
                            {
                                type: "rect",
                                shape: {
                                    x: left,
                                    y: top,
                                    width: boxWidth,
                                    height: bottom - top
                                },
                                style: {
                                    fill: "transparent",
                                    stroke: color,
                                    lineWidth: 1.5
                                }
                            },
                            {
                                type: "line",
                                shape: {
                                    x1: left,
                                    y1: medianY,
                                    x2: right,
                                    y2: medianY
                                },
                                style: {
                                    stroke: color,
                                    lineWidth: 1.5
                                }
                            },
                            {
                                type: "line",
                                shape: {
                                    x1: xCenter,
                                    y1: q1Point[1],
                                    x2: xCenter,
                                    y2: lowPoint[1]
                                },
                                style: {
                                    stroke: color,
                                    lineWidth: 1.5
                                }
                            },
                            {
                                type: "line",
                                shape: {
                                    x1: xCenter,
                                    y1: q3Point[1],
                                    x2: xCenter,
                                    y2: highPoint[1]
                                },
                                style: {
                                    stroke: color,
                                    lineWidth: 1.5
                                }
                            },
                        ]
                    };
                },
                data: customBoxData
            },

            {
                name: "other outliers",
                type: "scatter",
                data: p.otherOutlierScatter.slice(0, 20),
                symbolSize: 5,
                z: 4,
                emphasis: {
                    scale: 1.25
                }
            },

            {
                name: "cell outliers",
                type: "scatter",
                data: p.cellOutlierScatter.slice(0, 20),
                symbolSize: 5,
                z: 4,
                emphasis: {
                    scale: 1.25
                }
            }
        ]
    };
}
function extractDrugsByUpGenes(compoundinfo, upGene) {
    const upGeneSet = new Set(upGene);

    return compoundinfo
        .filter(item => upGeneSet.has(item.gene))
        .map(item => ({
            gene: item.gene,
            drug: item.cmap_name,
            smiles: item.smiles
        }));
}
function deduplicateGeneDrug(list) {
    const seen = new Set();

    return list.filter(item => {
        const key = `${item.gene}||${item.drug}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}
function renderUpGeneDrugs(upList) {
    const container = document.getElementById('Medicationinfo');
    if (!container) return;

    const uniqueList = deduplicateGeneDrug(upList);
    let currentList = [...uniqueList];

    container.innerHTML = '';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '8px';
    container.style.height = '64.7%';
    container.style.maxHeight = '64.7%';
    container.style.margin = '0px 1%';
    container.style.padding = '0px 10px';
    container.style.paddingTop = '60px';
    container.style.marginTop = '1%';
    container.style.background = '#242424';
    container.style.borderRadius = '5px';

    const searchWrapper = document.createElement('div');
    searchWrapper.style.position = 'relative';
    searchWrapper.style.width = '100%';

    const iconHtml = `
    <svg class="icon" style="width:16px;height:16px;position:absolute;left:10px;top:50%;transform:translateY(-50%);fill:#999;pointer-events:none;">
        <use xlink:href="#icon-fangdajing"></use>
    </svg>`;
    searchWrapper.innerHTML = iconHtml;

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Input interested gene';
    searchInput.style.width = '100%';
    searchInput.style.padding = '8px 12px 8px 36px';
    searchInput.style.borderRadius = '4px';
    searchInput.style.border = '1px solid #444';
    searchInput.style.background = '#2a2a2a';
    searchInput.style.color = '#fff';
    searchInput.style.outline = 'none';
    searchInput.style.fontSize = '15px';
    searchInput.style.flexShrink = '0';
    searchInput.style.boxSizing = 'border-box';
    searchWrapper.appendChild(searchInput);
    container.appendChild(searchWrapper);

    const domitem = document.createElement('div');
    domitem.textContent = 'Recommended targeted drugs for selected ROI';
    domitem.style.position = 'absolute';
    domitem.style.top = '0';
    domitem.style.left = '0';
    domitem.style.color = '#fff';
    domitem.style.fontSize = '20px';
    domitem.style.textAlign = 'center';
    domitem.style.lineHeight = '25px';
    domitem.style.padding = '0px 30px';
    domitem.style.paddingTop = '2px';
    container.appendChild(domitem);

    const tableWrapper = document.createElement('div');
    tableWrapper.style.overflowX = 'auto';
    tableWrapper.style.overflowY = 'auto';
    tableWrapper.style.width = '100%';
    tableWrapper.style.background = '#242424'; 
    tableWrapper.style.flexGrow = '1';
    tableWrapper.style.minHeight = '0';
    tableWrapper.style.maxHeight = '470px'; //  470px
    tableWrapper.style.border = '1px solid #666666';
    tableWrapper.style.borderRadius = '6px';
    tableWrapper.className = 'scroll-wrapper';
    container.appendChild(tableWrapper);

    const style = document.createElement('style');
    style.textContent = `
        #Medicationinfo .scroll-wrapper::-webkit-scrollbar-track { background: transparent !important; }
        #Medicationinfo .scroll-wrapper::-webkit-scrollbar { width: 8px; height: 8px; }
        #Medicationinfo .scroll-wrapper::-webkit-scrollbar-thumb { background: #666; border-radius: 4px; }
        #Medicationinfo .scroll-wrapper::-webkit-scrollbar-corner { background: transparent; }
    `;
    container.appendChild(style);

    const table = document.createElement('table');
    table.style.borderCollapse = 'collapse';
    table.style.border = 'none';
    table.style.background = 'transparent';
    table.style.width = '100%';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    const headers = ['Gene', 'Drug', 'Smiles'];
    headers.forEach((text, index) => {
        const th = document.createElement('th');
        th.textContent = text;
        th.style.border = '1px solid rgba(255,255,255,0.1)';
        th.style.background = '#404040'; // th 
        th.style.color = '#f0e8eb';
        th.style.fontSize = '16px';
        th.style.fontWeight = 'bold';
        th.style.padding = '8px 12px';
        th.style.textAlign = index < 2 ? 'center' : 'left'; 
        th.style.paddingLeft = index === 2 ? '50px' : '12px'; 
        headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    table.appendChild(tbody);
    tableWrapper.appendChild(table);

    function renderTableRows(data) {
        tbody.innerHTML = '';
        data.forEach(item => {
            const tr = document.createElement('tr');
            tr.style.background = 'transparent';

            const tds = [];
            const geneTd = document.createElement('td');
            geneTd.textContent = item.gene || '';
            geneTd.style.textAlign = 'center';

            const drugTd = document.createElement('td');
            drugTd.textContent = item.drug || '';
            drugTd.style.textAlign = 'center';

            const smilesTd = document.createElement('td');
            smilesTd.textContent = item.smiles || '';
            smilesTd.style.paddingLeft = '50px'; 

            [geneTd, drugTd, smilesTd].forEach(td => {
                td.style.border = '1px solid rgba(255,255,255,0.1)';
                td.style.color = '#B9B9B9';
                td.style.fontSize = '15px';
                td.style.padding = '8px 12px';
                td.style.whiteSpace = 'nowrap';
                td.style.background = 'transparent';
                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });
    }

    renderTableRows(currentList);

    searchInput.addEventListener('input', function () {
        const keyword = this.value.trim().toLowerCase();
        if (!keyword) {
            renderTableRows(uniqueList);
            return;
        }
        const filtered = uniqueList.filter(item =>
            item.gene && item.gene.toLowerCase().includes(keyword) || item.drug && item.drug.toLowerCase().includes(keyword)
        );
        renderTableRows(filtered);

        const rows = tbody.querySelectorAll('tr');
        rows.forEach(row => {
            const geneText = row.children[0].textContent.toLowerCase();
            const drugText = row.children[1].textContent.toLowerCase();
            if (geneText.includes(keyword) || drugText.includes(keyword)) {
                row.style.backgroundColor = 'rgb(85,75,161)';
            } else {
                row.style.backgroundColor = 'transparent';
            }
        });
    });
}

function renderDensityChart(domId, data) {
    const dom = document.getElementById(domId);
    if (!dom || !data || data.length === 0) return;

    const myChart = echarts.init(dom, null, { backgroundColor: 'transparent' });
    myChart.clear();
    barcharts.push(myChart);
    const cleanData = data
        .map(v => Number(v))
        .filter(v => Number.isFinite(v));

    if (cleanData.length === 0) return;

    function computeData(data) {
        const arr = [...data].sort((a, b) => a - b);
        const min = arr[0];
        const max = arr[arr.length - 1];
        const step = max === min ? 1 : (max - min) / 40;
        const bins = new Array(40).fill(0);

        arr.forEach(v => {
            let i = Math.floor((v - min) / step);
            if (i >= 40) i = 39;
            if (i < 0) i = 0;
            bins[i]++;
        });

        const total = arr.length;
        const density = bins.map(c => c / total);
        const xData = [];
        for (let i = 0; i < 40; i++) {
            xData.push(min + step * i + step / 2);
        }

        return { xData, density, arr, min, max, step };
    }

    const { xData, density, arr, min, max, step } = computeData(cleanData);

    // mean
    const mean = arr.reduce((sum, v) => sum + v, 0) / arr.length;

    // median
    const median = arr.length % 2 === 0
        ? (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2
        : arr[Math.floor(arr.length / 2)];

    // mean  median 
    const meanColor = 'rgba(150, 220, 255, 0.95)';
    const medianColor = 'rgba(255, 200, 130, 0.95)';

    const barData = xData.map((x, i) => [x, density[i]]);

    const option = {
        legend: {
            top: 0,
            right: 10,
            itemWidth: 18,
            itemHeight: 2,
            selectedMode: false,
            textStyle: {
                color: 'rgba(255,255,255,0.78)',
                fontSize: 12
            },
            inactiveColor: 'rgba(255,255,255,0.78)',
            data: ['mean', 'median']
        },

        grid: { left: 20, right: 15, top: 28, bottom: 5, containLabel: true },

        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(15,15,15,0.92)',
            borderColor: 'rgba(255,255,255,0.12)',
            borderWidth: 1,
            textStyle: {
                color: '#EAEAEA',
                fontSize: 12
            },
            formatter: function (params) {
                if (params.componentType === 'series' && params.seriesName === 'density-bar') {
                    return `value: ${Number(params.value[0]).toFixed(4)}`;
                }
                if (params.componentType === 'markLine') {
                    if (params.name === 'mean') {
                        return `mean: ${Number(mean).toFixed(4)}`;
                    }
                    if (params.name === 'median') {
                        return `median: ${Number(median).toFixed(4)}`;
                    }
                }
                return '';
            }
        },

        xAxis: {
            type: 'value',
            min: min - step / 2,
            max: max + step / 2,
            axisLine: { lineStyle: { color: 'rgba(255,255,255,0.25)' } },
            axisLabel: { show: false },
            axisTick: { show: false },
            splitLine: { show: false }
        },

        yAxis: {
            type: 'value',
            axisLine: {
                show: true,
                lineStyle: {
                    color: 'rgba(255,255,255,0.35)'
                },
                width: 2
            },
            axisLabel: { show: true, color: 'rgba(255,255,255,0.7)' },
            axisTick: { show: false },
            splitLine: { show: false }
        },

        series: [
            {
                name: 'density-bar',
                type: 'bar',
                data: barData,
                barWidth: '100%',
                barGap: 0,
                itemStyle: {
                    color: 'rgba(0,0,0,0)',
                    borderColor: 'rgba(0,0,0,0)',
                    borderWidth: 0
                },
                emphasis: { itemStyle: { color: 'rgba(0,0,0,0)' } },
                markLine: {
                    symbol: ['none', 'none'],
                    silent: false,
                    label: { show: false },
                    data: [
                        {
                            name: 'mean',
                            xAxis: mean,
                            lineStyle: { color: meanColor, width: 1.5, type: 'dashed' }
                        },
                        {
                            name: 'median',
                            xAxis: median,
                            lineStyle: { color: medianColor, width: 1.5, type: 'dashed' }
                        }
                    ]
                },
                z: 2
            },
            {
                name: 'mean',
                type: 'line',
                data: [[null, null]],
                symbol: 'none',
                lineStyle: { color: meanColor, width: 1.5, type: 'dashed' },
                tooltip: { show: false }
            },
            {
                name: 'median',
                type: 'line',
                data: [[null, null]],
                symbol: 'none',
                lineStyle: { color: medianColor, width: 1.5, type: 'dashed' },
                tooltip: { show: false }
            },
            {
                name: 'density-outline',
                type: 'custom',
                silent: true,
                tooltip: { show: false },
                renderItem: function (params, api) {
                    const x = api.value(0);
                    const y = api.value(1);
                    const dataIndex = params.dataIndex;
                    const isLast = dataIndex === barData.length - 1;

                    const center = api.coord([x, y]);
                    const bottom = api.coord([x, 0]);
                    const halfW = (api.coord([x + step / 2, 0])[0] - api.coord([x - step / 2, 0])[0]) / 2;

                    const leftX = center[0] - halfW;
                    const rightX = center[0] + halfW;
                    const topY = center[1];
                    const bottomY = bottom[1];

                    const gradient = new echarts.graphic.LinearGradient(0, topY, 0, bottomY, [
                        { offset: 0, color: 'rgba(135, 205, 255, 0.95)' },
                        { offset: 0.45, color: 'rgba(70, 150, 255, 0.90)' },
                        { offset: 1, color: 'rgba(15, 85, 235, 0.88)' }
                    ]);

                    const children = [
                        {
                            type: 'line', shape: { x1: leftX, y1: bottomY, x2: leftX, y2: topY },
                            style: { stroke: gradient, lineWidth: 1.5, opacity: 1 }
                        }
                    ];

                    if (isLast) {
                        children.push({
                            type: 'line',
                            shape: { x1: rightX, y1: bottomY, x2: rightX, y2: topY },
                            style: { stroke: gradient, lineWidth: 1.5, opacity: 1 }
                        });
                    }

                    return { type: 'group', children };
                },
                data: barData,
                z: 3
            },
            {
                name: 'density-curve',
                type: 'custom',
                silent: true,
                tooltip: { show: false },
                renderItem: function () {
                    const children = [];
                    for (let i = 0; i < barData.length; i++) {
                        const x = barData[i][0];
                        const y = barData[i][1];
                        const pt = myChart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [x, y]);
                        if (!pt) continue;

                        const halfW = (myChart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [x + step / 2, 0])[0] -
                            myChart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [x - step / 2, 0])[0]) / 2;
                        const leftX = pt[0] - halfW;
                        const topY = pt[1];

                        if (i < barData.length - 1) {
                            const nextX = barData[i + 1][0];
                            const nextY = barData[i + 1][1];
                            const nextPt = myChart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [nextX, nextY]);
                            if (!nextPt) continue;
                            const nextHalfW = (myChart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [nextX + step / 2, 0])[0] -
                                myChart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [nextX - step / 2, 0])[0]) / 2;
                            const nextLeftX = nextPt[0] - nextHalfW;
                            const nextTopY = nextPt[1];
                            children.push({
                                type: 'line',
                                shape: { x1: leftX, y1: topY, x2: nextLeftX, y2: nextTopY },
                                style: { stroke: '#ffffff', lineWidth: 1.5, opacity: 1 }
                            });
                        } else {
                            const rightX = pt[0] + halfW;
                            children.push({
                                type: 'line',
                                shape: { x1: leftX, y1: topY, x2: rightX, y2: topY },
                                style: { stroke: '#ffffff', lineWidth: 1.5, opacity: 1 }
                            });
                        }
                    }
                    return { type: 'group', children };
                },
                data: [0],
                z: 10
            }
        ]
    };

    myChart.setOption(option);
}

// =====================G/P Morgen Rank  =====================
function renderMorRankTable(dataList, containerId, firstColumnName = 'Gene') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const dataWithOriginalRowNum = dataList.map((item, idx) => ({
        ...item,
        originalRow: idx + 1
    }));

    let currentList = [...dataWithOriginalRowNum];

    container.innerHTML = '';
    container.style.background = 'transparent';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '8px';
    container.style.height = '100%';
    container.style.maxHeight = '100%';

    const searchWrapper = document.createElement('div');
    searchWrapper.style.position = 'relative';
    searchWrapper.style.width = '100%';

    const iconHtml = `
    <svg class="icon" style="width:16px;height:16px;position:absolute;left:10px;top:50%;transform:translateY(-50%);fill:#999;pointer-events:none;">
        <use xlink:href="#icon-fangdajing"></use>
    </svg>`;
    searchWrapper.innerHTML = iconHtml;

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = `Input ${firstColumnName}`; 
    searchInput.style.width = '100%';
    searchInput.style.padding = '8px 12px 8px 36px';
    searchInput.style.borderRadius = '4px';
    searchInput.style.border = '1px solid #444';
    searchInput.style.background = '#2a2a2a';
    searchInput.style.color = '#fff';
    searchInput.style.outline = 'none';
    searchInput.style.fontSize = '15px';
    searchInput.style.flexShrink = '0';
    searchInput.style.boxSizing = 'box-sizing';
    searchWrapper.appendChild(searchInput);
    container.appendChild(searchWrapper);

    const tableWrapper = document.createElement('div');
    tableWrapper.style.overflowX = 'auto';
    tableWrapper.style.overflowY = 'auto';
    tableWrapper.style.width = '100%';
    tableWrapper.style.background = '#242424';
    tableWrapper.style.flexGrow = '1';
    tableWrapper.style.minHeight = '0';
    tableWrapper.style.maxHeight = '500px';
    tableWrapper.style.border = '1px solid #666666';
    tableWrapper.style.borderRadius = '6px';
    tableWrapper.className = 'scroll-wrapper';
    container.appendChild(tableWrapper);

    const style = document.createElement('style');
    style.textContent = `
        #${containerId} .scroll-wrapper::-webkit-scrollbar-track { background: transparent !important; }
        #${containerId} .scroll-wrapper::-webkit-scrollbar { width: 8px; height: 8px; }
        #${containerId} .scroll-wrapper::-webkit-scrollbar-thumb { background: #666; border-radius: 4px; }
        #${containerId} .scroll-wrapper::-webkit-scrollbar-corner { background: transparent; }
    `;
    container.appendChild(style);

    const table = document.createElement('table');
    table.style.borderCollapse = 'collapse';
    table.style.border = 'none';
    table.style.background = 'transparent';
    table.style.width = '100%';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    const headers = ['R', firstColumnName, "Moran"];
    headers.forEach((text) => {
        const th = document.createElement('th');
        th.textContent = text;
        th.style.border = '1px solid rgba(255,255,255,0.1)';
        th.style.background = '#404040';
        th.style.color = '#f0e8eb';
        th.style.fontSize = '16px';
        th.style.fontWeight = 'bold';
        th.style.padding = '8px 12px';
        th.style.textAlign = 'center';
        headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    table.appendChild(tbody);
    tableWrapper.appendChild(table);

    function renderTableRows(data) {
        tbody.innerHTML = '';
        data.forEach(item => {
            const tr = document.createElement('tr');
            tr.style.background = 'transparent';

            const rTd = document.createElement('td');
            rTd.textContent = item.originalRow;
            rTd.style.textAlign = 'center';
            rTd.style.width = '40px';
            rTd.style.padding = '8px 4px';

            const firstColTd = document.createElement('td');
            firstColTd.textContent = item[firstColumnName.toLowerCase()] || '';
            firstColTd.style.textAlign = 'center';

            // Moran's I
            const moranTd = document.createElement('td');
            moranTd.textContent = item.moran || '';
            moranTd.style.textAlign = 'center';

            [rTd, firstColTd, moranTd].forEach(td => {
                td.style.border = '1px solid rgba(255,255,255,0.1)';
                td.style.color = '#B9B9B9';
                td.style.fontSize = '15px';
                td.style.whiteSpace = 'nowrap';
                td.style.background = 'transparent';
                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });
    }

    renderTableRows(currentList);

    searchInput.addEventListener('input', function () {
        const keyword = this.value.trim().toLowerCase();
        if (!keyword) {
            renderTableRows(dataWithOriginalRowNum);
            return;
        }

        const key = firstColumnName.toLowerCase();
        const filtered = dataWithOriginalRowNum.filter(item =>
            item[key] && item[key].toLowerCase().includes(keyword)
        );
        renderTableRows(filtered);

        const rows = tbody.querySelectorAll('tr');
        rows.forEach(row => {
            const text = row.children[1].textContent.toLowerCase();
            if (text.includes(keyword)) {
                row.style.backgroundColor = 'rgb(85,75,161)';
            } else {
                row.style.backgroundColor = 'transparent';
            }
        });
    });
}
function renderMoranScatterChart0(tableData, domId, color, isGene) {
    const dom = document.getElementById(domId);
    if (!dom || !tableData || tableData.length === 0) return;

    const top25 = tableData.slice(0, 25);
    const sorted = [...top25].sort((a, b) => Number(a.moran) - Number(b.moran));

    const xData = sorted.map(item => Number(item.moran));
    const yData = sorted.map(item => item.gene || item.protein);

    const minX = Math.min(...xData);
    const maxX = Math.max(...xData);
    const padding = (maxX - minX) * 0.1;

    const option = {
        backgroundColor: 'transparent',
        grid: {
            left: isGene ? 20 : 0,
            right: 10,
            top: 10,
            bottom: 5,
            containLabel: true
        },
        xAxis: {
            type: 'value',
            min: minX - padding,
            max: maxX + padding,
            axisLine: { lineStyle: { color: 'rgba(255,255,255,0.4)' } },
            axisLabel: { show: false }, 
            splitLine: { show: false }
        },
        yAxis: {
            type: 'category',
            data: yData,
            axisLine: { lineStyle: { color: 'rgba(255,255,255,0.4)' } },
            axisLabel: { color: '#fff', fontSize: 13 },
            splitLine: { show: false }
        },
        series: [{
            type: 'scatter',
            symbolSize: 14,
            data: xData.map((x, i) => ({
                value: [x, yData[i]],
                itemStyle: {
                    color: color[i]
                }
            })),
        }],
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(15,15,15,0.9)',
            textStyle: { color: '#fff' },
            formatter: p => `${p.value[1]}<br/>Moran's I: ${Number(p.value[0]).toFixed(3)}`
        },
        legend: { show: false }
    };

    if (isGene) {
        if (topg25Chart) {
            topg25Chart.dispose();
        }
        topg25Chart = echarts.init(dom, null, { backgroundColor: 'transparent' });
        topg25Chart.setOption(option);
    } else {
        if (topp25Chart) {
            topp25Chart.dispose();
        }
        topp25Chart = echarts.init(dom, null, { backgroundColor: 'transparent' });
        topp25Chart.setOption(option);
    }
}
function renderMoranScatterChart(tableData, domId, color, isGene) {
    const dom = document.getElementById(domId);
    if (!dom || !tableData || tableData.length === 0) return;

    const top25 = tableData.slice(0, 25);
    const sorted = [...top25].sort((a, b) => Number(a.moran) - Number(b.moran));

    const xData = sorted.map(item => Number(item.moran));
    const yData = sorted.map(item => item.gene || item.protein);

    const minX = Math.min(...xData);
    const maxX = Math.max(...xData);
    const padding = (maxX - minX) * 0.1;

    const option = {
        backgroundColor: 'transparent',
        grid: {
            left: isGene ? 20 : 0,
            right: 10,
            top: 10,
            bottom: 5,
            containLabel: true
        },
        xAxis: {
            type: 'value',
            min: minX - padding,
            max: maxX + padding,
            axisLine: { lineStyle: { color: 'rgba(255,255,255,0.4)' } },
            axisLabel: { show: false }, 
            splitLine: { show: false }
        },
        yAxis: {
            type: 'category',
            data: yData,
            axisLine: { lineStyle: { color: 'rgba(255,255,255,0.4)' } },
            axisLabel: {
                color: '#fff',
                fontSize: 13,
                interval: 0,        
                margin: 8,          
                width: 110,         
                overflow: 'break'   
            },
            splitLine: { show: false }
        },
        series: [{
            type: 'scatter',
            symbolSize: 14,
            data: xData.map((x, i) => ({
                value: [x, yData[i]],
                itemStyle: {
                    color: color[i]
                }
            })),
        }],
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(15,15,15,0.9)',
            textStyle: { color: '#fff' },
            formatter: p => `${p.value[1]}<br/>Moran's I: ${Number(p.value[0]).toFixed(3)}`
        },
        legend: { show: false }
    };

    if (isGene) {
        if (topg25Chart) {
            topg25Chart.dispose();
        }
        topg25Chart = echarts.init(dom, null, { backgroundColor: 'transparent' });
        topg25Chart.setOption(option);
    } else {
        if (topp25Chart) {
            topp25Chart.dispose();
        }
        topp25Chart = echarts.init(dom, null, { backgroundColor: 'transparent' });
        topp25Chart.setOption(option);
    }
}
function deProtrin(result) {
    if (!result || result.code !== 0) {
        console.log("deprotein Interface returns exception:", result);
        return;
    }

    const points = result.data.pointsAll || [];

    const transformed = points.map(item => {
        const logFC = Number(item.logFC ?? 0);
        const pvalue = Number(item.pvalue ?? 1);
        const negLogP = -Math.log10(Math.max(pvalue, 1e-300));

        return {
            ...item,
            logFC,
            pvalue,
            negLogP
        };
    });

    const absFcArr = transformed.map(d => Math.abs(d.logFC));
    const negLogPArr = transformed.map(d => d.negLogP);

    const minAbsFc = Math.min(...absFcArr);
    const maxAbsFc = Math.max(...absFcArr);
    const minNegLogP = Math.min(...negLogPArr);
    const maxNegLogP = Math.max(...negLogPArr);

    function norm(v, min, max) {
        if (!isFinite(v) || !isFinite(min) || !isFinite(max) || max - min < 1e-12) {
            return 0;
        }
        return (v - min) / (max - min);
    }

    const seriesData = transformed.map(item => {
        const fc = item.logFC;
        const negLogP = item.negLogP;
        const n = norm(Math.abs(fc), minAbsFc, maxAbsFc);
        const pNormalized = norm(negLogP, minNegLogP, maxNegLogP);

        let d = 0.05 + 0.55 * pNormalized;

        const isSig = item.pvalue < 0.05 && Math.abs(item.logFC) > 0.25;
        if (!isSig) {
            d = d * 0.25; 
        }

        const anchorX = -n;
        const anchorY = n;

        let plotX = anchorX;
        let plotY = anchorY;

        if (fc > 0) {
            plotX = anchorX + d;
            plotY = anchorY + d;
        } else if (fc < 0) {
            plotX = anchorX - d;
            plotY = anchorY - d;
        }

        let color = "#8F8F8F";
        let opacity = 0.95;
        if (isSig && fc > 0) {
            color = "#00cc66";
        } else if (isSig && fc < 0) {
            color = "#2da7ff";
        }

        return {
            name: item.protein,
            value: [plotX, plotY],
            protein: item.protein,
            logFC: item.logFC,
            pvalue: item.pvalue,
            padj: item.padj,
            negLogP: item.negLogP,
            meanTarget: item.meanTarget,
            meanOther: item.meanOther,
            regulation: item.regulation,
            isSig,
            itemStyle: { color, opacity }
        };
    });

    const chartDom = document.getElementById('deprotein');
    if (deProchart) {
        deProchart.dispose();
    }
    deProchart = echarts.init(chartDom, null, {
        backgroundColor: 'transparent'
    });
    const option = {
        backgroundColor: 'transparent',
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(20,20,20,0.95)',
            borderColor: '#666',
            textStyle: { color: '#fff', fontSize: 12 },
            formatter: function (params) {
                const d = params.data;
                return [
                    `<b>protein: ${d.protein}</b>`,
                    `logFC: ${d.logFC.toFixed(4)}`,
                    `P: ${d.pvalue}`,
                ].join('<br/>');
            }
        },
        legend: { show: false },
        grid: { left: 30, right: 30, top: 20, bottom: 20, containLabel: true },
        xAxis: { type: 'value', min: -1.2, max: 0, show: true, splitLine: { show: false } },
        yAxis: { type: 'value', min: 0, max: 1.2, show: true, splitLine: { show: false } },
        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(result.data.pointsAll, [1, 2, 3, 4, 5, 6, 7])
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },
        series: [
            {
                name: 'reference',
                type: 'line',
                data: [[-1.2, 1.2], [0, 0]],
                symbol: 'none',
                silent: true,
                tooltip: { show: false },
                lineStyle: { color: '#9a9a9a', width: 1.5, type: 'dashed' }
            },
            {
                name: 'proteins',
                type: 'scatter',
                data: seriesData.filter(d => d.value[0] <= 0 && d.value[1] >= 0),
                symbolSize: (val, params) => params.data.isSig ? 14 : 8,
                emphasis: { scale: 1.15 }
            }
        ]
    };

    deProchart.setOption(option);
}
function renderCompareScatter(compareScatterData) {
    const data = Array.isArray(compareScatterData) ? compareScatterData : [];

    const nsData = [];
    const upData = [];
    const downData = [];

    const processed = data.map(item => {
        const logFC = Number(item.logFC ?? 0);
        const pvalue = Number(item.pvalue ?? 1);
        const negLogP = -Math.log10(Math.max(pvalue, 1e-300)); 
        return {
            ...item,
            logFC,
            pvalue,
            negLogP,
            absLogFC: Math.abs(logFC)
        };
    });

    const allNegLogP = processed.map(d => d.negLogP);
    const allAbsFC = processed.map(d => d.absLogFC);
    const maxNegLogP = Math.max(...allNegLogP, 0);
    const minNegLogP = Math.min(...allNegLogP, 0);
    const maxAbsFC = Math.max(...allAbsFC, 0);
    const minAbsFC = Math.min(...allAbsFC, 0);

    function norm(v, min, max) {
        if (max - min < 1e-12) return 0;
        return (v - min) / (max - min);
    }

    let maxCoord = 0;

    processed.forEach(item => {
        const logFC = item.logFC;
        const negLogP = item.negLogP;
        const absLogFC = item.absLogFC;
        const n = norm(absLogFC, minAbsFC, maxAbsFC);
        const pn = norm(negLogP, minNegLogP, maxNegLogP);
        let d = 0.06 + 0.5 * pn;

        const isSig = item.pvalue < 0.05 && absLogFC > 0.25;
        if (!isSig) d = d * 0.25;

        const base = 0.1 + 0.9 * n;
        let x, y;

        if (logFC > 0) {
            x = base - d;
            y = base + d;
        } else if (logFC < 0) {
            x = base + d;
            y = base - d;
        } else {
            x = base;
            y = base;
        }

        const point = {
            value: [x, y],
            gene: item.gene,
            group: item.group,
            logFC: logFC,
            pvalue: item.pvalue,
            padj: Number(item.padj),
            raw_x: item.x,
            raw_y: item.y
        };
        maxCoord = Math.max(maxCoord, x, y);
        if (item.group === 'up') {
            upData.push(point);
        } else if (item.group === 'down') {
            downData.push(point);
        } else {
            nsData.push(point);
        }
    });

    const maxVal = maxCoord > 0 ? maxCoord * 1.1 : 1;

    const option = {
        backgroundColor: 'transparent',
        animation: false,
        grid: {
            left: 15,
            right: 30,
            top: 20,
            bottom: 20,
            show: false,
            containLabel: true
        },
        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(compareScatterData, [1, 6, 7, 8, 9])
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(20,20,20,0.95)',
            borderColor: '#666',
            textStyle: {
                color: '#fff',
                fontSize: 12
            },
            formatter: function (params) {
                const d = params.data;
                return [
                    `<b>${d.gene}</b>`,
                    `logFC: ${d.logFC.toFixed(4)}`,
                    `pvalue: ${d.pvalue}`,
                    `padj: ${d.padj}`
                ].join('<br/>');
            }
        },
        xAxis: {
            type: 'value',
            min: 0,
            max: maxVal.toFixed(2),
            show: true,
            splitLine: { show: false },
            axisLine: { show: true },
            axisTick: { show: true },
            axisLabel: { show: true }
        },
        yAxis: {
            type: 'value',
            min: 0,
            max: maxVal.toFixed(2),
            show: true,
            splitLine: { show: false },
            axisLine: { show: true },
            axisTick: { show: true },
            axisLabel: { show: true }
        },
        series: [
            {
                name: 'ns',
                type: 'scatter',
                data: nsData,
                symbolSize: 6,
                itemStyle: {
                    color: '#9a9a9a',
                    opacity: 0.9
                },
                emphasis: {
                    scale: 1.2
                }
            },
            {
                name: 'up',
                type: 'scatter',
                data: upData,
                symbolSize: 12,
                itemStyle: {
                    color: '#00cc66',
                    opacity: 0.95
                },
                emphasis: {
                    scale: 1.2
                }
            },
            {
                name: 'down',
                type: 'scatter',
                data: downData,
                symbolSize: 12,
                itemStyle: {
                    color: '#2da7ff',
                    opacity: 0.95
                },
                emphasis: {
                    scale: 1.2
                }
            },
            {
                name: 'diag',
                type: 'line',
                data: [[0, 0], [maxVal, maxVal]],
                symbol: 'none',
                lineStyle: {
                    color: '#a8adb4',
                    type: 'dashed',
                    width: 1
                },
                tooltip: { show: false },
                silent: true
            }
        ]
    };

    MetabolicChart.setOption(option);
}

function renderGoEnrichment(data) {
    let dom = document.getElementById('Go_analy');
    if (!dom) return;
    Go_Chart = echarts.init(dom);
    Go_Chart.clear();

    if (!data || data.length === 0) {
        Go_Chart.setOption({
            title: { text: 'No sig up gene', left: 'center', top: 'center', textStyle: { color: '#999', fontSize: 16 } }
        });
        return;
    }

    let sortedData = [...data].sort((a, b) => a['p.adjust'] - b['p.adjust']);

    let processedData = sortedData.map((item, index) => {
        let fullName = item.Description;
        let displayName = fullName.length > 20 ? fullName.substring(0, 20) + '...' : fullName;
        const pAdjust = item['p.adjust'] || 0.000001;
        const y = -Math.log10(pAdjust);
        return { ...item, x: index, y: y, displayName, fullName };
    });
    const maxCount = Math.max(...processedData.map(item => item.Count));
    const minCount = Math.min(...processedData.map(item => item.Count));

    let xAxisData = processedData.map(item => item.displayName);
    let fullNameMap = Object.fromEntries(processedData.map(item => [item.displayName, item.fullName]));

    const totalPoints = processedData.length;
    const chartWidth = 800;
    const step = chartWidth / (totalPoints - 1 || 1);

    const seriesData = { BP: [], CC: [], MF: [] };
    processedData.forEach((item, globalIndex) => {
        const scatterX = globalIndex * step;
        seriesData[item.type].push({
            value: [scatterX, item.y, item.Count],
            itemData: item
        });
    });

    let option = {
        backgroundColor: 'transparent',
        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(data)
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(20,20,20,0.95)',
            textStyle: { color: '#fff' },
            position: function (point, params, tooltipDom) {
                const chartW = Go_Chart.getWidth();
                const tooltipW = tooltipDom.offsetWidth;
                const offsetX = 15;
                const offsetY = -40;
                if (point[0] > chartW - tooltipW - offsetX) {
                    return [point[0] - tooltipW - offsetX, point[1] + offsetY];
                }
                return [point[0] + offsetX, point[1] + offsetY];
            },
            formatter: params => {
                let item = params.data.itemData;
                let shortName = item.fullName.length > 40 ? item.fullName.substring(0, 40) + '...' : item.fullName;
                const formatP = (val) => {
                    if (val === 0 || val === null || val === undefined) return '0.00000';
                    if (val < 0.0001) {
                        return val.toExponential(2);
                    } else {
                        return val.toFixed(5);
                    }
                };
                return `
                    <div style="font-weight:bold">${shortName}</div>
                    ${item.type}<br/>
                    gene count：${item.Count}<br/>
                    P.adjust：${formatP(item['p.adjust'])}<br/>
                    P.value：${formatP(item.pvalue)}
                `;
            }
        },
        legend: { data: ['BP', 'CC', 'MF'], top: 10, textStyle: { color: '#fff' }, icon: 'circle' },
        grid: { left: '10%', right: '3%', top: '15%', bottom: '0%', containLabel: true },
        xAxis: [
            {
                type: 'category',
                data: xAxisData,
                axisLabel: { color: '#fff', rotate: 30, interval: 0, fontSize: 11, align: 'right', margin: 12 },
                axisLine: { lineStyle: { color: '#fff' } },
                axisTick: { lineStyle: { color: '#fff' } },
                tooltip: { show: true, formatter: (p) => fullNameMap[p.value], backgroundColor: 'rgba(20,20,20,0.95)', textStyle: { color: '#fff' } }
            },
            {
                type: 'value',
                show: false,
                min: 0,
                max: chartWidth
            }
        ],
        yAxis: {
            type: 'value',
            name: '-lg(adj.p)',
            nameTextStyle: { color: '#fff', fontSize: 14 },
            axisLabel: { color: '#fff' },
            axisLine: { lineStyle: { color: '#fff' } },
            axisTick: { lineStyle: { color: '#fff' } },
            splitLine: { lineStyle: { color: '#555' } },
            min: 0
        },
        series: [
            {
                name: 'BP',
                xAxisIndex: 1,
                type: 'scatter',
                symbolSize: v => {
                    if (maxCount === minCount) return 20;
                    return 10 + (v[2] - minCount) / (maxCount - minCount) * 50;
                },
                data: seriesData.BP,
                itemStyle: { color: '#6B5B95', borderColor: '#fff', borderWidth: 1 }
            },
            {
                name: 'CC',
                xAxisIndex: 1,
                type: 'scatter',
                symbolSize: v => {
                    if (maxCount === minCount) return 20;
                    return 10 + (v[2] - minCount) / (maxCount - minCount) * 50;
                },
                data: seriesData.CC,
                itemStyle: { color: '#E2A83F', borderColor: '#fff', borderWidth: 1 }
            },
            {
                name: 'MF',
                xAxisIndex: 1,
                type: 'scatter',
                symbolSize: v => {
                    if (maxCount === minCount) return 20;
                    return 10 + (v[2] - minCount) / (maxCount - minCount) * 50;
                },
                data: seriesData.MF,
                itemStyle: { color: '#5A7D7C', borderColor: '#fff', borderWidth: 1 }
            }
        ]
    };

    Go_Chart.setOption(option);
}

function renderViolinChart(domid, chartData) {
    let dom = document.getElementById(domid);
    if (!dom) return;

    const myChart = echarts.init(dom);
    myChart.clear();
    violinChart.push(myChart);
    const cleanChartData = chartData.map(item => ({
        name: item.name,
        data: (item.data || []).map(Number).filter(v => Number.isFinite(v))
    }));

    function mannWhitneyUTest(data1, data2) {
        const combined = [];
        data1.forEach(v => combined.push({ val: v, group: 1 }));
        data2.forEach(v => combined.push({ val: v, group: 2 }));

        combined.sort((a, b) => a.val - b.val);

        let i = 0;
        const n = combined.length;
        while (i < n) {
            let j = i;
            while (j < n && combined[j].val === combined[i].val) j++;
            const rank = (i + j - 1) / 2 + 1; 
            for (let k = i; k < j; k++) {
                combined[k].rank = rank;
            }
            i = j;
        }

        const n1 = data1.length;
        let R1 = 0;
        combined.forEach(item => {
            if (item.group === 1) R1 += item.rank;
        });
        const U1 = R1 - n1 * (n1 + 1) / 2;
        const n2 = data2.length;
        const U2 = n1 * n2 - U1;
        const U = Math.min(U1, U2);
        const mU = n1 * n2 / 2;
        const sigmaU = Math.sqrt(n1 * n2 * (n1 + n2 + 1) / 12);
        const z = (U - mU) / sigmaU;
        const p = 2 * (1 - normalCDF(Math.abs(z)));

        return { U, z, p };
    }

    function normalCDF(x) {
        // (Abramowitz and Stegun fomula)
        const t = 1 / (1 + 0.2316419 * Math.abs(x));
        const d = 0.3989423 * Math.exp(-x * x / 2);
        const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
        return x > 0 ? 1 - prob : prob;
    }
    // Welch's t test
    function welchTTest(data1, data2) {
        const n1 = data1.length, n2 = data2.length;
        const mean1 = data1.reduce((a, b) => a + b, 0) / n1;
        const mean2 = data2.reduce((a, b) => a + b, 0) / n2;
        const var1 = data1.reduce((a, b) => a + (b - mean1) ** 2, 0) / (n1 - 1);
        const var2 = data2.reduce((a, b) => a + (b - mean2) ** 2, 0) / (n2 - 1);

        const se = Math.sqrt(var1 / n1 + var2 / n2);
        const t = (mean1 - mean2) / se;

        //  (Welch–Satterthwaite)
        const df = (var1 / n1 + var2 / n2) ** 2 / ((var1 / n1) ** 2 / (n1 - 1) + (var2 / n2) ** 2 / (n2 - 1));

        // double p 
        const p = 2 * (1 - normalCDF(Math.abs(t))); 

        return { t, df, p };
    }

    let pValue = null, testName = '';
    if (cleanChartData.length === 2) {
        const dataTarget = cleanChartData.find(d => d.name === 'target')?.data || [];
        const dataOthers = cleanChartData.find(d => d.name === 'others')?.data || [];

        if (dataTarget.length > 0 && dataOthers.length > 0) {
            //  Mann–Whitney U test（default）
            const mwResult = mannWhitneyUTest(dataTarget, dataOthers);
            pValue = mwResult.p;
            testName = 'Mann–Whitney U';

            // if Welch t 
            // const tResult = welchTTest(dataTarget, dataOthers);
            // pValue = tResult.p;
            // testName = "Welch's t";
        }
    }

    const $ViolinPmark = $(`#${domid}~.notablePmark`);
    let stars = '';
    if (pValue < 0.001) stars = '***';
    else if (pValue < 0.01) stars = '**';
    else if (pValue < 0.05) stars = '*';
    $ViolinPmark.text(stars).attr('title', `p:${formatPValue(pValue)}`);

    function kernelDensityEstimator(kernel, bandwidth, data) {
        return function (x) {
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
                sum += kernel((x - data[i]) / bandwidth);
            }
            return sum / (data.length * bandwidth);
        };
    }

    function gaussianKernel(u) {
        return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * u * u);
    }

    function quantile(sorted, q) {
        if (!sorted.length) return 0;
        const pos = (sorted.length - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        if (sorted[base + 1] !== undefined) {
            return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
        }
        return sorted[base];
    }

    function getViolinStats(data) {
        if (!data || !data.length) return null;

        let rawMin = Math.min(...data);
        let rawMax = Math.max(...data);

        if (rawMin === rawMax) {
            rawMin -= 0.01;
            rawMax += 0.01;
        }

        let bandwidth = (rawMax - rawMin) / 12;
        if (!Number.isFinite(bandwidth) || bandwidth <= 0) bandwidth = 0.05;

        const steps = 60;
        const kde = kernelDensityEstimator(gaussianKernel, bandwidth, data);

        const yVals = [];
        const densities = [];
        for (let i = 0; i <= steps; i++) {
            const y = rawMin + (rawMax - rawMin) * i / steps;
            yVals.push(y);
            densities.push(kde(y));
        }

        const maxDensity = Math.max(...densities) || 1;

        return {
            rawMin,
            rawMax,
            bandwidth,
            steps,
            kde,
            maxDensity
        };
    }

    function buildViolinShape(data, xIndex, api, stats) {
        if (!data || !data.length || !stats) return [];

        const { rawMin, rawMax, steps, kde, maxDensity } = stats;

        const yVals = [];
        const pointsLeft = [];
        const pointsRight = [];
        const maxWidth = 0.34;

        for (let i = 0; i <= steps; i++) {
            const y = rawMin + (rawMax - rawMin) * i / steps;
            yVals.push(y);
        }

        for (let i = 0; i < yVals.length; i++) {
            const y = yVals[i];
            const density = kde(y);
            const t = i / steps;
            const taper = Math.sin(Math.PI * t); 
            const d = (density / maxDensity) * maxWidth * taper;

            const coordLeft = api.coord([xIndex - d, y]);
            const coordRight = api.coord([xIndex + d, y]);

            pointsLeft.push(coordLeft);
            pointsRight.unshift(coordRight);
        }

        return pointsLeft.concat(pointsRight);
    }

    function getMedianHalfWidth(median, stats) {
        if (!stats) return 0.12;

        const { rawMin, rawMax, kde, maxDensity } = stats;
        const maxWidth = 0.34;

        let t = (median - rawMin) / (rawMax - rawMin);
        if (!Number.isFinite(t)) t = 0.5;
        t = Math.max(0, Math.min(1, t));

        const taper = Math.sin(Math.PI * t);
        const density = kde(median);
        let halfWidth = (density / maxDensity) * maxWidth * taper;

        if (!Number.isFinite(halfWidth) || halfWidth <= 0) {
            halfWidth = 0.02;
        }

        return halfWidth;
    }

    const allValues = cleanChartData.flatMap(item => item.data);
    if (!allValues.length) {
        myChart.clear();
        return;
    }

    let globalMin = Math.min(...allValues);
    let globalMax = Math.max(...allValues);

    if (globalMin === globalMax) {
        globalMin -= 1;
        globalMax += 1;
    }

    const yPadding = (globalMax - globalMin) * 0.08;
    globalMin -= yPadding;
    globalMax += yPadding;

    function getViolinColor(name, idx) {
        if (name === 'target') return '#91CC75';
        if (name === 'others') return '#5470C6';
        return idx === 0 ? '#91CC75' : '#5470C6';
    }

    const series = [];

    cleanChartData.forEach((item, idx) => {
        const sorted = [...item.data].sort((a, b) => a - b);
        const median = quantile(sorted, 0.5);
        const q1 = quantile(sorted, 0.25);
        const q3 = quantile(sorted, 0.75);
        const color = getViolinColor(item.name, idx);
        const stats = getViolinStats(item.data);
        const rawMin = stats.rawMin;
        const rawMax = stats.rawMax;
        const medianHalfWidth = getMedianHalfWidth(median, stats);

        series.push({
            name: item.name,
            type: 'custom',
            coordinateSystem: 'cartesian2d',
            data: [idx],
            silent: false,
            renderItem: function (params, api) {
                const shape = buildViolinShape(item.data, idx, api, stats);

                return {
                    type: 'polygon',
                    shape: {
                        points: shape
                    },
                    style: {
                        fill: color,
                        stroke: '#ffffff',
                        lineWidth: 1,
                        opacity: 0.9
                    }
                };
            },
            tooltip: {
                formatter: function () {
                    return [
                        `<b>${item.name}</b>`,
                        `spot counts：${item.data.length}`,
                        `Q1：${q1.toFixed(4)}`,
                        `median：${median.toFixed(4)}`,
                        `Q3：${q3.toFixed(4)}`
                    ].join('<br/>');
                }
            },
            z: 3
        });

        series.push({
            name: item.name + '_center_line',
            type: 'custom',
            coordinateSystem: 'cartesian2d',
            data: [idx],
            silent: true,
            renderItem: function (params, api) {
                const p1 = api.coord([idx, rawMin]);
                const p2 = api.coord([idx, rawMax]);

                return {
                    type: 'line',
                    shape: {
                        x1: p1[0],
                        y1: p1[1],
                        x2: p2[0],
                        y2: p2[1]
                    },
                    style: {
                        stroke: 'rgba(255,255,255,0.65)',
                        lineWidth: 1
                    }
                };
            },
            z: 2
        });

        series.push({
            name: item.name + '_median_line',
            type: 'custom',
            coordinateSystem: 'cartesian2d',
            data: [idx],
            silent: true,
            renderItem: function (params, api) {
                const p1 = api.coord([idx - medianHalfWidth, median]);
                const p2 = api.coord([idx + medianHalfWidth, median]);

                return {
                    type: 'line',
                    shape: {
                        x1: p1[0],
                        y1: p1[1],
                        x2: p2[0],
                        y2: p2[1]
                    },
                    style: {
                        stroke: color,
                        lineWidth: 1.5,
                        lineDash: [6, 4]
                    }
                };
            },
            z: 4
        });
    });

    const option = {
        backgroundColor: 'transparent',
        animation: true,
        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(chartData)
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: {
                color: '#fff'
            }
        },

        grid: {
            left: '10%',
            right: '3%',
            top: '15%',
            bottom: '5%',
            containLabel: true
        },

        xAxis: {
            type: 'value',
            min: -0.5,
            max: cleanChartData.length - 0.5,
            interval: 1,
            splitNumber: cleanChartData.length,
            axisLabel: {
                show: false,
                color: '#fff',
                fontSize: 14,
                formatter: function (val) {
                    if (Math.abs(val - Math.round(val)) < 1e-6) {
                        const i = Math.round(val);
                        return cleanChartData[i] ? cleanChartData[i].name : '';
                    }
                    return '';
                }
            },
            axisTick: {
                show: false
            },
            axisLine: {
                show: false
            },
            splitLine: {
                show: false
            }
        },

        yAxis: {
            type: 'value',
            min: globalMin,
            max: globalMax,
            name: '',
            axisLabel: {
                color: '#fff',
                formatter: function (value) {
                    return value.toFixed(2);
                }
            },
            axisLine: {
                show: true,
                lineStyle: {
                    color: '#fff',
                    width: 1
                }
            },
            axisTick: {
                show: false
            },
            splitLine: {
                show: false
            }
        },

        series: series
    };

    myChart.setOption(option, true);
}

function renderProCellCorChart0(data) {
    const chartDom = document.getElementById('ProCellCor_analy');
    if (ProCellCorChart) {
        ProCellCorChart.dispose();
    }
    ProCellCorChart = echarts.init(chartDom);

    const seriesData = data.data.map(function (item) {
        return {
            value: [
                item.x,                  
                item.y,                  
                item.correlation,        
                item.p_value,            
                item.xName,              
                item.yName,              
                item.significant         
            ]
        };
    });

    const option = {
        backgroundColor: 'transparent',
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: {
                color: '#fff'
            },
            formatter: function (params) {
                const v = params.value;
                return [
                    '<b>' + v[5] + '</b> × <b>' + v[4] + '</b>',
                    'Correlation: ' + Number(v[2]).toFixed(3),
                    'p-value: ' + Number(v[3]).toExponential(2),
                    'Significant: ' + (v[6] ? 'Yes' : 'No'),
                    'Method: ' + data.correlationType,
                    'Adjust: ' + data.pAdjustMethod
                ].join('<br/>');
            }
        },
        grid: {
            left: 90,
            right: 80,
            top: 10,
            bottom: '0%',
            containLabel: true
        },
        xAxis: {
            type: 'category',
            data: data.xAxis,
            name: '',
            axisLabel: {
                interval: 0,
                rotate: 25,
                fontSize: 11
            },
            axisLine: { lineStyle: { color: '#999' } },
            axisTick: { show: false }
        },
        yAxis: {
            type: 'category',
            data: data.yAxis,
            inverse: true,  
            axisLabel: {
                fontSize: 11,
                interval: 0   
            },
            axisLine: { show: true, lineStyle: { color: '#999' } },
            axisTick: { show: false },
            splitLine: { show: false }
        },
        visualMap: [
            {
                type: 'continuous',
                min: 0,
                max: 0.05,
                dimension: 3, 
                orient: 'vertical',
                right: 15,
                top: 'middle',
                text: ['p-value', ''],
                textGap: 8,
                itemHeight: 120,
                calculable: true,
                inverse: true, 
                inRange: {
                    color: ['#e74c3c', '#f5a623', '#fbe7c6']
                }
            }
        ],
        series: [
            {
                name: 'Correlation',
                type: 'scatter',
                data: seriesData,
                symbolSize: function (val) {
                    const corr = Math.abs(val[2]);
                    return 8 + corr * 22;
                },
                itemStyle: {
                    opacity: 0.9
                },
                emphasis: {
                    scale: true,
                    itemStyle: {
                        borderColor: '#333',
                        borderWidth: 1
                    }
                }
            }
        ]
    };

    ProCellCorChart.setOption(option);
}

function renderProCellCorChart(data) {
    const chartDom = document.getElementById('ProCellCor_analy');
    chartDom.textContent = '';
    if (ProCellCorChart) {
        ProCellCorChart.dispose();
    }
    ProCellCorChart = echarts.init(chartDom);

    if (!data || data.length === 0) {
        const emptyOption = {
            graphic: [{
                type: 'text',
                left: 'center',
                top: 'middle',
                style: {
                    text: 'Try more spots analysis again',
                    fontSize: 16,
                    fill: '#999'
                }
            }]
        };
        ProCellCorChart.setOption(emptyOption);
        return; 
    }

    const seriesData = data.data.map(function (item) {
        const value = [
            item.x,            // 0
            item.y,            // 1
            item.p_value,      // 2
            item.correlation,  // 3
            item.xName,        // 4
            item.yName,        // 5
            item.significant   // 6
        ];

        if (!item.significant) {
            return {
                value: value,
                itemStyle: { color: '#E0E0E0', opacity: 0.6 }
            };
        }
        return { value: value };
    });

    const corrValues = seriesData.map(item => item.value[3]).filter(v => typeof v === 'number');
    const maxAbsCorr = Math.max(...corrValues.map(Math.abs), 0.1);
    const padding = maxAbsCorr * 0.1;
    const symMax = maxAbsCorr + padding;

    const option = {
        backgroundColor: 'transparent',

        toolbox: {
            show: true,
            right: 5,
            top: 0,
            feature: {
                myDownloadCSV: {
                    show: true,
                    title: 'csv',
                    icon: 'path://M512 768 256 512h192V128h128v384h192zM128 896h768v-128H128z',
                    onclick: () => downloadCSV(data.data, [3, 4, 5, 6, 7])
                }
            },
            iconStyle: {
                color: '#666',
                borderColor: 'transparent',
                borderWidth: 0,
                opacity: 1
            },
            emphasis: {
                iconStyle: {
                    color: '#999',
                    borderColor: 'transparent',
                    borderWidth: 0,
                    opacity: 1
                }
            }
        },
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: { color: '#fff' },
            formatter: function (params) {
                const v = params.value;   
                return [
                    '<b>' + v[5] + '</b> × <b>' + v[4] + '</b>',
                    'Correlation: ' + Number(v[3]).toFixed(3),
                    'Adjusted p-value: ' + Number(v[2]).toExponential(2),
                    'Significant: ' + (v[6] ? 'Yes' : 'No'),
                    'Method: ' + data.correlationType,
                    'Adjust: ' + data.pAdjustMethod
                ].join('<br/>');
            }
        },
        grid: {
            left: 90,
            right: 80,
            top: 10,
            bottom: '0%',
            containLabel: true
        },
        xAxis: {
            type: 'category',
            data: data.xAxis,
            axisLabel: {
                interval: 0,
                rotate: 25,
                fontSize: 11
            },
            axisLine: { lineStyle: { color: '#999' } },
            axisTick: { show: false },
            splitLine: { show: false }
        },
        yAxis: {
            type: 'category',
            data: data.yAxis,
            inverse: true,
            axisLabel: {
                fontSize: 11,
                interval: 0
            },
            axisLine: { show: true, lineStyle: { color: '#999' } },
            axisTick: { show: false },
            splitLine: { show: false }
        },
        visualMap: [
            {
                type: 'continuous',
                min: -symMax,
                max: symMax,
                dimension: 3,   
                orient: 'vertical',
                right: 5,
                top: 'middle',
                textStyle: { color: '#ffffff' },
                text: ['Correlation', ''],
                calculable: true,
                showValue: false,
                showLabel: false,
                textGap: 8,
                itemHeight: 120,
                formatter: () => '',
                inRange: {
                    color: [
                        '#1E88E5', 
                        '#42A5F5', 
                        '#64B5F6', 
                        '#90CAF9', 
                        '#BBDEFB', 
                        '#FFFFFF', 
                        '#FFE0B2', 
                        '#FFAB91', 
                        '#FF7043', 
                        '#D84315', 
                        '#BF360C'  
                    ]
                }
            }
        ],
        series: [
            {
                name: 'Correlation',
                type: 'heatmap',
                data: seriesData,   
                itemStyle: {
                    opacity: 0.9,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.15)'
                },
                emphasis: {
                    itemStyle: {
                        borderColor: '#333',
                        borderWidth: 1
                    }
                }
            }
        ]
    };

    ProCellCorChart.setOption(option);
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function insertToolbar(panelName) {
    const cfg = chartMap[panelName];
    const $container = $(cfg.containerId);
    const $curvebox = $container.find('.curvebox');

    $container.children('.curve-toolbar').remove();

    const toolbarHtml = `
        <div class="curve-toolbar" data-panel="${panelName}">
            <input 
                type="text" 
                class="curve-search" 
                data-panel="${panelName}" 
                placeholder="search ${panelName}..."
                autocomplete="off"
            />
            <div class="curve-dropdown" data-panel="${panelName}"></div>
            <div class="curve-tags" data-panel="${panelName}"></div>
        </div>
    `;

    $curvebox.before(toolbarHtml);
    $curvebox.addClass('has-toolbar');
}
function buildSeries0(datasetObj, selectedNames) {
    return selectedNames.map(function (name) {
        return {
            name: name,
            type: 'line',
            data: datasetObj.values[name] || [],
            showSymbol: true,        
            symbol: 'circle',        
            symbolSize: 6,           
            smooth: false
        };
    });
}
function buildSeries(datasetObj, selectedNames) {
    const xValues = allData.normal_distances || [];

    return selectedNames.map(function (name) {
        const yValues = datasetObj.values[name] || [];

        const data = yValues.map(function (y, i) {
            return [xValues[i], y];
        });

        return {
            name: name,
            type: 'line',
            data: data,
            showSymbol: true,
            symbol: 'circle',
            symbolSize: 6,
            smooth: false
        };
    });
}
function buildOption0(title, datasetObj, selectedNames) {
    return {
        backgroundColor: 'transparent',
        title: {
            text: title,
            left: 'center',
            textStyle: {
                fontSize: 14,
                color: '#ddd'
            }
        },
        tooltip: {
            trigger: 'axis',
            confine: true,
            axisPointer: {
                type: 'line',
                snap: true
            },
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: {
                color: '#fff',
                fontSize: 14
            }
        },
        legend: {
            type: 'scroll',
            top: 28,
            textStyle: {
                color: '#ddd'
            },
            inactiveColor: '#666'
        },
        grid: {
            left: 55,
            right: 20,
            top: 70,
            bottom: 55
        },
        xAxis: {
            type: 'category',
            data: datasetObj.spots,
            // name: 'spot',
            boundaryGap: false,
            axisLabel: {
                rotate: 45,
                color: '#aaa'
            },
            axisLine: {
                lineStyle: {
                    color: '#888'
                }
            },
            axisLabel: {
                color: '#aaa'
            },
            axisLine: {
                lineStyle: {
                    color: '#888'
                }
            },
            splitLine: {
                lineStyle: {
                    color: '#444'
                }
            }
        },
        yAxis: {
            type: 'value'
        },
        series: buildSeries(datasetObj, selectedNames)
    };
}
function buildOption(title, datasetObj, selectedNames) {
    return {
        backgroundColor: 'transparent',
        title: {
            text: title,
            left: 'center',
            textStyle: {
                fontSize: 14,
                color: '#ddd'
            }
        },
        tooltip: {
            trigger: 'axis',
            confine: true,
            axisPointer: {
                type: 'line',
                snap: true
            },
            backgroundColor: 'rgba(20,20,20,0.92)',
            borderColor: '#666',
            borderWidth: 1,
            textStyle: {
                color: '#fff',
                fontSize: 14
            },
            formatter: function (params) {
                if (!params || !params.length) return '';
                const first = params[0];
                const distance = first.data[0];
                const idx = allData.normal_distances.indexOf(distance);

                const spotName = datasetObj.spots[idx] || '';
                let html = `
            <div>
                <span>${escapeHtml(spotName)}</span>
                <span style="float:right;margin-left:20px;">${distance}</span>
            </div>
        `;

                params.forEach(function (item) {
                    const y = item.data[1];

                    html += `
                <div>
                    ${item.marker}
                    <span>${escapeHtml(item.seriesName)}</span>
                    <span style="float:right;margin-left:20px;">${y}</span>
                </div>
            `;
                });

                return html;
            }
        },
        legend: {
            type: 'scroll',
            top: 28,
            textStyle: {
                color: '#ddd'
            },
            inactiveColor: '#666'
        },
        grid: {
            left: 55,
            right: 20,
            top: 70,
            bottom: 55
        },
        xAxis: {
            type: 'value',
            min: 0,
            max: allData.normal_distances[allData.normal_distances.length - 1],
            boundaryGap: false,
            name: 'distance',
            axisLabel: {
                color: '#aaa'
            },
            axisLine: {
                lineStyle: {
                    color: '#888'
                }
            },
            splitLine: {
                lineStyle: {
                    color: '#444'
                }
            }
        },
        yAxis: {
            type: 'value'
        },
        series: buildSeries(datasetObj, selectedNames)
    };
}
function renderChart(panelName) {
    const cfg = chartMap[panelName];
    const datasetObj = allData[cfg.datasetKey];
    const state = chartStates[panelName];
    const option = buildOption(cfg.title, datasetObj, state.selected);

    chartInstances[panelName].setOption(option, true);
}

function renderTags(panelName) {
    const state = chartStates[panelName];
    const $tags = $('.curve-tags[data-panel="' + panelName + '"]');

    let html = '';
    state.selected.forEach(function (name) {
        html += '<span class="curve-tag" data-panel="' + panelName + '" data-name="' + escapeHtml(name) + '">' +
            escapeHtml(name) + ' ×</span>';
    });

    $tags.html(html);
}

function filterFeatures(panelName, keyword) {
    const cfg = chartMap[panelName];
    const datasetObj = allData[cfg.datasetKey];
    const features = datasetObj.features || [];
    const kw = $.trim(keyword).toLowerCase();

    if (!kw) {
        return features.slice(0, 80);
    }

    const result = [];
    for (let i = 0; i < features.length; i++) {
        const name = features[i];
        const low = name.toLowerCase();
        if (low.indexOf(kw) !== -1) {
            result.push(name);
        }
        if (result.length >= 80) break;
    }
    return result;
}

function renderDropdown(panelName) {
    const state = chartStates[panelName];
    const selected = state.selected;
    const result = filterFeatures(panelName, state.keyword);
    const $dropdown = $('.curve-dropdown[data-panel="' + panelName + '"]');

    let html = '';
    if (result.length === 0) {
        html = '<div class="curve-dropdown-item">No matched results</div>';
    } else {
        result.forEach(function (name) {
            const activeClass = selected.indexOf(name) > -1 ? 'active' : '';
            html += '<div class="curve-dropdown-item ' + activeClass + '" data-panel="' + panelName + '" data-name="' + escapeHtml(name) + '">' +
                escapeHtml(name) + '</div>';
        });
    }

    $dropdown.html(html).show();
}

function toggleSelection(panelName, name) {
    const cfg = chartMap[panelName];
    const state = chartStates[panelName];
    const idx = state.selected.indexOf(name);

    if (idx > -1) {
        state.selected.splice(idx, 1);
    } else {
        if (state.selected.length >= cfg.maxSelect) {
            alert('At most can only select ' + cfg.maxSelect + ' items');
            return;
        }
        state.selected.push(name);
    }

    renderTags(panelName);
    renderDropdown(panelName);
    renderChart(panelName);
}

function initOnePanel(panelName) {
    const cfg = chartMap[panelName];
    const datasetObj = allData[cfg.datasetKey];

    insertToolbar(panelName);

    chartStates[panelName] = {
        keyword: '',
        selected: (datasetObj.default_selected || []).slice()
    };

    if (chartInstances[panelName]) {
        chartInstances[panelName].dispose();
    }

    chartInstances[panelName] = echarts.init(document.getElementById(cfg.chartId));
    curvecharts.push(chartInstances[panelName]);

    renderTags(panelName);
    renderChart(panelName);
}

function bindChartEvents() {
    if (chartEventsBound) return;
    chartEventsBound = true;

    $(document).on('focus click input', '.curve-search', function (e) {
        const panelName = $(this).data('panel');
        chartStates[panelName].keyword = $(this).val();
        renderDropdown(panelName);
        e.stopPropagation();
    });

    $(document).on('click', '.curve-dropdown-item', function (e) {
        const panelName = $(this).data('panel');
        const name = $(this).data('name');
        if (name) {
            toggleSelection(panelName, name);
        }
        e.stopPropagation();
    });

    $(document).on('click', '.curve-tag', function (e) {
        const panelName = $(this).data('panel');
        const name = $(this).data('name');
        toggleSelection(panelName, name);
        e.stopPropagation();
    });

    $(document).on('click', '.curve-dropdown, .curve-search', function (e) {
        e.stopPropagation();
    });

    $(document).on('click', function () {
        $('.curve-dropdown').hide();
    });

}

function renderStatisticBoxplot(clusterData) {
    const COLORS = [
        "#e69f00", 
        "#d55e00", 
        "#0072b2", 
        "#009e73", 
        "#f1c40f", 
        "#cc79a7", 
        "#4d9cca", 
        "#4c759e", 
        "#e6ab02", 
        "#7570b3", 
        "#66a61e", 
        "#e7298a", 
        "#1b9e77", 
        "#d95f02", 
        "#7fc97f"  
    ];
    const boxes = document.querySelectorAll(".box_581215");
    const { metric_names, echarts_series, outliers_series = {}, test_results = [] } = clusterData || {};

    function getPValueStars(pValue) {
        let stars = '';
        if (pValue < 0.001) stars = '***';
        else if (pValue < 0.01) stars = '**';
        else if (pValue < 0.05) stars = '*';
        return {
            stars: stars,
            pText: pValue === 0 ? '0' : pValue.toExponential(2)
        };
    }
    function clearOldCharts() {
        statisticBoxcharts.forEach(chart => { if (chart && !chart.isDisposed()) chart.dispose(); });
        statisticBoxcharts.length = 0;
        boxes.forEach(el => el.innerHTML = "");
    }
    clearOldCharts();
    if (!metric_names || !echarts_series) return;

    metric_names.forEach((metricName, idx) => {
        const dom = boxes[idx];
        if (!dom) return;

        const chartData = echarts_series[metricName];
        if (!chartData?.seriesData || !chartData?.xAxis) return;

        const { seriesData, xAxis } = chartData;
        const allValues = seriesData.flat().filter(v => !isNaN(v));
        const metricOutliers = outliers_series[metricName] || {};
        const groupCount = xAxis.length;

        const dynamicHeight = groupCount * 50 + 50;
        dom.style.height = `${dynamicHeight}px`;

        const minVal = Math.min(...allValues);
        const maxVal = Math.max(...allValues);
        const padding = (maxVal - minVal) * 0.15;
        const xMin = minVal - padding;
        const xMax = maxVal + padding;

        const option = {
            backgroundColor: "transparent",
            animation: false,
            tooltip: {
                trigger: "item",
                backgroundColor: "rgba(20,20,20,0.92)",
                textStyle: { color: "#fff" },
                position: function (point, params, tooltipDom, rect, size) {
                    const isFirstChart = idx === 0;
                    const mouseX = point[0]; 
                    const mouseY = point[1]; 
                    const tooltipWidth = size.contentSize[0]; 
                    const tooltipHeight = size.contentSize[1]; 
                    const containerWidth = size.viewSize[0];  
                    const containerHeight = size.viewSize[1]; 

                    let finalX, finalY;

                    if (isFirstChart) {
                        finalX = mouseX + 10; 
                    } else {
                        finalX = mouseX - tooltipWidth - 10; 
                    }

                    finalY = mouseY;
                    if (finalY + tooltipHeight > containerHeight) {
                        finalY = containerHeight - tooltipHeight - 5;
                    }
                    if (finalY < 5) {
                        finalY = 5;
                    }

                    return [finalX, finalY];
                },
                formatter(params) {
                    if (params.seriesType === "scatter") return `value:${params.data[0].toFixed(2)}`;
                    const [y, min, Q1, median, Q3, max] = params.data || [0, 0, 0, 0, 0];
                    return `group:${xAxis[Math.round(y)]}<br/>max:${max.toFixed(2)}<br/>upper quartile:${Q3.toFixed(2)}<br/>median:${median.toFixed(2)}<br/>lower quartile:${Q1.toFixed(2)}<br/>min:${min.toFixed(2)}`;
                }
            },
            grid: { left: "5%", right: "0%", top: "25px", bottom: "30px", containLabel: true },
            xAxis: {
                type: "value",
                min: xMin, max: xMax,
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { show: false },
                splitLine: { show: false }
            },
            yAxis: {
                type: "value",
                min: 0,
                max: groupCount - 1,
                interval: 1,
                inverse: true,
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    show: idx === 0,
                    formatter: (value) => {
                        if (Number.isInteger(value)) return xAxis[value] || '';
                        return '';
                    },
                    color: "#999",
                    fontSize: 12
                },
                splitLine: { show: false }
            },
            series: []
        };

        seriesData.forEach((dataItem, dataIdx) => {
            const color = COLORS[dataIdx % COLORS.length];
            const groupName = xAxis[dataIdx];
            const [min, Q1, median, Q3, max] = dataItem;
            const scatterData = [];
            const outliers = metricOutliers[groupName] || {};
            const upperOutliers = outliers.upper || [];
            const lowerOutliers = outliers.lower || [];
            const jitterRange = 0.2;
            const addPoints = (arr) => {
                arr.forEach(val => {
                    if (typeof val === 'number') {
                        const y = dataIdx + (Math.random() - 0.5) * jitterRange;
                        scatterData.push([val, y]);
                    }
                });
            };
            upperOutliers.length && addPoints(upperOutliers);
            lowerOutliers.length && addPoints(lowerOutliers);
            option.series.push({ name: `${groupName}-outlier`, type: "scatter", z: 2, symbolSize: 5, itemStyle: { color, opacity: 0.9 }, data: scatterData });
            option.series.push({
                name: groupName, type: "custom", z: 3, itemStyle: { color },
                data: [[dataIdx, min, Q1, median, Q3, max]],
                renderItem(params, api) {
                    const yCenter = api.coord([median, dataIdx])[1];
                    const q1 = api.coord([Q1, dataIdx]);
                    const q3 = api.coord([Q3, dataIdx]);
                    const low = api.coord([min, dataIdx]);
                    const high = api.coord([max, dataIdx]);
                    const medianPoint = api.coord([median, dataIdx]);
                    const boxHeight = 40;
                    const top = yCenter - boxHeight / 2;
                    const bottom = yCenter + boxHeight / 2;
                    return {
                        type: "group",
                        children: [
                            { type: "rect", shape: { x: q3[0], y: top, width: q1[0] - q3[0], height: boxHeight }, style: { fill: "transparent", stroke: color, lineWidth: 2 } },
                            { type: "line", shape: { x1: medianPoint[0], y1: top, x2: medianPoint[0], y2: bottom }, style: { stroke: color, lineWidth: 2 } },
                            { type: "line", shape: { x1: q1[0], y1: yCenter, x2: q3[0], y2: yCenter }, style: { stroke: color, lineWidth: 2 } },
                            { type: "line", shape: { x1: q3[0], y1: yCenter, x2: high[0], y2: yCenter }, style: { stroke: color, lineWidth: 2 } },
                            { type: "line", shape: { x1: high[0], y1: yCenter - boxHeight / 2, x2: high[0], y2: yCenter + boxHeight / 2 }, style: { stroke: color, lineWidth: 2 } },
                            { type: "line", shape: { x1: q1[0], y1: yCenter, x2: low[0], y2: yCenter }, style: { stroke: color, lineWidth: 2 } },
                            { type: "line", shape: { x1: low[0], y1: yCenter - boxHeight / 2, x2: low[0], y2: yCenter + boxHeight / 2 }, style: { stroke: color, lineWidth: 2 } }
                        ]
                    };
                }
            });
        });

        const chart = echarts.init(dom);
        chart.setOption(option);
        statisticBoxcharts.push(chart);

        const result = test_results.find(item => item.metric === metricName);
        if (result) {
            const { p_adjust_BH } = result;
            const { stars, pText } = getPValueStars(p_adjust_BH);

            const sigLabel = document.createElement('div');
            sigLabel.className = 'sig-label';
            sigLabel.style.cssText = `
                position: absolute;
                top: -15px;
                left: 50%;
                transform: translateX(-50%);
                font-size: 20px;
                font-weight: bold;
                color: #999;
                line-height: 20px;
                white-space: nowrap;
            `;
            sigLabel.textContent = stars; 
            sigLabel.title = `P: ${pText}`; 
            dom.appendChild(sigLabel); 
        }
    });
}

function downloadCSV(tableData, columns = null) {
    if (!tableData || !Array.isArray(tableData) || tableData.length === 0) {
        alert('data is null or contact admin');
        return;
    }

    const allHeaders = Object.keys(tableData[0]);
    if (allHeaders.length === 0) {
        alert('data is null or contact admin');
        return;
    }

    let finalHeaders;
    if (Array.isArray(columns) && columns.length > 0) {
        const validIndexes = [...new Set(columns)].filter(idx =>
            Number.isInteger(idx) && idx >= 1 && idx <= allHeaders.length
        );
        if (validIndexes.length === 0) {
            alert('invalid column index');
            return;
        }
        finalHeaders = validIndexes.map(idx => allHeaders[idx - 1]);
    } else {
        finalHeaders = allHeaders;
    }

    const escapeCSV = (str) => {
        if (str === null || str === undefined) return '';
        let s = String(str);
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
            s = s.replace(/"/g, '""');
            return `"${s}"`;
        }
        return s;
    };

    const headerRow = finalHeaders.map(escapeCSV).join(',');
    const dataRows = tableData.map(item => {
        return finalHeaders.map(key => escapeCSV(item[key])).join(',');
    });

    const csvContent = [headerRow, ...dataRows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `result_${new Date().getTime()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

function initRoot4TooltipFilter() {
  const root4 = document.getElementById('root4');
  if (!root4) {
    console.warn('not find #root4');
    return null;
  }

  function isHoveringRoot4() {
    if (root4.matches(':hover')) return true;
    const hovered = Array.from(document.querySelectorAll(':hover'));
    return hovered.includes(root4);
  }

  function filterTooltipTableRows(tooltipEl) {
    if (!tooltipEl) return;

    const rows = tooltipEl.querySelectorAll('table tr');
    rows.forEach((tr) => {
      if (tr.dataset.nullCorrHidden === 'true') {
        tr.style.removeProperty('display');
        delete tr.dataset.nullCorrHidden;
      }

      const td = tr.querySelector('td');
      const valText = td ? (td.textContent || '').trim() : '';

      if (valText === 'Null correlation') {
        tr.style.setProperty('display', 'none', 'important');
        tr.dataset.nullCorrHidden = 'true';
      }
    });
  }

  function scanTooltips() {
    const tooltips = document.querySelectorAll('[role="tooltip"]');
    if (!tooltips.length) return;

    const hoveringR4 = isHoveringRoot4();
    tooltips.forEach((tip) => {
      if (root4.contains(tip) || hoveringR4) {
        filterTooltipTableRows(tip);
      }
    });
  }

  const observer = new MutationObserver(() => {
    scanTooltips();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  scanTooltips();
  return observer;
}

// const root4TooltipObserver = initRoot4TooltipFilter();














