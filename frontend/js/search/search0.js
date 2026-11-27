// no remember scroll position
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

var csvdata = {}
$(document).ready(function () {
    $("html, body").scrollTop(0)
    $("#result").hide()
    $("html, body").addClass("isScroll")
    // seclect start
    $("#select1, #select2, #select3").select2({
        placeholder: "--Please choose--",
        allowClear: false,
        width: '100%',
        dropdownAutoWidth: true
    })
    d3.csv("data/csv/test.csv").then(function (data) {
        console.log("Data loaded successfully, length of data is" + data.length)
        console.log(data[1])
        //{Cancers: "Cervical Cancer",Cancertype: "CESC",Influencer: "CCR5",Influencertype: "Gene"}
        csvdata.data = data

        loadselect1()
        loadselect2()
        loadselect3()
    }).catch(function (error) {
        console.error('Error loading the CSV file:', error)
    })
    console.log(csvdata)

    $("#influencerTypes input").change(loadselect1)
    $("#select1").change(loadselect2)
    $("#select2").change(loadselect3)
    // seclect end

    // input light start
    // use event delegation , dynamic add elements
    $(document).on('click', '.select2-search__field', function (e) {
        $(this).parent().addClass("floatray")
        e.stopPropagation() 
    })

    $(document).on('click', function (e) {
        if (!$(e.target).closest('.select2-search__field').length) {
            $('.select2-search__field').parent().removeClass("floatray")
        }
    })
    // input light end

    // ripple part start
    try {
        $('#ripple').ripples({
            resolution: 2048,
            dropRadius: 10, //px
            perturbance: 0.02,
            interactive: true
        })
    }
    catch (e) {
        $('.error').show().text(e)
    }
    // ripple part end

    // result part start
    $("button[type = 'submit']").click(function () {
        $("html, body").removeClass("isScroll")
        $("#result").show()
    })
    // result part end
})

// recover reflash default scroll position
$(window).on('beforeunload', function () {
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'auto';
    }
});
