const $container = $("#download-content");
const csvPath = "data/filtered_data_cleaned.csv";

const FIXED_COLUMNS = [
    "Slice Name",
    "Primary Site",
    "Age",
    "Gender",
    "Vital Status",
    "Ajcc Clinical Stage",
    "Metastasis",
    "Lymphatic Invasion",
    "Disease",
    "Survival",
    "Download"
];

const COLUMN_WIDTHS = [
    180,   // 0 Slice Name
    120,   // 1 Primary Site
    70,    // 2 Age
    70,    // 3 Gender
    110,   // 4 Vital Status
    130,   // 5 Ajcc Clinical Stage
    100,   // 6 Metastasis
    120,   // 7 Lymphatic Invasion
    120,   // 8 Disease
    90,    // 9 Survival
    100    // 10 Download
];

d3.csv(csvPath).then(data => {
    if (!data || data.length === 0) {
        $container.html('<div class="alert alert-warning">no data sources temporarily‌</div>');
        return;
    }

    let html = `<table id="sampleTable" class="table table-striped table-bordered" style="width:100%">
      <thead><tr>`;
    FIXED_COLUMNS.forEach((col, index) => {
        const width = COLUMN_WIDTHS[index];
        html += `<th style="width:${width}px">${col}</th>`;
    });
    html += `</tr></thead><tbody>`;

    data.forEach(row => {
        const values = Object.values(row);
        html += `<tr>`;

        for (let i = 0; i < 10; i++) {
            const val = values[i] || "";
            html += `<td title="${val}">${val}</td>`;
        }

        const sliceName = values[0] || "";
        html += `<td>
            <button class="btn-zarr-download" onclick="window.open('module.html?slice=${encodeURIComponent(sliceName)}', '_blank')">
                open
            </button>
            <button class="btn-zarr-download" onclick="window.open('downloadSlice.action?slice=${encodeURIComponent(sliceName)}', '_blank')">
                download
            </button>
            </td>`;
        html += `</tr>`;
    });

    html += `</tbody></table>`;
    $container.html(html);

    $("#sampleTable").DataTable({
        pageLength: 10,
        paging: true,
        ordering: false,
        searching: true,
        autoWidth: false,
        lengthChange: false,
        dom: '<"row"<"col-sm-6"B><"col-sm-6"f>>rtip',
        buttons: [{ extend: 'csv', className: 'btn btn-success btn-sm', text: 'CSV' }],
        language: {
            search: "Search:",
            info: " _PAGE_  / _PAGES_ pages",
            paginate: {
                next: "Next",
                previous: "Last"
            }
        },
        createdRow: function (row, dataRow) {
            const $td = $(row).find("td:first");
            const title = $td.attr("title") || "";
            const $preview = $(`
        <div class="img-preview-box">
            <img src="data/suolve/${encodeURIComponent(title)}.png">
        </div>
        `);
            $td.css("position", "relative");
            $td.append($preview);
        }
    });


}).catch(err => {
    $container.html(`<div class="alert alert-danger">fail to load：${err.message}</div>`);
});