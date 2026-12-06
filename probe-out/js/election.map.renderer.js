var basemapURL = "https://maptile.lockdownit.co.za/{z}/{x}/{y}.png";

function mobileClick(id, pointName, mapType, name, partyId) {
    electionMap.executeClick(id, pointName, eMap.ReturnFunction, mapType, name, partyId);
    $("#Mobilebuttons").html("");
    console.log(id);
}
var eMap = null;
var label = null;
var electionType = '';
$('#updateLegend').click(function (e) {
    var chart = Highcharts.charts[Highcharts.charts.length - 1];
    var legend = chart.legend;

    if (legend.display) {
        legend.group.hide();
        legend.box.hide();
        legend.display = false;
    } else {

        legend.group.show();
        legend.box.show();
        legend.display = true;
    }
});
$('#showInfo').click(function (e) {
    var chart = Highcharts.charts[Highcharts.charts.length - 1];
    var legend = chart.legend;
    if (label == null) {
        if (electionType == 'lge')
            var infoText = '<b>Support –</b> Party Ward & PR votes as a percentage of total valid votes<br/><b>Seats –</b> Number of seats won<br/><b>Votes –</b> Party Ward & PR votes<br/><b>Council –</b> A municipal council is the local government of a municipality';
        else
            var infoText = '<b>Support –</b> Party Ward & PR votes as a percentage of total valid votes<br/><b>Wards –</b> Number of wards won<br/><b>Votes –</b> Party Ward & PR votes<br/><b>Council –</b> A municipal council is the local government of a municipality';

        label = chart.renderer.label(infoText, 10, 10)
            .css({
                fontSize: '12px',
                width: getWidth(legend) + 'px'
            })
            .attr({
                fill: '#fff',
                padding: 8,
                r: 5,
                zIndex: 6,
                stroke: '#909090',
                'stroke-width': 1,
            })
            .add();
    } else {
        label.destroy();
        label = null;
    }

});
function getWidth(legend) {
    if (legend.display) {
        var width = $("#mapbanner1").width() - 100;
    } else {
        var width = $("#mapbanner1").width();
    }
    return width;
}
function numberWithCommas(x) {
    x = String(x);
    var pattern = /(-?\d+)(\d{3})/;
    while (pattern.test(x))
        x = x.replace(pattern, "$1,$2");
    return x;
}
function truncate(n, useWordBoundary) {
    var isTooLong = this.length > n,
        s_ = isTooLong ? this.substr(0, n) : this;
    //s_ = (useWordBoundary && isTooLong) ? s_.substr(0, s_.lastIndexOf(' ')) : s_;
    return isTooLong ? s_ + '&hellip;' : s_;
};

function electionMapView(overview) {
    // Match the tiled preview: fit the current boundaries, not all result layers.
    var bounds = turf.bbox(overview);
    return {
        projection: { name: 'WebMercator' },
        fitToGeometry: {
            type: 'MultiPoint',
            coordinates: [[bounds[0], bounds[1]], [bounds[2], bounds[3]]]
        },
        padding: 24,
        maxZoom: 19
    };
}

function RenderVotesMap(ElectionMap, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId) {
    electionType = 'lge';
    colorAxis.push({
        from: 8888,
        to: 8888,
        name: "No Result",
        color: "#fff",
        title: ""
    });
    if (ElectionMap.currentYear == 2000 || ElectionMap.currentYear == 2006) {
        colorAxis.push({
            from: 9999,
            to: 9999,
            name: "No Ward",
            color: "#c3c4d5",
            title: "No Ward",
        });
        colorAxis.push({
            from: 7777,
            to: 7777,
            name: "DMA",
            color: "#c3c4d5",
            title: "DMA",
        });
    }

    eMap = ElectionMap;
    var name = '';
    try {
        if (top.Name == 'National') {
            name = 'South Africa';
            $("#chkhd").show();
        }
        else {
            name = top.Name;
            $("#chkhd").hide();
        }
    } catch (err) { }
    var infoborder = '1';
    if (overviewJoin1 == "MunicId") {
        infoborder = '1.5';
    }
    if (overviewJoin1 == "PklWardID") {
        infoborder = '1';
    }
    if (overviewJoin1 == "VDNumber") {
        infoborder = '0.5';
    }
    var _partyName = "";
    if (partyId > 0) {
        for (p = 0; p < ElectionMap.partyList.length; p++) {
            if (ElectionMap.partyList[p].ID == partyId) {
                _partyID = p;
                _partyName = ElectionMap.partyList[p].Name;
            }
        }
    }
    var nationalhtml = ""
    nationalhtml = "<h4 class='MapTitle' style=''><b></b> " + name + " - Leading Party</h4>";
    if (partyId > 0) {
        nationalhtml = "<h4 class='MapTitle'><b></b> " + _partyName + " - Party Support</h4>";
    }

    if (electionMap.getPreviousLevel().level == "Munic") {
        nationalhtml = "<h4 class='MapTitle' ><b></b> " + name + " - Leading Party</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b> " + _partyName + " - Party Support</h4>";
        }
    }
    if (electionMap.getPreviousLevel().level == "Ward") {
        nationalhtml = "<h4  class='MapTitle' ><b></b> VD - " + name + " - Leading Party</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b>" + _partyName + " - Party Support</h4>";
        }
    }
    try {
        if (partyId > 0 && overviewdata.length == 0) {

            nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>";
        }
    }
    catch (err) { nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>"; }

    nationalhtml += "<div class='wrapper col-xs-12' style='display:inline-block;'>";
    try {
        if (top.FirstParty.TotalValidVotes == 0) {
            nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
            nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
            nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

            nationalhtml += "</div>";
        }

        else {
            if (top.FirstParty.length != 0) {
                var color = "";
                for (i = 0; i < ElectionMap.partyList.length; i++) {
                    if (ElectionMap.partyList[i].Name == top.FirstParty.partyName) {
                        color = ElectionMap.partyList[i].sWebColour;
                    }
                }
                var short = truncate.apply(top.FirstParty.partyName, [5, true]);

                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.FirstParty.partyName + "'>" + short + "</a></div></div>";
                nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.FirstParty.per + "%</div></div>";
                nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.CouncilsWon + "</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                nationalhtml += "</div>";
            }
            try {
                if (top.SecondParty.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.SecondParty.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.SecondParty.partyName, [5, true]);
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.SecondParty.partyName + "'>" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.SecondParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
            try {
                if (top.Other.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.Other.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.Other.partyName, [5, true]);
                    nationalhtml += "<div class='col-lg-4 col-md-4 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px;!importantpadding-right:2px;!important' >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.Other.partyName + "'>" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.Other.per + "%</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.Other.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }

        }
    }
    catch (err) {
        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
        nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

        nationalhtml += "</div>";
    }
    nationalhtml += "</div>";
    var btnHtml = "";

    $("#buttons").html(btnHtml);
    $("#mapbanner").html(nationalhtml);
    $('#liquid').liquidcarousel({
        height: 80, duration: 100
        , hidearrows: true
    });
    geojson = Highcharts.geojson(highlight, 'map');
    var _series = []

    $('#mapOpacity').on('input', function () {
        ElectionMap.opacityLevel = Number(this.value) / 100;

        $('#opacityValue').text(this.value + '%');

        var chart = $('#' + ElectionMap.DivName).highcharts();

        if (chart) {
            var leaderSeries = chart.get('leaderData');

            if (leaderSeries) {
                leaderSeries.update({
                    opacity: ElectionMap.opacityLevel,
                    states: {
                        inactive: {
                            enabled: false
                        },
                        hover: {
                            opacity: ElectionMap.opacityLevel
                        }
                    }
                });
            }
        }
    });

    _series.push({
        type: 'tiledwebmap',
        name: 'Protomaps South Africa',
        provider: {
            url: basemapURL
        },
        showInLegend: false
    });

    //ElectionMap.Animate = false;
    _series.push({
        id: 'leaderData',
        animation: ElectionMap.Animate,
        mapData: highlight,
        data: highlightdata,
        joinBy: [highlightjoin1, highlightjoin2],
        name: 'Leader data',
        borderColor: ElectionMap.Settings.presentationBorder.color,
        borderWidth: ElectionMap.Settings.presentationBorder.width,
        nullColor: "#fff",
        opacity: ElectionMap.opacityLevel,
        showInLegend: true,
        states: {
            inactive: {
                enabled: false
            },
            hover: {
                opacity: ElectionMap.opacityLevel
            }
        }
    });
    _series.push({
        animation: ElectionMap.Animate,
        data: overviewdata,
        color: 'transparent',
        mapData: overview,
        joinBy: [overviewJoin1, overViewJoin2],
        name: 'province',
        borderColor: ElectionMap.Settings.infoBorder.color,
        borderWidth: infoborder,

        nullColor: '#fff',
        states: {
            hover: {
                color: ElectionMap.Settings.hover.color,
                borderColor: ElectionMap.Settings.hover.borderColor,
                borderWidth: ElectionMap.Settings.hover.borderWidth,
                enabled: ElectionMap.Settings.hover.enable,
                opacity: ElectionMap.opacityLevel
            }
        }, point: {
            events: {
                click: function (e) {

                    if (!Modernizr.touch || this.state == 'selected') {
                        if (electionMap.getPreviousLevel().level != "vd") {
                            electionMap.executeClick(e.point[pointId], pointName, ElectionMap.ReturnFunction, 2, e.point.Name, partyId);
                        }
                    }
                    this.state = 'selected';

                }
            }
        },
    });
    if (!ElectionMap.initLegend) {
        ElectionMap.Settings.legend.enabled = false;
    }
    var ca = {
        dataClasses: colorAxis,
    }
    if (partyId != null) {

        if (!ElectionMap.initLegend) {
            ca = {
                dataClasses: ElectionMap.PartySupportColorAxis()
            }
        }
        else {
            ca = {
                min: 0,
                max: 100,
                minColor: "rgb(206,255,231)",
                maxColor: "rgb(96,0,192)",
                stops: [
                           [0.1, "rgb(166,255,210)"],

                           [0.5, "rgb(140,218,255)"],
                           [1, "rgb(96,0,192)"],

                ]
            }
        }
    }

    


    $('#' + ElectionMap.DivName).highcharts('Map', {

        title: {
            text: ' '
        },
        colorAxis: ca,
        chart: {
            animation: false,
            backgroundColor: ElectionMap.Settings.chart.backgroundColor,
            margin: 0
        },
        mapView: electionMapView(overview),
        credits: {
            enabled: true,
            text: 'Highcharts.com | © OpenStreetMap contributors | Protomaps',
            href: 'https://www.openstreetmap.org/copyright'
        },
        plotOptions: {
            map: {
                events: {
                    mouseOut: function () {
                        $("#mapbanner").html(nationalhtml);
                        $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                    }

                }
            }
        },
        mapNavigation: {
            enabled: ElectionMap.Settings.mapNavigation.enabled,
            buttonOptions: {
                verticalAlign: 'bottom',
                x: 10,
                y: 50,
            }
        },
        exporting: {

        },
        tooltip: {
            backgroundColor: {
                linearGradient: [0, 0, 0, 60],
                stops: [
                    [0, '#FFFFFF'],
                    [1, '#ccc']
                ]
            },
            borderWidth: 1,
            borderColor: '#AAA',
            borderRadius: 5,
            padding: 0,

            animation: ElectionMap.Settings.tooltip.animation,
            enabled: ElectionMap.Settings.tooltip.enabled,
            hideDelay: ElectionMap.Settings.tooltip.hideDelay,
            shadow: true,
            useHTML: true,
            pointFormat: "{point.Name}",
            formatter: function () {


                var html = "";
                html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Leading Party</h4>";
                if (partyId > 0) {
                    html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Party Support</h4>";
                }
                if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                    $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"><span/>");
                }
                if (overviewJoin1 == "VDNumber") {
                    html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + " - Leading Party</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + "- Party Support</h4> ";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                if (overviewJoin1 == "PklWardID") {
                    html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Leading Party</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Party Support</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in'  style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                html += " <div class='wrapper  col-xs-12' style='display:inline-block;'>";

                if (this.point.FirstParty.TotalValidVotes == 0) {
                    html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
                    html += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
                    html += "</div>";
                }
                else {
                    try {
                        if (this.point.FirstParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.FirstParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }

                            var short = truncate.apply(this.point.FirstParty.partyName, [6, true]);


                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.FirstParty.per + "%</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";



                        }
                    } catch (err) { }
                    try {
                        if (this.point.SecondParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.SecondParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.SecondParty.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.SecondParty.per + "%</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";

                        }
                    } catch (err) { }
                    try {
                        if (this.point.Other.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.Other.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.Other.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.Other.per + "%</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                            html += "</div>";
                        }
                    }
                    catch (err) { }
                }
                html += "</div>";


                $("#mapbanner").html(html);
                $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                if (overviewJoin1 == "MunicId") {
                    var name = this.point.Name.split(" - ");
                    return '<span style="padding:4px;">' + name[0] + '</span>';
                }
                if (overviewJoin1 == "PklWardID") {

                    return '<span style="padding:4px;">Ward - ' + this.point.Name + '</span>';
                }
                if (overviewJoin1 == "VDNumber") {

                    return '<span style="padding:4px;">VD - ' + this.point.Name + '</span>';
                }
                else {
                    return '<span style="padding:4px;">' + this.point.Name + '</span>';
                }
            },

            // '<b>{point.Party}</b> ' +		   '{point.per}% <br/> Total Valid Votes:{point.TotalValidVotes}',
        },
        legend: {
            symbolRadius: 0,
            layout: 'vertical',
            align: 'right',
            verticalAlign: 'top',
            backgroundColor: '#F9F9F9',
            enabled: ElectionMap.Settings.legend.enabled,
            y: 0,
            padding: 6,
            navigation: {
                activeColor: '#3E576F',
                animation: true,
                arrowSize: 12,
                inactiveColor: '#CCC',
                style: {
                    fontWeight: 'bold',
                    color: '#333',
                    fontSize: '12px'
                }
            }
        },
        animate: {
            enabled: ElectionMap.Animate
        },
        series: _series,


    }, function (chart) {
        try {
            MapCompleted();
        }
        catch (err) { }

    });
    //var t = "<div id=\"chkhd\" style=\"width: 100px; display: none;\"><input id=\"chkdetail\" style=\"margin-right: 5px; vertical-align: top;\" onclick=\"electionMap.changeHighDetail()\" type=\"checkbox\">Detail |</div> View map by | <select id=\"cbMapType\" style=\"border: currentColor; border-image: none; color: rgb(183, 185, 184);\" onchange=\"electionMap.changeMap()\"><option id=\"optVotes\" value=\"VOTES\" selected=\"selected\">Votes</option><option id=\"optSeats\" value=\"SEATS\">Seats</option><option id=\"optCouncil\" value=\"COUNCIL\">Councils</option></select>";
    //$("#mapTypeSelect")[0].innerHTML = t;
    //$("#mapTypeSelect").show();
    $("#mapTypeSelect").show();
    $("#byMapTypeSelect").hide();
    if ($("#mapDivBC").html().indexOf("VD -") != -1 || $("#mapDivBC").html().indexOf("Ward") != -1) {
        $("#optCouncil").hide();
        $("#optSeats").show();
    }
    else {
        $("#optCouncil").show();
        $("#optSeats").show();
    }
    if ($("#mapbanner").html().indexOf("VD -") != -1) {
        $("#optSeats").hide();
    }
    else {
        $("#optSeats").show();
    }
    //var chart = Highcharts.charts[Highcharts.charts.length - 1];
    //$(chart.legend.allItems).each(function (i, slice) {
    //    $(slice.legendSymbol.element).attr('stroke-width', '1');
    //    $(slice.legendSymbol.element).attr('stroke', 'black');
    //});

    var chart = Highcharts.charts[Highcharts.charts.length - 1];

    if (chart && chart.legend && chart.legend.allItems) {
        $(chart.legend.allItems).each(function (i, slice) {
            if (slice.legendSymbol && slice.legendSymbol.element) {
                $(slice.legendSymbol.element)
                    .attr('stroke-width', '1')
                    .attr('stroke', 'black');
            }
        });
    }   
}

function RenderWardMap(ElectionMap, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId) {
    electionType = 'lge';
    colorAxis.push({
        from: 8888,
        to: 8888,
        name: "No Result",
        color: "#fff",
        title: ""
    });
    if (ElectionMap.currentYear == 2000 || ElectionMap.currentYear == 2006) {
        colorAxis.push({
            from: 9999,
            to: 9999,
            name: "No Ward",
            color: "#c3c4d5",
            title: "No Ward",
        });
        colorAxis.push({
            from: 7777,
            to: 7777,
            name: "DMA",
            color: "#c3c4d5",
            title: "DMA",
        });
    }
    $("#chkhd").hide();
    eMap = ElectionMap;
    var name = '';
    if (top.Name == 'National') {
        name = 'South Africa';
    }
    else {
        name = top.Name;
    }

    var infoborder = '2';
    if (overviewJoin1 == "MunicId") {
        infoborder = '1.5';
    }
    if (overviewJoin1 == "PklWardID") {
        infoborder = '1';
    }
    if (overviewJoin1 == "VDNumber") {
        infoborder = '0.5';
    }
    var _partyName = "";
    if (partyId > 0) {
        for (p = 0; p < ElectionMap.partyList.length; p++) {
            if (ElectionMap.partyList[p].ID == partyId) {
                _partyID = p;
                _partyName = ElectionMap.partyList[p].Name;
            }
        }
    }
    var nationalhtml = ""
    nationalhtml = "<h4 class='MapTitle' style=''><b></b> " + name + "</h4>";
    if (partyId > 0) {
        nationalhtml = "<h4 class='MapTitle'><b></b> " + _partyName + " - Party Support</h4>";
    }

    if (electionMap.getPreviousLevel().level == "Munic") {
        nationalhtml = "<h4 class='MapTitle' ><b></b> Ward - " + name + "</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b> Ward - " + _partyName + " - Party Support</h4>";
        }
    }
    if (electionMap.getPreviousLevel().level == "Ward") {
        nationalhtml = "<h4  class='MapTitle' ><b></b> VD - " + name + "</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b> VD - " + _partyName + " - Party Support</h4>";
        }
    }
    if (partyId > 0 && overviewdata.length == 0) {

        nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>";
    }

    nationalhtml += "<div class='wrapper col-xs-12' style='display:inline-block;'>";
    try {
        if (top.FirstParty.WardSeatsWon == 0) {
            nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
            nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
            nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
            nationalhtml += "</div>";
        }
        else {
            if (top.FirstParty.length != 0) {
                var color = "";
                for (i = 0; i < ElectionMap.partyList.length; i++) {
                    if (ElectionMap.partyList[i].Name == top.FirstParty.partyName) {
                        color = ElectionMap.partyList[i].sWebColour;
                    }
                }
                var short = truncate.apply(top.FirstParty.partyName, [6, true]);
                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.FirstParty.partyName + ">" + short + "</a></div></div>";
                nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.CouncilsWon + "</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.per + "%</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                nationalhtml += "</div>";


            }
            try {
                if (top.SecondParty.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.SecondParty.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.SecondParty.partyName, [6, true]);
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.SecondParty.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";
                }
            } catch (err) { }
            try {
                if (top.Other.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.Other.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.Other.partyName, [6, true]);
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.Other.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.Other.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.Other.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
        }
    }
    catch (err) {
        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
        nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

        nationalhtml += "</div>";
    }
    nationalhtml += "</div>";
    var btnHtml = "";


    btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li ><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li class='active'><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";

    $("#buttons").html(btnHtml);
    $("#mapbanner").html(nationalhtml);
    var ca = {
        dataClasses: colorAxis,
    }
    if (partyId != null && top.Name == 'National') {
        ca = {
            min: 0,
            max: 100,
            minColor: "rgb(206,255,231)",
            maxColor: "rgb(96,0,192)",
            stops: [
                       [0.1, "rgb(166,255,210)"],

                       [0.5, "rgb(140,218,255)"],
                       [1, "rgb(96,0,192)"],

            ]
        }
    }
    $('#liquid').liquidcarousel({
        height: 80, duration: 100
        , hidearrows: true
    });
    geojson = Highcharts.geojson(highlight, 'map');
    var _series = []

    $('#mapOpacity').on('input', function () {
        ElectionMap.opacityLevel = Number(this.value) / 100;

        $('#opacityValue').text(this.value + '%');

        var chart = $('#' + ElectionMap.DivName).highcharts();

        if (chart) {
            var leaderSeries = chart.get('leaderData');

            if (leaderSeries) {
                leaderSeries.update({
                    opacity: ElectionMap.opacityLevel,
                    states: {
                        inactive: {
                            enabled: false
                        },
                        hover: {
                            opacity: ElectionMap.opacityLevel
                        }
                    }
                });
            }
        }
    });

    _series.push({
        type: 'tiledwebmap',
        name: 'Protomaps South Africa',
        provider: {
            url: basemapURL
        },
        showInLegend: false
    });

    _series.push({
        id: 'leaderData',
        animation: ElectionMap.Animate,
        mapData: highlight,
        data: highlightdata,
        joinBy: [highlightjoin1, highlightjoin2],
        name: 'Leader data',
        borderColor: ElectionMap.Settings.presentationBorder.color,
        borderWidth: ElectionMap.Settings.presentationBorder.width,
        nullColor: "#fff",
        opacity: ElectionMap.opacityLevel,
        showInLegend: true,
        states: {
            inactive: {
                enabled: false
            },
            hover: {
                opacity: ElectionMap.opacityLevel
            }
        }
    });
    _series.push({
        animation: ElectionMap.Animate,
        data: overviewdata,
        color: 'transparent',
        mapData: overview,
        joinBy: [overviewJoin1, overViewJoin2],
        name: 'province',
        borderColor: ElectionMap.Settings.infoBorder.color,
        borderWidth: infoborder,

        nullColor: '#fff',
        states: {
            hover: {
                color: ElectionMap.Settings.hover.color,
                borderColor: ElectionMap.Settings.hover.borderColor,
                borderWidth: ElectionMap.Settings.hover.borderWidth,
                enabled: ElectionMap.Settings.hover.enable,
                opacity: ElectionMap.opacityLevel
            }
        }, point: {
            events: {
                click: function (e) {

                    if (!Modernizr.touch || this.state == 'selected') {
                        if (electionMap.getPreviousLevel().level != "vd") {
                            electionMap.executeClick(e.point[pointId], pointName, ElectionMap.ReturnFunction, 2, e.point.Name, partyId);
                        }
                    }
                    this.state = 'selected';

                }
            }
        },
    });
    

    $('#' + ElectionMap.DivName).highcharts('Map', {

        title: {
            text: ' '
        },
        colorAxis: ca,
        chart: {
            animation: false,
            backgroundColor: ElectionMap.Settings.chart.backgroundColor,
            margin: 0
        },
        mapView: electionMapView(overview),
        credits: {
            enabled: true,
            text: 'Highcharts.com | © OpenStreetMap contributors | Protomaps',
            href: 'https://www.openstreetmap.org/copyright'
        },
        plotOptions: {
            map: {
                events: {
                    mouseOut: function () {
                        $("#mapbanner").html(nationalhtml);
                        $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                    }

                }
            }
        },
        mapNavigation: {
            enabled: ElectionMap.Settings.mapNavigation.enabled,
            buttonOptions: {
                verticalAlign: 'bottom',
                x: 10
            }
        },
        tooltip: {
            backgroundColor: {
                linearGradient: [0, 0, 0, 60],
                stops: [
                    [0, '#FFFFFF'],
                    [1, '#ccc']
                ]
            },
            borderWidth: 1,
            borderColor: '#AAA',
            borderRadius: 5,
            padding: 0,

            animation: ElectionMap.Settings.tooltip.animation,
            enabled: ElectionMap.Settings.tooltip.enabled,
            hideDelay: ElectionMap.Settings.tooltip.hideDelay,
            shadow: true,
            useHTML: true,
            pointFormat: "{point.Name}",
            formatter: function () {



                var html = "";
                html = "<h4 class='MapTitle'><b></b> " + this.point.Name + "</h4>";
                if (partyId > 0) {
                    html = "<h4 class='MapTitle'><b></b> " + this.point.Name + "</h4>";
                }
                if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                    $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"><span/>");
                }
                if (overviewJoin1 == "VDNumber") {
                    html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + "</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + "</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                if (overviewJoin1 == "PklWardID") {
                    html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + "</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + "</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in'  style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                html += " <div class='wrapper  col-xs-12' style='display:inline-block;'>";
                if (this.point.FirstParty.WardSeatsWon == 0) {
                    html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
                    html += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
                    html += "</div>";
                }
                else {
                    try {
                        if (this.point.FirstParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.FirstParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.FirstParty.partyName, [6, true]);


                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";



                        }
                    } catch (err) { }
                    try {
                        if (this.point.SecondParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.SecondParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.SecondParty.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";


                        }
                    } catch (err) { }
                    try {
                        if (this.point.Other.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.Other.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.Other.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                            html += "</div>";
                        }
                    }
                    catch (err) { }
                }
                html += "</div>";

                $("#mapbanner").html(html);
                $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                if (overviewJoin1 == "MunicId") {
                    var name = this.point.Name.split(" - ");
                    return '<span style="padding:4px;">' + name[0] + '</span>';
                }
                if (overviewJoin1 == "PklWardID") {

                    return '<span style="padding:4px;">Ward - ' + this.point.Name + '</span>';
                }
                if (overviewJoin1 == "VDNumber") {

                    return '<span style="padding:4px;">VD - ' + this.point.Name + '</span>';
                }
                else {
                    return '<span style="padding:4px;">' + this.point.Name + '</span>';
                }
            },


        },
        legend: {
            symbolRadius: 0,
            layout: 'vertical',
            align: 'right',
            verticalAlign: 'top',
            backgroundColor: '#F9F9F9',
            enabled: ElectionMap.Settings.legend.enabled,
            y: 0,
            padding: 6,
            navigation: {
                activeColor: '#3E576F',
                animation: true,
                arrowSize: 12,
                inactiveColor: '#CCC',
                style: {
                    fontWeight: 'bold',
                    color: '#333',
                    fontSize: '12px'
                }
            }
        },
        animate: {
            enabled: ElectionMap.Animate
        },
        series: _series,


    }, function (chart) {
        try {
            MapCompleted();
        }
        catch (err) { }

    });

    $("#mapTypeSelect").show();
    $("#byMapTypeSelect").hide();

    if ($("#mapDivBC").html().indexOf("VD -") != -1 || $("#mapDivBC").html().indexOf("Ward") != -1) {
        $("#optCouncil").hide();
        $("#optSeats").show();
    }
    else {
        $("#optCouncil").show();
        $("#optSeats").show();
    }
    if ($("#mapbanner").html().indexOf("VD -") != -1) {
        $("#optSeats").hide();
    }
    else {
        $("#optSeats").show();
    }
    //var chart = Highcharts.charts[Highcharts.charts.length - 1];
    //$(chart.legend.allItems).each(function (i, slice) {
    //    $(slice.legendSymbol.element).attr('stroke-width', '1');
    //    $(slice.legendSymbol.element).attr('stroke', 'black');
    //});

    var chart = Highcharts.charts[Highcharts.charts.length - 1];

    if (chart && chart.legend && chart.legend.allItems) {
        $(chart.legend.allItems).each(function (i, slice) {
            if (slice.legendSymbol && slice.legendSymbol.element) {
                $(slice.legendSymbol.element)
                    .attr('stroke-width', '1')
                    .attr('stroke', 'black');
            }
        });
    }
}
function RenderCouncilMap(ElectionMap, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId) {
    electionType = 'lge';
    colorAxis.push({
        from: 8888,
        to: 8888,
        name: "No Result",
        color: "#fff",
        title: ""
    });
    if (ElectionMap.currentYear == 2000 || ElectionMap.currentYear == 2006) {

        colorAxis.push({
            from: 7777,
            to: 7777,
            name: "DMA",
            color: "#c3c4d5",
            title: "DMA",
        });
    }
    $("#chkhd").hide();
    eMap = ElectionMap;
    var name = '';
    if (top.Name == 'National') {
        name = 'South Africa';
    }
    else {
        name = top.Name;
    }

    var infoborder = '2';
    if (overviewJoin1 == "MunicId") {
        infoborder = '1.5';
    }
    if (overviewJoin1 == "PklWardID") {
        infoborder = '1';
    }
    if (overviewJoin1 == "VDNumber") {
        infoborder = '0.5';
    }
    var _partyName = "";
    if (partyId > 0) {
        for (p = 0; p < ElectionMap.partyList.length; p++) {
            if (ElectionMap.partyList[p].ID == partyId) {
                _partyID = p;
                _partyName = ElectionMap.partyList[p].Name;
            }
        }
    }
    var nationalhtml = ""
    nationalhtml = "<h4 class='MapTitle'><b></b> " + name + " - Leading Party</h4>";
    if (partyId > 0) {
        nationalhtml = "<h4 class='MapTitle'><b></b> " + _partyName + " - Party Support</h4>";
    }

    if (electionMap.getPreviousLevel().level == "Munic") {
        nationalhtml = "<h4 class='MapTitle'><b></b>" + name + " - Leading Party</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle'><b></b>" + _partyName + " - Party Support</h4>";
        }
    }
    if (overviewJoin1 == "VDNumber") {
        nationalhtml = "<h4 class='MapTitle'><b></b> VD - " + name + " - Leading Party</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle'><b></b> VD - " + _partyName + " - Party Support</h4>";
        }
    }
    if (partyId > 0 && overviewdata.length == 0) {

        nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>";
    }

    nationalhtml += "<div class='wrapper col-xs-12' style='display:inline-block;'>";
    try {
        if (top.FirstParty.CouncilsWon == 0) {
            nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
            nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
            nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
            nationalhtml += "</div>";
        }
        else {
            if (top.FirstParty.length != 0) {
                var color = "";
                for (i = 0; i < ElectionMap.partyList.length; i++) {
                    if (ElectionMap.partyList[i].Name == top.FirstParty.partyName) {
                        color = ElectionMap.partyList[i].sWebColour;
                    }
                }
                var short = truncate.apply(top.FirstParty.partyName, [6, true]);

                var short = truncate.apply(top.FirstParty.partyName, [6, true]);
                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.FirstParty.partyName + ">" + short + "</a></div></div>";
                nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.FirstParty.CouncilsWon + "</div></div>";
                nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.per + "%</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                nationalhtml += "</div>";
            }
            try {
                if (top.SecondParty.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.SecondParty.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.SecondParty.partyName, [6, true]);

                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'  >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.SecondParty.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.SecondParty.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
            try {
                if (top.Other.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.Other.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.Other.partyName, [6, true]);

                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'  >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.Other.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.Other.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.Other.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
        }
    }
    catch (err) {
        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
        nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

        nationalhtml += "</div>";
    }
    nationalhtml += "</div>";
    var btnHtml = "";
    if (overviewJoin1 == "ProvinceId") {
        if (electionMap.nationalDetail == 1) {
            //btnHtml = "<li class='active'><a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li><li><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-left:10px;' checked='checked' id='chkdetail'/> More Detail</li>";
            btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li class='active'><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";
        }
        else {
            //btnHtml = "<a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a> <a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a> <a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-left:10px;'  id='chkdetail'/> More Detail";
            btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li class='active'><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";
        }
    }
    else {
        btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li class='active'><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";
    }
    $("#buttons").html(btnHtml);
    $("#mapbanner").html(nationalhtml);
    $('#liquid').liquidcarousel({
        height: 80, duration: 100
        , hidearrows: true
    });
    geojson = Highcharts.geojson(highlight, 'map');
    var _series = []

    $('#mapOpacity').on('input', function () {
        ElectionMap.opacityLevel = Number(this.value) / 100;

        $('#opacityValue').text(this.value + '%');

        var chart = $('#' + ElectionMap.DivName).highcharts();

        if (chart) {
            var leaderSeries = chart.get('leaderData');

            if (leaderSeries) {
                leaderSeries.update({
                    opacity: ElectionMap.opacityLevel,
                    states: {
                        inactive: {
                            enabled: false
                        },
                        hover: {
                            opacity: ElectionMap.opacityLevel
                        }
                    }
                });
            }
        }
    });

    _series.push({
        type: 'tiledwebmap',
        name: 'Protomaps South Africa',
        provider: {
            url: basemapURL
        },
        showInLegend: false
    });

    _series.push({
        id: 'leaderData',
        animation: ElectionMap.Animate,
        mapData: highlight,
        data: highlightdata,
        joinBy: [highlightjoin1, highlightjoin2],
        name: 'Leader data',
        borderColor: ElectionMap.Settings.presentationBorder.color,
        borderWidth: ElectionMap.Settings.presentationBorder.width,
        nullColor: "#fff",
        opacity: ElectionMap.opacityLevel,
        showInLegend: true,
        states: {
            inactive: {
                enabled: false
            },
            hover: {
                opacity: ElectionMap.opacityLevel
            }
        }
    });

    _series.push({
        animation: ElectionMap.Animate,
        data: overviewdata,
        color: 'transparent',
        mapData: overview,
        joinBy: [overviewJoin1, overViewJoin2],
        name: 'province',
        borderColor: ElectionMap.Settings.infoBorder.color,
        borderWidth: infoborder,

        nullColor: "#fff",
        states: {
            hover: {
                color: ElectionMap.Settings.hover.color,
                borderColor: ElectionMap.Settings.hover.borderColor,
                borderWidth: ElectionMap.Settings.hover.borderWidth,
                enabled: ElectionMap.Settings.hover.enable,
                opacity: ElectionMap.opacityLevel
            }
        }, point: {
            events: {
                click: function (e) {

                    if (!Modernizr.touch || this.state == 'selected') {
                        if (electionMap.getPreviousLevel().level != "Munic") {
                            electionMap.executeClick(e.point[pointId], pointName, ElectionMap.ReturnFunction, 0, e.point.Name, partyId);
                        }
                    }
                    this.state = 'selected';

                }
            }
        },
    });

    $('#' + ElectionMap.DivName).highcharts('Map', {

        title: {
            text: ' '
        },
        colorAxis: {
            dataClasses: colorAxis,
        },
        chart: {
            animation: false,
            backgroundColor: ElectionMap.Settings.chart.backgroundColor,
            margin: 0
        },
        mapView: electionMapView(overview),
        credits: {
            enabled: true,
            text: 'Highcharts.com | © OpenStreetMap contributors | Protomaps',
            href: 'https://www.openstreetmap.org/copyright'
        },
        plotOptions: {
            map: {
                events: {
                    mouseOut: function () {
                        $("#mapbanner").html(nationalhtml);
                        $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                    }

                }
            }
        },
        mapNavigation: {
            enabled: ElectionMap.Settings.mapNavigation.enabled,
            buttonOptions: {
                verticalAlign: 'bottom',
                x: 10,

            }
        },
        tooltip: {
            backgroundColor: {
                linearGradient: [0, 0, 0, 60],
                stops: [
                    [0, '#FFFFFF'],
                    [1, '#ccc']
                ]
            },
            borderWidth: 1,
            borderColor: '#AAA',
            borderRadius: 5,
            padding: 0,

            animation: ElectionMap.Settings.tooltip.animation,
            enabled: ElectionMap.Settings.tooltip.enabled,
            hideDelay: ElectionMap.Settings.tooltip.hideDelay,
            shadow: true,
            useHTML: true,
            pointFormat: "{point.Name}",
            formatter: function () {



                var html = "";
                html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Leading Party</h4>";
                if (partyId > 0) {
                    html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Party Support</h4>";
                }
                if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                    $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"><span/>");
                }
                if (overviewJoin1 == "VDNumber") {
                    html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + " - Leading Party</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + " - Party Support</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                if (overviewJoin1 == "PklWardID") {
                    html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Leading Party</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Party Support</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in'  style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                html += " <div class='wrapper  col-xs-12' style='display:inline-block;'>";
                if (this.point.FirstParty.CouncilsWon == 0) {
                    html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
                    html += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
                    html += "</div>";
                }
                else {
                    try {
                        if (this.point.FirstParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.FirstParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.FirstParty.partyName, [6, true]);

                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.FirstParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";



                        }
                    } catch (err) { }
                    try {
                        if (this.point.SecondParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.SecondParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.SecondParty.partyName, [6, true]);

                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.SecondParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";


                        }
                    } catch (err) { }
                    try {
                        if (this.point.Other.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.Other.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.Other.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.Other.CouncilsWon + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                            html += "</div>";
                        }
                    }
                    catch (err) { }
                }
                html += "</div>";
                $("#mapbanner").html(html);
                $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                if (overviewJoin1 == "MunicId") {
                    var name = this.point.Name.split(" - ");
                    return '<span style="padding:4px;">' + name[0] + '</span>';
                }
                if (overviewJoin1 == "PklWardID") {

                    return '<span style="padding:4px;">Ward - ' + this.point.Name + '</span>';
                }
                if (overviewJoin1 == "VDNumber") {

                    return '<span style="padding:4px;">VD - ' + this.point.Name + '</span>';
                }
                else {
                    return '<span style="padding:4px;">' + this.point.Name + '</span>';
                }
            },


        },
        legend: {
            symbolRadius: 0,
            layout: 'vertical',
            align: 'right',
            verticalAlign: 'top',
            backgroundColor: '#F9F9F9',
            enabled: ElectionMap.Settings.legend.enabled,
            y: 0,
            padding: 6,
            navigation: {
                activeColor: '#3E576F',
                animation: true,
                arrowSize: 12,
                inactiveColor: '#CCC',
                style: {
                    fontWeight: 'bold',
                    color: '#333',
                    fontSize: '12px'
                }
            }
        },
        animate: {
            enabled: ElectionMap.Animate
        },
        series: _series,


    }, function (chart) {
        try {
            MapCompleted();
        }
        catch (err) { }

    });

    $("#mapTypeSelect").show();
    $("#byMapTypeSelect").hide();

    if ($("#mapDivBC").html().indexOf("VD -") != -1 || $("#mapDivBC").html().indexOf("Ward") != -1) {
        $("#optCouncil").hide();
        $("#optSeats").show();
    }
    else {
        $("#optCouncil").show();
        $("#optSeats").show();
    }
    if ($("#mapDivBC").html().indexOf("VD -") != -1) {
        $("#optSeats").hide();
    }
    else {
        $("#optSeats").show();
    }

    //var chart = Highcharts.charts[Highcharts.charts.length - 1];
    //$(chart.legend.allItems).each(function (i, slice) {
    //    $(slice.legendSymbol.element).attr('stroke-width', '1');
    //    $(slice.legendSymbol.element).attr('stroke', 'black');
    //});

    var chart = Highcharts.charts[Highcharts.charts.length - 1];

    if (chart && chart.legend && chart.legend.allItems) {
        $(chart.legend.allItems).each(function (i, slice) {
            if (slice.legendSymbol && slice.legendSymbol.element) {
                $(slice.legendSymbol.element)
                    .attr('stroke-width', '1')
                    .attr('stroke', 'black');
            }
        });
    }
}
//****************************************
//By-Election maps
//****************************************
function RenderByElectionVotesMap(ElectionMap, isCouncil, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId, byElectMunic) {
    electionType = 'by';
    colorAxis.push({
        from: 9999,
        to: 9999,
        name: "No By-Election",
        color: "#c3c4d5",
        title: "ByElections",
    });
    colorAxis.push({
        from: 8888,
        to: 8888,
        name: "No Result",
        color: "#fff",
        title: ""
    });

    eMap = ElectionMap;
    var name = '';
    var mapLevel = pointName;
    try {
        if (top.Name == 'National') {
            name = 'South Africa';
            $("#chkhd").show();
        }
        else {
            name = top.Name;
            $("#chkhd").hide();
        }
    } catch (err) { }
    var infoborder = '2px';
    if (overviewJoin1 == "MunicId") {
        infoborder = '1.5px';
    }
    if (overviewJoin1 == "PklWardID") {
        infoborder = '1px';
    }
    if (overviewJoin1 == "VDNumber") {
        infoborder = '0.5px';
    }
    var _partyName = "";
    if (partyId > 0) {
        for (p = 0; p < ElectionMap.partyList.length; p++) {
            if (ElectionMap.partyList[p].ID == partyId) {
                _partyID = p;
                _partyName = ElectionMap.partyList[p].Name;
            }
        }
    }
    var nationalhtml = ""
    nationalhtml = "<h4 class='MapTitle' style=''><b></b> " + name + " - Leading Party per Voting District</h4>";
    if (partyId > 0) {
        nationalhtml = "<h4 class='MapTitle'><b></b> " + _partyName + " - Party Support per Voting District</h4>";
    }

    if (electionMap.getPreviousLevel().level == "Munic") {
        nationalhtml = "<h4 class='MapTitle' ><b></b> Ward - " + name + " - Leading Party per Voting District</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b> " + _partyName + " - Party Support per Voting District</h4>";
        }
    }
    if (electionMap.getPreviousLevel().level == "Ward") {
        nationalhtml = "<h4  class='MapTitle' ><b></b> VD - " + name + " - Leading Party per Voting District</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b>" + _partyName + " - Party Support per Voting District</h4>";
        }
    }
    try {
        if (partyId > 0 && overviewdata.length == 0) {

            nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>";
        }
    }
    catch (err) { nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>"; }

    nationalhtml += "<div class='wrapper col-xs-12' style='display:inline-block;'>";
    try {
        if (top.FirstParty.TotalValidVotes == 0) {
            nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
            nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
            nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

            nationalhtml += "</div>";
        }

        else {
            if (top.FirstParty.length != 0) {
                var color = "";
                for (i = 0; i < ElectionMap.partyList.length; i++) {
                    if (ElectionMap.partyList[i].Name == top.FirstParty.partyName) {
                        color = ElectionMap.partyList[i].sWebColour;
                    }
                }
                var short = truncate.apply(top.FirstParty.partyName, [5, true]);

                if (isCouncil) {
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.FirstParty.partyName + "'>" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.FirstParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";
                } else {
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.FirstParty.partyName + "'>" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.FirstParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>WARDS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>&nbsp;</div><div style='text-align: right' class='bottomresults'>&nbsp;</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";
                }
            }
            try {
                if (top.SecondParty.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.SecondParty.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.SecondParty.partyName, [5, true]);

                    if (isCouncil) {
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                        nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.SecondParty.partyName + "'>" + short + "</a></div></div>";
                        nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.SecondParty.per + "%</div></div>";
                        nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.CouncilsWon + "</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                        nationalhtml += "</div>";
                    } else {
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                        nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.SecondParty.partyName + "'>" + short + "</a></div></div>";
                        nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.SecondParty.per + "%</div></div>";
                        nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>WARDS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>&nbsp;</div><div style='text-align: right' class='bottomresults'>&nbsp;</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                        nationalhtml += "</div>";
                    }

                }
            } catch (err) { }
            try {
                if (top.Other.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.Other.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.Other.partyName, [5, true]);

                    if (isCouncil) {
                        nationalhtml += "<div class='col-lg-4 col-md-4 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px;!importantpadding-right:2px;!important' >";
                        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                        nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.Other.partyName + "'>" + short + "</a></div></div>";
                        nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.Other.per + "%</div></div>";
                        nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.Other.CouncilsWon + "</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                        nationalhtml += "</div>";
                    } else {
                        nationalhtml += "<div class='col-lg-4 col-md-4 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px;!importantpadding-right:2px;!important' >";
                        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                        nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title='" + top.Other.partyName + "'>" + short + "</a></div></div>";
                        nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.Other.per + "%</div></div>";
                        nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";

                        //if (isCouncil)
                        //    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.Other.CouncilsWon + "</div></div>";

                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>WARDS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>&nbsp;</div><div style='text-align: right' class='bottomresults'>&nbsp;</div></div>";
                        nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                        nationalhtml += "</div>";
                    }
                }
            } catch (err) { }

        }
    }
    catch (err) {
        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
        nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

        nationalhtml += "</div>";
    }
    nationalhtml += "</div>";
    var btnHtml = "";

    $("#buttons").html(btnHtml);
    $("#mapbanner").html(nationalhtml);
    $('#liquid').liquidcarousel({
        height: 80, duration: 100
        , hidearrows: true
    });
    geojson = Highcharts.geojson(highlight, 'map');
    var _series = []

    $('#mapOpacity').on('input', function () {
        ElectionMap.opacityLevel = Number(this.value) / 100;

        $('#opacityValue').text(this.value + '%');

        var chart = $('#' + ElectionMap.DivName).highcharts();

        if (chart) {
            var leaderSeries = chart.get('leaderData');

            if (leaderSeries) {
                leaderSeries.update({
                    opacity: ElectionMap.opacityLevel,
                    states: {
                        inactive: {
                            enabled: false
                        },
                        hover: {
                            opacity: ElectionMap.opacityLevel
                        }
                    }
                });
            }
        }
    });

    var markerData = [];
    var centroid = null;
    var lon = null;
    var lat = null;
    var byMunic = null;
    var ward = null;
    var munic = null;

    if (byElectMunic != null) {
        for (k = 0; k <= byElectMunic.length - 1; k++) {
            var markerAll = [];
            byMunic = byElectMunic[k];

            for (i = 0; i <= highlightdata.length - 1; i++) {
                ward = highlightdata[i].PklWardID;

                for (j = 0; j <= highlight.features.length - 1; j++) {
                    switch (pointName) {
                        case "province":
                            munic = highlight.features[j].properties.MunicId;
                            break;
                        case "Munic":
                            munic = highlight.features[j].properties.fklMunicId;
                            break;
                    }

                    if ((byMunic == munic) && (ward == highlight.features[j].properties.PklWardID)) {
                        centroid = turf.centroid(highlight.features[j]);

                        lon = centroid.geometry.coordinates[0];
                        lat = centroid.geometry.coordinates[1];

                        markerAll.push({
                            lat: lat,
                            lon: lon
                        });
                    }
                }
            }

            if (markerAll.length == 1) {
                markerData.push({
                    lat: markerAll[0].lat,
                    lon: markerAll[0].lon
                });
            }

            if (markerAll.length > 1) {
                var _feat = [];

                for (i = 0; i <= markerAll.length - 1; i++) {

                    _feat.push({
                        "type": "Feature",
                        "properties": {},
                        "geometry": {
                            "type": "Point",
                            "coordinates": [markerAll[i].lon, markerAll[i].lat]
                        }
                    })
                }

                var features = {
                    "type": "FeatureCollection",
                    "features": _feat
                }

                var centerPt = turf.center(features);
                lon = centerPt.geometry.coordinates[0];
                lat = centerPt.geometry.coordinates[1];

                markerData.push({
                    lat: lat,
                    lon: lon
                });
            }
        }
    }

    //for (i = 0; i <= highlightdata.length - 1; i++) {
    //    ward = highlightdata[i].PklWardID;

    //    for (j = 0; j <= highlight.features.length - 1; j++) {
    //        if (ward == highlight.features[j].properties.PklWardID) {
    //            centroid = turf.centroid(highlight.features[j]);

    //            lon = centroid.geometry.coordinates[0];
    //            lat = centroid.geometry.coordinates[1];

    //            markerData.push({
    //                lat: lat,
    //                lon: lon
    //            });
    //        }
    //    }
    //}

    _series.push({
        type: 'tiledwebmap',
        name: 'Protomaps South Africa',
        provider: {
            url: basemapURL
        },
        showInLegend: false
    });

    _series.push({
        id: 'leaderData',
        animation: ElectionMap.Animate,
        mapData: highlight,
        data: highlightdata,
        joinBy: [highlightjoin1, highlightjoin2],
        name: 'Leader data',
        borderColor: ElectionMap.Settings.presentationBorder.color,
        borderWidth: ElectionMap.Settings.presentationBorder.width,
        nullColor: "#c3c4d5",
        showInLegend: true,
        opacity: ElectionMap.opacityLevel,
        showInLegend: true,
        states: {
            inactive: {
                enabled: false
            },
            hover: {
                opacity: ElectionMap.opacityLevel
            }
        }
    })

    _series.push({
        animation: ElectionMap.Animate,
        data: overviewdata,
        color: 'transparent',
        mapData: overview,
        joinBy: [overviewJoin1, overViewJoin2],
        name: 'province',
        borderColor: ElectionMap.Settings.infoBorder.color,
        borderWidth: infoborder,

        nullColor: "#c3c4d5",
        states: {
            hover: {
                color: ElectionMap.Settings.hover.color,
                borderColor: ElectionMap.Settings.hover.borderColor,
                borderWidth: ElectionMap.Settings.hover.borderWidth,
                enabled: ElectionMap.Settings.hover.enable,
                opacity: ElectionMap.opacityLevel
            }
        }, point: {
            events: {
                click: function (e) {

                    if (!Modernizr.touch || this.state == 'selected') {
                        if (electionMap.getPreviousLevel().level != "vd") {
                            electionMap.executeClick(e.point[pointId], pointName, ElectionMap.ReturnFunction, 2, e.point.Name, partyId);
                        }
                    }
                    this.state = 'selected';

                }
            }
        },
    })

    if (!ElectionMap.initLegend) {
        ElectionMap.Settings.legend.enabled = false;
    }
    var ca = {
        dataClasses: colorAxis,
    }
    if (partyId != null) {

        if (!ElectionMap.initLegend) {
            ca = {
                dataClasses: ElectionMap.PartySupportColorAxis()
            }
        }
        else {
            ca = {
                min: 0,
                max: 100,
                minColor: "rgb(206,255,231)",
                maxColor: "rgb(96,0,192)",
                stops: [
                           [0.1, "rgb(166,255,210)"],

                           [0.5, "rgb(140,218,255)"],
                           [1, "rgb(96,0,192)"],

                ]
            }
        }
    }

    Highcharts.maps["hc-transform"] = { "default": { "crs": "WGS84" } };
    $('#' + ElectionMap.DivName).highcharts('Map', {

        title: {
            text: ' '
        },
        colorAxis: ca,
        chart: {
            animation: false,
            backgroundColor: ElectionMap.Settings.chart.backgroundColor,
            margin: 0,
            events: {
                load: function () {
                    var chart = Highcharts.charts[Highcharts.charts.length - 1];
                    drawMarkers(chart, markerData);
                },
                redraw: function () {
                    var chart = Highcharts.charts[Highcharts.charts.length - 1];
                    drawMarkers(chart, markerData);
                }
            }
        },
        mapView: electionMapView(overview),
        credits: {
            enabled: true,
            text: 'Highcharts.com | © OpenStreetMap contributors | Protomaps',
            href: 'https://www.openstreetmap.org/copyright'
        },
        plotOptions: {
            map: {
                events: {
                    mouseOut: function () {
                        $("#mapbanner").html(nationalhtml);
                        $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                    }

                }
            }
        },
        mapNavigation: {
            enabled: ElectionMap.Settings.mapNavigation.enabled,
            buttonOptions: {
                verticalAlign: 'bottom',
                x: 10,
                y: 50,
            }
        },
        exporting: {

        },
        tooltip: {
            backgroundColor: {
                linearGradient: [0, 0, 0, 60],
                stops: [
                    [0, '#FFFFFF'],
                    [1, '#ccc']
                ]
            },
            borderWidth: 1,
            borderColor: '#AAA',
            borderRadius: 5,
            padding: 0,

            animation: ElectionMap.Settings.tooltip.animation,
            enabled: ElectionMap.Settings.tooltip.enabled,
            hideDelay: ElectionMap.Settings.tooltip.hideDelay,
            shadow: true,
            useHTML: true,
            pointFormat: "{point.Name}",
            formatter: function () {

                var pt = chart.series[1];

                var html = "";
                html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Leading Party by Voting District</h4>";
                if (partyId > 0) {
                    html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Party Support by Voting District</h4>";
                }
                if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                    $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"><span/>");
                }
                if (overviewJoin1 == "VDNumber") {
                    html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + " - Leading Party by Voting District</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + "- Party Support by Voting District</h4> ";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                if (overviewJoin1 == "PklWardID") {
                    html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Leading Party by Voting District</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Party Support by Voting District</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in'  style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                html += " <div class='wrapper  col-xs-12' style='display:inline-block;'>";

                if (this.point.FirstParty.TotalValidVotes == 0) {
                    html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
                    html += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
                    html += "</div>";
                }
                else {
                    try {
                        if (this.point.FirstParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.FirstParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }

                            var short = truncate.apply(this.point.FirstParty.partyName, [6, true]);

                            if (isCouncil) {
                                html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                                html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                                html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                                html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.FirstParty.per + "%</div></div>";
                                html += "<div class='col-xs-12 seperatorLine'></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.CouncilsWon + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                                html += "</div>";
                            } else {
                                html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                                html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                                html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                                html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.FirstParty.per + "%</div></div>";
                                html += "<div class='col-xs-12 seperatorLine'></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>WARDS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>&nbsp;</div><div style='text-align: right' class='bottomresults'>&nbsp;</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                                html += "</div>";
                            }


                        }
                    } catch (err) { }
                    try {
                        if (this.point.SecondParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.SecondParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.SecondParty.partyName, [6, true]);

                            if (isCouncil) {
                                html += "<div class='col-lg-4 col-md-4 col-sm-6 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                                html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                                html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                                html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.SecondParty.per + "%</div></div>";
                                html += "<div class='col-xs-12 seperatorLine'></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.CouncilsWon + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                                html += "</div>";
                            } else {
                                html += "<div class='col-lg-4 col-md-4 col-sm-6 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                                html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                                html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                                html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.SecondParty.per + "%</div></div>";
                                html += "<div class='col-xs-12 seperatorLine'></div>";

                                //if (isCouncil)
                                //    html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.CouncilsWon + "</div></div>";

                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>WARDS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>&nbsp;</div><div style='text-align: right' class='bottomresults'>&nbsp;</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                                html += "</div>";
                            }
                        }
                    } catch (err) { }
                    try {
                        if (this.point.Other.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.Other.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.Other.partyName, [6, true]);

                            if (isCouncil) {
                                html += "<div class='col-lg-4 col-md-4 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                                html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                                html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                                html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.Other.per + "%</div></div>";
                                html += "<div class='col-xs-12 seperatorLine'></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.CouncilsWon + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                                html += "</div>";
                            } else {
                                html += "<div class='col-lg-4 col-md-4 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                                html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SUPPORT</div></div>";
                                html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                                html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.Other.per + "%</div></div>";
                                html += "<div class='col-xs-12 seperatorLine'></div>";

                                //if (isCouncil)
                                //    html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.CouncilsWon + "</div></div>";

                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>WARDS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-sm-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>&nbsp;</div><div style='text-align: right' class='bottomresults'>&nbsp;</div></div>";
                                html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                                html += "</div>";
                            }
                        }
                    }
                    catch (err) { }
                }
                html += "</div>";


                $("#mapbanner").html(html);
                $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                if (overviewJoin1 == "MunicId") {
                    var name = this.point.Name.split(" - ");
                    return '<span style="padding:4px;">' + name[0] + '</span>';
                }
                if (overviewJoin1 == "PklWardID") {

                    return '<span style="padding:4px;">Ward - ' + this.point.Name + '</span>';
                }
                if (overviewJoin1 == "VDNumber") {

                    return '<span style="padding:4px;">VD - ' + this.point.Name + '</span>';
                }
                else {
                    return '<span style="padding:4px;">' + this.point.Name + '</span>';
                }
            },

            // '<b>{point.Party}</b> ' +		   '{point.per}% <br/> Total Valid Votes:{point.TotalValidVotes}',
        },
        legend: {
            symbolRadius: 0,
            layout: 'vertical',
            align: 'right',
            verticalAlign: 'top',
            backgroundColor: '#F9F9F9',
            enabled: ElectionMap.Settings.legend.enabled,
            y: 0,
            padding: 6,
            navigation: {
                activeColor: '#3E576F',
                animation: true,
                arrowSize: 12,
                inactiveColor: '#CCC',
                style: {
                    fontWeight: 'bold',
                    color: '#333',
                    fontSize: '12px'
                }
            },
        },
        animate: {
            enabled: ElectionMap.Animate
        },
        series: _series,
        label: {

        }

    }, function (chart) {
        try {
            MapCompleted();
        }
        catch (err) { }

    });

    $("#mapTypeSelect").hide();

    if (!isCouncil) {
        var t = "View map by | <select id=\"cbByMapType\" style=\"color:#B7B9B8;border:none;outline:none\" onchange=\"electionMap.changeByElectionMap()\"><option id='optVotes' value='VOTES'>Votes</option><option value='SEATS' id='optSeats'>Ward Winners</option></select>";
        //var t = " View map by | <select id=\"cbMapType\" style=\"border: currentColor; border-image: none; color: rgb(183, 185, 184);\" onchange=\"electionMap.changeMap()\"><option id=\"optVotes\" value=\"VOTES\">Votes</option><option id=\"optSeats\" value=\"SEATS\">Ward Winners</option></select>"
        //$("#mapTypeSelect").hide();
        //$("#byMapTypeSelect").hide();
        if ($("#mapDivBC").html().indexOf("VD -") != -1 || $("#mapDivBC").html().indexOf("Ward") != -1) {
            //$("#optCouncil").hide();
            $("#optSeats").show();
            $("#byMapTypeSelect")[0].innerHTML = t;
            $("#byMapTypeSelect").show();
        }
        else {
            $("#byMapTypeSelect").hide();
            //    $("#optCouncil").show();
            //    $("#optSeats").show();
        }
        if ($("#mapbanner").html().indexOf("VD -") != -1) {
            $("#optSeats")[0].hidden = true;
        }
        else {
            $("#optSeats").show();
        }
    } else {
       // var t = "View map by | <select id=\"cbByMapType\" style=\"color:#B7B9B8;border:none;outline:none\" onchange=\"electionMap.changeByElectionMap()\"><option id=\"optByVotes\" value=\"VOTES\">Votes</option><option id=\"optBySeats\" value=\"SEATS\">Ward Winners</option><option id=\"optByCouncil\" value=\"COUNCIL\">Councils</option></select>";
       // $("#byMapTypeSelect")[0].innerHTML = t;
        $("#byMapTypeSelect").show();
    }

    //var chart = Highcharts.charts[Highcharts.charts.length - 1];
    //$(chart.legend.allItems).each(function (i, slice) {
    //    $(slice.legendSymbol.element).attr('stroke-width', '1');
    //    $(slice.legendSymbol.element).attr('stroke', 'black');
    //});

    var chart = Highcharts.charts[Highcharts.charts.length - 1];

    if (chart && chart.legend && chart.legend.allItems) {
        $(chart.legend.allItems).each(function (i, slice) {
            if (slice.legendSymbol && slice.legendSymbol.element) {
                $(slice.legendSymbol.element)
                    .attr('stroke-width', '1')
                    .attr('stroke', 'black');
            }
        });
    }
}

var renderCircle = [];
function drawMarkers(chart, markerData) {
    if (renderCircle.length > 0) {
        //for (i = 0; i <= markerData.length - 1; i++) {
        //    $(renderCircle[i].element).remove();
        //}
        for (i = 0; i <= renderCircle.length - 1; i++) {
            $(renderCircle[i].element).remove();
        }
        renderCircle = [];
    }

    var pos = null
    for (i = 0; i <= markerData.length - 1; i++) {
        pos = chart.fromLatLonToPoint({ lat: markerData[i].lat, lon: markerData[i].lon });

        renderCircle[i] = chart.renderer.circle(chart.xAxis[0].toPixels(pos.x), chart.yAxis[0].toPixels(pos.y), 5).attr({
            id: i,
            zIndex: 100,
            fill: 'blue',
            'fill-opacity': 0.2,
            stroke: 'blue',
            'stroke-width': 1
        }).add();
     }
}

function RenderWardByElectionMap(ElectionMap, isCouncil, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId, byElectMunic) {
    electionType = 'by';
    colorAxis.push({
        from: 9999,
        to: 9999,
        name: "No By-Election",
        color: "#c3c4d5",
        title: "ByElections",
    });
    colorAxis.push({
        from: 8888,
        to: 8888,
        name: "No Result",
        color: "#fff",
        title: ""
    });

    if (ElectionMap.currentYear == 2000 || ElectionMap.currentYear == 2006) {
        colorAxis.push({
            from: 9999,
            to: 9999,
            name: "No Ward",
            color: "#c3c4d5",
            title: "No Ward",
        });
        colorAxis.push({
            from: 7777,
            to: 7777,
            name: "DMA",
            color: "#c3c4d5",
            title: "DMA",
        });
    }
    $("#chkhd").hide();
    eMap = ElectionMap;
    var name = '';
    if (top.Name == 'National') {
        name = 'South Africa';
    }
    else {
        name = top.Name;
    }

    var infoborder = '2px';
    if (overviewJoin1 == "MunicId") {
        infoborder = '1.5px';
    }
    if (overviewJoin1 == "PklWardID") {
        infoborder = '1px';
    }
    if (overviewJoin1 == "VDNumber") {
        infoborder = '0.5px';
    }
    var _partyName = "";
    if (partyId > 0) {
        for (p = 0; p < ElectionMap.partyList.length; p++) {
            if (ElectionMap.partyList[p].ID == partyId) {
                _partyID = p;
                _partyName = ElectionMap.partyList[p].Name;
            }
        }
    }
    var nationalhtml = ""
    nationalhtml = "<h4 class='MapTitle' style=''><b></b> " + name + "</h4>";
    if (partyId > 0) {
        nationalhtml = "<h4 class='MapTitle'><b></b> " + _partyName + " - Party Support</h4>";
    }

    if (electionMap.getPreviousLevel().level == "Munic") {
        nationalhtml = "<h4 class='MapTitle' ><b></b> Ward - " + name + "</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b> Ward - " + _partyName + " - Party Support</h4>";
        }
    }
    if (electionMap.getPreviousLevel().level == "Ward") {
        nationalhtml = "<h4  class='MapTitle' ><b></b> VD - " + name + "</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle' ><b></b> VD - " + _partyName + " - Party Support</h4>";
        }
    }
    if (partyId > 0 && overviewdata.length == 0) {

        nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>";
    }

    nationalhtml += "<div class='wrapper col-xs-12' style='display:inline-block;'>";
    try {
        if (top.FirstParty.WardSeatsWon == 0) {
            nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
            nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
            nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
            nationalhtml += "</div>";
        }
        else {
            if (top.FirstParty.length != 0) {
                var color = "";
                for (i = 0; i < ElectionMap.partyList.length; i++) {
                    if (ElectionMap.partyList[i].Name == top.FirstParty.partyName) {
                        color = ElectionMap.partyList[i].sWebColour;
                    }
                }
                var short = truncate.apply(top.FirstParty.partyName, [6, true]);
                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.FirstParty.partyName + ">" + short + "</a></div></div>";
                nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.CouncilsWon + "</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.per + "%</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                nationalhtml += "</div>";


            }
            try {
                if (top.SecondParty.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.SecondParty.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.SecondParty.partyName, [6, true]);
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.SecondParty.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";
                }
            } catch (err) { }
            try {
                if (top.Other.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.Other.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.Other.partyName, [6, true]);
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important' >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.Other.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + top.Other.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.Other.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
        }
    }
    catch (err) {
        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
        nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

        nationalhtml += "</div>";
    }
    nationalhtml += "</div>";
    var btnHtml = "";


    btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li ><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li class='active'><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";

    $("#buttons").html(btnHtml);
    $("#mapbanner").html(nationalhtml);
    var ca = {
        dataClasses: colorAxis,
    }
    if (partyId != null && top.Name == 'National') {
        ca = {
            min: 0,
            max: 100,
            minColor: "rgb(206,255,231)",
            maxColor: "rgb(96,0,192)",
            stops: [
                       [0.1, "rgb(166,255,210)"],

                       [0.5, "rgb(140,218,255)"],
                       [1, "rgb(96,0,192)"],

            ]
        }
    }
    $('#liquid').liquidcarousel({
        height: 80, duration: 100
        , hidearrows: true
    });
    geojson = Highcharts.geojson(highlight, 'map');
    var _series = []

    $('#mapOpacity').on('input', function () {
        ElectionMap.opacityLevel = Number(this.value) / 100;

        $('#opacityValue').text(this.value + '%');

        var chart = $('#' + ElectionMap.DivName).highcharts();

        if (chart) {
            var leaderSeries = chart.get('leaderData');

            if (leaderSeries) {
                leaderSeries.update({
                    opacity: ElectionMap.opacityLevel,
                    states: {
                        inactive: {
                            enabled: false
                        },
                        hover: {
                            opacity: ElectionMap.opacityLevel
                        }
                    }
                });
            }
        }
    });

    var markerData = [];
    var centroid = null;
    var lon = null;
    var lat = null;
    var munic = null;
    var feat = null;

    if (byElectMunic != null) {
        for (k = 0; k <= byElectMunic.length - 1; k++) {
            var markerAll = [];
            byMunic = byElectMunic[k];

            for (i = 0; i <= highlightdata.length - 1; i++) {
                ward = highlightdata[i].PklWardID;

                for (j = 0; j <= highlight.features.length - 1; j++) {
                    switch (pointName) {
                        case "province":
                            munic = highlight.features[j].properties.MunicId;
                            break;
                        case "Munic":
                            munic = highlight.features[j].properties.fklMunicId;
                            break;
                    }

                    if ((byMunic == munic) && (ward == highlight.features[j].properties.PklWardID)) {
                        centroid = turf.centroid(highlight.features[j]);

                        lon = centroid.geometry.coordinates[0];
                        lat = centroid.geometry.coordinates[1];

                        markerAll.push({
                            lat: lat,
                            lon: lon
                        });
                    }
                }
            }

            if (markerAll.length == 1) {
                markerData.push({
                    lat: markerAll[0].lat,
                    lon: markerAll[0].lon
                });
            }

            if (markerAll.length > 1) {
                var _feat = [];

                for (i = 0; i <= markerAll.length - 1; i++) {

                    _feat.push({
                        "type": "Feature",
                        "properties": {},
                        "geometry": {
                            "type": "Point",
                            "coordinates": [markerAll[i].lon, markerAll[i].lat]
                        }
                    })
                }

                var features = {
                    "type": "FeatureCollection",
                    "features": _feat
                }

                var centerPt = turf.center(features);
                lon = centerPt.geometry.coordinates[0];
                lat = centerPt.geometry.coordinates[1];

                markerData.push({
                    lat: lat,
                    lon: lon
                });
            }
        }
    } else {

        for (i = 0; i <= highlightdata.length - 1; i++) {
            switch (highlightjoin1) {
                case "MunicId":
                    munic = highlightdata[i].MunicId;
                    break;
                case "PklWardID":
                    munic = highlightdata[i].PklWardID;
                    break;
            }

            for (j = 0; j <= highlight.features.length - 1; j++) {
                switch (highlightjoin1) {
                    case "MunicId":
                        feat = highlight.features[j].properties.MunicId;
                        break;
                    case "PklWardID":
                        feat = highlight.features[j].properties.PklWardID;
                        break;
                }

                if (munic == feat) {
                    centroid = turf.centroid(highlight.features[j]);

                    lon = centroid.geometry.coordinates[0];
                    lat = centroid.geometry.coordinates[1];

                    markerData.push({
                        lat: lat,
                        lon: lon
                    });
                }
            }
        }
    }

    _series.push({
        type: 'tiledwebmap',
        name: 'Protomaps South Africa',
        provider: {
            url: basemapURL
        },
        showInLegend: false
    });

    _series.push({
        id: 'leaderData',
        animation: ElectionMap.Animate,
        mapData: geojson,
        data: highlightdata,
        joinBy: [highlightjoin1, highlightjoin2],
        name: 'Leader data',
        borderColor: ElectionMap.Settings.presentationBorder.color,
        borderWidth: ElectionMap.Settings.presentationBorder.width,
        nullColor: "#c3c4d5",
        showInLegend: true,
        opacity: ElectionMap.opacityLevel,
        showInLegend: true,
        states: {
            inactive: {
                enabled: false
            },
            hover: {
                opacity: ElectionMap.opacityLevel
            }
        }
    })
    _series.push({
        animation: ElectionMap.Animate,
        data: overviewdata,
        color: 'transparent',
        mapData: overview,
        joinBy: [overviewJoin1, overViewJoin2],
        name: 'province',
        borderColor: ElectionMap.Settings.infoBorder.color,
        borderWidth: infoborder,

        nullColor: "#c3c4d5",
        states: {
            hover: {
                color: ElectionMap.Settings.hover.color,
                borderColor: ElectionMap.Settings.hover.borderColor,
                borderWidth: ElectionMap.Settings.hover.borderWidth,
                enabled: ElectionMap.Settings.hover.enable,
                opacity: ElectionMap.opacityLevel
            }
        }, point: {
            events: {
                click: function (e) {

                    if (!Modernizr.touch || this.state == 'selected') {
                        if (electionMap.getPreviousLevel().level != "Ward") {
                            electionMap.executeClick(e.point[pointId], pointName, ElectionMap.ReturnFunction, 1, e.point.Name, partyId);
                        }
                    }
                    this.state = 'selected';

                }
            }
        },
    });

    Highcharts.maps["hc-transform"] = { "default": { "crs": "WGS84" } };
    $('#' + ElectionMap.DivName).highcharts('Map', {

        title: {
            text: ' '
        },
        colorAxis: ca,
        chart: {
            animation: false,
            backgroundColor: ElectionMap.Settings.chart.backgroundColor,
            margin: 0,
            events: {
                load: function () {
                    var chart = Highcharts.charts[Highcharts.charts.length - 1];
                    drawMarkers(chart, markerData);
                },
                redraw: function () {
                    var chart = Highcharts.charts[Highcharts.charts.length - 1];
                    drawMarkers(chart, markerData);
                }
            }
        },
        mapView: electionMapView(overview),
        credits: {
            enabled: true,
            text: 'Highcharts.com | © OpenStreetMap contributors | Protomaps',
            href: 'https://www.openstreetmap.org/copyright'
        },
        plotOptions: {
            map: {
                events: {
                    mouseOut: function () {
                        $("#mapbanner").html(nationalhtml);
                        $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                    }

                }
            }
        },
        mapNavigation: {
            enabled: ElectionMap.Settings.mapNavigation.enabled,
            buttonOptions: {
                verticalAlign: 'bottom',
                x: 10
            }
        },
        tooltip: {
            backgroundColor: {
                linearGradient: [0, 0, 0, 60],
                stops: [
                    [0, '#FFFFFF'],
                    [1, '#ccc']
                ]
            },
            borderWidth: 1,
            borderColor: '#AAA',
            borderRadius: 5,
            padding: 0,

            animation: ElectionMap.Settings.tooltip.animation,
            enabled: ElectionMap.Settings.tooltip.enabled,
            hideDelay: ElectionMap.Settings.tooltip.hideDelay,
            shadow: true,
            useHTML: true,
            pointFormat: "{point.Name}",
            formatter: function () {



                var html = "";
                html = "<h4 class='MapTitle'><b></b> " + this.point.Name + "</h4>";
                if (partyId > 0) {
                    html = "<h4 class='MapTitle'><b></b> " + this.point.Name + "</h4>";
                }
                if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                    $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"><span/>");
                }
                if (overviewJoin1 == "VDNumber") {
                    html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + "</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + "</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                if (overviewJoin1 == "PklWardID") {
                    html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + "</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + "</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in'  style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                html += " <div class='wrapper  col-xs-12' style='display:inline-block;'>";
                if (this.point.FirstParty.WardSeatsWon == 0) {
                    html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
                    html += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
                    html += "</div>";
                }
                else {
                    try {
                        if (this.point.FirstParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.FirstParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.FirstParty.partyName, [6, true]);


                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";



                        }
                    } catch (err) { }
                    try {
                        if (this.point.SecondParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.SecondParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.SecondParty.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";


                        }
                    } catch (err) { }
                    try {
                        if (this.point.Other.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.Other.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.Other.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs'  style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>SEATS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>COUNCILS</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.CouncilsWon + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                            html += "</div>";
                        }
                    }
                    catch (err) { }
                }
                html += "</div>";

                $("#mapbanner").html(html);
                $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                if (overviewJoin1 == "MunicId") {
                    var name = this.point.Name.split(" - ");
                    return '<span style="padding:4px;">' + name[0] + '</span>';
                }
                if (overviewJoin1 == "PklWardID") {

                    return '<span style="padding:4px;">Ward - ' + this.point.Name + '</span>';
                }
                if (overviewJoin1 == "VDNumber") {

                    return '<span style="padding:4px;">VD - ' + this.point.Name + '</span>';
                }
                else {
                    return '<span style="padding:4px;">' + this.point.Name + '</span>';
                }
            },


        },
        legend: {
            symbolRadius: 0,
            layout: 'vertical',
            align: 'right',
            verticalAlign: 'top',
            backgroundColor: '#F9F9F9',
            enabled: ElectionMap.Settings.legend.enabled,
            y: 0,
            padding: 6,
            navigation: {
                activeColor: '#3E576F',
                animation: true,
                arrowSize: 12,
                inactiveColor: '#CCC',
                style: {
                    fontWeight: 'bold',
                    color: '#333',
                    fontSize: '12px'
                }
            }
        },
        animate: {
            enabled: ElectionMap.Animate
        },
        series: _series,


    }, function (chart) {
        try {
            MapCompleted();
        }
        catch (err) { }

    });

    $("#mapTypeSelect").hide();
    if (!isCouncil) {
        var t = "View map by | <select id=\"cbByMapType\" style=\"color:#B7B9B8;border:none;outline:none\" onchange=\"electionMap.changeByElectionMap()\"><option id='optVotes' value='VOTES'>Votes</option><option value='SEATS' id='optSeats'>Ward Winners</option></select>";
        //var t = " View map by | <select id=\"cbMapType\" style=\"border: currentColor; border-image: none; color: rgb(183, 185, 184);\" onchange=\"electionMap.changeMap()\"><option id=\"optVotes\" value=\"VOTES\">Votes</option><option id=\"optSeats\" value=\"SEATS\">Ward Winners</option></select>"
        //$("#mapTypeSelect").hide();
        //$("#byMapTypeSelect").hide();
        if ($("#mapDivBC").html().indexOf("VD -") != -1 || $("#mapDivBC").html().indexOf("Ward") != -1) {
            //$("#optCouncil").hide();
            $("#optSeats").show();
            $("#byMapTypeSelect")[0].innerHTML = t;
            $("#byMapTypeSelect").show();
        }
        else {
            $("#byMapTypeSelect").hide();
            //    $("#optCouncil").show();
            //    $("#optSeats").show();
        }
        if ($("#mapbanner").html().indexOf("VD -") != -1) {
            $("#optSeats")[0].hidden = true;
        }
        else {
            $("#optSeats").show();
        }

    } else {
        //var t = "View map by | <select id=\"cbByMapType\" style=\"color:#B7B9B8;border:none;outline:none\" onchange=\"electionMap.changeByElectionMap()\"><option id=\"optByVotes\" value=\"VOTES\">Votes</option><option id=\"optBySeats\" value=\"SEATS\">Ward Winners</option><option id=\"optByCouncil\" value=\"COUNCIL\">Councils</option></select>";
        //$("#byMapTypeSelect")[0].innerHTML = t;
        $("#byMapTypeSelect").show();
    }

    //var chart = Highcharts.charts[Highcharts.charts.length - 1];
    //$(chart.legend.allItems).each(function (i, slice) {
    //    $(slice.legendSymbol.element).attr('stroke-width', '1');
    //    $(slice.legendSymbol.element).attr('stroke', 'black');
    //});

    var chart = Highcharts.charts[Highcharts.charts.length - 1];

    if (chart && chart.legend && chart.legend.allItems) {
        $(chart.legend.allItems).each(function (i, slice) {
            if (slice.legendSymbol && slice.legendSymbol.element) {
                $(slice.legendSymbol.element)
                    .attr('stroke-width', '1')
                    .attr('stroke', 'black');
            }
        });
    }

}

function RenderCouncilByElectionMap(ElectionMap, isCouncil, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId) {
    electionType = 'by';
    colorAxis.push({
        from: 9999,
        to: 9999,
        name: "No By-Election",
        color: "#c3c4d5",
        title: "ByElections",
    });
    colorAxis.push({
        from: 8888,
        to: 8888,
        name: "No Result",
        color: "#fff",
        title: ""
    });

    $("#chkhd").hide();
    eMap = ElectionMap;
    var name = '';
    if (top.Name == 'National') {
        name = 'South Africa';
    }
    else {
        name = top.Name;
    }

    var infoborder = '2px';
    if (overviewJoin1 == "MunicId") {
        infoborder = '1.5px';
    }
    if (overviewJoin1 == "PklWardID") {
        infoborder = '1px';
    }
    if (overviewJoin1 == "VDNumber") {
        infoborder = '0.5px';
    }
    var _partyName = "";
    if (partyId > 0) {
        for (p = 0; p < ElectionMap.partyList.length; p++) {
            if (ElectionMap.partyList[p].ID == partyId) {
                _partyID = p;
                _partyName = ElectionMap.partyList[p].Name;
            }
        }
    }
    var nationalhtml = ""
    nationalhtml = "<h4 class='MapTitle'><b></b> " + name + " - Leading Party</h4>";
    if (partyId > 0) {
        nationalhtml = "<h4 class='MapTitle'><b></b> " + _partyName + " - Party Support</h4>";
    }

    if (electionMap.getPreviousLevel().level == "Munic") {
        nationalhtml = "<h4 class='MapTitle'><b></b>" + name + " - Leading Party</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle'><b></b>" + _partyName + " - Party Support</h4>";
        }
    }
    if (overviewJoin1 == "VDNumber") {
        nationalhtml = "<h4 class='MapTitle'><b></b> VD - " + name + " - Leading Party</h4>";
        if (partyId > 0) {
            nationalhtml = "<h4 class='MapTitle'><b></b> VD - " + _partyName + " - Party Support</h4>";
        }
    }
    if (partyId > 0 && overviewdata.length == 0) {

        nationalhtml = "<h4 class='MapTitle' >No results have been found for " + _partyName + " for the election " + ElectionMap.currentYear + " selected</h4>";
    }

    nationalhtml += "<div class='wrapper col-xs-12' style='display:inline-block;'>";
    try {
        if (top.FirstParty.CouncilsWon == 0) {
            nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
            nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
            nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
            nationalhtml += "</div>";
        }
        else {
            if (top.FirstParty.length != 0) {
                var color = "";
                for (i = 0; i < ElectionMap.partyList.length; i++) {
                    if (ElectionMap.partyList[i].Name == top.FirstParty.partyName) {
                        color = ElectionMap.partyList[i].sWebColour;
                    }
                }
                var short = truncate.apply(top.FirstParty.partyName, [6, true]);

                var short = truncate.apply(top.FirstParty.partyName, [6, true]);
                nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.FirstParty.partyName + ">" + short + "</a></div></div>";
                nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.FirstParty.CouncilsWon + "</div></div>";
                nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.FirstParty.WardSeatsWon) + "</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.FirstParty.per + "%</div></div>";
                nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.FirstParty.TotalValidVotes) + " </div></div>";
                nationalhtml += "</div>";
            }
            try {
                if (top.SecondParty.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.SecondParty.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.SecondParty.partyName, [6, true]);

                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'  >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.SecondParty.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.SecondParty.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.SecondParty.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.SecondParty.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.SecondParty.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
            try {
                if (top.Other.length != 0) {
                    var color = "";
                    for (i = 0; i < ElectionMap.partyList.length; i++) {
                        if (ElectionMap.partyList[i].Name == top.Other.partyName) {
                            color = ElectionMap.partyList[i].sWebColour;
                        }
                    }
                    var short = truncate.apply(top.Other.partyName, [6, true]);

                    nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'  >";
                    nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                    nationalhtml += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + top.Other.partyName + ">" + short + "</a></div></div>";
                    nationalhtml += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + top.Other.CouncilsWon + "</div></div>";
                    nationalhtml += "<div class='col-xs-12 seperatorLine'></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(top.Other.WardSeatsWon) + "</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + top.Other.per + "%</div></div>";
                    nationalhtml += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(top.Other.TotalValidVotes) + " </div></div>";
                    nationalhtml += "</div>";

                }
            } catch (err) { }
        }
    }
    catch (err) {
        nationalhtml += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
        nationalhtml += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
        nationalhtml += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";

        nationalhtml += "</div>";
    }
    nationalhtml += "</div>";
    var btnHtml = "";
    if (overviewJoin1 == "ProvinceId") {
        if (electionMap.nationalDetail == 1) {
            //btnHtml = "<li class='active'><a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li><li><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-left:10px;' checked='checked' id='chkdetail'/> More Detail</li>";
            btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li class='active'><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";
        }
        else {
            //btnHtml = "<a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a> <a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a> <a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-left:10px;'  id='chkdetail'/> More Detail";
            btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='text-decoration:underline;cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li class='active'><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";
        }
    }
    else {
        btnHtml = "<ul class='nav nav-tabs'><li ><a id='btnVotes'  style='cursor:pointer' onclick='electionMap.ShowVotes()'>Votes</a></li><li class='active'><a  id='btnCouncils' style='cursor:pointer'  onclick='electionMap.ShowCouncils()'>Councils</a></li><li><a  style='cursor:pointer' id='btnWards'  onclick='electionMap.ShowWards()'>Seats</a></li></ul>";
    }
    $("#buttons").html(btnHtml);
    $("#mapbanner").html(nationalhtml);
    $('#liquid').liquidcarousel({
        height: 80, duration: 100
        , hidearrows: true
    });
    geojson = Highcharts.geojson(highlight, 'map');
    var _series = []

    $('#mapOpacity').on('input', function () {
        ElectionMap.opacityLevel = Number(this.value) / 100;

        $('#opacityValue').text(this.value + '%');

        var chart = $('#' + ElectionMap.DivName).highcharts();

        if (chart) {
            var leaderSeries = chart.get('leaderData');

            if (leaderSeries) {
                leaderSeries.update({
                    opacity: ElectionMap.opacityLevel,
                    states: {
                        inactive: {
                            enabled: false
                        },
                        hover: {
                            opacity: ElectionMap.opacityLevel
                        }
                    }
                });
            }
        }
    });

    var markerData = [];
    var centroid = null;
    var lon = null;
    var lat = null;
    var munic = null;

    for (i = 0; i <= highlightdata.length - 1; i++) {
        munic = highlightdata[i].MunicId;

        for (j = 0; j <= highlight.features.length - 1; j++) {
            if (munic == highlight.features[j].properties.MunicId) {
                centroid = turf.centroid(highlight.features[j]);

                lon = centroid.geometry.coordinates[0];
                lat = centroid.geometry.coordinates[1];

                markerData.push({
                    lat: lat,
                    lon: lon
                });
            }
        }
    }

    _series.push({
        type: 'tiledwebmap',
        name: 'Protomaps South Africa',
        provider: {
            url: basemapURL
        },
        showInLegend: false
    });

    _series.push({
        id: 'leaderData',
        animation: ElectionMap.Animate,
        mapData: geojson,
        data: highlightdata,
        joinBy: [highlightjoin1, highlightjoin2],
        name: 'Leader data',
        borderColor: ElectionMap.Settings.presentationBorder.color,
        borderWidth: ElectionMap.Settings.presentationBorder.width,
        nullColor: "#c3c4d5",
        showInLegend: true,
        opacity: ElectionMap.opacityLevel,
        showInLegend: true,
        states: {
            inactive: {
                enabled: false
            },
            hover: {
                opacity: ElectionMap.opacityLevel
            }
        }
    })
    _series.push({
        animation: ElectionMap.Animate,
        data: overviewdata,
        color: 'transparent',
        mapData: overview,
        marker: {
            symbol: 'url(https://www.highcharts.com/samples/graphics/sun.png)'
        },
        joinBy: [overviewJoin1, overViewJoin2],
        name: 'province',
        borderColor: ElectionMap.Settings.infoBorder.color,
        borderWidth: infoborder,

        nullColor: "#c3c4d5",
        states: {
            hover: {
                color: ElectionMap.Settings.hover.color,
                borderColor: ElectionMap.Settings.hover.borderColor,
                borderWidth: ElectionMap.Settings.hover.borderWidth,
                enabled: ElectionMap.Settings.hover.enable,
                opacity: ElectionMap.opacityLevel
            }
        }, point: {
            events: {
                click: function (e) {

                    if (!Modernizr.touch || this.state == 'selected') {
                        if (electionMap.getPreviousLevel().level != "Munic") {
                            electionMap.executeClick(e.point[pointId], pointName, ElectionMap.ReturnFunction, 0, e.point.Name, partyId);
                        }
                    }
                    this.state = 'selected';

                }
            }
        },
    });

    Highcharts.maps["hc-transform"] = { "default": { "crs": "WGS84" } };
    $('#' + ElectionMap.DivName).highcharts('Map', {

        title: {
            text: ' '
        },
        colorAxis: {
            dataClasses: colorAxis,
        },
        chart: {
            animation: false,
            backgroundColor: ElectionMap.Settings.chart.backgroundColor,
            margin: 0,
            events: {
                load: function () {
                    var chart = Highcharts.charts[Highcharts.charts.length - 1];
                    drawMarkers(chart, markerData);
                },
                redraw: function () {
                    var chart = Highcharts.charts[Highcharts.charts.length - 1];
                    drawMarkers(chart, markerData);
                }
            }
        },
        mapView: electionMapView(overview),
        credits: {
            enabled: true,
            text: 'Highcharts.com | © OpenStreetMap contributors | Protomaps',
            href: 'https://www.openstreetmap.org/copyright'
        },
        plotOptions: {
            map: {
                events: {
                    mouseOut: function () {
                        $("#mapbanner").html(nationalhtml);
                        $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                    }

                }
            }
        },
        mapNavigation: {
            enabled: ElectionMap.Settings.mapNavigation.enabled,
            buttonOptions: {
                verticalAlign: 'bottom',
                x: 10,

            }
        },
        tooltip: {
            backgroundColor: {
                linearGradient: [0, 0, 0, 60],
                stops: [
                    [0, '#FFFFFF'],
                    [1, '#ccc']
                ]
            },
            borderWidth: 1,
            borderColor: '#AAA',
            borderRadius: 5,
            padding: 0,

            animation: ElectionMap.Settings.tooltip.animation,
            enabled: ElectionMap.Settings.tooltip.enabled,
            hideDelay: ElectionMap.Settings.tooltip.hideDelay,
            shadow: true,
            useHTML: true,
            pointFormat: "{point.Name}",
            formatter: function () {



                var html = "";
                html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Leading Party</h4>";
                if (partyId > 0) {
                    html = "<h4 class='MapTitle'><b></b> " + this.point.Name + " - Party Support</h4>";
                }
                if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                    $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"><span/>");
                }
                if (overviewJoin1 == "VDNumber") {
                    html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + " - Leading Party</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> VD - " + this.point.Name + " - Party Support</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in' style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                if (overviewJoin1 == "PklWardID") {
                    html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Leading Party</h4>";
                    if (partyId > 0) {
                        html = "<h4 class='MapTitle'><b></b> Ward - " + this.point.Name + " - Party Support</h4>";
                    }
                    if (Modernizr.touch && electionMap.getPreviousLevel().level != "vd") {
                        $("#Mobilebuttons").html("<span class='glyphicon glyphicon-zoom-in'  style='float:right' onclick=\"mobileClick(" + this.point[pointId] + ", '" + pointName + "', 2, '" + this.point.Name + "', " + partyId + ");\"></span>");
                    }
                }
                html += " <div class='wrapper  col-xs-12' style='display:inline-block;'>";
                if (this.point.FirstParty.CouncilsWon == 0) {
                    html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important'  >";
                    html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'></div></div>";
                    html += "<div class='col-xs-6 partyNameDiv' style='height:78px;'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:'></div><a title='No Results'>No Results</a></div></div>";
                    html += "</div>";
                }
                else {
                    try {
                        if (this.point.FirstParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.FirstParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.FirstParty.partyName, [6, true]);

                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12' style='padding-left:2px!important;padding-right:2px;!important' >";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.FirstParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.FirstParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.FirstParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.FirstParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";



                        }
                    } catch (err) { }
                    try {
                        if (this.point.SecondParty.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.SecondParty.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.SecondParty.partyName, [6, true]);

                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.SecondParty.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.SecondParty.CouncilsWon + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.SecondParty.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.SecondParty.TotalValidVotes) + " </div></div>";
                            html += "</div>";


                        }
                    } catch (err) { }
                    try {
                        if (this.point.Other.length != 0) {
                            var color = "";
                            for (i = 0; i < ElectionMap.partyList.length; i++) {
                                if (ElectionMap.partyList[i].Name == this.point.Other.partyName) {
                                    color = ElectionMap.partyList[i].sWebColour;
                                }
                            }
                            var short = truncate.apply(this.point.Other.partyName, [6, true]);
                            html += "<div class='col-lg-4 col-md-4 col-sm-6 col-xs-12 hidden-sm hidden-xs' style='border-left:solid 2px #000;padding-left:2px!important;padding-right:2px;!important'>";
                            html += "<div class='col-xs-12' style='text-align:right;    padding-right: 12px;'><div style='color:#808080;font-size:9pt;text-align: Right;'>COUNCILS</div></div>";
                            html += "<div class='col-xs-6 partyNameDiv'><div class='partyNameStyle'><div class='partyColorBanner' style='background-color:" + color + "'></div><a title=" + this.point.Other.partyName + ">" + short + "</a></div></div>";
                            html += "<div class='col-xs-6' style='padding-right:0;'><div style='margin-bottom:-5px;font-weight:bold;text-align:right;    padding-right: 12px;' class='percentageBig'>" + this.point.Other.CouncilsWon + "</div></div>";
                            html += "<div class='col-xs-12 seperatorLine'></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SEATS</div><div style='text-align: right' class='bottomresults'>" + numberWithCommas(this.point.Other.WardSeatsWon) + "</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: right'>SUPPORT</div><div style='text-align: right' class='bottomresults'>" + this.point.Other.per + "%</div></div>";
                            html += "<div class='col-lg-4 col-md-4 col-xs-4'><div class='BannerHeadings' style='text-align: Right'>VOTES</div><div style='text-align: Right' class='bottomresults'>" + numberWithCommas(this.point.Other.TotalValidVotes) + " </div></div>";
                            html += "</div>";
                        }
                    }
                    catch (err) { }
                }
                html += "</div>";
                $("#mapbanner").html(html);
                $('#liquid').liquidcarousel({ height: 80, duration: 100, hidearrows: true });
                if (overviewJoin1 == "MunicId") {
                    var name = this.point.Name.split(" - ");
                    return '<span style="padding:4px;">' + name[0] + '</span>';
                }
                if (overviewJoin1 == "PklWardID") {

                    return '<span style="padding:4px;">Ward - ' + this.point.Name + '</span>';
                }
                if (overviewJoin1 == "VDNumber") {

                    return '<span style="padding:4px;">VD - ' + this.point.Name + '</span>';
                }
                else {
                    return '<span style="padding:4px;">' + this.point.Name + '</span>';
                }
            },


        },
        legend: {
            symbolRadius: 0,
            layout: 'vertical',
            align: 'right',
            verticalAlign: 'top',
            backgroundColor: '#F9F9F9',
            enabled: ElectionMap.Settings.legend.enabled,
            y: 0,
            padding: 6,
            navigation: {
                activeColor: '#3E576F',
                animation: true,
                arrowSize: 12,
                inactiveColor: '#CCC',
                style: {
                    fontWeight: 'bold',
                    color: '#333',
                    fontSize: '12px'
                }
            }
        },
        animate: {
            enabled: ElectionMap.Animate
        },
        series: _series,


    }, function (chart) {
        try {
            MapCompleted();
        }
        catch (err) { }

    });

    $("#mapTypeSelect").hide();

    if (isCouncil) {

        $("#byMapTypeSelect").show();

    }

    if ($("#mapDivBC").html().indexOf("VD -") != -1 || $("#mapDivBC").html().indexOf("Ward") != -1) {
        $("#optCouncil").hide();
        $("#optSeats").show();
    }
    else {
        $("#optCouncil").show();
        $("#optSeats").show();
    }
    if ($("#mapDivBC").html().indexOf("VD -") != -1) {
        $("#optSeats").hide();
    }
    else {
        $("#optSeats").show();
    }

    //var chart = Highcharts.charts[Highcharts.charts.length - 1];
    //$(chart.legend.allItems).each(function (i, slice) {
    //    $(slice.legendSymbol.element).attr('stroke-width', '1');
    //    $(slice.legendSymbol.element).attr('stroke', 'black');
    //});

    var chart = Highcharts.charts[Highcharts.charts.length - 1];

    if (chart && chart.legend && chart.legend.allItems) {
        $(chart.legend.allItems).each(function (i, slice) {
            if (slice.legendSymbol && slice.legendSymbol.element) {
                $(slice.legendSymbol.element)
                    .attr('stroke-width', '1')
                    .attr('stroke', 'black');
            }
        });
    }
}

//****************************************
