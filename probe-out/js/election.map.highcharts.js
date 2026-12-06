var hostedUrl = "https://results.elections.org.za/electionMap/";

if (typeof Array.prototype.indexOf !== 'function') {
    Array.prototype.indexOf = function (item) {
        for (var i = 0; i < this.length; i++) {
            if (this[i] === item) {
                return i;
            }
        }
        return -1;
    };
}
/** @class {electionMap} */
window.electionMap = (function () {
    function ElectionMap(els) {
        for (var i = 0; i < els.length; i++) {
            this[i] = els[i];
        }
        this.length = els.length;

    }
    // ========= UTILS =========

    ElectionMap.DivName = function () {
        return this;
    }
    ElectionMap.ReturnFunction = function () {
        return this;
    }
    // =============Variable=============
    ElectionMap.Colors = function () {
        return this;
    }
    ElectionMap.Settings = function () {
        return this;
    }
    ElectionMap.Animate = function () {
        return this;
    }
    ElectionMap.Results = function () {
        return this;
    }
    ElectionMap.PartySupportColorAxis = function () {
        return [{
            from: 0,
            to: 0,
            name: "0%",
            color: "#f3f3f3"
        }, {
            from: 1,
            to: 1,
            name: ">1% - 2%",
            color: "rgb(206,255,231)"
        }, {
            from: 2,
            to: 3,
            name: ">2% - 4%",
            color: "rgb(206,255,231)"
        }, {
            from: 4,
            to: 5,
            name: ">4% - 6%",
            color: "rgb(179,255,201)"
        }, {
            from: 6,
            to: 10,
            name: ">5% - 10%",
            color: "rgb(166,255,210)"
        }
        , {
            from: 11,
            to: 20,
            name: ">10% - 20%",
            color: "rgb(119,215,196)"
        }
        , {
            from: 21,
            to: 40,
            name: ">20% - 40%",
            color: "rgb(140,218,255)"
        }
        , {
            from: 41,
            to: 66,
            name: ">40% - 66%",
            color: "rgb(150,176,255)"
        }
        , {
            from: 67,
            to: 80,
            name: ">66% - 80%",
            color: "rgb(138,113,240)"
        }
        , {
            from: 80,
            to: 100,
            name: ">80% - 100%",
            color: "rgb(96,0,192)"
        }
        //, {
        //    from: 100,
        //    to: 100000,
        //    name: ">80% - 100%",
        //    color: "red"
        //}
        ];
    }

    ElectionMap.PartySupportSeatsColorAxis = function () {
        return [{
            from: 0,
            to: 0,
            name: "0%",
            color: "rgb(255,255,255)"
        }, {
            from: 1,
            to: 1,
            name: ">1% - 2%",
            color: "rgb(206,255,231)"
        }, {
            from: 2,
            to: 3,
            name: ">2% - 4%",
            color: "rgb(206,255,231)"
        }, {
            from: 4,
            to: 5,
            name: ">4% - 6%",
            color: "rgb(179,255,201)"
        }, {
            from: 6,
            to: 10,
            name: ">5% - 10%",
            color: "rgb(166,255,210)"
        }
        , {
            from: 11,
            to: 20,
            name: ">10% - 20%",
            color: "rgb(119,215,196)"
        }
        , {
            from: 21,
            to: 40,
            name: ">20% - 40%",
            color: "rgb(140,218,255)"
        }
        , {
            from: 41,
            to: 66,
            name: ">40% - 66%",
            color: "rgb(150,176,255)"
        }
        , {
            from: 67,
            to: 80,
            name: ">66% - 80%",
            color: "rgb(138,113,240)"
        }
        , {
            from: 80,
            to: 100,
            name: ">80% - 100%",
            color: "rgb(96,0,192)"
        }];
    }
    ElectionMap.PartySupportCouncilColorAxis = function () {
        return [
  {
      from: 1,
      to: 1,
      name: "Council Not Won",
      color: "#FFF"
  }
        , {
            from: 2,
            to: 2,
            name: "Council Won",
            color: "rgb(96,0,192)"
        }];
    }
    ElectionMap.PartySupportWardColorAxis = function () {
        return [
       {
           from: 1,
           to: 1,
           name: "Ward Not Won",
           color: "#FFF"
       }
        , {
            from: 2,
            to: 2,
            name: "Ward Won",
            color: "rgb(96,0,192)"
        }];
    }
    ElectionMap.ElectionType = function () { return this; }
    ElectionMap.PreviousLevel = function () { return this; }
    ElectionMap.PreviousId = function () { return this; }
    ElectionMap.currentData = function () { return this; }
    ElectionMap.currentPartyName = function () { return this; }
    ElectionMap.currentPartyId = function () { return this; }
    ElectionMap.currentYear = function () { return this; }
    ElectionMap.currentMunicId = function () { return this; }
    ElectionMap.currentWardId = function () { return this; }
    ElectionMap.partyList = function () { return this; }

    //ElectionMap.changeMapType = function (mapType) {
    //    if (ElectionMap.currentPartyId != null && ElectionMap.currentPartyId != "") {
    //        if (mapType == 0) {
    //            var currentLevel = electionMap.getPreviousLevel();
    //            if (currentLevel.level == "National") {
    //                electionMap.ShowNationalPartySupportCS(currentLevel.year, ElectionMap.currentData, currentLevel.partyId, currentLevel.partyName);
    //            }
    //            if (currentLevel.level == "province") {
    //                electionMap.ShowProvincePartySupportCS(currentLevel.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "munic") {
    //                electionMap.ShowMunicPartySupportCS(currentLevel.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "ward") {
    //                electionMap.ShowMunicPartySupportCS(currentLevel.year, ElectionMap.currentData, ElectionMap.currentMunicId, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "vd") {
    //                electionMap.ShowMunicPartySupportCS(currentLevel.year, ElectionMap.currentData, ElectionMap.currentMunicId, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //        }
    //        if (mapType == 1) {
    //            var currentLevel = electionMap.getPreviousLevel();
    //            if (currentLevel.level == "National") {
    //                electionMap.ShowNationalPartySupportWS(ElectionMap.year, ElectionMap.currentData, currentLevel.partyId, currentLevel.partyName);
    //            }
    //            if (currentLevel.level == "province") {
    //                electionMap.ShowProvincePartySupportWS(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "munic") {
    //                electionMap.ShowMunicPartySupportWS(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "ward") {
    //                electionMap.ShowWardPartySupportWS(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "vd") {
    //                electionMap.ShowWardPartySupportWS(ElectionMap.year, ElectionMap.currentData, ElectionMap.currentMunicId, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //        }
    //        if (mapType == 2) {
    //            var currentLevel = electionMap.getPreviousLevel();
    //            if (currentLevel.level == "National") {
    //                electionMap.ShowNationalPartySupport(ElectionMap.year, ElectionMap.currentData, currentLevel.partyId, currentLevel.partyName);
    //            }
    //            if (currentLevel.level == "province") {
    //                electionMap.ShowProvincePartySupport(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "munic") {
    //                electionMap.ShowMunicPartySupport(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "ward") {
    //                electionMap.ShowWardPartySupport(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "vd") {
    //                electionMap.showVDPartySupport(ElectionMap.year, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //        }
    //    }
    //    else {
    //        if (mapType == 0) {
    //            var currentLevel = electionMap.getPreviousLevel();
    //            if (currentLevel.level == "National") {
    //                electionMap.ShowNationalPRSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.partyId, currentLevel.partyName);
    //            }
    //            if (currentLevel.level == "province") {
    //                electionMap.ShowProvincePRSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "munic") {
    //                electionMap.ShowMunicPRSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "ward") {
    //                electionMap.ShowMunicPRSeats(ElectionMap.currentYear, ElectionMap.currentData, ElectionMap.currentMunicId, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "vd") {
    //                electionMap.ShowMunicPRSeats(ElectionMap.currentYear, ElectionMap.currentData, ElectionMap.currentMunicId, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //        }
    //        if (mapType == 1) {
    //            var currentLevel = electionMap.getPreviousLevel();
    //            if (currentLevel.level == "National") {
    //                electionMap.ShowNationalWardSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.partyId, currentLevel.partyName);
    //            }
    //            if (currentLevel.level == "province") {
    //                electionMap.ShowProvinceWardSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "munic") {
    //                electionMap.ShowMunicWardSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "ward") {
    //                electionMap.ShowMunicWardSeats(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "vd") {
    //                electionMap.ShowWardSeats(ElectionMap.currentYear, ElectionMap.currentData, ElectionMap.currentWardId, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //        }
    //        if (mapType == 2) {
    //            var currentLevel = electionMap.getPreviousLevel();
    //            if (currentLevel.level == "National") {
    //                electionMap.ShowNationalVotes(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.partyId, currentLevel.partyName);
    //            }
    //            if (currentLevel.level == "province") {
    //                electionMap.ShowProvinceVotes(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "munic") {
    //                electionMap.ShowMunicVotes(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "ward") {
    //                electionMap.ShowWardVotes(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //            if (currentLevel.level == "vd") {
    //                electionMap.showVDVotes(ElectionMap.currentYear, ElectionMap.currentData, currentLevel.id, ElectionMap.currentPartyId, ElectionMap.currentPartyName);
    //            }
    //        }
    //    }
    //}

    ElectionMap.ProvinceID = function () { return this; }
    ElectionMap.MunicID = function () { return this; }
    ElectionMap.WardId = function () { return this; }
    ElectionMap.VDNumber = function () { return this; }
    ElectionMap.MapTypeCurrent = function () { return this; }
    ElectionMap.ProvinceNameCurrent = function () { return this; }
    ElectionMap.MunicNameCurrent = function () { return this; }
    ElectionMap.WardNameCurrent = function () { return this; }
    ElectionMap.VDNameCurrent = function () { return this; }
    ElectionMap.initLegend = function () { return this; }
    ElectionMap.isMobile = function () { return this; }
    ElectionMap.opacityLevel = function () { return this; }


    var electionMap = {
        hiddenParty: [],
        /** @enum {MapType}
        *   @name mapType
        * @description Enum for selecting Map type */
        MapType: {
            COUNCIL: 0,
            WARD: 1,
            VOTES: 2,
        },
        /** @enum {MapDetailType}
        *   @name MapDetailType
        * @description Enum for selecting Map detail type - highdetails loads bigger files only applicable to national levels
        */
        MapDetailType: {
            Normal: 0,
            HighDetail: 1
        },
        ElectionType: String(),
        ProvinceNameCurrent: String(),
        ProvinceID: String(),
        MunicID: String(),
        opacityLevel: Number(),

        MunicNameCurrent: String(),
        WardNameCurrent: String(),
        WardId: String(),
        changeHighDetail: function () {
            if ($("#chkdetail").prop('checked')) {
                electionMap.nationalDetail = 1;
                electionMap.executeClick("", "national", ElectionMap.ReturnFunction, 2, "", electionMap.partyId);
            }
            else {
                electionMap.nationalDetail = 0;
                electionMap.executeClick("", "national", ElectionMap.ReturnFunction, 2, "", electionMap.partyId);
            }
        },
        nationalDetail: Number(),
        partyId: Number(),
        HideLegend: function () {
            var chart = $('#' + ElectionMap.DivName).highcharts()
            var legend = chart.legend;
            legend.group.hide();
            legend.box.hide();
            legend.display = false;
        },

        ToggleParty: function (party) {
            var idx = electionMap.hiddenParty.indexOf(party);
            if (idx != -1) {
                vis = true;
                electionMap.hiddenParty[idx] = "";
                electionMap.hiddenParty.splice(idx, 1);
            }
            else {
                vis = false;
                electionMap.hiddenParty.push(party);
            }

            var chart = $('#' + ElectionMap.DivName).highcharts();

            $.each(chart.axes[1].series[0].points, function (point) {

                if (chart.axes[1].series[0].points[point].Party === party) {
                    chart.axes[1].series[0].points[point].setVisible(vis);
                }


            });
        },
        fullScreen: function () {
            ElectionMap.ReturnFunction("popup", ElectionMap.PreviousId, ElectionMap.MapTypeCurrent, ElectionMap.currentPartyId, "popup");
        },
        ChangeProvince: function (provId, provinceName) {
            ElectionMap.ReturnFunction("province", provId, ElectionMap.MapTypeCurrent, ElectionMap.currentPartyId, provinceName);
        },
        ShowLegend: function () {
            var chart = $('#' + ElectionMap.DivName).highcharts()
            var legend = chart.legend;
            legend.group.show();
            legend.box.show();
            legend.display = true;
        },
        /**
         *@function {getSettings} Get the styling settings for the map.
         *@name getSettings Get map settings.
         *@returns {object} returns current styling settings for the map.
        */
        getSettings: function () {
            return ElectionMap.Settings;
        },
        /** @function {setSettings} sets the styling settings for map.
         *@name setSettings Get map settings
         *@returns {object} sets settings styling settings for the map.
        */
        setSettings: function (settings) {
            $("#" + ElectionMap.DivName).html("");
            ElectionMap.Settings = settings;
        },
        ShowNationalBC: function () {
            electionMap.executeClick("", "national", ElectionMap.ReturnFunction, ElectionMap.MapTypeCurrent, "", ElectionMap.currentPartyId);
        },
        ShowProvinceBC: function () {
            electionMap.executeClick(ElectionMap.ProvinceID, "province", ElectionMap.ReturnFunction, ElectionMap.MapTypeCurrent, ElectionMap.ProvinceNameCurrent, ElectionMap.currentPartyId);
        },
        ShowMunicBC: function () {
            ElectionMap.PreviousLevel = 'Province';
            electionMap.executeClick(ElectionMap.MunicID, "munic", ElectionMap.ReturnFunction, ElectionMap.MapTypeCurrent, ElectionMap.MunicNameCurrent, ElectionMap.currentPartyId);
        },
        ShowWardBC: function () {
            ElectionMap.PreviousLevel = 'Munic';
            electionMap.executeClick(ElectionMap.WardId, "ward", ElectionMap.ReturnFunction, ElectionMap.MapTypeCurrent, ElectionMap.WardNameCurrent, ElectionMap.currentPartyId);
        },
        ShowVDBC: function () {
            electionMap.executeClick(ElectionMap.VDNumber, "vd", ElectionMap.ReturnFunction, ElectionMap.MapTypeCurrent, ElectionMap.VDNameCurrent, ElectionMap.currentPartyId);
        },
        ShowVotes: function () {
            electionMap.executeClick(electionMap.getPreviousLevel().id, electionMap.getPreviousLevel().level, ElectionMap.ReturnFunction, electionMap.MapType.VOTES, "", electionMap.partyId);
        },
        ShowCouncils: function () {
            electionMap.executeClick(electionMap.getPreviousLevel().id, electionMap.getPreviousLevel().level, ElectionMap.ReturnFunction, electionMap.MapType.COUNCIL, "", electionMap.partyId);
        },
        ShowWards: function () {
            electionMap.executeClick(electionMap.getPreviousLevel().id, electionMap.getPreviousLevel().level, ElectionMap.ReturnFunction, electionMap.MapType.WARD, "", electionMap.partyId);
        },
        ShowByElectionVotes: function () {
            electionMap.executeByElectionClick(electionMap.getPreviousLevel().id, electionMap.getPreviousLevel().level, ElectionMap.ReturnFunction, electionMap.MapType.VOTES, "", electionMap.partyId);
        },
        ShowByElectionCouncils: function () {
            electionMap.executeByElectionClick(electionMap.getPreviousLevel().id, electionMap.getPreviousLevel().level, ElectionMap.ReturnFunction, electionMap.MapType.COUNCIL, "", electionMap.partyId);
        },
        ShowByElectionWards: function () {
            electionMap.executeByElectionClick(electionMap.getPreviousLevel().id, electionMap.getPreviousLevel().level, ElectionMap.ReturnFunction, electionMap.MapType.WARD, "", electionMap.partyId);
        },
        loadScript: function (scriptLocationAndName) {
            var head = document.getElementsByTagName('head')[0];
            var script = document.createElement('script');
            script.type = 'text/javascript';
            script.src = scriptLocationAndName;
            head.appendChild(script);
        },
        /**
        @function {init} initialize map component pass the id of the div where the map must be constructed and the return function for the click
         *@name init
         *@param {string} divId - The id of the div tag where the map must be placed
         *@param {string} returnFunction - The function that will be executed when the map is clicked
         *@param {string} settings - Optional parameter to overload the settings file.
         *@param {string} settings - Optional parameter to overload the settings file.
         *@param {bool} showLegend - Show/Hide the Legend.
         *@param {bool} showBanner - Show/Hide the Top Banner.
        */
        SetPartyList: function (data) {
            ElectionMap.partyList = data;
        },
        init: function (divId, returnFunction, settings, showLegend, showBanner, isMobile) {
            ElectionMap.opacityLevel = 0.85
            ElectionMap.isMobile = isMobile;
            ElectionMap.initLegend = showLegend;
            if (showBanner == 'undefined' || showBanner == null) {
                showBanner = true;
            }
            if (showLegend == 'undefined' || showLegend == null) {
                showLegend = true;
            }
            var settingsFile = "settings"
            if (settings != null && settings != "") {
                settingsFile = settings;

            }

            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/V4/election.map.votes.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);


            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/proj4.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/jquery.liquidcarousel.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/V4/turf.min.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/V4/election.map.renderer.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            //var newscript = document.createElement('script');
            //newscript.type = 'text/javascript';
            //newscript.async = false;
            //newscript.src = hostedUrl + '/scripts/V4/highmaps.src.5.1.js';
            //(document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/V4/highmaps.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            var newscript = document.createElement('script');
            newscript.type = 'text/javascript';
            newscript.async = false;
            newscript.src = hostedUrl + '/scripts/V4/tiledwebmap.js';
            (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(newscript);

            var _height = $("#" + divId).height();

            //var t = $("<div id='mapbanner1' class='banner'><div id='mapTypeSelect' style='text-align:right;margin-right:20px;color:#0047BB;'><div id='chkhd' style='        width: 100px;display: inline;'><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-right:5px;vertical-align: top;' id='chkdetail'>Detail |</div> View map by | <select style='color:#B7B9B8;border:none;outline:none' onchange='electionMap.changeMap()' id='cbMapType' ><option id='optVotes' value='VOTES'>Votes</option><option value='SEATS' id='optSeats'>Seats</option><option value='COUNCIL' id='optCouncil'>Councils</option></select></div><hr style='margin:5px;'/><div id='mapbanner' style='    padding-bottom: 30px;}'></div></div>");
            //alert(currentType);
            //if (!isCouncil)
            //    var t = $("<div id='mapbanner1' class='banner'><div id='mapTypeSelect' style='text-align:right;margin-right:20px;color:#0047BB;'><div id='chkhd' style='width: 100px;display: inline;'><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-right:5px;vertical-align: top;' id='chkdetail'>Detail |</div> View map by | <select style='color:#B7B9B8;border:none;outline:none' onchange='electionMap.changeMap()' id='cbMapType' ><option id='optVotes' value='VOTES'>Votes</option><option value='SEATS' id='optSeats'>Seats</option><option value='COUNCIL' id='optCouncil'>Councils</option></select></div><div id='byMapTypeSelect' style='text-align:right;margin-right:20px;color:#0047BB;'>View map by | <select id=\"cbByMapType\" style=\"color:#B7B9B8;border:none;outline:none\" onchange=\"electionMap.changeByElectionMap()\"><option id=\"optByVotes\" value=\"VOTES\">Votes</option><option id=\"optBySeats\" value=\"SEATS\">Ward Winners</option></select></div><hr style='margin:5px;'/><div id='mapbanner' style='    padding-bottom: 30px;}'></div></div>");
            //else
            var t = $("<div id='mapbanner1' class='banner'><div id='mapTypeSelect' style='text-align:right;margin-right:20px;color:#0047BB;'><div id='chkhd' style='width: 100px;display: inline;'><input type='checkbox' onclick='electionMap.changeHighDetail()' style='margin-right:5px;vertical-align: top;' id='chkdetail'>Detail |</div> View map by | <select style='color:#B7B9B8;border:none;outline:none' onchange='electionMap.changeMap()' id='cbMapType' ><option id='optVotes' value='VOTES'>Votes</option><option value='SEATS' id='optSeats'>Seats</option><option value='COUNCIL' id='optCouncil'>Councils</option></select></div><div id='byMapTypeSelect' style='text-align:right;margin-right:20px;color:#0047BB;'>View map by | <select id=\"cbByMapType\" style=\"color:#B7B9B8;border:none;outline:none\" onchange=\"electionMap.changeByElectionMap()\"><option id=\"optByVotes\" value=\"VOTES\">Votes</option><option id=\"optBySeats\" value=\"SEATS\">Ward Winners</option><option id=\"optByCouncil\" value=\"COUNCIL\">Councils</option></select></div><hr style='margin:5px;'/><div id='mapbanner' style='    padding-bottom: 30px;}'></div></div>");
            var t1 = $("<div id='buttons' style='padding-left:10px;;background-color:#f2f2f2;min-width:300px;display:none'></div>");
            var t4 = "";
            if (!showBanner) {
                var t2 = $("<div id='mapDiv' style='height:100%;width:100%;'></div>");
            }
            else {
                var _calcHeight = ""

                if (_height != 0) {
                    _calcHeight = (_height - 215) + "px";
                }
                else {
                    _calcHeight = "80%"
                }

                var t2 = $("<div id='mapDiv' style='height:" + _calcHeight + ";width:100%;'></div>");
                //var t2 = $("<div id='mapDiv' style='height:100%;width:100%;'></div>");
            }
            var t3 = "";

            //var t6 = $("<button id='updateLegend' type='button'><span  class='glyphicon glyphicon-th-list' title='Toggle legend'></span></button>");
var t6 = $("<button id='showInfo' type='button'><span  class='glyphicon glyphicon-info-sign' title='Information'></span></button><button id='updateLegend' type='button'><span  class='glyphicon glyphicon-th-list' title='Toggle legend'></span></button><button id='showInfo' type='button'><span  class='glyphicon glyphicon-info-sign' title='Information'></span></button>");
            if (!ElectionMap.isMobile) {
                t3 = $("<div class='col-xs-12' style='    margin-top: -22px!important;padding-left: 0;background-color:#f9f9f9'><div class='col-md-8 col-xs-12' style='padding-left: 0;'><div class='breadCrumb' id='mapDivBC'></div></div><div class='col-md-4 col-xs-12'><div style='width: 100%;text-align: right;font-size:9px;color:#000;margin-right:3px;    margin-top: 25px;' id='copy'></div></div></div>");
                t4 = $("<div style=\"top:580px;left:50px;position:absolute;z-index:1200;padding-right:0;\" id=\"opacity\"><input type=\"range\" id=\"mapOpacity\" min=\"0\" max=\"100\" value=\"85\" step=\"5\"></div>");
                t6 = "";
            }
            else {
                t6 = "";
                t4 = "";
                t3 = $("<div style='width: 100%;text-align: right;font-size:9px;color:#000;margin-right:3px;display:none;' id='copy'></div><div class='breadCrumbMobile' id='mapDivBC'></div>");
            }
            //var t5 = $("<button  id='updateLegend' class='resizeBtn' style='' onclick='' type='button'><span  class='glyphicon glyphicon-th-list' title='Toggle legend'></span></button>");
var t5 = $("<button class='infoBtn' id='showInfo' type='button'><span  class='glyphicon glyphicon-info-sign' title='Information'></span></button><button  id='updateLegend' class='resizeBtn' style='' onclick='' type='button'><span  class='glyphicon glyphicon-th-list' title='Toggle legend'></span></button>");

var t7 = $("<div id='infoBanner' class='infoBanner' style='display:none'><b>Support –</b> Party Ward & PR votes as a percentage of total valid votes<br/><b>Seats –</b> Number of seats won<br/><b>Votes –</b> Party Ward & PR votes<br/><b>Council –</b> A municipal council is the local government of a municipality</div>");

$("#" + divId).append(t4);
            $("#" + divId).append(t);

            $("#" + divId).append(t1);

            //if (!isMobile)
                

            $("#" + divId).append(t2);
$("#" + divId).append(t7);

            if (!ElectionMap.isMobile) {
                $("#" + divId).append(t5);
            }
            $("#" + divId).append(t3);
            $("#" + divId).append(t6);


            if (!showBanner) {
                $("#mapbanner1").hide();
                $("#mapDiv").css("height", "90%");
            }
            $("#mapTypeSelect").hide();
            $("#byMapTypeSelect").hide();

            ElectionMap.DivName = "mapDiv";
            ElectionMap.ReturnFunction = returnFunction;
            electionMap.nationalDetail = 0;

            $.getJSON(hostedUrl + "/" + settingsFile + ".js").then(function (json) {
                $("#" + divId).css("background-color", json.chart.backgroundColor);
                $("#" + divId).css("padding-top", "1px");
                ElectionMap.Settings = json;
                ElectionMap.Settings.legend.enabled = showLegend;
                //  loaded();
            });

        },
        getResults: function () {
            return ElectionMap.Results;
        },
        /**
        *@function {getPreviousLevel}
        *@description get the previous level before navigation.
        *@name getPreviousLevel
        *@returns  {object} Returns { "level": ElectionMap.PreviousLevel, "id": ElectionMap.PreviousId }
        */
        getPreviousLevel: function () {
            return { "level": ElectionMap.PreviousLevel, "id": ElectionMap.PreviousId };
        },
        executeClick: function (id, level, callback, mapType, pointName, partyId) {
            callback(level.toLowerCase(), id, mapType, partyId, pointName, ElectionMap.ElectionType);
        },
        executeByElectionClick: function (id, level, callback, mapType, pointName, partyId) {
     //       if (level == "ward" || level == "Ward") {
     //           var maptype1 = $("#optSeats");
     //           if (maptype1[0].selected) {
     //               mapType = 1;
     //           }
     //       } //else
     ////           mapType = 2;

            callback(level.toLowerCase(), id, mapType, partyId, pointName, ElectionMap.ElectionType);
        },
        /**
        * @function {showNational}
        * @description Show National map of results.
        * @name ShowNational
        * @param {string} year - Spatial data for the election event year.
        * @param {object} data - Election data for national,province , munic and ward.
        * @param {MapType} mapType - enum for type of map.
        * @param {MapDetailType} MapDetailType - enum for type of map detail.
        * @param {partyId} partyId - Optional parameter used for party support maps.
        * @param {partyName} partyName - Optional parameter used for party support maps.
        */
        ShowNational: function (year, data, mapType, mapDetailType, partyId, partyName) {
            //change dropdown
            ElectionMap.ElectionType = "lge";
            electionMap.nationalDetail = mapDetailType;
            ElectionMap.ProvinceID = null;
            ElectionMap.MunicID = null;
            ElectionMap.WardId = null;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            var bottomHtml = "";
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'>";
            }
            else {
                bottomHtml = "";//<div class='breadcrumbTextMobile' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer'>SA </a><i class='icon ion-chevron-right'></i><span class='glyphicon glyphicon-chevron-right' aria-hidden='true'></span></div>";
            }

            $("#mapDivBC").html(bottomHtml);


            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            if (partyId != null && partyId != "") {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        $("#copy").html("Party support Council winners by councils");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowNationalPartySupport(ElectionMap, year, data, partyId, partyName);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowNationalPartySupport(ElectionMap, year, data, partyId, partyName);
                        }
                        break;
                    case 1:
                        $("#copy").html("Party support Seat winners by wards");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowNationalPartySupport(ElectionMap, year, data, partyId, partyName);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);
                        }
                        else {
                            electionMap.ward.ShowNationalPartySupport(ElectionMap, year, data, partyId, partyName);
                        }
                        break;
                    case 2:
                        if (mapDetailType === 1) {
                            $("#copy").html("Party support voting % by wards");
                            electionMap.votes.ShowNationalPartySupportHD(ElectionMap, year, data, partyId, partyName)
                        }
                        if (mapDetailType === 0) {
                            $("#copy").html("Party support voting % by councils");
                            electionMap.votes.ShowNationalPartySupportND(ElectionMap, year, data, partyId, partyName)
                        }

                        break;

                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;
                        $("#copy").html("Leading Party By Councils");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowNational(ElectionMap, year, data);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowNational(ElectionMap, year, data);
                        }

                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Leading Party By Seats");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowNational(ElectionMap, year, data);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowNational(ElectionMap, year, data);
                        }
                        break;
                    case 2:
                        if (electionMap.nationalDetail === 1) {
                            $("#copy").html("Leading Party By Votes");
                            electionMap.votes.ShowNationalHD(ElectionMap, year, data);
                        }
                        else {
                            $("#copy").html("Leading Party By Votes");
                            electionMap.votes.ShowNationalND(ElectionMap, year, data)
                        }
                        break;
                }
            }

        },
        /**
        * @function {ShowProvince}
        * @description  Show Province map of results
        * @name ShowProvince
        * @param {string} year - Spatial data for the election event year
        * @param {int} id - Selected Province ID
        * @param {object}data - Election data for province , munic and ward
        * @param {MapType} mapType - enum for type of map.
        * @param {partyId} partyId - Optional parameter used for party support maps.
        * @param {partyName} partyName - Optional parameter used for party support maps.
        */
        ShowProvince: function (year, id, data, mapType, partyId, partyName) {
            ElectionMap.ElectionType = "lge";
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.ProvinceID = id;
            ElectionMap.MunicID = null;
            ElectionMap.WardId = null;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            if (data.Province != "" && data.Province != null) {
                ElectionMap.ProvinceNameCurrent = data.Province;
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'
            //<a onclick='electionMap.ShowProvinceBC()' style='cursor:pointer'>" + data.Province + "</a>

            var bottomHtml
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }
                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowNationalBC()' style='cursor:pointer'>South Africa </a></div>";

            }
            //var bottomHtml = "<a onclick='electionMap.ShowNationalBC()' style='cursor:pointer'>South Africa <img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'></a><a  style='cursor:pointer' onclick='electionMap.ShowProvinceBC()'> " + data.Province + " </a><img src='" + hostedUrl + "/images/map_arrow.png'  style='margin-top: -2px;'><div style='float:right;font-size:9px;color:#000;margin-top:15px;margin-right:3px;' id='copy'></div>";
            $("#mapDivBC").html(bottomHtml);




            if (partyId != '' && partyId != null) {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        $("#copy").html("Party support Council winners by councils");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowProvincePartySupport(ElectionMap, year, id, data, partyId)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowProvincePartySupport(ElectionMap, year, id, data, partyId)
                        }

                        break;
                    case 1:
                        $("#copy").html("Party support seat winners by wards");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowProvincePartySupport(ElectionMap, year, id, data, partyId);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowProvincePartySupport(ElectionMap, year, id, data, partyId);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party support voter % by wards");
                        electionMap.votes.ShowProvincePartySupport(ElectionMap, year, id, data, partyId)
                        break;
                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        $("#copy").html("Leading Party By Councils");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowProvince(ElectionMap, year, id, data)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowProvince(ElectionMap, year, id, data)
                        }

                        break;
                    case 1:
                        $("#copy").html("Leading Party By Seats");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowProvince(ElectionMap, year, id, data);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowProvince(ElectionMap, year, id, data);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowProvince(ElectionMap, year, id, data)
                        break;
                }
            }

        },
        /**
        * @function {showMunic}
        * @description Show Municipality map of results
        * @name showMunic
        * @param {string} year - Spatial data for the election event year
        * @param {int} id: Selected Munic ID
        * @param {object} data - Election data for munic, ward and Voting District
        * @param {MapType} mapType - enum for type of map.
        * @param {partyId} partyId - Optional parameter used for party support maps.
        * @param {partyName} partyName - Optional parameter used for party support maps.
        */
        showMunic: function (year, id, data, mapType, partyId, partyName, userObject) {
            ElectionMap.ElectionType = "lge";
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
            }
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.currentMunicId = id;
            ElectionMap.MunicID = id;
            ElectionMap.WardId = null;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            if (data.Municipality != "" && data.Municipality != null) {
                ElectionMap.MunicNameCurrent = data.Municipality;
            }
            if (electionMap.MunicNameCurrent != "") {
                ElectionMap.MunicNameCurrent = electionMap.MunicNameCurrent;
                electionMap.MunicNameCurrent = "";
            }
            if (electionMap.ProvinceID != "") {
                ElectionMap.ProvinceID = electionMap.ProvinceID;
                electionMap.ProvinceID = "";
            }
            if (electionMap.MunicID != "") {
                ElectionMap.MunicID = electionMap.MunicID;
                electionMap.MunicID = "";
            }
            if (electionMap.WardNameCurrent != "") {
                ElectionMap.WardNameCurrent = electionMap.WardNameCurrent;
                electionMap.WardNameCurrent = "";
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            if (electionMap.WardId != "") {
                ElectionMap.WardId = electionMap.WardId;
                electionMap.WardId = "";
            }
            var bottomHtml = ""
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'

                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowMunicBC()' style=';color:#fff;cursor:pointer'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + "</a></div>";

            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }

                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowProvinceBC()' style='cursor:pointer'>" + ElectionMap.ProvinceNameCurrent + " </a></div>";
            }
            $("#mapDivBC").html(bottomHtml);

            if (partyId != null && partyId != '') {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;
                        $("#copy").html("Party Support Council winners by council");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowMunicPartySupport(ElectionMap, year, id, data, partyId)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowMunicPartySupport(ElectionMap, year, id, data, partyId)
                        }
                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Party Support Seat winners by ward");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowMunicPartySupport(ElectionMap, year, id, data, partyId);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowMunicPartySupport(ElectionMap, year, id, data, partyId);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party Support votes % by voting districts");
                        electionMap.votes.ShowMunicPartySupport(ElectionMap, year, id, data, partyId, userObject)
                        break;

                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;
                        $("#copy").html("Leading Party By Councils");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowMunic(ElectionMap, year, id, data)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowMunic(ElectionMap, year, id, data)
                        }
                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Leading Party By Seats");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowMunic(ElectionMap, year, id, data);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowMunic(ElectionMap, year, id, data);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowMunic(ElectionMap, year, id, data)
                        break;

                }
            }
        },
        /**
         * @function {showWard}
        * @description Show Ward map of results
        * @name showWard
        * @param {string} year - Spatial data for the election event year
        * @param {int} id - Selected Ward ID
        * @param {object} data - Election data for ward and Voting District
        * @param {MapType} mapType - enum for type of map.
        * @param {partyId} partyId - Optional parameter used for party support maps.
        * @param {partyName} partyName - Optional parameter used for party support maps.
        */
        showWard: function (year, id, data, mapType, partyId, partyName, userObject) {
            //electionMap.showWard($("#year").val(), wardid, MunicData.WardResults[wardindex], UserPoint, maptype, $("#partyId").val(), $("#partyName").val());
            ElectionMap.ElectionType = "lge";
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.currentWardId = id;
            ElectionMap.WardId = id;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            if (data.WardId != "" && data.WardId != null) {
                ElectionMap.WardNameCurrent = data.WardId;
            }
            if (electionMap.MunicNameCurrent != "") {
                ElectionMap.MunicNameCurrent = electionMap.MunicNameCurrent;
                electionMap.MunicNameCurrent = "";
            }
            if (electionMap.ProvinceID != "") {
                ElectionMap.ProvinceID = electionMap.ProvinceID;
                electionMap.ProvinceID = "";
            }
            if (electionMap.MunicID != "") {
                ElectionMap.MunicID = electionMap.MunicID;
                electionMap.MunicID = "";
            }
            if (electionMap.WardNameCurrent != "") {
                ElectionMap.WardNameCurrent = electionMap.WardNameCurrent;
                electionMap.WardNameCurrent = "";
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            if (electionMap.WardId != "") {
                ElectionMap.WardId = electionMap.WardId;
                electionMap.WardId = "";
            }
            var bottomHtml = "";
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowMunicBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + " </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowWardBC()' style='cursor:pointer;color:#fff;'>" + String(ElectionMap.currentWardId).substr(String(ElectionMap.currentWardId).length - 3, 3) + "</a></div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }
                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowMunicBC()' style='cursor:pointer'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + " </a></div>";

            }
            //var bottomHtml = "<a onclick='electionMap.ShowNationalBC()' style='cursor:pointer'>South Africa <img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'></a><a  style='cursor:pointer' onclick='electionMap.ShowProvinceBC()'> " + ElectionMap.ProvinceNameCurrent + " </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowMunicBC()'> " + ElectionMap.MunicNameCurrent + " </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowWardBC()'> " + data.WardID + " </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><div style='float:right;font-size:9px;color:#000;margin-top:15px;margin-right:3px;' id='copy'></div>";
            $("#mapDivBC").html(bottomHtml);

            if (partyId != null && partyId != '') {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        //electionMap..ShowWardPR(year, id, data, userObject)
                        break;
                    case 1:
                        $("#copy").html("Party Support  seat winners by ward");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowWardPartySupport(ElectionMap, year, id, data, partyId);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowWardPartySupport(ElectionMap, year, id, data, partyId);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party Support voter % by voting districts");
                        electionMap.votes.ShowWardPartySupport(ElectionMap, year, id, data, partyId, userObject)
                        break;

                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        //electionMap..ShowWardPR(year, id, data, userObject)
                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/election.map.ward.js"]').length;
                        $("#copy").html("Leading Party By Seats");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowWard(ElectionMap, year, id, data);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowWard(ElectionMap, year, id, data);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowWard(ElectionMap, year, id, data, userObject)
                        break;
                }
            }
        },
        /**
      * @function {showVD}
     * @description Show Voting District map of results
     * @name showVD
     * @param {string} year - Spatial data for the election event year
     * @param {int} id - Selected Voting District ID
     * @param {object} data - Election data for Voting District
     * @param {MapType} mapType - enum for type of map.
     * @param {partyId} partyId - Optional parameter used for party support maps.
     * @param {partyName} partyName - Optional parameter used for party support maps.
     */
        showVD: function (year, id, data, mapType, partyId, partyName, userObject) {
            ElectionMap.ElectionType = "lge";
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.VDNumber = id;
            ElectionMap.VDNameCurrent = data.VotingDistrict;
            ElectionMap.MapTypeCurrent = mapType;
            if (electionMap.MunicNameCurrent != "") {
                ElectionMap.MunicNameCurrent = electionMap.MunicNameCurrent;
                electionMap.MunicNameCurrent = "";
            }
            if (electionMap.ProvinceID != "") {
                ElectionMap.ProvinceID = electionMap.ProvinceID;
                electionMap.ProvinceID = "";
            }
            if (electionMap.MunicID != "") {
                ElectionMap.MunicID = electionMap.MunicID;
                electionMap.MunicID = "";
            }
            if (electionMap.WardNameCurrent != "") {
                ElectionMap.WardNameCurrent = electionMap.WardNameCurrent;
                electionMap.WardNameCurrent = "";
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            if (electionMap.WardId != "") {
                ElectionMap.WardId = electionMap.WardId;
                electionMap.WardId = "";
            }
            var bottomHtml = "";
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +

                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowMunicBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + " </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowWardBC()' style='cursor:pointer;color:#fff;'>" + String(ElectionMap.WardId).substr(String(ElectionMap.WardId).length - 3, 3) + "</a></div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }
                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowWardBC()' style='cursor:pointer'>" + String(ElectionMap.WardId).substr(String(ElectionMap.WardId).length - 3) + " </a></div>";
            }
            //var bottomHtml = "<a onclick='electionMap.ShowNationalBC()' style='cursor:pointer'>South Africa <img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'></a><a  style='cursor:pointer' onclick='electionMap.ShowProvinceBC()'> " + ElectionMap.ProvinceNameCurrent + " </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowMunicBC()'> " + ElectionMap.MunicNameCurrent + " </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowWardBC()'> " + data.WardID + " </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><div style='float:right;font-size:9px;color:#000;margin-top:15px;margin-right:3px;' id='copy'></div>";
            $("#mapDivBC").html(bottomHtml);
            //     var bottomHtml = "<img src='" + hostedUrl + "/images/map_icon.png' style='cursor:pointer' onclick='electionMap.ShowNationalBC()'><a  style='cursor:pointer' onclick='electionMap.ShowProvinceBC()'> Province </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowMunicBC()'> Municipality </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowWardBC()'> Ward </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><a  style='cursor:pointer' onclick='electionMap.ShowVDBC()'> Voting District </a><img src='" + hostedUrl + "/images/map_arrow.png' style='margin-top: -2px;'><div style='float:right;font-size:9px;color:#000;margin-top:15px;margin-right:3px;' id='copy'></div>";
            //      $("#mapDivBC").html(bottomHtml);

            if (partyId != null && partyId != '') {
                switch (mapType) {
                    case 0:
                        electionMap.showVDPR(year, id, data, userObject)
                        break;
                    case 1:
                        electionMap.showVDWard(year, id, data, userObject)
                        break;
                    case 2:
                        $("#copy").html("Party support voting % by voting district");
                        electionMap.votes.showVDPartySupport(ElectionMap, year, id, data, partyId)
                        break;

                }
            }
            else {
                switch (mapType) {
                    case 0:
                        electionMap.showVDPR(year, id, data, userObject)
                        break;
                    case 1:
                        electionMap.showVDWard(year, id, data, userObject)
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.showVD(ElectionMap, year, id, data, userObject)
                        break;

                }
            }

        },
        changeMap: function () {
            mapType = $("#cbMapType").val();
            if (mapType == "VOTES") {
                electionMap.ShowVotes();
            }
            if (mapType == "COUNCIL") {
                electionMap.ShowCouncils();
            }
            if (mapType == "SEATS") {
                electionMap.ShowWards();
            }
        },
        changeByElectionMap: function () {
            mapType = $("#cbByMapType").val();
            if (mapType == "VOTES") {
                electionMap.ShowByElectionVotes();
            }
            if (mapType == "COUNCIL") {
                electionMap.ShowByElectionCouncils();
            }
            if (mapType == "SEATS") {
                electionMap.ShowByElectionWards();
            }
        },
        getColor: function (colid) {

            var color = "#ccc";
            if (colid == 0) {
                colid = 122;
                color = "rgb(0,0,128)";
            }
            if (colid == -1) {
                colid = -1;
                color = "#f3f3f3"
            }
            if (colid == 52) {
                color = "rgb(255,255,0)";
            }
            if (colid == 7) {
                color = "rgb(128,255,128)";
            }
            if (colid == 3) {
                color = "rgb(255,202,147)";
            }
            if (colid == 18) {
                color = "rgb(0,128,128)";
            }

            //"color\":\"" + ElectionMap.Colors[colid].color + "" + Math.round(json.PartyBallotResults[0].PercOfVotes) / 100 + ")\"},";


            if (colid == 499) {
                color = "#f8f8f8";
            }
            if (colid === 4) {
                color = "rgb(255,155,0)";
            }


            return color;
        },
        //****************************************
        //By-Election maps
        //****************************************
        ShowNationalByElection: function (year, eeid, data, mapType, partyId, partyName, isCouncil) {
            if (isCouncil == null || isCouncil == "" || isCouncil == undefined)
                isCouncil = false;

            ElectionMap.ElectionType = "by";
            //change dropdown
            //ElectionMap.nationalDetail = mapDetailType;
            ElectionMap.ProvinceID = null;
            ElectionMap.MunicID = null;
            ElectionMap.WardId = null;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            var bottomHtml = "";
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'>";
            }
            else {
                bottomHtml = "";
            }

            $("#mapDivBC").html(bottomHtml);


            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            if (partyId != null && partyId != "") {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        $("#copy").html("Party support Council winners by councils");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowNationalPartySupportByElection(ElectionMap, year, eeid, data, isCouncil, partyId, partyName);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowNationalPartySupportByElection(ElectionMap, year, eeid, data, isCouncil, partyId, partyName);
                        }
                        break;
                    case 1:
                        $("#copy").html("Party support Seat winners by wards");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowNationalPartySupportByElection(ElectionMap, year, data, isCouncil, partyId, partyName);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);
                        }
                        else {
                            electionMap.ward.ShowNationalPartySupportByElection(ElectionMap, year, data, isCouncil, partyId, partyName);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party support voting % by wards");
                        electionMap.votes.ShowNationalByElectionPartySupportHD(ElectionMap, year, eeid, data, isCouncil, partyId, partyName)

                        break;
                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;
                        $("#copy").html("Leading Party By Councils");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowNationalByElection(ElectionMap, year, eeid, data, isCouncil) 
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowNationalByElection(ElectionMap, year, eeid, data, isCouncil)
                        }

                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Leading Party By Seats");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowNationalByElection(ElectionMap, year, data, isCouncil);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowNationalByElection(ElectionMap, year, data, isCouncil);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowNationalByElectionHD(ElectionMap, year, eeid, data, isCouncil);
                        break;
                }
            }

        },
        ShowProvinceByElection: function (year, eeid, id, data, mapType, partyId, partyName, isCouncil) {
            if (isCouncil == null || isCouncil == "" || isCouncil == undefined)
                isCouncil = false;

            ElectionMap.ElectionType = "by";
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.ProvinceID = id;
            ElectionMap.MunicID = null;
            ElectionMap.WardId = null;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            if (data.Province != "" && data.Province != null) {
                ElectionMap.ProvinceNameCurrent = data.Province;
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }

            var dropUp = '<div class="dropup" style="">' +
              '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
              '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +
                '</ul></div>'

            var bottomHtml
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }
                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowNationalBC()' style='cursor:pointer'>South Africa </a></div>";

            }
            $("#mapDivBC").html(bottomHtml);


            if (partyId != null && partyId != '') {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        $("#copy").html("Party support Council winners by councils");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowProvincePartySupportByElection(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowProvincePartySupportByElection(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                        }

                        break;
                    case 1:
                        $("#copy").html("Party support seat winners by wards");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowProvincePartySupportByElection(ElectionMap, year, id, data, isCouncil, partyId);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowProvincePartySupportByElection(ElectionMap, year, id, data, isCouncil, partyId);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party support voter % by wards");
                        electionMap.votes.ShowProvinceByElectionPartySupport(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                        break;
                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        $("#copy").html("Leading Party By Councils");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowProvinceByElection(ElectionMap, year, eeid, id, data, isCouncil)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowProvinceByElection(ElectionMap, year, eeid, id, data, isCouncil)
                        }

                        break;
                    case 1:
                        $("#copy").html("Leading Party By Seats");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowProvinceByElection(ElectionMap, year, id, data, isCouncil);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowProvinceByElection(ElectionMap, year, id, data, isCouncil);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowProvinceByElection(ElectionMap, year, eeid, id, data, isCouncil)
                        break;
                }
            }

        },
        showMunicByElection: function (year, eeid, id, data, mapType, partyId, partyName, isCouncil) {
            if (isCouncil == null || isCouncil == "" || isCouncil == undefined)
                isCouncil = false;

            ElectionMap.ElectionType = "by";
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
            }
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.currentMunicId = id;
            ElectionMap.MunicID = id;
            ElectionMap.WardId = null;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            if (data.Municipality != "" && data.Municipality != null) {
                ElectionMap.MunicNameCurrent = data.Municipality;
            }
            if (electionMap.MunicNameCurrent != "") {
                ElectionMap.MunicNameCurrent = electionMap.MunicNameCurrent;
                electionMap.MunicNameCurrent = "";
            }
            if (electionMap.ProvinceID != "") {
                ElectionMap.ProvinceID = electionMap.ProvinceID;
                electionMap.ProvinceID = "";
            }
            if (electionMap.MunicID != "") {
                ElectionMap.MunicID = electionMap.MunicID;
                electionMap.MunicID = "";
            }
            if (electionMap.WardNameCurrent != "") {
                ElectionMap.WardNameCurrent = electionMap.WardNameCurrent;
                electionMap.WardNameCurrent = "";
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            if (electionMap.WardId != "") {
                ElectionMap.WardId = electionMap.WardId;
                electionMap.WardId = "";
            }

            var bottomHtml = ""
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'

                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowMunicBC()' style=';color:#fff;cursor:pointer'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + "</a></div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }

                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowProvinceBC()' style='cursor:pointer'>" + ElectionMap.ProvinceNameCurrent + " </a></div>";
            }
            $("#mapDivBC").html(bottomHtml);

            if (partyId != null && partyId != '') {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;
                        $("#copy").html("Party Support Council winners by council");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowMunicPartySupportByElection(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowMunicPartySupportByElection(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                        }
                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Party Support Seat winners by ward");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowMunicPartySupportByElection(ElectionMap, year, id, data, isCouncil, partyId);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowMunicPartySupportByElection(ElectionMap, year, id, data, isCouncil, partyId);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party Support votes % by voting districts");
                        electionMap.votes.ShowMunicByElectionPartySupport(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                        break;
                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.council.js"]').length;
                        $("#copy").html("Leading Party By Councils");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.council.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.council.ShowMunicByElection(ElectionMap, year, eeid, id, data, isCouncil)
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.council.ShowMunicByElection(ElectionMap, year, eeid, id, data, isCouncil)
                        }
                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Leading Party By Seats");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowMunicByElection(ElectionMap, year, id, data, isCouncil);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowMunicByElection(ElectionMap, year, id, data, isCouncil);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowMunicByElection(ElectionMap, year, eeid, id, data, isCouncil)
                        break;
                }
            }
        },
        showWardByElection: function (year, eeid, id, data, mapType, partyId, partyName, isCouncil) {
            if (isCouncil == null || isCouncil == "" || isCouncil == undefined)
                isCouncil = false;

            ElectionMap.ElectionType = "by";
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.currentWardId = id;
            ElectionMap.WardId = id;
            ElectionMap.VDNumber = null;
            ElectionMap.MapTypeCurrent = mapType;
            if (data.WardId != "" && data.WardId != null) {
                ElectionMap.WardNameCurrent = data.WardId;
            }
            if (electionMap.MunicNameCurrent != "") {
                ElectionMap.MunicNameCurrent = electionMap.MunicNameCurrent;
                electionMap.MunicNameCurrent = "";
            }
            if (electionMap.ProvinceID != "") {
                ElectionMap.ProvinceID = electionMap.ProvinceID;
                electionMap.ProvinceID = "";
            }
            if (electionMap.MunicID != "") {
                ElectionMap.MunicID = electionMap.MunicID;
                electionMap.MunicID = "";
            }
            if (electionMap.WardNameCurrent != "") {
                ElectionMap.WardNameCurrent = electionMap.WardNameCurrent;
                electionMap.WardNameCurrent = "";
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            if (electionMap.WardId != "") {
                ElectionMap.WardId = electionMap.WardId;
                electionMap.WardId = "";
            }
            var bottomHtml = "";
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowMunicBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + " </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowWardBC()' style='cursor:pointer;color:#fff;'>" + String(ElectionMap.currentWardId).substr(String(ElectionMap.currentWardId).length - 3, 3) + "</a></div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }
                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowMunicBC()' style='cursor:pointer'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + " </a></div>";

            }
            $("#mapDivBC").html(bottomHtml);

            if (partyId != null && partyId != '') {
                electionMap.partyId = partyId;
                switch (mapType) {
                    case 0:
                        break;
                    case 1:
                        $("#copy").html("Party Support  seat winners by ward");
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;

                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowWardByElectionPartySupport(ElectionMap, year, eeid, id, data, isCouncil, partyId);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowWardByElectionPartySupport(ElectionMap, year, eeid, id, data, isCouncil, partyId);
                        }
                        break;
                    case 2:
                        $("#copy").html("Party Support voter % by voting districts");
                        electionMap.votes.ShowWardByElectionPartySupport(ElectionMap, year, eeid, id, data, isCouncil, partyId)
                        break;

                }
            }
            else {
                electionMap.partyId = null;
                switch (mapType) {
                    case 0:
                        break;
                    case 1:
                        var len = $('script[src*="' + hostedUrl + '/Scripts/V4/election.map.ward.js"]').length;
                        $("#copy").html("Ward Winners");
                        if (len === 0) {
                            var s, r, t;
                            r = false;
                            s = document.createElement('script');
                            s.type = 'text/javascript';
                            s.src = hostedUrl + "/Scripts/V4/election.map.ward.js";
                            s.onload = s.onreadystatechange = function () {
                                //console.log( this.readyState ); //uncomment this line to see which ready states are called.
                                if (!r && (!this.readyState || this.readyState == 'complete')) {
                                    r = true;
                                    electionMap.ward.ShowWardByElection(ElectionMap, year, eeid, id, data, isCouncil);
                                }
                            };
                            t = document.getElementsByTagName('script')[0];
                            t.parentNode.insertBefore(s, t);

                        }
                        else {
                            electionMap.ward.ShowWardByElection(ElectionMap, year, eeid, id, data, isCouncil);
                        }
                        break;
                    case 2:
                        $("#copy").html("Leading Party By Votes");
                        electionMap.votes.ShowWardByElection(ElectionMap, year, eeid, id, data, isCouncil)
                        break;
                }
            }
        },
        showVDByElection: function (year, eeid, id, data, mapType, partyId, partyName, isCouncil) {
            if (isCouncil == null || isCouncil == "" || isCouncil == undefined)
                isCouncil = false;


            ElectionMap.ElectionType = "by";
            ElectionMap.currentData = data;
            ElectionMap.currentPartyName = partyName;
            ElectionMap.currentPartyId = partyId;
            ElectionMap.currentYear = year;
            ElectionMap.VDNumber = id;
            ElectionMap.VDNameCurrent = data.VotingDistrict;
            ElectionMap.MapTypeCurrent = mapType;
            if (electionMap.MunicNameCurrent != "") {
                ElectionMap.MunicNameCurrent = electionMap.MunicNameCurrent;
                electionMap.MunicNameCurrent = "";
            }
            if (electionMap.ProvinceID != "") {
                ElectionMap.ProvinceID = electionMap.ProvinceID;
                electionMap.ProvinceID = "";
            }
            if (electionMap.MunicID != "") {
                ElectionMap.MunicID = electionMap.MunicID;
                electionMap.MunicID = "";
            }
            if (electionMap.WardNameCurrent != "") {
                ElectionMap.WardNameCurrent = electionMap.WardNameCurrent;
                electionMap.WardNameCurrent = "";
            }
            if (electionMap.ProvinceNameCurrent != "" && electionMap.ProvinceNameCurrent != 'undefined' && electionMap.ProvinceNameCurrent != null) {
                ElectionMap.ProvinceNameCurrent = electionMap.ProvinceNameCurrent;
                electionMap.ProvinceNameCurrent = "";
            }
            if (electionMap.WardId != "") {
                ElectionMap.WardId = electionMap.WardId;
                electionMap.WardId = "";
            }
            var bottomHtml = "";
            if (!ElectionMap.isMobile && $(window).width() > 500) {
                var dropUp = '<div class="dropup" style="">' +
                '<button style="font-size: 13px;background-color: #0D5CAB; padding: 0px;margin-top: -4px;background-image: none;box-shadow: none;;font-weight:bold;color:#fff;border:0;" class="btn btn-default dropdown-toggle" type="button" id="dropdownMenu2" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +

                '<span class="glyphicon glyphicon-chevron-down" style="padding-left: 10px;"></span> ' +
                '</button> <ul class="dropdown-menu" aria-labelledby="dropdownMenu2">' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(1,\'Eastern Cape\');">Eastern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(2,\'Free State\');">Free State</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(3,\'Gauteng\');">Gauteng</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(4,\'KwaZulu-Natal\');">KwaZulu-Natal</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(5,\'Mpumalanga\');">Mpumalanga</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(6,\'Northern Cape\');">Northern Cape</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(7,\'Limpopo\');">Limpopo</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(8,\'North West\');">North West</a></li>' +
                '<li><a href="#" onclick="electionMap.ChangeProvince(9,\'>Western Cape\');">Western Cape</a></li>' +

                '</ul></div>'
                bottomHtml = "<div class='breadcrumbText' ><a onclick='electionMap.ShowNationalBC()' style='cursor:pointer;color:#fff;'>South Africa </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a  onclick='electionMap.ShowProvinceBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.ProvinceNameCurrent + "</a></div><div class='breadcrumbText' >" + dropUp + "</div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowMunicBC()' style='cursor:pointer;color:#fff;'>" + ElectionMap.MunicNameCurrent.substr(0, ElectionMap.MunicNameCurrent.indexOf('-')) + " </a></div><img class='breadcrumbdivider' src='" + hostedUrl + "/images/breadcrumb.png'><div class='breadcrumbText' ><a onclick='electionMap.ShowWardBC()' style='cursor:pointer;color:#fff;'>" + String(ElectionMap.WardId).substr(String(ElectionMap.WardId).length - 3, 3) + "</a></div>";
            }
            else {
                var prov = "";
                if (ElectionMap.ProvinceNameCurrent == "Eastern Cape") {
                    prov = "EC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Free State") {
                    prov = "FS";
                }
                if (ElectionMap.ProvinceNameCurrent == "Gauteng") {
                    prov = "GT";
                }
                if (ElectionMap.ProvinceNameCurrent == "KwaZulu-Natal") {
                    prov = "KZN";
                }
                if (ElectionMap.ProvinceNameCurrent == "Mpumalanga") {
                    prov = "MP";
                }
                if (ElectionMap.ProvinceNameCurrent == "Northern Cape") {
                    prov = "NC";
                }
                if (ElectionMap.ProvinceNameCurrent == "Limpopo") {
                    prov = "LP";
                }
                if (ElectionMap.ProvinceNameCurrent == "North West") {
                    prov = "NW";
                }
                if (ElectionMap.ProvinceNameCurrent == "Western Cape") {
                    prov = "WC";
                }
                bottomHtml = "<div class='breadcrumbTextMobile' >Back to: <a onclick='electionMap.ShowWardBC()' style='cursor:pointer'>" + String(ElectionMap.WardId).substr(String(ElectionMap.WardId).length - 3) + " </a></div>";
            }
            $("#mapDivBC").html(bottomHtml);

            if (partyId != null && partyId != '') {
                $("#copy").html("Party support voting % by voting district");
                electionMap.votes.showVDByElectionPartySupport(ElectionMap, year, eeid, id, data, isCouncil, partyId)
            }
            else {
                $("#copy").html("Leading Party By Votes");
                //electionMap.votes.showVDByElection(ElectionMap, year, eeid, id, data, isCouncil, userObject)
                electionMap.votes.showVDByElection(ElectionMap, year, eeid, id, data, isCouncil)
            }

        },
        //****************************************
    };
    return electionMap;
}());
