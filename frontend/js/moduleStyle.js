// loading
$("#waitloading_container").show(); // hide with text change 
startProgressTo56();
/**
 * histo 
 */

const $histo = $("#histo")
const $square = $("#square")
const $Lixueplay = $("#Lixueplay")
const $lixueSwitch_container = $("#lixuePreScoreSwitch_container")
const $lixueSwitch = $("#lixuePreScoreSwitch")
$histo.click(function () {
    $lixueSwitch_container.toggleClass("active")
    $histo.toggleClass("active")
    $(this).text(
        $(this).hasClass("active")
            ? "Histological Annotation"
            : "Histo"
    )
    $square.toggleClass("active")
    $(this).hasClass("active") ? $square.addClass("act") : $square.removeClass("act")
    $selectTiss.find(".icon-xiala").addClass("active")
    $square.find(".tissues").addClass("active")
})

const $selectTiss = $square.find(".tisselc")
$selectTiss.click(function () {
    $square.toggleClass("act")
    $selectTiss.find(".icon-xiala").toggleClass("active")
    $square.find(".tissues").toggleClass("active")
})

$("#square .tissues").click(function () {
    $("#tis_type").text($(this).text())
    $square.removeClass("act")
    $selectTiss.find(".icon-xiala").removeClass("active")
    $square.find(".tissues").removeClass("active")
})

/**
 * histo  end
 */

/*
*  lx 3d  
*/
$lixueSwitch.click(function () {
    if (window.ensureLixueIframes) window.ensureLixueIframes();
    const hasActiveDys = $elevatorItems.filter('.active').attr('id') === 'dys-translation';
    if (hasActiveDys) {
        $Lixueplay.addClass("move");
    }
    $lixueSwitch_container.toggleClass("activate");
});
const $pressureBox_container = $("#pressureBox_container");

/*
*  lx 3d end
*/

/* lixue_3d updata */
(function () {
  function getLixueFolderByIndex(idx) {
    return Number(idx) === 1 ? "lixue_wa" : "lixue";
  }

  function getLixue3dUrls(idx) {
    const folder = getLixueFolderByIndex(idx);
    const dirPrefix = base_dir + slice + "/" + folder + "/";
    return {
      folder,
      aveSrc: dirPrefix + "mechanical_pressure_3d_original.html",
      gusSrc: dirPrefix + "mechanical_pressure_3d_gaussian.html"
    };
  }

  let lastAppliedLixueIndex = typeof lixue_urls_used !== "undefined" ? Number(lixue_urls_used) : 0;

  async function syncLixue3dIframesByCurrentMode(forceReload = false) {
    const currentIdx = typeof lixue_urls_used !== "undefined" ? Number(lixue_urls_used) : 0;
    if (!forceReload && currentIdx === lastAppliedLixueIndex) {
      return;
    }

    lastAppliedLixueIndex = currentIdx;
    const { aveSrc, gusSrc } = getLixue3dUrls(currentIdx);

    try {
      if (typeof loadIframeAsync === "function") {
        await loadIframeAsync($("#lixue_ave"), aveSrc);
        await loadIframeAsync($("#lixue_gus"), gusSrc);
      } else {
        $("#lixue_ave").attr("src", aveSrc + "?t=" + Date.now());
        $("#lixue_gus").attr("src", gusSrc + "?t=" + Date.now());
      }
    } catch (err) {
      console.error("[Lixue 3D dynamic sync error]", err);
    }
  }

  //  #pressure_ave / #pressure_gus button：
  $("#pressure_ave, #pressure_gus").off("click.lixueDynamic").on("click.lixueDynamic", function (e) {
    if (window.ensureLixueIframes) window.ensureLixueIframes();
    const currentIdx = typeof lixue_urls_used !== "undefined" ? Number(lixue_urls_used) : 0;
    const { aveSrc, gusSrc } = getLixue3dUrls(currentIdx);
    const targetId = e.currentTarget.id;

    if (targetId === "pressure_ave") {
      const expectedBase = aveSrc;
      const curSrc = ($("#lixue_ave").attr("src") || "").split("?")[0];
      if (curSrc !== expectedBase) {
        $("#lixue_ave").attr("src", expectedBase + "?t=" + Date.now());
      }
    } else if (targetId === "pressure_gus") {
      const expectedBase = gusSrc;
      const curSrc = ($("#lixue_gus").attr("src") || "").split("?")[0];
      if (curSrc !== expectedBase) {
        $("#lixue_gus").attr("src", expectedBase + "?t=" + Date.now());
      }
    }
  });

  // children menu lixue_urls_used change，auto align lixue / lixue_wa 3D iframe
  $(document).on("click", "#elevator #lixue .lixue-distance-item, #lixue", function () {
    if (window.ensureLixueIframes) window.ensureLixueIframes();
    setTimeout(() => {
      syncLixue3dIframesByCurrentMode(false);
    }, 0);
  });

  //  lixue_urls_used changing（allowed outer lixue_urls_used condition）
  setInterval(() => {
    const currentIdx = typeof lixue_urls_used !== "undefined" ? Number(lixue_urls_used) : 0;
    if (currentIdx !== lastAppliedLixueIndex) {
      syncLixue3dIframesByCurrentMode(false);
    }
  }, 300);
})();
/* lixue_3d updata end */



/**
 * elevator shift root
 */
const $elevatorItems = $("#elevator>div");
const $pwy_descripContainer = $("#pwy_descripContainer");
$elevatorItems.on("click", function () {
    $elevatorItems.removeClass("active");
    $(this).addClass("active");

    const index = $elevatorItems.index(this) + 1;
    const $rootDivs = $('div[id^="root"]');

    $rootDivs.removeClass("activate");
    // $rootDivs.eq(index).addClass("activate");
    const currentElevatorItemID = $(this).attr('id'); // get current item ID
    switch (currentElevatorItemID) {
        case 'gene':
            $("#root").addClass("activate");
            break;
        case 'path':
            $("#root1").addClass("activate");
            break;
        case 'ncluster':
            $("#root2").addClass("activate");
            break;
        case 'cellinfo':
            $("#root3").addClass("activate");
            break;
        case 'dys-translation':
            $("#root4").addClass("activate");
            // tooltip hide null correlation
            const root4TooltipObserver = initRoot4TooltipFilter();
            // geneXprotein updata buttons
            initRoot4Enhancements();
            break;
        case 'lixue':
            $("#root5").addClass("activate");
            if (window.ensureLixueIframes) window.ensureLixueIframes();
            break;
    }


    //remove .move 
    const hasActiveDys = $(this).attr('id') === 'dys-translation';
    if (hasActiveDys) {
        $Lixueplay.addClass("move");
    } else {
        $Lixueplay.removeClass("move");
    }

    const hasActivePwy = $(this).attr('id') === 'path';
    if (hasActivePwy && firstRenderPwy) {
        $pwy_descripContainer.addClass("active");
    } else {
        $pwy_descripContainer.removeClass("active");
    }
})

// firstRenderStatus
let spotRender = false;
let onlycellRender = false;

if ($elevatorItems.length > 2) {
    $elevatorItems.not("#ncluster, #cellinfo").on("click", function () {
        const analysisIsOpen = $("#analysis").hasClass("active") && spotRender;
        if (analysisIsOpen) {
            toggleActiveById("spot_ReArea");
        }
    });
    $elevatorItems.filter("#ncluster, #cellinfo").on("click", function () {
        const analysisIsOpen = $("#analysis").hasClass("active") && onlycellRender;
        if (analysisIsOpen) {
            toggleActiveById("onlycell_ReArea");
        }
    });
}

// analysis area shift
function toggleActiveById(id) {
    var $target = $('#' + id);
    if (!$target.hasClass('active')) {
        if (id == "spot_ReArea" && spotRender || id == "onlycell_ReArea" && onlycellRender) {
            $('#spot_ReArea, #onlycell_ReArea').removeClass('active');
            $target.addClass('active');
            resizeAllCharts();
        }
    }
}
/**
 * elevator  end
 */

/**
 * loading2 onload
 */
function waitloading() {
    let ring = document.querySelector(".ring-frame");
    let disc = document.querySelector(".disc-frame");
    let i = 1;
    let num = 200;
    let radius = 150;
    let lim = 4;

    for (i; i < lim; i++) {
        let span = document.createElement("span");
        let disk = document.createElement("span");
        span.setAttribute("class", "ring");
        disk.setAttribute("class", "disc");
        span.style.height = `${i * 20 + num}px`;
        span.style.width = `${i * 20 + num}px`;
        disk.style.animationDelay = `${i - 0.8}s`;
        ring.append(span);
        disc.append(disk);
    }
}
// waitloading()  //cancel #waitloading>section loading2
/**
 * loading2 onload end
 */

/*
  cell statistic 
*/
// tab shift
const $tabs = $("#resultArea_tab > div");
const $Statistics = $("#Statistics");
const $TrackArea = $("#TrackArea");
const $proteinContainer = $("#proteinContainer");

$tabs.on("click", function () {
    const $this = $(this);
    const index = $this.index();

    if ($this.hasClass("active")) return;

    $tabs.removeClass("active");
    $this.addClass("active");

    // Demo videos use preload="none" so they no longer download on page load.
    // Start/pause them only when their tab is visible.
    const roiVideo = document.getElementById("roiDemoVideo");
    const trajVideo = document.getElementById("trajDemoVideo");
    if (roiVideo && index !== 1) roiVideo.pause();
    if (trajVideo && index !== 2) trajVideo.pause();
    if (index === 1 && roiVideo) {
        const playing = roiVideo.play();
        if (playing && playing.catch) playing.catch(function () {});
    }
    if (index === 2 && trajVideo) {
        const playing = trajVideo.play();
        if (playing && playing.catch) playing.catch(function () {});
    }

    // Statistics, Analysis, Proteins
    if (index === 0) {
        $proteinContainer.removeClass("active");
        $TrackArea.removeClass("active");
        $Statistics.addClass("active");
    } else if (index === 1) {
        $Statistics.removeClass("active");
        $TrackArea.removeClass("active");
        $proteinContainer.removeClass("active");
        // elevator status，analysis/spots/onlycell
        if ($elevatorItems.filter('.active').filter('#ncluster, #cellinfo').length) {
            toggleActiveById("onlycell_ReArea");
        } else {
            toggleActiveById("spot_ReArea");
        }
    } else if (index === 2) {
        $Statistics.removeClass("active");
        $TrackArea.addClass("active");
        $proteinContainer.removeClass("active");
    } else if (index === 3) {
        $Statistics.removeClass("active");
        $TrackArea.removeClass("active");
        $proteinContainer.addClass("active");
    }
});

/*
  cell statistic end
*/

/*   animateNumbers
total data from 0 - > final 
*/
let dataReady = { cell: false, spot: false };
let animationTriggered = false;
function checkAllDataReady() {
    if (dataReady.cell && dataReady.spot && !animationTriggered) {
        animationTriggered = true;
        animateNumbers();
    }
}
function checkScroll() {
    const element = $('#counts_area');
    if (element.length === 0) return;

    const elementTop = element.offset().top;
    const scrollTop = $(window).scrollTop();
    const windowHeight = $(window).height();

    // trigger animation
    if (scrollTop > elementTop - windowHeight + 100) {
        checkAllDataReady();
    }
}

$(window).scroll(checkScroll);
checkScroll();

function animateNumbers() {
    $('.number').each(function () {
        $(this).prop('Counter', 0).animate({
            Counter: $(this).text()
        }, {
            duration: 5000,
            easing: 'swing',
            step: function (now) {
                $(this).text(Math.ceil(now));
            }
        });
    });
}
/*
total data from 0 - > final end
*/

/*
* ncluster & 9cellinfo dropdown menu
*/
const $clusterSelect = $('#ClusterMethod_type');
let currentClusterValue = '5';

$clusterSelect.on('change', function () {
    const value = $(this).val(); // jQuery：5/8/12/15
    if (value === currentClusterValue) {
        return;
    }

    currentClusterValue = value;
    switch (value) {
        case '5':
            renderStatisticBoxplot(statisticBoxdata.cluster5);
            break;
        case '8':
            renderStatisticBoxplot(statisticBoxdata.cluster8);
            break;
        case '12':
            renderStatisticBoxplot(statisticBoxdata.cluster12);
            break;
        case '15':
            renderStatisticBoxplot(statisticBoxdata.cluster15);
            break;
    }
});

function enableClusterSelect() {
    $clusterSelect.removeAttr('disabled'); 
}

/*
*    render end text correct
*/
//   fixed spots  /  gene|genes
// Vitessce labels the cell count as "spots"/"genes"; the HistoVirOmics UI
// expects "cells"/"indicators"/"pathways"/"correlations".  With lazy tab
// mounting this has to run again when each tab is mounted, not only once.
function relabelVitessRootText(rootId) {
    if (rootId === 'root1') {
        const $t = $("#root1 .vit-1h3s7ot-infoText");
        if ($t.length < 2) return false;
        $t.eq(1).text($t.eq(1).text().trim().split(' ')[0] + ' pathways');
        return true;
    }
    if (rootId === 'root3') {
        const $t = $("#root3 .vit-1h3s7ot-infoText");
        if ($t.length < 2) return false;
        $t.eq(0).text($t.eq(0).text().trim().split(' ')[0] + ' cells');
        $t.eq(1).text($t.eq(1).text().trim().split(' ')[0] + ' indicators');
        return true;
    }
    if (rootId === 'root4') {
        const $t = $("#root4 .vit-1h3s7ot-infoText");
        if ($t.length < 3) return false;
        $t.eq(2).text($t.eq(2).text().trim().split(' ')[0] + ' correlations');
        return true;
    }
    if (rootId === 'root5') {
        const $t = $("#root5 .vit-1h3s7ot-infoText");
        if ($t.length < 2) return false;
        $t.eq(1).text('origin score');
        return true;
    }
    return true; // root / root2 keep their default labels
}
window.relabelVitessRootText = relabelVitessRootText;

function relabelAllMountedRoots() {
    ['root', 'root1', 'root2', 'root3', 'root4', 'root5'].forEach(function (id) {
        relabelVitessRootText(id);
    });
}

function statisticTextChange() {
    relabelAllMountedRoots();

    finishProgressTo66();
    setTimeout(function () {
        $("#waitloading_container").hide();
    }, 1800); // 1.8s hide

    setTimeout(() => {
        // if (true) console.clear(); 
    }, 500);

    setTimeout(bindEvents, 1000); 

}

function watchStatisticTextChange() {
    // Only the visible Vitessce tab is mounted initially (see rendervite in
    // moduleFunc.js), so wait for that tab rather than for all five hidden
    // views.  This removes several serial zarr-load waits from the overlay.
    const requiredInfoTexts = { root: 2, root1: 2, root2: 1, root3: 2, root4: 2, root5: 1 };
    const checkAndChange = setInterval(() => {
        let activeId = 'root';
        try {
            if (window.__HV_BRIDGE__ && window.__HV_BRIDGE__.activeRootId) {
                activeId = window.__HV_BRIDGE__.activeRootId();
            }
        } catch (e) { }
        const activeEl = document.getElementById(activeId);
        if (!activeEl) return;
        const infoCount = activeEl.querySelectorAll('.vit-1h3s7ot-infoText').length;
        const hasCanvas = !!activeEl.querySelector('canvas');
        const needed = requiredInfoTexts[activeId] || 1;
        const ready = infoCount >= needed && hasCanvas;
        if (ready) {
            setTimeout(statisticTextChange, 200);
            clearInterval(checkAndChange);
        }
    }, 200)
}
/*
* text shift end
*/


// spatial download function
$("#download_slice").on("click", function () {
    const slice = getUrlParams().slice;
    if (slice) {
        window.open("downloadSlice.action?slice=" + encodeURIComponent(slice), '_blank');
    }
});


// echarts render logic
let deProchart = null;
let volcanoChart = null;
let MetabolicChart = null;
let kmChart = null;
// let AreaChart1 = null;
// let AreaChart2 = null;
let BoxChart1 = null;
let BoxChart2 = null;
let BoxChart3 = null;
let BoxChart4 = null;
let BoxChart5 = null;
let BoxChart6 = null;
let BoxChart7 = null;
let BoxChart8 = null;
let BoxChart9 = null;
let Go_Chart = null;
let violinChart = [];
let ProCellCorChart = null;

let BoxChart1_1 = null;
let BoxChart2_2 = null;
let BoxChart3_3 = null;
let BoxChart4_4 = null;
let BoxChart5_5 = null;
let BoxChart6_6 = null;
let BoxChart7_7 = null;
let BoxChart8_8 = null;
let BoxChart9_9 = null;
let AreaChart1_1 = null;
let AreaChart2_2 = null;

let topg25Chart = null;
let topp25Chart = null;
let barcharts = [];
let axischarts = [];

let curvecharts = [];
let statisticBoxcharts = [];
window.addEventListener('resize', function () {
    if (deProchart) deProchart.resize();
    if (volcanoChart) volcanoChart.resize();
    if (MetabolicChart) MetabolicChart.resize();
    if (kmChart) kmChart.resize();
    if (BoxChart1) BoxChart1.resize();
    if (BoxChart2) BoxChart2.resize();
    if (BoxChart3) BoxChart3.resize();
    if (BoxChart4) BoxChart4.resize();
    if (BoxChart5) BoxChart5.resize();
    if (BoxChart6) BoxChart6.resize();
    if (BoxChart7) BoxChart7.resize();
    if (BoxChart8) BoxChart8.resize();
    if (BoxChart9) BoxChart9.resize();
    if (Go_Chart) Go_Chart.resize();
    violinChart.forEach(chart => {
        if (chart) chart.resize();
    });
    if (ProCellCorChart) ProCellCorChart.resize();
    // if (AreaChart1) AreaChart1.resize();
    // if (AreaChart2) AreaChart2.resize();

    if (BoxChart1_1) BoxChart1_1.resize();
    if (BoxChart2_2) BoxChart2_2.resize();
    if (BoxChart3_3) BoxChart3_3.resize();
    if (BoxChart4_4) BoxChart4_4.resize();
    if (BoxChart5_5) BoxChart5_5.resize();
    if (BoxChart6_6) BoxChart6_6.resize();
    if (BoxChart7_7) BoxChart7_7.resize();
    if (BoxChart8_8) BoxChart8_8.resize();
    if (BoxChart9_9) BoxChart9_9.resize();
    if (AreaChart1_1) AreaChart1_1.resize();
    if (AreaChart2_2) AreaChart2_2.resize();


    if (topg25Chart) topg25Chart.resize();
    if (topp25Chart) topp25Chart.resize();
    barcharts.forEach(chart => {
        if (chart) chart.resize();
    });
    axischarts.forEach(chart => {
        if (chart) chart.resize();
    });

    curvecharts.forEach(chart => {
        if (chart) chart.resize();
    });

    statisticBoxcharts.forEach(chart => {
        if (chart) chart.resize();
    });
});
// reflesh chart
function resizeAllCharts() {
    if (deProchart) deProchart.resize();
    if (volcanoChart) volcanoChart.resize();
    if (MetabolicChart) MetabolicChart.resize();
    if (kmChart) kmChart.resize();
    if (BoxChart1) BoxChart1.resize();
    if (BoxChart2) BoxChart2.resize();
    if (BoxChart3) BoxChart3.resize();
    if (BoxChart4) BoxChart4.resize();
    if (BoxChart5) BoxChart5.resize();
    if (BoxChart6) BoxChart6.resize();
    if (BoxChart7) BoxChart7.resize();
    if (BoxChart8) BoxChart8.resize();
    if (BoxChart9) BoxChart9.resize();
    if (Go_Chart) Go_Chart.resize();
    violinChart.forEach(chart => {
        if (chart) chart.resize();
    });
    if (ProCellCorChart) ProCellCorChart.resize();
    // if (AreaChart1) AreaChart1.resize();
    // if (AreaChart2) AreaChart2.resize();

    if (BoxChart1_1) BoxChart1_1.resize();
    if (BoxChart2_2) BoxChart2_2.resize();
    if (BoxChart3_3) BoxChart3_3.resize();
    if (BoxChart4_4) BoxChart4_4.resize();
    if (BoxChart5_5) BoxChart5_5.resize();
    if (BoxChart6_6) BoxChart6_6.resize();
    if (BoxChart7_7) BoxChart7_7.resize();
    if (BoxChart8_8) BoxChart8_8.resize();
    if (BoxChart9_9) BoxChart9_9.resize();
    if (AreaChart1_1) AreaChart1_1.resize();
    if (AreaChart2_2) AreaChart2_2.resize();


    if (topg25Chart) topg25Chart.resize();
    if (topp25Chart) topp25Chart.resize();
    barcharts.forEach(chart => {
        if (chart) chart.resize();
    });
    axischarts.forEach(chart => {
        if (chart) chart.resize();
    });

    curvecharts.forEach(chart => {
        if (chart) chart.resize();
    });

    statisticBoxcharts.forEach(chart => {
        if (chart) chart.resize();
    });
}

window.addEventListener("beforeunload", function () {
    TaskManager.cancelAll();
});
// Coupling / Stress distance submenu: activate the tab, then re-render only
// when the selected distance (or resolution) changed.
function activateDistanceTab(tabId, changed) {
    const rootId = tabId === "dys-translation" ? "root4" : "root5";

    // Reuse the existing elevator click handler to set active classes and
    // initialize the Coupling enhancements.
    $("#" + tabId).trigger("click");

    if (typeof window.activateDistanceVitessRoot === "function") {
        window.activateDistanceVitessRoot(rootId, changed);
    }
    if (window.__HV_BRIDGE__ && window.__HV_BRIDGE__.setActiveRoot) {
        window.__HV_BRIDGE__.setActiveRoot(rootId);
    }
}
