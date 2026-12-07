let allData = [], headers = [], filters = {}, numRange = { min: "", max: "" };
let searchText = "";
let isSearching = false;
$("#searchInput").on("input", function () {
    const val = $(this).val().trim().toLowerCase();
    const hasFilter =
        Object.values(filters).some(a => a.length) ||
        numRange.min || numRange.max;

    if (val && hasFilter) {
        $("#clearBtn").click();
    }

    searchText = val;
    isSearching = true;

    applyFilters();
});
d3.csv("data/sample_metadata.csv").then(data => {
    if (!data || data.length === 0) {
        allData = [];
        headers = [];
        renderFilterPanel();
        applyFilters();
        return;
    }
    allData = data;
    headers = Object.keys(data[0]);

    headers.shift(); 
    headers.pop();   

    renderFilterPanel();
    applyFilters(); 

    $("#clearBtn").removeClass("show"); 

});

function renderFilterPanel(data = allData) {
    const container = $("#columnContainer");
    container.empty();

    headers.forEach((header, idx) => {
        const isThird = idx === 1;
        const $col = $(`
                    <div class="column-item" title="${header}">
                        <span class="column-item-text">${header}</span>
                        <svg class="icon icon-arrow">
                            <use xlink:href="#icon-icon-test"></use>
                        </svg>
                    </div>
                `);
        const $arrow = $col.find('.icon-arrow');

        if (!isThird) {
            const values = [...new Set(data.map(r => r[header]))].filter(v => v !== "--" && v);
            if (values.length === 0) {
                return;
            }
            const hasMatch = searchText && values.some(v =>
                v.toString().toLowerCase().includes(searchText)
            );

            const $valList = $(`<ul class="value-items"></ul>`).hide();

            if (hasMatch) {
                $col.addClass("opened");
                $arrow.html('<use xlink:href="#icon-xiangshangshouqi"></use>');
            }
            values.forEach(val => {

                const displayVal = searchText
                    ? highlight(val, searchText)
                    : val;
                const $li = $(`<li>${displayVal}</li>`).data("col", header).data("val", val);
                $li.click(e => {
                    e.stopPropagation();
                    isSearching = false;
                    const c = $li.data("col"), v = $li.data("val");
                    $li.toggleClass("active");
                    if (!filters[c]) filters[c] = [];
                    const i = filters[c].indexOf(v);
                    i === -1 ? filters[c].push(v) : filters[c].splice(i, 1);
                    applyFilters();
                });
                $valList.append($li);
            });

            $col.click(() => {
                $valList.slideToggle(150, () => {
                    const isVisible = $valList.is(":visible");
                    $col.toggleClass("opened", isVisible);
                    if (isVisible) {
                        $arrow.html('<use xlink:href="#icon-xiangshangshouqi"></use>');
                    } else {
                        $arrow.html('<use xlink:href="#icon-icon-test"></use>');
                    }
                });
            });
            container.append($col).append($valList);
            if (hasMatch) {
                setTimeout(() => {
                    $valList.slideDown(150);
                }, 0);
            }
        } else {

            const $col = $(`
                    <div class="column-item" title="${header}(days)">
                        <span class="column-item-text">${header}(days)</span>
                        <svg class="icon icon-arrow">
                            <use xlink:href="#icon-icon-test"></use>
                        </svg>
                    </div>
                `);
            const $arrow = $col.find('.icon-arrow');

            const $num = $(`
                <div class="number-filter">
                    <div class="num-row">
                        <input type="number" id="min" placeholder="min">
                        <span class="split">-</span>
                        <input type="number" id="max" placeholder="max">
                    </div>
                    <button id="applyNumFilter">apply</button>
                </div>
            `);
            $col.click(() => {
                $num.slideToggle(150, () => {
                    const isVisible = $num.is(":visible");
                    $col.toggleClass("opened", isVisible);
                    if (isVisible) {
                        $arrow.html('<use xlink:href="#icon-xiangshangshouqi"></use>');
                    } else {
                        $arrow.html('<use xlink:href="#icon-icon-test"></use>');
                    }
                });
            });
            $num.find("#applyNumFilter").click(() => {
                numRange.min = $("#min").val().trim();
                numRange.max = $("#max").val().trim();
                applyFilters();
            });
            container.append($col).append($num);
        }
    });
}

function applyFilters() {
    let res = [...allData];
    Object.entries(filters).forEach(([c, vs]) => {
        if (vs.length) res = res.filter(r => vs.includes(r[c]));
    });

    if (searchText) {
        const allKeys = Object.keys(allData[0]);

        const excludeCols = [allKeys[2], allKeys[allKeys.length - 1]];

        res = res.filter(row => {
            return allKeys.some(k => {
                if (excludeCols.includes(k)) return false;

                const val = (row[k] || "").toString().toLowerCase();
                return val.includes(searchText);
            });
        });
    }

    const tk = headers[2];
    res = res.filter(r => {
        const v = parseFloat(r[tk]) || 0;
        const min = numRange.min ? parseFloat(numRange.min) : -Infinity;
        const max = numRange.max ? parseFloat(numRange.max) : Infinity;
        return v >= min && v <= max;
    });

    console.log("filtered,", res.length, "slices");


    if (isSearching) {
        renderFilterPanel(res); 
    }

    renderImages(res);
    updateBreadcrumb();

    const hasFilter = Object.values(filters).some(a => a.length) || numRange.min || numRange.max || searchText;

    if (hasFilter) {
        $("#clearBtn").addClass("show");
    } else {
        $("#clearBtn").removeClass("show");
    }
    isSearching = false;
}

function renderImages(data) {
    const gallery = $("#imageGallery");
    gallery.empty();
    $("#rightBlank").empty();

    data.forEach(row => {
        const name = row.sample_name || "";
        if (!name) return;
        const imgSrc = `data/suolve/${name}.png`;
        const card = $(`
            <div class="image-card">
                <img src="${imgSrc}" alt="${name}" class="retry-img" loading="lazy" decoding="async">
                <div class="name">${highlight(name, searchText)}</div>
                </div>
                `);

        $(".retry-img").each(function () {
            const img = this;
            const src = img.src;
            let retries = 0;
            const maxRetries = 3;

            img.onerror = function () {
                if (retries < maxRetries) {
                    retries++;
                    img.src = "";
                    setTimeout(() => { img.src = src; }, 1000);
                } else {
                    img.style.display = "none";
                    img.onerror = null; 
                }
            };
        });


        card.click(() => {
            $("#rightBlank").html(`<img src="${imgSrc}" alt="${name}">`);
        });

        card.dblclick(() => {
            window.open(`module.html?slice=${name}`, '_blank');
        });

        gallery.append(card);
        setTimeout(() => {
            card.addClass("show");
        }, 30);
    });
}

function updateBreadcrumb() {
    const $b = $("#filterBread");
    let list = [];
    Object.entries(filters).forEach(([c, vs]) => vs.length && list.push({ c, t: `${c}: ${vs.join(', ')}` }));

    // age_at_diagnosis: ≥ 12, ≤ 15
    const nt = [];
    if (numRange.min) nt.push(`≥ ${numRange.min}`);
    if (numRange.max) nt.push(`≤ ${numRange.max}`);
    if (nt.length > 0) {
        list.push({ c: headers[2], t: `${headers[2]}: ${nt.join(', ')}` });
    }

    if (!list.length) {
        $b.html('<span style="color:#999">Select filter condition on left</span>');
        return;
    }

    $b.html(list.map(i => `<span class="item" data-col="${i.c}">${i.t}</span>`).join('<span class="split">></span>'));

    $(".filter-bread .item").off("click").on("click", function () {
        const cn = $(this).data("col");
        $(`.column-item[title='${cn}']`).each(function () {
            const $co = $(this), $nx = $co.next();
            if ($nx.is(":hidden")) $nx.slideDown(150, () => $co.addClass("opened"));
        });
    });
}

$("#clearBtn").click(() => {
    filters = {};
    numRange = { min: "", max: "" };

    searchText = "";
    isSearching = true;

    $(".value-items li").removeClass("active");
    $("#min, #max").val("");

    $("#searchInput").val("");

    applyFilters();
});

$(".filter-header").click(() => {
    $(".filter-sidebar").addClass("collapsed");
    $(".result-content").addClass("expanded");
    $("#homeBtn").fadeIn(300);
});

$("#homeBtn").click(() => {
    $(".filter-sidebar").removeClass("collapsed");
    $(".result-content").removeClass("expanded");
    $("#homeBtn").fadeOut(300);
});

$(document).mousemove((e) => {
    const home = $("#homeBtn");
    if (home.is(":hidden")) return;
    const w = $(window).width();
    const x = e.pageX;
    if (x <= w * 0.2) {
        const op = Math.min(1, 0.4 + 0.6 * (1 - x / (w * 0.2)));
        home.css("opacity", op);
    } else {
        home.css("opacity", 0.4);
    }
});

function highlight(text, keyword) {
    if (!keyword) return text;
    const reg = new RegExp(`(${keyword})`, "gi");
    return text.replace(reg, '<span class="hl">$1</span>');
}


renderFilterPanel(allData);
