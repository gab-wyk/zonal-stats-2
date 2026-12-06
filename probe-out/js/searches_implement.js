function initAutoComplete() {
    // $('#searchValue').on('input', function(){
    // $(this).autocomplete({   
    $("#searchValue").autocomplete({
        autoFocus: true,
        source: function (request, response) {
            $.ajax({
                url: g_autocompURL,
                dataType: "jsonp",
                data: {
                    input: request.term
                },
                success: function (data) {
                    $("#divSearchResults").empty();
                    //  hideMap();
                    response($.map(data.predictions, function (item) {
                        return {
                            label: item.description,
                            value: item.seoid
                        }
                    }));
                }
            });

        },
        minLength: 2,
        focus: function (event, ui) {

            event.preventDefault(); // Prevent the default focus behavior.
        },
        select: function (event, ui) {
            event.preventDefault();
            $(this).val(ui.item.label);
            // hideMap();

            $.ajax({
                url: g_searchAttrURL,
                dataType: "jsonp",
                data: {
                    ils_reference: ui.item.value
                },
                success: function (data) {
		    
                    ReceiveAutoCompleteResult(data);
                }
            });

        }
    });

    //});
}

function ReceiveAutoCompleteResult(data) {
    $('#loading').show();
    $("#divSearchResults").empty();
    $.each(data.results, function (i, address) {
        // if ((address.types[0] == "street_number" || address.types[0] == "site" || address.types[0] == "building") && (address.confidence == "1" || address.confidence == "2")) {
        if (address.geometry.location.lng !== "") {
            var _latlon = address.geometry.location.lng + "," + address.geometry.location.lat;
            //old var response = DoVotingStationSearch(0, _latlon, address);
            $("#linkclear3").css("display", "Inline");
            //document.getElementById("dvResultsSearch").style.display = '';
            //document.getElementById("divShowresults").style.display = '';

            var response = DoVotingStationSearchforNewDelim(0, address.geometry.location.lat, address.geometry.location.lng, address);
        } else {
            //No results message
            WriteNoResults();
        }
    });
    document.body.style.cursor = "default";
}

function getEvendIdByYear(year)
{
    var EEID=null;
    if(year=='2016')
    {
        EEID = g_2016;
    }
    if(year=='2011')
    {
        EEID = g_2011;
    }
    if(year=='2006')
    {
        EEID = g_2006;
    }
    if(year=='2000')
    {
        EEID = g_2000;
    }

    return EEID;
}

var DoVotingStationSearchforNewDelim = function (bMap, lat, lon, address) {
    var selectedVD = "";
    var MunicID = "";
    var WardID = "";
    var EEID=getEvendIdByYear($('#MainContent_HiddenYear').val())
    var String = {};


    $.ajax({
        url: g_DelimURL + "/GetVDNumber",
        dataType: "jsonp",
       
        data: {
            longitude: lon,
            latitude: lat,
            EEid: EEID
        },
        error: function (jqXHR, textStatus, errorThrown) {
            var string=error;
        },
        success: function (data) {
          
            PopulateAddress(0, data, selectedVD);
          },
        
    });
}

function PopulateAddress(bMap, address, selectedVD) {
   // $("#dvResultsSearch").empty();
   
    $("#dvNoResults").css("display", "none");
    if (address != null) {
        var sStrNr = "";
        var sStrName = "";
        var sSuburb = "";
        var sCity = "";
        var sProv = "";
        var sVDNum = selectedVD;
        $('#MainContent_HiddenFindResult').val("No")
        $('#MainContent_HiddenAddressSearch').val("No")
        $('#txtIDNumber').val("");
        if (address.VDNumber !== null) {
            // var _resultDiv = $("<div><b>My Voting District :</b> <a href=" + "#" + "  onclick=" + "showVDWithControl('" + selectedVD + "');>" + selectedVD + "</a></div>");
            $("#divShowresults").empty();
            // $("#divShowresults").append(_resultDiv);
           
            //$("#MainContent_lblVd").val(selectedVD);     

            document.getElementById("MainContent_lblVd").innerText = address.VDNumber;
            document.getElementById("MainContent_lblMunic").innerText = address.Municipality;
            document.getElementById("MainContent_lblWard").innerText = address.Ward;
            $('#ddlProvince').val(address.ProvinceID);

            $('#MainContent_HiddenUserProvinceID').val(address.ProvinceID);

            $('#MainContent_HiddenUserMunicID').val(address.MunicipalityID);
            //$('#MainContent_HiddenUserMunicID').val(address.MunicipalityID);

            $('#MainContent_HiddenProvinceID').val(address.ProvinceID);
            $('#MainContent_HiddenVDNumber').val(address.VDNumber);
            $('#MainContent_HiddenWardID').val(address.Ward);
            $('#MainContent_HiddenMunicName').val(address.Municipality);

            // LoadResults(0);
            $('#MainContent_HiddenFindResult').val("Yes")
            $('#MainContent_HiddenAddressSearch').val("Yes")

            // $("#linkclear3").css("display", "Inline");

            ServerLoad();
        }
        else
        {
            document.getElementById("lblnoresults").innerText = "Cannot find a voting district for the address entered. Please check your information and try again. Alternatively search results by ID Number.";
            
            $("#dvResultsSearch").css("display", "none");
            $("#dvNoResults").css("display", "inline");
            
        }
       
    }
    else {
        WriteNoResults();
    }  
	 $('#loading').hide();
}

function confirmAddressNAD(selectedVD, StrNr, StrName, Suburb, Town, ProvinceID, Province, Lng, Lat) {
    var addressData = {
        "VoterSessionID": gc_sessionID,
        "VoterVDNumber": gc_VDNumber,
        "MapVoterVDNumber": selectedVD,
        "StreetNumber": StrNr,
        "StreetName": StrName,
        "Suburb": Suburb,
        "Town": Town,
        "ProvinceID": ProvinceID,
        "Province": Province,
        "fLongitude": Lng,
        "fLatitude": Lat
    };

    $.ajax({
        type: "POST",
        url: "http://iecnt4008/content/pages/forvoters/specialvote-application.aspx/getAddressResults",
        //url: "specialvote-application.aspx/getAddressResults",
        data: JSON.stringify(addressData),
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        processData: true,
        success: function (data, status, jqXHR) {
            alert("success..." + status);
            window.location.href = "http://iecnt4008/content/pages/forvoters/specialvote-application.aspx";
        },
        error: function (xhr) {
            alert('error');
            window.location.href = "http://iecnt4008/content/pages/forvoters/specialvote-application.aspx";
        }
    });
}

function cancelSearch() {
    hideMap();
    makeSearchResultsVisible();
    $("#searchValue")[0].value = "";
    $("#searchValue").focus();
}

function showOnMap(bMap, addrType, lng, lat, addrId) {
    var buttonValue = "";
    buttonValue = $("#mapButton").val();

    switch (buttonValue) {
        case "Show Map":
            $('#mapButton').prop('value', 'Hide Map');

            makeMapVisible(bMap, 0);
            loadMap("oramap", bMap);
            zoomToPoint(addrType, lng, lat, addrId);

            $("#legendButton").css("display", "inherit");
            break;
        case "Hide Map":
            $('#mapButton').prop('value', 'Show Map');

            hideMap();

            $("#legendButton").css("display", "none");
            break;
    }

    return;
}

var DoSearch = function (inputVals) {
    document.body.style.cursor = "wait";
    $.ajax({
        url: g_searchURL + "",
        dataType: "jsonp",
        data: {
            ils_location: g_searchQuery,
            indent: true,
            ils_groups: "geometry",
            ils_result_start: g_searchFromValue,
            ils_result_count: g_searchMaxPageResults
        },
        success: function (data) {
            if (data.status != "ZERO_RESULTS") {
                ReceiveAddressResults(data);
            } else {
                WriteNoResults();
            }
        }
    });
};

function ReceiveAddressResults(data) {
    $("#divSearchResults").empty();
    g_searchStoreResults = null;

    if (data != null && data.results != null && data.results.length > 0) {
        if (data.results.length == 1) {
            $.each(data.results, function (i, address) {
                if ((address.types[0] == "street_number" || address.types[0] == "site" || address.types[0] == "building") && (address.confidence == "1" || address.confidence == "2")) {
                    var _latlon = address.geometry.location.lng + "," + address.geometry.location.lat;
                    var response = DoVotingStationSearch(0, _latlon, address);
                } else {
                    //No results message
                    WriteNoResults();
                }
            });
        } else {
            //No results message
            WriteNoResults();
        }
    } else {
        WriteNoResults();
    }
    document.body.style.cursor = "default";
}

var DoVotingDistrictSearch = function (bMap, latlon) {

    $.ajax({
        url: g_DelimURL + "/vssummary",
        dataType: "jsonp",
        data: {
            vdnumber: "",
            location: latlon
        },
        success: function (data) {
            if (data.success) {
                ReceiveVotingDistrictSearch(bMap, latlon, data);
            }
        }
    });
}

function ReceiveVotingDistrictSearch(bMap, latlon, data) {
    $("#divSearchResults").empty();
    if (data != null && data.result != null && data.result.length > 0) {
        $.each(data.result, function (i, votingstation) {
            if (i == 0)
                $("#divSearchResults").empty();

            var htmlString = "<DIV id=\"divVotingStationResultsHeading\" >"
            htmlString += "<table style=\"width: 100%\">";
            htmlString += "<tr class=\"VStrHead\"><td colspan=\"2\" height=\"30\">Your physical address is:</td></tr>";
            htmlString += "<tr><td class=\"VSResultLabel\">Number:</td><td class=\"VSResult\"><input class=\"enterValue\" id=\"sStrNr\" type=\"text\" /></td></tr>";
            htmlString += "<tr><td class=\"VSResultLabel\">Street Name:</td><td class=\"VSResult\"><input class=\"enterValue\" id=\"sStrName\" type=\"text\" /></td></tr>";
            htmlString += "<tr><td class=\"VSResultLabel\">Suburb/Village:</td><td class=\"VSResult\"><input class=\"enterValue\" id=\"sSuburb\" type=\"text\" /></td></tr>";
            htmlString += "<tr><td class=\"VSResultLabel\">City/Tribal Authority:</td><td class=\"VSResult\">" + votingstation.Town + "</td></tr>";
            htmlString += "<tr><td class=\"VSResultLabel\">Province:</td><td class=\"VSResult\">" + votingstation.Province + "</td></tr>";
            //VD Number passed from previous page
            //NOTE: VD Number user clicked
            htmlString += "<tr><td class=\"VSResultLabel\">Voting District:</td><td class=\"VSResult\">" + votingstation.VDNumber + "</td></tr>";
            htmlString += "<tr><td class=\"VSResultLabel\">Latlong:</td><td class=\"VSResult\">" + latlon + "</td></tr>";
            htmlString += "</table>";
            htmlString += "</div>";

            htmlString += "<div><input class=\"confirmButton\" type=\"button\" value=\"Confirm Address\" onClick=\"confirmAddressSearch()\" />&nbsp;";
            htmlString += "<input class=\"confirmButton\" type=\"button\" value=\"Cancel\" onClick=\"cancelSearch()\" />&nbsp;";

            $("#divSearchResults").append(htmlString);
        });
    }
    else {
        var _resultDiv = $("<div><span class='VStrHead'>No results were returned</span></div>");
        $("#divSearchResults").empty();
        $("#divSearchResults").append(_resultDiv);
    }
    $("#divSearchResults").css("display", "inherit");
    document.body.style.cursor = "default";
}

//function confirmAddressSearch() {
//    alert("Send address fields to Special Votes main app");
//}


function WriteNoResults() {
    //var sMsg = "Oops! We do not have the exact physical address provided.  For further assistance, please call our Contact Centre on 0800118000 or go to your <a class=\"contactLink\" href=\"http://www.elections.org.za/content/About-Us/Contact/\" target=\"blank\"> local IEC office</a>.";
    var sMsg = "no results found! ";
    var _resultDiv = $("<div><span class='NotFoundLabel'>" + sMsg + "</span></div>");
    $("#divSearchResults").empty();
    $("#divSearchResults").append(_resultDiv);
    document.body.style.cursor = "default";
}

function ClearResultsArea() {
    $("#divSearchResults").empty();
}

function loadOnMap(bMap, searchNumber, latlon) {
    makeMapVisible(bMap, 0);
    loadMap("oramap", bMap);
    setFeatureScope(searchNumber, latlon);
}