function getSelectedType() {
        return $("#influencerTypes input:checked").val();
    }

    function loadselect1(){
        var filteredData = csvdata.data.filter(d => d.Influencertype===getSelectedType())
        var influencers = Array.from(new Set(filteredData.map(d => d.Influencer)))

        $("#select1").empty()
        if (influencers.length === 0) {
            $("#select1").append("<option value=''>~~No data available~~</option>");
        } else {
            influencers.forEach(influencer => {
                if (influencer) { 
                    $("#select1").append("<option value='" + influencer + "'>" + influencer + "</option>");
                }
            });
            $("#select1").val(influencers[0]).trigger('change.select2');
        }
    }

    function loadselect2(){
        var filteredData = csvdata.data.filter(d => d.Influencertype===getSelectedType()).filter(d => d.Influencer==$("#select1 option:selected").val())
        var Cancers = Array.from(new Set(filteredData.map(d => d.Cancers)))

        $("#select2").empty()
        if (Cancers.length === 0) {
            $("#select2").append("<option value=''>~~No data available~~</option>");
        } else {
            Cancers.forEach(cancer => {
                if (cancer) {
                    $("#select2").append("<option value='" + cancer + "'>" + cancer + "</option>");
                }
            });
            $("#select2").val(Cancers[0]).trigger('change.select2');
        }
    }

    function loadselect3(){
        var filteredData = csvdata.data.filter(d => d.Influencertype===getSelectedType()).filter(d => d.Influencer==$("#select1 option:selected").val()).filter(d => d.Cancers==$("#select2 option:selected").val())
        var Cancertype = Array.from(new Set(filteredData.map(d => d.Cancertype)))

        $("#select3").empty()
        if (Cancertype.length === 0) {
            $("#select3").append("<option value=''>~~No data available~~</option>");
        } else {
            Cancertype.forEach(type => {
                if (type) {
                    $("#select3").append("<option value='" + type + "'>" + type + "</option>");
                }
            });
            $("#select3").val(Cancertype[0]);
        }
    }