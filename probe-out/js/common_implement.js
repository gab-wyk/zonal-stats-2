/* JQUERY INIT */
var interval;

var g_searchStoreResults; // stores the search results
var g_searchQuery = ','; // search query to be re-used for paging

var g_searchMaxPageResults = 10;
var g_currentPage = 1;
var g_searchFromValue = 0; // Value to search from, updated during paging, default 0

var g_coordinateZoomLevel = "AG_SUBURBS"; // Default zoom level for a coordinate search
var _result;

//VD Number of registered voter
var gc_VDNumber = "";
var gc_sessionID = "";

jQuery(document).ready(function () {
   // getVoterSession();

    hideMap();
    makeSearchResultsVisible();

    initAutoComplete();

    $('#searchButton').click(function () {
        hideMap();
        makeSearchResultsVisible();

        g_searchQuery = $("#searchValue").val();
        var response = DoSearch(g_searchQuery);

        return true;
    });
    $("#searchValue").keypress(function (e) {
        if (e.which == 13) {
            $("#searchButton").click();
            return false;
        }
    });
    $("#searchValue").focus();

    resizeDivResultsBody();
    $(window).bind('resize', resizeDivResultsBody);


});

function getVoterSession() {
    $.ajax({
        type: "POST",
        url: "default.aspx/getVoterSession",
        data: "{}",
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        success: function (data) {
            gc_sessionID = data.d.VoterSessionID;
            gc_VDNumber = data.d.VoterVDNumber;
        },
        error: function (xhr) {
            alert(xhr.responseText);
        }
    });
}

function resizeDivResultsBody() {
    var _height = $(window).height();
    var _width = $(window).width();

    //$("#divMapArea").css("height", (_height - 150) + "px");
    $("#divMapArea").css("height", (_height) + "px");
}

function makeSearchResultsVisible() {
    $("#divSearchResults").empty();
    $("#divSearchResults").css("display", "inherit");
}

function hideSearchResults() {
    $("#divSearchResults").css("display", "none");
    $("#divSearchPager").css("display", "none");
}

function makeMapVisible(bMap, bBack) {
    $("#divMapArea").css("display", "inherit");

    if (bMap == 1) {
        $("#clickText").css("display", "inherit");

        $("#clickText").each(function () {
            var elem = $(this);
            interval = setInterval(function () {
                if (elem.css('visibility') == 'hidden') {
                    elem.css('visibility', 'visible');
                } else {
                    elem.css('visibility', 'hidden');
                }
            }, 4000);
        });
    }
    else {
        $("#clickText").css("display", "none");

        $("#clickText").each(function () {
            if (interval) clearInterval(interval);
        });
    }
}

function hideMap() {
    $("#divMapArea").css("display", "none");

    $("#clickText").each(function () {
        if (interval) clearInterval(interval);
    });
}

/*UTILS - START*/
function isNumber(n) { return !isNaN(parseFloat(n)) && isFinite(n); }

function getUrlVars() {
    var vars = [], hash;
    var hashes = window.location.href.slice(window.location.href.indexOf('?') + 1).split('&');
    for (var i = 0; i < hashes.length; i++) {
        hash = hashes[i].split('=');
        vars.push(hash[0]);
        vars[hash[0]] = hash[1];
    }
    return vars;
}
/*UTILS - END*/