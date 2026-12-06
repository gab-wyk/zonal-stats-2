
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
window.electionMap.votes = (function () {
    function ElectionMapVotes(els) {
        for (var i = 0; i < els.length; i++) {
            this[i] = els[i];
        }
        this.length = els.length;

    }
    var electionMapVotes = {
        compare: function (a, b) {
            if (a.per > b.per) return -1;
            if (a.per < b.per)
                return 1;
            return 0;
        },
        ShowNationalHD: function (ElectionMap, year, data) {
            var electionData = data;
            var OverViewData = []
            if (electionData) {
                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var arrParty = [];
                var leadingPer = 0;
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    leadingPer = electionData.PartyBallotResults[ii].PercOfVotes;
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }

                arrParty.sort(electionMapVotes.compare);
                top = {
                    "Name": "National",
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],
                    "Independants": topIndependants
                };


                for (i = 0; i < electionData.ProvinceResults.length; i++) {
                    arrParty = [];
                    for (ii = 0; ii < electionData.ProvinceResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.ProvinceResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }

                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.ProvinceResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].CouncilsWon,
                            "WardSeatsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(secondParty);

                    }
                    leadingPer = 0;
                    arrParty.sort(electionMapVotes.compare);
                    var json = electionData.ProvinceResults[i];
                    OverView[i] = {

                        "province": electionData.ProvinceResults[i].Province,
                        "Name": electionData.ProvinceResults[i].Province,
                        "ProvinceId": electionData.ProvinceResults[i].ProvinceID,
                        "per": json.PartyBallotResults[0].PercOfVotes,
                        "Party": arrParty[0].partyName,
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],
                        "Independants": Independants
                    };

                }
            }
            var highLightData = [];
            var counter = 0;
            var colorAxis = [];
            var partyName = [];
            for (ii = 0; ii < data.ProvinceResults.length; ii++) {
                for (iii = 0; iii < data.ProvinceResults[ii].MunicipalityResults.length; iii++) {
                    for (v = 0; v < data.ProvinceResults[ii].MunicipalityResults[iii].WardResults.length; v++) {
                        var json = data.ProvinceResults[ii].MunicipalityResults[iii].WardResults[v];

                        for (i = 0; i < json.PartyBallotResults.length; i++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json.PartyBallotResults[i].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && partyName.length < 13 && json.PartyBallotResults[i].IsLeadingPartyVotes) {
                                var colid = json.PartyBallotResults[i].ID;

                                partyName.push(ElectionMap.partyList[_partyID].Name);

                                colorAxis.push({
                                    from: json.PartyBallotResults[i].ID,
                                    to: json.PartyBallotResults[i].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: ElectionMap.partyList[_partyID].sWebColour,
                                    title: ElectionMap.partyList[_partyID].Name

                                });
                            }
                        }

                        var perVotes = Math.round(json.PartyBallotResults[0].PercOfVotes);
                        if (perVotes == 0) {
                            perVotes = 10;

                        }
                        perVotes = perVotes / 100;
                        if (perVotes < 0.2) {
                            perVotes = 0.25;
                        }
                        var found = false;
                        for (i = 0; i < json.PartyBallotResults.length; i++) {

                            if (json.PartyBallotResults[i].IsLeadingPartyVotes) {
                                found = true;
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == json.PartyBallotResults[i].ID) {
                                        _partyID = p;
                                    }
                                }
                                if (String(json.WardID).substr(4, 4) == "0000") {
                                    console.log("no Result");
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": "No Ward",
                                        "per": "No Ward",
                                        "value": 9999,

                                    };

                                }
                                else {
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json.PartyBallotResults[i].PercOfVotes,
                                        "value": json.PartyBallotResults[i].ID,

                                    };
                                }
                            }
                        }
                        if (!found) {

                            if (String(json.WardID).substr(4, 4) == "0000") {
                                console.log("no Result");
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "No Ward",
                                    "per": "No Ward",
                                    "value": 9999,

                                };

                            }
                            else {
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": 0,
                                    "value": -3,

                                };
                            }
                        }

                        counter++;

                    }
                }
                if (year == 2000) {
                    var arr = [11110000, 11430000, 11450000, 11460000, 22260000, 30430000, 40370000, 44230000, 44240000, 44470000, 50500000, 55220000, 55230000, 60140000, 60490000, 66080000, 66180000, 66260000, 70260000, 88250000, 99070000, 99140000, 99200000, 99290000, 99340000];
                    for (i = 0; i < arr.length; i++) {
                        highLightData[highLightData.length + 1] = {
                            "PklWardID": arr[i],
                            "Party": "",
                            "per": 0,
                            "value": 7777,

                        };
                    }


                }
                if (year == 2006) {
                    var arr = [11110000, 11430000, 22260000, 30430000, 40370000, 44230000, 44240000, 44470000, 55230000, 60140000, 60490000, 66080000, 66180000, 66260000, 70260000, 99070000, 99140000, 99200000, 99290000, 99340000];
                    for (i = 0; i < arr.length; i++) {
                        highLightData[highLightData.length + 1] = {
                            "PklWardID": arr[i],
                            "Party": "",
                            "per": 0,
                            "value": 7777,

                        };
                    }


                }
            }

            //var highLight1 = "PklWardID"
            //if (year == 2026)
            //    highLight1 = "pklWardId"

            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalProvince.js', function (province) {
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalWard.js', function (geojson1) {
                    //pklWardId:
                    RenderVotesMap(ElectionMap, "", province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, colorAxis, "PklWardID", "PklWardID", "province", "ProvinceId", top);
                    //RenderVotesMap(ElectionMap, "", province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, colorAxis, highLight1, "PklWardID", "province", "ProvinceId", top);
                    ElectionMap.PreviousLevel = "National"
                    ElectionMap.PreviousId = null;


                });
            });

        },
        ShowNationalPartySupportHD: function (ElectionMap, year, data, partyId) {
            var electionData = data;
            var OverViewData = []
            if (electionData) {
                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }
                    //if (topfirstParty.length ==0) {
                    //    topfirstParty = {
                    //        "partyName": "",
                    //        "per": 0,
                    //        "CouncilsWon": 0,
                    //        "WardSeatsWon": 0,
                    //        "TotalValidVotes": 0,
                    //    }
                    //}
                    top = {
                        "Name": "National",
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.ProvinceResults.length; i++) {

                        for (ii = 0; ii < electionData.ProvinceResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.ProvinceResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == electionData.ProvinceResults[i].PartyBallotResults[ii].ID) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.ProvinceResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].CouncilsWon,
                                    "WardSeatsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;
                        //if (firstParty.length ==0) {
                        //    firstParty = {
                        //        "partyName": "",
                        //        "per": 0,
                        //        "CouncilsWon": 0,
                        //        "WardSeatsWon": 0,
                        //        "TotalValidVotes": 0,
                        //    }
                        //}
                        var json = electionData.ProvinceResults[i];
                        OverView[i] = {
                            "province": electionData.ProvinceResults[i].Province,
                            "Name": electionData.ProvinceResults[i].Province,
                            "ProvinceId": electionData.ProvinceResults[i].ProvinceID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };

                    }
                } catch (err) { }
            }
            var highLightData = [];
            var counter = 0;
            var colorAxis = [];
            var partyName = [];
            try {
                for (ii = 0; ii < data.ProvinceResults.length; ii++) {
                    for (iii = 0; iii < data.ProvinceResults[ii].MunicipalityResults.length; iii++) {
                        for (v = 0; v < data.ProvinceResults[ii].MunicipalityResults[iii].WardResults.length; v++) {
                            var json = data.ProvinceResults[ii].MunicipalityResults[iii].WardResults[v];

                            var added = false;
                            for (i = 0; i < json.PartyBallotResults.length; i++) {
                                if (json.PartyBallotResults[i].ID == partyId) {
                                    try {
                                        var _partyID = 0;
                                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                                            if (ElectionMap.partyList[p].ID == json.PartyBallotResults[i].ID) {
                                                _partyID = p;
                                            }
                                        }
                                        added = true;
                                        highLightData[counter] = {
                                            "PklWardID": json.WardID,
                                            "Party": ElectionMap.partyList[_partyID].Name,
                                            "per": json.PartyBallotResults[i].PercOfVotes,
                                            "value": json.PartyBallotResults[i].PercOfVotes,
                                            // "color": color + "" + 1 + ")"
                                        };
                                    }
                                    catch (err) {
                                        console.log(ii);
                                    }
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,
                                    // "color": color + "" + 1 + ")"
                                };
                            }
                            counter++;

                        }
                    }
                }
            } catch (Err) { }
            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalProvince.js', function (province) {
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalWard.js', function (geojson1) {
                    //pklWardId: 
                    RenderVotesMap(ElectionMap, "", province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "pklWardId", "PklWardID", "province", "ProvinceId", top, "", partyId);
                    //RenderVotesMap(ElectionMap, "", province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, colorAxis, "MunicId", "MunicId", "province", "ProvinceId", top);

                    ElectionMap.PreviousLevel = "National"
                    ElectionMap.PreviousId = null;


                    //var points = $('#' + ElectionMap.DivName).highcharts().series[0].data;

                    //for (var i = 0; i < points.length; i++) {
                    //    if (points[i].value) {


                    //        points[i].pointAttr.hover.fill = electionMap.getColor(points[i].value) + "0.4)";
                    //        points[i].pointAttr.hover.stroke = electionMap.getColor(points[i].value) + "1)";

                    //    }
                    //}
                });
            });

        },

        ShowNationalND: function (ElectionMap, year, data) {
            var electionData = data;
            var OverViewData = []
            if (electionData) {
                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var topSecond = 0;
                var third = 0;
                var secondParty = null;
                var arrParty = [];
                var iArr = 0;

                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        topsecondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                            "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(topsecondParty);
                        iArr++;
                    }

                    arrParty.sort(electionMapVotes.compare);
                    top = {
                        "Name": "National",
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],

                    };
                    leadingPer = 0;
                    topsecondParty = 0;
                    third = 0;

                    for (i = 0; i < electionData.ProvinceResults.length; i++) {
                        arrParty = [];
                        firstParty = null;

                        for (ii = 0; ii < electionData.ProvinceResults[i].PartyBallotResults.length; ii++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == electionData.ProvinceResults[i].PartyBallotResults[ii].ID) {
                                    _partyID = p;
                                }
                            }
                            secondParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.ProvinceResults[i].PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalValidVotes,
                            }
                            arrParty.push(secondParty);

                        }

                        leadingPer = 0;
                        arrParty.sort(electionMapVotes.compare);
                        var json = electionData.ProvinceResults[i];

                        OverView[i] = {
                            "province": electionData.ProvinceResults[i].Province,
                            "Name": electionData.ProvinceResults[i].Province,
                            "ProvinceId": electionData.ProvinceResults[i].ProvinceID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": arrParty[0].partyName,
                            "FirstParty": arrParty[0],
                            "SecondParty": arrParty[1],
                            "Other": arrParty[2],

                        };

                    }
                } catch (err) { }
            }

            var settings = electionMap.getSettings();
            var tooltip = '<table style="border:0;color:' + settings.tooltip.color + '">' +
                '<tr><td colspan="2"><b>{point.province} - {point.Party} </b></td>' +
                '<tr><td>% of Votes</td><td align="right">{point.per} %</td>' +
                '<tr><td>Total Spoilt Votes</td><td align="right">{point.TotalSpoiltVotes}</td>' +
                '<tr><td>Total Valid Votes</td><td align="right">{point.TotalValidVotes}</td>' +
                '<tr><td>Total Voter TurnOut</td><td align="right">{point.TotalVoterTurnOut}</td>' +
                '<tr><td>Registered Voters</td><td align="right">{point.RegisteredVoters}</td>' +
                '</table>';



            var highLightData = [];
            var counter = 0;
            try {
                for (ii = 0; ii < data.ProvinceResults.length; ii++) {
                    for (iii = 0; iii < data.ProvinceResults[ii].MunicipalityResults.length; iii++) {

                        var json = data.ProvinceResults[ii].MunicipalityResults[iii];
                        for (ic = 0; ic < json.PartyBallotResults.length; ic++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json.PartyBallotResults[ic].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) === -1 && json.PartyBallotResults[ic].IsLeadingPartyVotes) {


                                var colid = json.PartyBallotResults[ic].ID;

                                partyName.push(ElectionMap.partyList[_partyID].Name);
                                colorAxis.push({
                                    from: json.PartyBallotResults[ic].ID,
                                    to: json.PartyBallotResults[ic].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: ElectionMap.partyList[_partyID].sWebColour,
                                    title: ElectionMap.partyList[_partyID].Name
                                });
                            }
                        }
                        try {
                            var added = false;
                            for (c = 0; c < json.PartyBallotResults.length; c++) {
                                if (json.PartyBallotResults[c].IsLeadingPartyVotes) {
                                    var _partyID = 0;
                                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                                        if (ElectionMap.partyList[p].ID == json.PartyBallotResults[c].ID) {
                                            _partyID = p;
                                        }
                                    }
                                    added = true;
                                    if (String(json.WardID).substr(4, 4) == "0000") {
                                        console.log("no Result");
                                        highLightData[counter] = {
                                            "PklWardID": json.WardID,
                                            "Party": "No Ward",
                                            "per": "No Ward",
                                            "value": 9999,

                                        };

                                    }
                                    else {
                                        highLightData[counter] = {
                                            "MunicId": json.MunicipalityID,
                                            "Party": ElectionMap.partyList[_partyID].Name,
                                            "per": json.PartyBallotResults[c].PercOfVotes,
                                            "value": json.PartyBallotResults[c].ID

                                        };
                                    }
                                }
                            }
                            if (!added) {
                                if (String(json.WardID).substr(4, 4) == "0000") {
                                    console.log("no Result");
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": "No Ward",
                                        "per": "No Ward",
                                        "value": 9999,

                                    };

                                }
                                else {
                                    console.log("no data");
                                    highLightData[counter] = {
                                        "MunicId": json.MunicipalityID,
                                        "Party": "",
                                        "per": "",
                                        "value": 8888,

                                    };
                                }
                            }
                        }
                        catch (err) { }
                        counter++;
                    }
                }
            } catch (err) { }
            if (year == 2000) {
                var arr = [1111, 1143, 1145, 1146, 2226, 3043, 4037, 4423, 4424, 4447, 5050, 5522, 5523, 6014, 6049, 6608, 6618, 6626, 7026, 8825, 9907, 9914, 9920, 9929, 9934];
                for (i = 0; i < arr.length; i++) {
                    highLightData[highLightData.length + 1] = {
                        "MunicId": arr[i],
                        "Party": "",
                        "per": 0,
                        "value": 7777,

                    };
                }


            }
            if (year == 2006) {
                var arr = [1111, 1143, 2226, 3043, 4037, 4423, 4424, 4447, 5523, 6014, 6049, 6608, 6618, 6626, 7026, 9907, 9914, 9920, 9929, 9934];
                for (i = 0; i < arr.length; i++) {
                    highLightData[highLightData.length + 1] = {
                        "MunicId": arr[i],
                        "Party": "",
                        "per": 0,
                        "value": 7777,

                    };
                }


            }
            $.getJSON(settings.server.url + 'MapData/' + year + '/nationalProvince.js', function (province) {
                $.getJSON(settings.server.url + 'MapData/' + year + '/nationalMunic.js', function (geojson1) {

                    RenderVotesMap(ElectionMap, tooltip, province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, colorAxis, "MunicId", "MunicId", "province", "ProvinceId", top);
                    ElectionMap.PreviousLevel = "National"
                    ElectionMap.PreviousId = null;

                });
            });
        },
        ShowNationalPartySupportND: function (ElectionMap, year, data, partyId) {
            var electionData = data;
            var OverViewData = []
            if (electionData) {
                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }

                    top = {
                        "Name": "National",
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.ProvinceResults.length; i++) {

                        for (ii = 0; ii < electionData.ProvinceResults[i].PartyBallotResults.length; ii++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            if (electionData.ProvinceResults[i].PartyBallotResults[ii].ID == partyId) {
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.ProvinceResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].CouncilsWon,
                                    "WardSeatsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;

                        var json = electionData.ProvinceResults[i];
                        OverView[i] = {
                            "province": electionData.ProvinceResults[i].Province,
                            "Name": electionData.ProvinceResults[i].Province,
                            "ProvinceId": electionData.ProvinceResults[i].ProvinceID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };

                    }
                } catch (err) { }
            }
            var settings = electionMap.getSettings();
            var tooltip = '<table style="border:0;color:' + settings.tooltip.color + '">' +
                '<tr><td colspan="2"><b>{point.province} - {point.Party} </b></td>' +
                '<tr><td>% of Votes</td><td align="right">{point.per} %</td>' +
                '<tr><td>Total Spoilt Votes</td><td align="right">{point.TotalSpoiltVotes}</td>' +
                '<tr><td>Total Valid Votes</td><td align="right">{point.TotalValidVotes}</td>' +
                '<tr><td>Total Voter TurnOut</td><td align="right">{point.TotalVoterTurnOut}</td>' +
                '<tr><td>Registered Voters</td><td align="right">{point.RegisteredVoters}</td>' +
                '</table>';



            var highLightData = [];
            var counter = 0;
            try {
                for (ii = 0; ii < data.ProvinceResults.length; ii++) {
                    for (iii = 0; iii < data.ProvinceResults[ii].MunicipalityResults.length; iii++) {

                        var json = data.ProvinceResults[ii].MunicipalityResults[iii];

                        try {
                            var colid = json.PartyBallotResults[0].ID;
                            color = electionMap.getColor(colid);
                            var added = false;
                            for (c = 0; c < json.PartyBallotResults.length; c++) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                if (json.PartyBallotResults[c].ID == partyId) {
                                    added = true;
                                    var per = json.PartyBallotResults[c].PercOfVotes;
                                    if (per < 1)
                                        per = 1;

                                    highLightData[counter] = {
                                        "MunicId": json.MunicipalityID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": per,
                                        "value": per

                                    };
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "MunicId": json.MunicipalityID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,

                                };
                            }
                        }
                        catch (err) { }
                        counter++;
                    }

                }
            } catch (err) { }
            $.getJSON(settings.server.url + 'MapData/' + year + '/nationalProvince.js', function (province) {
                $.getJSON(settings.server.url + 'MapData/' + year + '/nationalMunic.js', function (geojson1) {

                    RenderVotesMap(ElectionMap, tooltip, province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "MunicId", "MunicId", "province", "ProvinceId", top, "", partyId);
                    ElectionMap.PreviousLevel = "National"
                    ElectionMap.PreviousId = null;

                });
            });
        },
        ShowProvince: function (ElectionMap, year, id, data) {
            electionData = data;

            var provinceData = []
            if (electionData) {

                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }
                arrParty.sort(electionMapVotes.compare);
                top = {
                    "Name": electionData.Province,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],
                };
                leadingPer = 0;
                for (i = 0; i < electionData.MunicipalityResults.length; i++) {
                    arrParty = [];
                    for (ii = 0; ii < electionData.MunicipalityResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.MunicipalityResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.MunicipalityResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].CouncilsWon,
                            "WardSeatsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(secondParty);


                    }
                    leadingPer = 0;

                    arrParty.sort(electionMapVotes.compare);
                    var json = electionData.MunicipalityResults[i];
                    var mName = json.Municipality;
                    if (json.Municipality.indexOf('[') > -1) {
                        mName = json.Municipality.substr(json.Municipality.indexOf('-') + 1).substr(0, json.Municipality.substr(json.Municipality.indexOf('-') + 1).indexOf('['))
                    }
                    OverView[i] = {
                        "Munic": mName,
                        "Name": mName,
                        "MunicId": electionData.MunicipalityResults[i].MunicipalityID,
                        "per": json.PartyBallotResults[0].PercOfVotes,
                        "Party": arrParty[0].partyName,
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],

                    };

                }
                if (year == 2000) {
                    var arr = [1111, 1143, 1145, 1146, 2226, 3043, 4037, 4423, 4424, 4447, 5050, 5522, 5523, 6014, 6049, 6608, 6618, 6626, 7026, 8825, 9907, 9914, 9920, 9929, 9934];
                    for (i = 0; i < arr.length; i++) {
                        OverView[OverView.length + 1] = {
                            "Munic": "DMA",
                            "Name": "DMA",
                            "MunicId": arr[i],
                            "per": 0,
                            "Party": "DMA",
                            "FirstParty": {
                                "partyName": "DMA",
                                "per": 0,
                                "CouncilsWon": 0,
                                "WardSeatsWon": 0,
                                "TotalValidVotes": 0,
                            },
                            "SecondParty": "",
                            "Other": "",

                        };
                    }


                }
                if (year == 2006) {
                    var arr = [1111, 1143, 2226, 3043, 4037, 4423, 4424, 4447, 5523, 6014, 6049, 6608, 6618, 6626, 7026, 9907, 9914, 9920, 9929, 9934];
                    for (i = 0; i < arr.length; i++) {
                        OverView[OverView.length + 1] = {
                            "Munic": "DMA",
                            "Name": "DMA",
                            "MunicId": arr[i],
                            "per": 0,
                            "Party": "DMA",
                            "FirstParty": {
                                "partyName": "DMA",
                                "per": 0,
                                "CouncilsWon": 0,
                                "WardSeatsWon": 0,
                                "TotalValidVotes": 0,
                            },
                            "SecondParty": "",
                            "Other": "",

                        };
                    }


                }
                var highLightData = [];
                var counter = 0;
                var partyName = [];
                var colorAxis = [];

                for (i = 0; i < electionData.MunicipalityResults.length; i++) {
                    for (ii = 0; ii < electionData.MunicipalityResults[i].WardResults.length ; ii++) {
                        var json = electionData.MunicipalityResults[i].WardResults[ii];
                        for (c = 0; c < json.PartyBallotResults.length; c++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json.PartyBallotResults[c].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && json.PartyBallotResults[c].IsLeadingPartyVotes) {
                                var colid = json.PartyBallotResults[c].ID;


                                partyName.push(ElectionMap.partyList[_partyID].Name);
                                color = ElectionMap.partyList[_partyID].sWebColour
                                colorAxis.push({
                                    from: json.PartyBallotResults[c].ID,
                                    to: json.PartyBallotResults[c].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: color
                                    , title: ElectionMap.partyList[_partyID].Name

                                });
                            }
                        }
                        var found = false;
                        for (c = 0; c < json.PartyBallotResults.length; c++) {
                            if (json.PartyBallotResults[c].IsLeadingPartyVotes) {
                                found = true;
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == json.PartyBallotResults[c].ID) {
                                        _partyID = p;
                                    }
                                }
                                if (String(json.WardID).substr(4, 4) == "0000") {
                                    console.log("no Result");
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": "No Ward",
                                        "per": "No Ward",
                                        "value": 9999,

                                    };

                                }
                                else {
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json.PartyBallotResults[c].PercOfVotes,
                                        "value": json.PartyBallotResults[c].ID,

                                    }
                                }
                            }
                        }
                        if (!found) {
                            if (String(json.WardID).substr(4, 4) == "0000") {
                                console.log("no Result");
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "No Ward",
                                    "per": "No Ward",
                                    "value": 9999,

                                };

                            }
                            else {
                                console.log("Not Found");
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": 0,
                                    "value": -2,

                                }
                            }
                        }
                        counter++;
                    }
                }
                if (year == 2000) {
                    var arr = [11110000, 11430000, 11450000, 11460000, 22260000, 30430000, 40370000, 44230000, 44240000, 44470000, 50500000, 55220000, 55230000, 60140000, 60490000, 66080000, 66180000, 66260000, 70260000, 88250000, 99070000, 99140000, 99200000, 99290000, 99340000];
                    for (i = 0; i < arr.length; i++) {
                        highLightData[highLightData.length + 1] = {
                            "PklWardID": arr[i],
                            "Party": "",
                            "per": 0,
                            "value": 7777,

                        };
                    }


                }
                if (year == 2006) {
                    var arr = [11110000, 11430000, 22260000, 30430000, 40370000, 44230000, 44240000, 44470000, 55230000, 60140000, 60490000, 66080000, 66180000, 66260000, 70260000, 99070000, 99140000, 99200000, 99290000, 99340000];
                    for (i = 0; i < arr.length; i++) {
                        highLightData[highLightData.length + 1] = {
                            "PklWardID": arr[i],
                            "Party": "",
                            "per": 0,
                            "value": 7777,

                        };
                    }


                }
				
				 var join1 = "PklWardID"
				 if (year == 2026) 
					 join1 = "pklWardId"

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceMunic' + id + '.js', function (province) {
                    $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceWard' + id + '.js', function (geojson1) {
                        RenderVotesMap(ElectionMap, "", province, OverView, "MunicId", "MunicId", geojson1, highLightData, colorAxis, join1, "PklWardID", "Munic", "MunicId", top);
                        ElectionMap.PreviousLevel = "Province"
                        ElectionMap.PreviousId = id;

                    });
                });
            }
        },
        ShowProvincePartySupport: function (ElectionMap, year, id, data, partyId) {
            electionData = data;

            var provinceData = []
            if (electionData) {

                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }

                    top = {
                        "Name": electionData.Province,
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.MunicipalityResults.length; i++) {

                        for (ii = 0; ii < electionData.MunicipalityResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.MunicipalityResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.MunicipalityResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].CouncilsWon,
                                    "WardSeatsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;

                        var json = electionData.MunicipalityResults[i];
                        var mName = json.Municipality;
                        if (json.Municipality.indexOf('[') > -1) {
                            mName = json.Municipality.substr(json.Municipality.indexOf('-') + 1).substr(0, json.Municipality.substr(json.Municipality.indexOf('-') + 1).indexOf('['))
                        }
                        OverView[i] = {
                            "Munic": mName,
                            "Name": mName,
                            "MunicId": electionData.MunicipalityResults[i].MunicipalityID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };
                    }
                } catch (err) { }
                var highLightData = [];
                var counter = 0;
                var partyName = [];
                var colorAxis = [];
                try {
                    for (i = 0; i < electionData.MunicipalityResults.length; i++) {
                        for (ii = 0; ii < electionData.MunicipalityResults[i].WardResults.length; ii++) {
                            var json = electionData.MunicipalityResults[i].WardResults[ii];


                            var added = false;
                            for (c = 0; c < json.PartyBallotResults.length; c++) {
                                if (json.PartyBallotResults[c].ID == partyId) {
                                    var _partyID = 0;
                                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                                        if (ElectionMap.partyList[p].ID == partyId) {
                                            _partyID = p;
                                        }
                                    }
                                    added = true;
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json.PartyBallotResults[c].PercOfVotes,
                                        "value": Math.round(json.PartyBallotResults[c].PercOfVotes)


                                    }
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,

                                };
                            }
                            counter++;
                        }
                    }
                } catch (err) { }

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceMunic' + id + '.js', function (province) {
                    $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceWard' + id + '.js', function (geojson1) {
                        RenderVotesMap(ElectionMap, "", province, OverView, "MunicId", "MunicId", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "PklWardID", "PklWardID", "Munic", "MunicId", top, "", partyId);
                        ElectionMap.PreviousLevel = "Province"
                        ElectionMap.PreviousId = id;
                    });
                });
            }
        },
        ShowMunic: function (ElectionMap, year, id, electionData, userObject) {

            var provinceData = []
            if (electionData) {
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];
                var OverViewData = [];
                var highLightData = [];
                var counter = 0;
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }
                arrParty.sort(electionMapVotes.compare);
                var mname = electionData.Municipality;

                try {
                    mname = electionData.Municipality.substr(electionData.Municipality.indexOf('-') + 1).substr(0, electionData.Municipality.substr(electionData.Municipality.indexOf('-') + 1).indexOf('['))
                }
                catch (err) { }
                top = {

                    "Name": electionData.Municipality,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],
                    "Independants": topIndependants
                };

                leadingPer = 0;
                for (i = 0; i < electionData.WardResults.length; i++) {
                    arrParty = [];
                    for (ii = 0; ii < electionData.WardResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.WardResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.WardResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": 'N/A',
                            "WardSeatsWon": electionData.WardResults[i].PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.WardResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(secondParty);


                    }
                    arrParty.sort(electionMapVotes.compare);
                    var json = electionData.WardResults[i];
                    OverView[i] = {
                        "Ward": json.WardID,
                        "Name": String(json.WardID).substr(json.WardID.toString().length - 3),
                        "PklWardID": electionData.WardResults[i].WardID,
                        "per": json.PartyBallotResults[0].PercOfVotes,
                        "Party": arrParty[0].partyName,
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],

                    };
                }

                for (i = 0; i < electionData.WardResults.length; i++) {
                    for (ii = 0; ii < electionData.WardResults[i].VotingDistrictResults.length; ii++) {


                        var json1 = electionData.WardResults[i].VotingDistrictResults[ii];
                        for (c = 0; c < json1.PartyBallotResults.length; c++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && partyName.length < 13 && json1.PartyBallotResults[c].IsLeadingPartyVotes) {


                                color = ElectionMap.partyList[_partyID].sWebColour
                                partyName.push(ElectionMap.partyList[_partyID].Name);
                                colorAxis.push({
                                    from: json1.PartyBallotResults[c].ID,
                                    to: json1.PartyBallotResults[c].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: color
                                    , title: ElectionMap.partyList[_partyID].Name
                                });
                            }
                        }

                        var found = false;
                        for (c = 0; c < json1.PartyBallotResults.length; c++) {
                            if (json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                        _partyID = p;
                                    }
                                }

                                found = true;
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "ward": json.WardID.toString().substr(5),
                                    "VDNumber": json1.VotingDistrictID,
                                    "Party": ElectionMap.partyList[_partyID].Name,
                                    "per": json1.PartyBallotResults[c].PercOfVotes,
                                    "value": json1.PartyBallotResults[c].ID,
                                };

                            }
                        }
                        if (!found) {
                            highLightData[counter] = {
                                "PklWardID": json.WardID,
                                "ward": json.WardID.toString().substr(5),
                                "VDNumber": json1.VotingDistrictID,
                                "Party": -2,
                                "per": 0,
                                "value": 8888,
                            };
                        }
                        counter++;

                    }


                }

            }

            //var join2 = "PklWardID";
            //if (year == 2026)
            //    join2 = "pklWardId";

            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municward' + id + '.js', function (province) {
                province["hc-transform"] = { "default": { "crs": "WGS84" } };
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municvd' + id + '.js', function (geojson1) {
                    geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };

                    RenderVotesMap(ElectionMap, "", province, OverView, "PklWardID", "PklWardID", geojson1, highLightData, colorAxis, "VDNumber", "VDNumber", "ward", "PklWardID", top);
                    //function RenderVotesMap(ElectionMap, tooltip, overview, overviewdata, overviewJoin1, overViewJoin2, highlight, highlightdata, colorAxis, highlightjoin1, highlightjoin2, pointName, pointId, top, e, partyId) {

                    ElectionMap.PreviousLevel = "Munic"
                    ElectionMap.PreviousId = id;

                });
            });

        },
        ShowMunicPartySupport: function (ElectionMap, year, id, electionData, partyId, userObject) {

            var provinceData = []
            if (electionData) {
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];
                var OverViewData = [];
                var highLightData = [];
                var counter = 0;
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }
                    top = {
                        "Name": electionData.Municipality,
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.WardResults.length; i++) {
                        for (ii = 0; ii < electionData.WardResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.WardResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.WardResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": 'N/A',
                                    "WardSeatsWon": electionData.WardResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.WardResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }

                        leadingPer = 0;
                        var json = electionData.WardResults[i];
                        OverView[i] = {
                            "Ward": json.WardID,
                            "Name": json.WardID,
                            "PklWardID": electionData.WardResults[i].WardID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };
                    }
                } catch (err) { }
                try {
                    for (i = 0; i < electionData.WardResults.length; i++) {
                        for (ii = 0; ii < electionData.WardResults[i].VotingDistrictResults.length; ii++) {

                            var json1 = electionData.WardResults[i].VotingDistrictResults[ii];


                            var added = false;
                            for (c = 0; c < json1.PartyBallotResults.length; c++) {
                                if (json1.PartyBallotResults[c].ID == partyId) {
                                    var _partyID = 0;
                                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                                        if (ElectionMap.partyList[p].ID == partyId) {
                                            _partyID = p;
                                        }
                                    }
                                    added = true;
                                    highLightData[counter] = {
                                        "VDNumber": json1.VotingDistrictID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json1.PartyBallotResults[c].PercOfVotes,
                                        "value": json1.PartyBallotResults[c].PercOfVotes

                                    }
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "VDNumber": json1.VotingDistrictID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,

                                };
                            }
                            counter++;

                        }
                    }
                }
                catch (err) { }
            }
            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municward' + id + '.js', function (province) {
                province["hc-transform"] = { "default": { "crs": "WGS84" } };
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municvd' + id + '.js', function (geojson1) {
                    geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };

                    RenderVotesMap(ElectionMap, "", province, OverView, "PklWardID", "PklWardID", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "VDNumber", "VDNumber", "ward", "PklWardID", top, "", partyId);


                    ElectionMap.PreviousLevel = "Munic"
                    ElectionMap.PreviousId = id;

                });


            });
        },
        ShowWard: function (ElectionMap, year, id, electionData, userObject) {
            $.getJSON(ElectionMap.Settings.server.url + "MapData/vs.js", function (dt) {

                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];

                //provinceReturnResults += "{\"ProvinceID\":\"" + electionData.ProvinceID + "\",\"Province\":\"" + electionData.Province + "\",\"PercVoterTurnout\":\"" + electionData.PercVoterTurnout + "\",\"RegisteredVoters\":\"" + electionData.RegisteredVoters + "\",\"SpecialVotes\":\"" + electionData.SpecialVotes + "\",\"SpoiltVotes\":\"" + electionData.SpoiltVotes + "\",\"TotalValidVotes\":\"" + electionData.TotalValidVotes + "\",\"TotalVotesCast\":\"" + electionData.TotalVotesCast + "\",\"VDCount\":\"" + electionData.VDCount + "\",\"VDWithResultsCaptured\":\"" + electionData.VDWithResultsCaptured + "\",\"PartyResults\":[";
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var party = electionData.PartyBallotResults[ii];
                    provinceReturnResultsArray[ii] = { "Name": party.Name, "PR_ValidVotes": party.PR_ValidVotes, "DC_ValidVotes": party.DC40Perc_ValidVotes, "ID": party.ID, "PercOfVotes": party.PercOfVotes, "TotalValidVotes": party.TotalValidVotes, "Ward_ValidVotes": party.Ward_ValidVotes };

                }

                provinceReturnResults[0] = {
                    "ProvinceID": electionData.ProvinceID,
                    "Province": electionData.Province,
                    "Municipality": electionData.Municipality,
                    "MunicipalityID": electionData.MunicipalityID,
                    "WardID": electionData.WardID,
                    "PercVoterTurnout": electionData.PercVoterTurnout,
                    "RegisteredVoters": electionData.RegisteredVoters,
                    "SpecialVotes": electionData.SpecialVotes,
                    "SpoiltVotes": electionData.SpoiltVotes,
                    "TotalValidVotes": electionData.TotalValidVotes,
                    "TotalVotesCast": electionData.TotalVotesCast,
                    "VDCount": electionData.VDCount,
                    "VDWithResultsCaptured": electionData.VDWithResultsCaptured,
                    "PartyResults": provinceReturnResultsArray

                }
                var partyName = [];
                var colorAxis = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": parseFloat(electionData.PartyBallotResults[ii].PercOfVotes),
                        "CouncilsWon": 'N/A',
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }
                arrParty.sort(electionMapVotes.compare);
                top = {
                    "Name": electionData.WardID.toString().substr(electionData.WardID.toString().length - 3),
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],

                };
                leadingPer = 0;
                for (i = 0; i < electionData.VotingDistrictResults.length; i++) {
                    var arrParty1 = [];
                    for (ii = 0; ii < electionData.VotingDistrictResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.VotingDistrictResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.VotingDistrictResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": 'N/A',
                            "WardSeatsWon": 'N/A',
                            "TotalValidVotes": electionData.VotingDistrictResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty1.push(secondParty);

                    }
                    var json = electionData.VotingDistrictResults[i];
                    leadingPer = 0;
                    var station = "";
                    for (vs = 0; vs < dt.length; vs++) {
                        if (parseInt(dt[vs].vdnumber) == json.VotingDistrictID) {
                            station = dt[vs].name;
                        }
                    }
                    arrParty1.sort(electionMapVotes.compare);
                    OverView[i] = {
                        "VDNumber": json.VotingDistrictID,
                        "Name": json.VotingDistrictID + "-" + station,
                        "per": arrParty1[0].per,
                        "partyName": arrParty1[0].partyName,
                        "FirstParty": arrParty1[0],
                        "SecondParty": arrParty1[1],
                        "Other": arrParty1[2],

                    };
                }

                var highLightData = []
                for (ii = 0; ii < electionData.VotingDistrictResults.length ; ii++) {

                    var json1 = electionData.VotingDistrictResults[ii];
                    var perVotes = Math.round(json1.PartyBallotResults[0].PercOfVotes);

                    for (c = 0; c < json1.PartyBallotResults.length; c++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                _partyID = p;
                            }
                        }
                        if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && partyName.length < 13 && json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                            var colid = json1.PartyBallotResults[c].ID;
                            color = ElectionMap.partyList[_partyID].sWebColour
                            partyName.push(ElectionMap.partyList[_partyID].Name);
                            colorAxis.push({
                                from: json1.PartyBallotResults[c].ID,
                                to: json1.PartyBallotResults[c].ID,
                                name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                color: color,
                                title: ElectionMap.partyList[_partyID].Name
                            });
                        }
                    }
                    var found = false;
                    for (c = 0; c < json1.PartyBallotResults.length; c++) {
                        if (json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                    _partyID = p;
                                }
                            }
                            found = true;
                            highLightData[ii] = {
                                "VDNumber": json1.VotingDistrictID,
                                "Party": ElectionMap.partyList[_partyID].Name,
                                "per": json1.PartyBallotResults[c].PercOfVotes,
                                "value": json1.PartyBallotResults[c].ID,
                                "TotalValidVotes": json1.TotalValidVotes,
                                //"color": color + 1 + ")"
                            };
                        }
                    }
                    if (!found) {
                        highLightData[ii] = {
                            "VDNumber": json1.VotingDistrictID,
                            "Party": -2,
                            "per": 0,
                            "value": 8888,
                            "TotalValidVotes": 0,
                            //"VDNumber": json1.VotingDistrictID,
                            //"Party": "",
                            //"per": 0,
                            //"value": -3,
                            //
                            ////"color": color + 1 + ")"
                        };
                    }
                }




                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/ward' + id + '.js', function (geojson1) {

                    RenderVotesMap(ElectionMap, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, colorAxis, "VDNumber", "VDNumber", "VD", "VDNumber", top);
                    ElectionMap.PreviousLevel = "Ward"
                    ElectionMap.PreviousId = id;




                });

            });

        },
        ShowWardPartySupport: function (ElectionMap, year, id, electionData, partyId, userObject) {
            try {
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];

                //provinceReturnResults += "{\"ProvinceID\":\"" + electionData.ProvinceID + "\",\"Province\":\"" + electionData.Province + "\",\"PercVoterTurnout\":\"" + electionData.PercVoterTurnout + "\",\"RegisteredVoters\":\"" + electionData.RegisteredVoters + "\",\"SpecialVotes\":\"" + electionData.SpecialVotes + "\",\"SpoiltVotes\":\"" + electionData.SpoiltVotes + "\",\"TotalValidVotes\":\"" + electionData.TotalValidVotes + "\",\"TotalVotesCast\":\"" + electionData.TotalVotesCast + "\",\"VDCount\":\"" + electionData.VDCount + "\",\"VDWithResultsCaptured\":\"" + electionData.VDWithResultsCaptured + "\",\"PartyResults\":[";
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var party = electionData.PartyBallotResults[ii];
                    provinceReturnResultsArray[ii] = { "Name": party.Name, "PR_ValidVotes": party.PR_ValidVotes, "DC_ValidVotes": party.DC40Perc_ValidVotes, "ID": party.ID, "PercOfVotes": party.PercOfVotes, "TotalValidVotes": party.TotalValidVotes, "Ward_ValidVotes": party.Ward_ValidVotes };

                }

                provinceReturnResults[0] = {
                    "ProvinceID": electionData.ProvinceID,
                    "Province": electionData.Province,
                    "Municipality": electionData.Municipality,
                    "MunicipalityID": electionData.MunicipalityID,
                    "WardID": electionData.WardID,
                    "PercVoterTurnout": electionData.PercVoterTurnout,
                    "RegisteredVoters": electionData.RegisteredVoters,
                    "SpecialVotes": electionData.SpecialVotes,
                    "SpoiltVotes": electionData.SpoiltVotes,
                    "TotalValidVotes": electionData.TotalValidVotes,
                    "TotalVotesCast": electionData.TotalVotesCast,
                    "VDCount": electionData.VDCount,
                    "VDWithResultsCaptured": electionData.VDWithResultsCaptured,
                    "PartyResults": provinceReturnResultsArray

                }
                var partyName = [];
                var colorAxis = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": 'N/A',
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }
                    top = {
                        "Name": electionData.WardID,
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.VotingDistrictResults.length; i++) {
                        for (ii = 0; ii < electionData.VotingDistrictResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.VotingDistrictResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.VotingDistrictResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": 'N/A',
                                    "WardSeatsWon": 'N/A',
                                    "TotalValidVotes": electionData.VotingDistrictResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;

                        var json = electionData.VotingDistrictResults[i];
                        OverView[i] = {
                            "VDNumber": json.VotingDistrictID,
                            "Name": json.VotingDistrictID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "partyName": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };
                    }
                } catch (err) { }
                var highLightData = []
                var counter = 0;
                try {
                    for (ii = 0; ii < electionData.VotingDistrictResults.length ; ii++) {

                        var json = electionData.VotingDistrictResults[ii];
                        var perVotes = Math.round(json.PartyBallotResults[0].PercOfVotes);

                        var added = false;
                        for (c = 0; c < json.PartyBallotResults.length; c++) {
                            if (json.PartyBallotResults[c].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                added = true;
                                highLightData[counter] = {
                                    "VDNumber": json.VotingDistrictID,
                                    "Party": ElectionMap.partyList[_partyID].Name,
                                    "per": json.PartyBallotResults[c].PercOfVotes,
                                    "value": json.PartyBallotResults[c].PercOfVotes,

                                }
                            }
                        }
                        if (!added) {
                            highLightData[counter] = {
                                "VDNumber": json.VDNumber,
                                "Party": "",
                                "per": "",
                                "value": 8888,

                            };
                        }
                        counter++;
                    }
                } catch (err) { }
            } catch (err) { }

            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/ward' + id + '.js', function (geojson1) {

                RenderVotesMap(ElectionMap, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "VDNumber", "VDNumber", "VD", "VDNumber", top, "", partyId);
                ElectionMap.PreviousLevel = "Ward"
                ElectionMap.PreviousId = id;




            });



        },
        showVD: function (ElectionMap, year, id, electionData, userObject) {
            //$.getJSON(ElectionMap.Settings.server.url + "MapData/vs.js", function (dt) {
            $.getJSON(ElectionMap.Settings.server.url + "MapData/vs.js", function (dt) {
                var station = "";
                for (vs = 0; vs < dt.length; vs++) {
                    if (parseInt(dt[vs].vdnumber) == id) {
                        station = dt[vs].name;
                    }
                }
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];
                var highLightData = [];
                var partyName = [];
                var colorAxis = []


                //provinceReturnResults += "{\"ProvinceID\":\"" + electionData.ProvinceID + "\",\"Province\":\"" + electionData.Province + "\",\"PercVoterTurnout\":\"" + electionData.PercVoterTurnout + "\",\"RegisteredVoters\":\"" + electionData.RegisteredVoters + "\",\"SpecialVotes\":\"" + electionData.SpecialVotes + "\",\"SpoiltVotes\":\"" + electionData.SpoiltVotes + "\",\"TotalValidVotes\":\"" + electionData.TotalValidVotes + "\",\"TotalVotesCast\":\"" + electionData.TotalVotesCast + "\",\"VDCount\":\"" + electionData.VDCount + "\",\"VDWithResultsCaptured\":\"" + electionData.VDWithResultsCaptured + "\",\"PartyResults\":[";

                json1 = electionData;
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var secondLeading = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": 'N/A',
                        "WardSeatsWon": 'N/A',
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,


                    }
                    arrParty.push(topsecondParty);

                }
                arrParty.sort(electionMapVotes.compare);
                top = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID + "-" + station,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],

                };
                OverView[0] = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID + "-" + station,
                    "per": json1.PartyBallotResults[0].PercOfVotes,
                    "Party": arrParty[0].partyName,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],

                };


                for (c = 0; c < json1.PartyBallotResults.length; c++) {
                    if (partyName.indexOf(json1.PartyBallotResults[c].Name) == -1 && partyName.length < 13 && json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                _partyID = p;
                            }
                        }
                        var colid = json1.PartyBallotResults[c].ID;
                        color = ElectionMap.partyList[_partyID].sWebColour
                        partyName.push(ElectionMap.partyList[_partyID].Name);
                        colorAxis.push({
                            from: json1.PartyBallotResults[c].ID,
                            to: json1.PartyBallotResults[c].ID,
                            name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                            color: color
                            , title: ElectionMap.partyList[_partyID].Name
                        });
                    }
                }

                var found = false;
                for (c = 0; c < json1.PartyBallotResults.length; c++) {
                    if (json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                _partyID = p;
                            }
                        }
                        found = true;
                        highLightData[0] = {
                            "VDNumber": json1.VotingDistrictID,
                            "Party": ElectionMap.partyList[_partyID].Name,
                            "per": json1.PartyBallotResults[c].PercOfVotes,
                            "value": json1.PartyBallotResults[c].ID,
                            "TotalValidVotes": json1.TotalValidVotes,
                            //"color": color + 1 + ")"
                        };
                    }
                }
                //if (!found) {
                //    highLightData[0] = {
                //        "VDNumber": json1.VotingDistrictID,
                //        "Party": "",
                //        "per": 0,
                //        "value": -3,
                //        "TotalValidVotes": 0,
                //        //"color": color + 1 + ")"
                //    };
                //}
                if (!found) {
                    highLightData[ii] = {
                        "VDNumber": json1.VotingDistrictID,
                        "Party": "",
                        "per": 0,
                        "value": 8888,
                        "TotalValidVotes": 0,
                        //"VDNumber": json1.VotingDistrictID,
                        //"Party": "",
                        //"per": 0,
                        //"value": -3,
                        //
                        ////"color": color + 1 + ")"
                    };
                }
                $("#btnWards").hide();

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/vd' + id + '.js', function (geojson1) {
                    RenderVotesMap(ElectionMap, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, colorAxis, "VDNumber", "VDNumber", "VD", "VDNumber", top);
                    ElectionMap.PreviousLevel = "vd"
                    ElectionMap.PreviousId = id;

                });

            });

        },
        showVDPartySupport: function (ElectionMap, year, id, electionData, partyId, userObject) {

            var provinceReturnResults = [];
            var provinceReturnResultsArray = [];
            var highLightData = [];
            var partyName = [];
            var colorAxis = []
            json1 = electionData;
            var OverViewData = [];
            var OverViewData1 = [];
            var firstParty = [];
            var secondParty = [];
            var Independants = [];
            var Other = [];
            var topfirstParty = [];
            var topsecondParty = [];
            var topIndependants = [];
            var topOther = [];
            var top = [];
            var OverView = [];
            var leadingPer = 0;
            try {
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    if (electionData.PartyBallotResults[ii].ID == partyId) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == partyId) {
                                _partyID = p;
                            }
                        }
                        topfirstParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": 'N/A',
                            "WardSeatsWon": 'N/A',
                            "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                        }
                    }

                }

                top = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID,
                    "FirstParty": topfirstParty,
                    "SecondParty": topsecondParty,
                    "Other": topOther,

                };
                OverView[0] = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID,
                    "per": json1.PartyBallotResults[0].PercOfVotes,
                    "Party": topfirstParty.partyName,
                    "FirstParty": topfirstParty,
                    "SecondParty": topsecondParty,
                    "Other": topOther,

                };



                for (c = 0; c < json1.PartyBallotResults.length; c++) {
                    if (json1.PartyBallotResults[c].ID == partyId) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == partyId) {
                                _partyID = p;
                            }
                        }
                        highLightData[0] = {
                            "VDNumber": json1.VotingDistrictID,
                            "Party": ElectionMap.partyList[_partyID].Name,
                            "per": json1.PartyBallotResults[c].PercOfVotes,
                            "value": Math.round(json1.PartyBallotResults[c].PercOfVotes),
                            "TotalValidVotes": json1.TotalValidVotes,
                            //"color": color + 1 + ")"
                        };
                    }
                }
            } catch (err) { }



            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/vd' + id + '.js', function (geojson1) {
                RenderVotesMap(ElectionMap, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "VDNumber", "VDNumber", "VD", "VDNumber", top, "", partyId);
                ElectionMap.PreviousLevel = "vd"
                ElectionMap.PreviousId = id;
            });
        },
        //****************************************
        //By-Election maps
        //****************************************
        ShowNationalByElectionHD: function (ElectionMap, year, eeid, data, isCouncil) {
            var electionData = data;
            var OverViewData = []
            if (electionData) {
                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var arrParty = [];
                var leadingPer = 0;
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    leadingPer = electionData.PartyBallotResults[ii].PercOfVotes;
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }

                arrParty.sort(electionMapVotes.compare);
                top = {
                    "Name": "National",
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],
                    "Independants": topIndependants
                };


                for (i = 0; i < electionData.ProvinceResults.length; i++) {
                    arrParty = [];
                    for (ii = 0; ii < electionData.ProvinceResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.ProvinceResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }

                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.ProvinceResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].CouncilsWon,
                            "WardSeatsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(secondParty);

                    }
                    leadingPer = 0;
                    arrParty.sort(electionMapVotes.compare);
                    var json = electionData.ProvinceResults[i];
                    OverView[i] = {

                        "province": electionData.ProvinceResults[i].Province,
                        "Name": electionData.ProvinceResults[i].Province,
                        "ProvinceId": electionData.ProvinceResults[i].ProvinceID,
                        "per": json.PartyBallotResults[0].PercOfVotes,
                        "Party": arrParty[0].partyName,
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],
                        "Independants": Independants
                    };

                }
            }
            var highLightData = [];
            var counter = 0;
            var colorAxis = [];
            var partyName = [];
            var byMunic = [];
            for (ii = 0; ii < data.ProvinceResults.length; ii++) {
                for (iii = 0; iii < data.ProvinceResults[ii].MunicipalityResults.length; iii++) {
                    byMunic.push(data.ProvinceResults[ii].MunicipalityResults[iii].MunicipalityID);
                    for (v = 0; v < data.ProvinceResults[ii].MunicipalityResults[iii].WardResults.length; v++) {
                        var json = data.ProvinceResults[ii].MunicipalityResults[iii].WardResults[v];

                        for (i = 0; i < json.PartyBallotResults.length; i++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json.PartyBallotResults[i].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && partyName.length < 13 && json.PartyBallotResults[i].IsLeadingPartyVotes) {
                                var colid = json.PartyBallotResults[i].ID;

                                partyName.push(ElectionMap.partyList[_partyID].Name);

                                colorAxis.push({
                                    from: json.PartyBallotResults[i].ID,
                                    to: json.PartyBallotResults[i].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: ElectionMap.partyList[_partyID].sWebColour,
                                    title: ElectionMap.partyList[_partyID].Name

                                });
                            }
                        }

                        var perVotes = Math.round(json.PartyBallotResults[0].PercOfVotes);
                        if (perVotes == 0) {
                            perVotes = 10;

                        }
                        perVotes = perVotes / 100;
                        if (perVotes < 0.2) {
                            perVotes = 0.25;
                        }
                        var found = false;
                        for (i = 0; i < json.PartyBallotResults.length; i++) {

                            if (json.PartyBallotResults[i].IsLeadingPartyVotes) {
                                found = true;
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == json.PartyBallotResults[i].ID) {
                                        _partyID = p;
                                    }
                                }
                                if (String(json.WardID).substr(4, 4) == "0000") {
                                    console.log("no Result");
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": "No Ward",
                                        "per": "No Ward",
                                        "value": 9999,

                                    };

                                }
                                else {
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json.PartyBallotResults[i].PercOfVotes,
                                        "value": json.PartyBallotResults[i].ID,

                                    };
                                }
                            }
                        }
                        if (!found) {

                            if (String(json.WardID).substr(4, 4) == "0000") {
                                console.log("no Result");
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "No Ward",
                                    "per": "No Ward",
                                    "value": 9999,

                                };

                            }
                            else {
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": 0,
                                    "value": -3,

                                };
                            }
                        }

                        counter++;

                    }
                }
            }
            
            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalProvince.js', function (province) {
                province["hc-transform"] = { "default": { "crs": "WGS84" } };
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalWard.js', function (geojson1) {
                    geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };
                    RenderByElectionVotesMap(ElectionMap, isCouncil, "", province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, colorAxis, "PklWardID", "PklWardID", "province", "ProvinceId", top, "", null, byMunic);
                    ElectionMap.PreviousLevel = "National"
                    ElectionMap.PreviousId = null;


                });
            });

        },
        ShowNationalByElectionPartySupportHD: function (ElectionMap, year, eeid, data, isCouncil, partyId) {
            var electionData = data;
            var OverViewData = []
            if (electionData) {
                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }
                    top = {
                        "Name": "National",
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.ProvinceResults.length; i++) {

                        for (ii = 0; ii < electionData.ProvinceResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.ProvinceResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == electionData.ProvinceResults[i].PartyBallotResults[ii].ID) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.ProvinceResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].CouncilsWon,
                                    "WardSeatsWon": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.ProvinceResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;
                        var json = electionData.ProvinceResults[i];
                        OverView[i] = {
                            "province": electionData.ProvinceResults[i].Province,
                            "Name": electionData.ProvinceResults[i].Province,
                            "ProvinceId": electionData.ProvinceResults[i].ProvinceID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };

                    }
                } catch (err) { }
            }
            var highLightData = [];
            var counter = 0;
            var colorAxis = [];
            var partyName = [];
            var byMunic = [];

            try {
                for (ii = 0; ii < data.ProvinceResults.length; ii++) {
                    for (iii = 0; iii < data.ProvinceResults[ii].MunicipalityResults.length; iii++) {
                        byMunic.push(data.ProvinceResults[ii].MunicipalityResults[iii].MunicipalityID);
                        for (v = 0; v < data.ProvinceResults[ii].MunicipalityResults[iii].WardResults.length; v++) {
                            var json = data.ProvinceResults[ii].MunicipalityResults[iii].WardResults[v];

                            var added = false;
                            for (i = 0; i < json.PartyBallotResults.length; i++) {
                                if (json.PartyBallotResults[i].ID == partyId) {
                                    try {
                                        var _partyID = 0;
                                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                                            if (ElectionMap.partyList[p].ID == json.PartyBallotResults[i].ID) {
                                                _partyID = p;
                                            }
                                        }
                                        added = true;
                                        highLightData[counter] = {
                                            "PklWardID": json.WardID,
                                            "Party": ElectionMap.partyList[_partyID].Name,
                                            "per": json.PartyBallotResults[i].PercOfVotes,
                                            "value": json.PartyBallotResults[i].PercOfVotes,
                                            // "color": color + "" + 1 + ")"
                                        };
                                    }
                                    catch (err) {
                                        console.log(ii);
                                    }
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,
                                    // "color": color + "" + 1 + ")"
                                };
                            }
                            counter++;

                        }
                    }
                }
            } catch (Err) { }
            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalProvince.js', function (province) {
                //province["hc-transform"] = { "default": { "crs": "WGS84" } };
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/nationalWard.js', function (geojson1) {
                    //geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };
                    RenderByElectionVotesMap(ElectionMap, isCouncil, "", province, OverView, "ProvinceId", "ProvinceId", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "PklWardID", "PklWardID", "province", "ProvinceId", top, "", partyId, byMunic);
                    ElectionMap.PreviousLevel = "National"
                    ElectionMap.PreviousId = null;

                });
            });

        },
        ShowProvinceByElection: function (ElectionMap, year, eeid, id, data, isCouncil) {
            electionData = data;

            var provinceData = []
            if (electionData) {

                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }
                arrParty.sort(electionMapVotes.compare);
                top = {
                    "Name": electionData.Province,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],
                };
                leadingPer = 0;
                for (i = 0; i < electionData.MunicipalityResults.length; i++) {
                    arrParty = [];
                    for (ii = 0; ii < electionData.MunicipalityResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.MunicipalityResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.MunicipalityResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].CouncilsWon,
                            "WardSeatsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(secondParty);


                    }
                    leadingPer = 0;

                    arrParty.sort(electionMapVotes.compare);
                    var json = electionData.MunicipalityResults[i];
                    var mName = json.Municipality;
                    if (json.Municipality.indexOf('[') > -1) {
                        mName = json.Municipality.substr(json.Municipality.indexOf('-') + 1).substr(0, json.Municipality.substr(json.Municipality.indexOf('-') + 1).indexOf('['))
                    }
                    OverView[i] = {
                        "Munic": mName,
                        "Name": mName,
                        "MunicId": electionData.MunicipalityResults[i].MunicipalityID,
                        "per": json.PartyBallotResults[0].PercOfVotes,
                        "Party": arrParty[0].partyName,
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],

                    };

                }

                var highLightData = [];
                var counter = 0;
                var partyName = [];
                var colorAxis = [];
                var byMunic = [];

                for (i = 0; i < electionData.MunicipalityResults.length; i++) {
                    byMunic.push(electionData.MunicipalityResults[i].MunicipalityID);
                    for (ii = 0; ii < electionData.MunicipalityResults[i].WardResults.length ; ii++) {
                        var json = electionData.MunicipalityResults[i].WardResults[ii];
                        for (c = 0; c < json.PartyBallotResults.length; c++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json.PartyBallotResults[c].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && json.PartyBallotResults[c].IsLeadingPartyVotes) {
                                var colid = json.PartyBallotResults[c].ID;


                                partyName.push(ElectionMap.partyList[_partyID].Name);
                                color = ElectionMap.partyList[_partyID].sWebColour
                                colorAxis.push({
                                    from: json.PartyBallotResults[c].ID,
                                    to: json.PartyBallotResults[c].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: color
                                    , title: ElectionMap.partyList[_partyID].Name

                                });
                            }
                        }
                        var found = false;
                        for (c = 0; c < json.PartyBallotResults.length; c++) {
                            if (json.PartyBallotResults[c].IsLeadingPartyVotes) {
                                found = true;
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == json.PartyBallotResults[c].ID) {
                                        _partyID = p;
                                    }
                                }
                                if (String(json.WardID).substr(4, 4) == "0000") {
                                    console.log("no Result");
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": "No Ward",
                                        "per": "No Ward",
                                        "value": 9999,

                                    };

                                }
                                else {
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json.PartyBallotResults[c].PercOfVotes,
                                        "value": json.PartyBallotResults[c].ID,

                                    }
                                }
                            }
                        }
                        if (!found) {
                            if (String(json.WardID).substr(4, 4) == "0000") {
                                console.log("no Result");
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "No Ward",
                                    "per": "No Ward",
                                    "value": 9999,

                                };

                            }
                            else {
                                console.log("Not Found");
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": 0,
                                    "value": -2,

                                }
                            }
                        }
                        counter++;
                    }
                }

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceMunic' + id + '.js', function (province) {
                    province["hc-transform"] = { "default": { "crs": "WGS84" } };
                    $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceWard' + id + '.js', function (geojson1) {
                        geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };
                        RenderByElectionVotesMap(ElectionMap, isCouncil, "", province, OverView, "MunicId", "MunicId", geojson1, highLightData, colorAxis, "PklWardID", "PklWardID", "Munic", "MunicId", top, "", null, byMunic);
                        ElectionMap.PreviousLevel = "Province"
                        ElectionMap.PreviousId = id;
                    });
                });
            }
        },
        ShowProvinceByElectionPartySupport: function (ElectionMap, year, eeid, id, data, isCouncil, partyId) {
            electionData = data;

            var provinceData = []
            if (electionData) {

                var OverViewData1 = [];
                var ReturnResults = [];
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }

                    top = {
                        "Name": electionData.Province,
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.MunicipalityResults.length; i++) {

                        for (ii = 0; ii < electionData.MunicipalityResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.MunicipalityResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.MunicipalityResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].CouncilsWon,
                                    "WardSeatsWon": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.MunicipalityResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;

                        var json = electionData.MunicipalityResults[i];
                        var mName = json.Municipality;
                        if (json.Municipality.indexOf('[') > -1) {
                            mName = json.Municipality.substr(json.Municipality.indexOf('-') + 1).substr(0, json.Municipality.substr(json.Municipality.indexOf('-') + 1).indexOf('['))
                        }
                        OverView[i] = {
                            "Munic": mName,
                            "Name": mName,
                            "MunicId": electionData.MunicipalityResults[i].MunicipalityID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };
                    }
                } catch (err) { }
                var highLightData = [];
                var counter = 0;
                var partyName = [];
                var colorAxis = [];
                var byMunic = [];

                try {
                    for (i = 0; i < electionData.MunicipalityResults.length; i++) {
                        byMunic.push(electionData.MunicipalityResults[i].MunicipalityID);
                        for (ii = 0; ii < electionData.MunicipalityResults[i].WardResults.length; ii++) {
                            var json = electionData.MunicipalityResults[i].WardResults[ii];


                            var added = false;
                            for (c = 0; c < json.PartyBallotResults.length; c++) {
                                if (json.PartyBallotResults[c].ID == partyId) {
                                    var _partyID = 0;
                                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                                        if (ElectionMap.partyList[p].ID == partyId) {
                                            _partyID = p;
                                        }
                                    }
                                    added = true;
                                    highLightData[counter] = {
                                        "PklWardID": json.WardID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json.PartyBallotResults[c].PercOfVotes,
                                        "value": Math.round(json.PartyBallotResults[c].PercOfVotes)


                                    }
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,

                                };
                            }
                            counter++;
                        }
                    }
                } catch (err) { }

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceMunic' + id + '.js', function (province) {
                    province["hc-transform"] = { "default": { "crs": "WGS84" } };
                    $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/provinceWard' + id + '.js', function (geojson1) {
                        geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };
                        RenderByElectionVotesMap(ElectionMap, isCouncil, "", province, OverView, "MunicId", "MunicId", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "PklWardID", "PklWardID", "Munic", "MunicId", top, "", partyId, byMunic);
                        ElectionMap.PreviousLevel = "Province"
                        ElectionMap.PreviousId = id;
                    });
                });
            }
        },
        ShowMunicByElection: function (ElectionMap, year, eeid, id, electionData, isCouncil, userObject) {

            var provinceData = []
            if (electionData) {
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];
                var OverViewData = [];
                var highLightData = [];
                var counter = 0;
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }
                arrParty.sort(electionMapVotes.compare);
                var mname = electionData.Municipality;

                try {
                    mname = electionData.Municipality.substr(electionData.Municipality.indexOf('-') + 1).substr(0, electionData.Municipality.substr(electionData.Municipality.indexOf('-') + 1).indexOf('['))
                }
                catch (err) { }
                top = {

                    "Name": electionData.Municipality,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],
                    "Independants": topIndependants
                };

                leadingPer = 0;
                for (i = 0; i < electionData.WardResults.length; i++) {
                    arrParty = [];
                    for (ii = 0; ii < electionData.WardResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.WardResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.WardResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": 'N/A',
                            "WardSeatsWon": electionData.WardResults[i].PartyBallotResults[ii].TotalSeatsWon,
                            "TotalValidVotes": electionData.WardResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty.push(secondParty);


                    }
                    arrParty.sort(electionMapVotes.compare);
                    var json = electionData.WardResults[i];
                    OverView[i] = {
                        "Ward": json.WardID,
                        "Name": String(json.WardID).substr(json.WardID.toString().length - 3),
                        "PklWardID": electionData.WardResults[i].WardID,
                        "per": json.PartyBallotResults[0].PercOfVotes,
                        "Party": arrParty[0].partyName,
                        "FirstParty": arrParty[0],
                        "SecondParty": arrParty[1],
                        "Other": arrParty[2],

                    };
                }

                for (i = 0; i < electionData.WardResults.length; i++) {
                    for (ii = 0; ii < electionData.WardResults[i].VotingDistrictResults.length; ii++) {


                        var json1 = electionData.WardResults[i].VotingDistrictResults[ii];
                        for (c = 0; c < json1.PartyBallotResults.length; c++) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                    _partyID = p;
                                }
                            }
                            if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && partyName.length < 13 && json1.PartyBallotResults[c].IsLeadingPartyVotes) {


                                color = ElectionMap.partyList[_partyID].sWebColour
                                partyName.push(ElectionMap.partyList[_partyID].Name);
                                colorAxis.push({
                                    from: json1.PartyBallotResults[c].ID,
                                    to: json1.PartyBallotResults[c].ID,
                                    name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                    color: color
                                    , title: ElectionMap.partyList[_partyID].Name
                                });
                            }
                        }

                        var found = false;
                        for (c = 0; c < json1.PartyBallotResults.length; c++) {
                            if (json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                        _partyID = p;
                                    }
                                }

                                found = true;
                                highLightData[counter] = {
                                    "PklWardID": json.WardID,
                                    "ward": json.WardID.toString().substr(5),
                                    "VDNumber": json1.VotingDistrictID,
                                    "Party": ElectionMap.partyList[_partyID].Name,
                                    "per": json1.PartyBallotResults[c].PercOfVotes,
                                    "value": json1.PartyBallotResults[c].ID,
                                };

                            }
                        }
                        if (!found) {
                            highLightData[counter] = {
                                "PklWardID": json.WardID,
                                "ward": json.WardID.toString().substr(5),
                                "VDNumber": json1.VotingDistrictID,
                                "Party": -2,
                                "per": 0,
                                "value": 8888,
                            };
                        }
                        counter++;

                    }
                }
            }

            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municward' + id + '.js', function (province) {
                province["hc-transform"] = { "default": { "crs": "WGS84" } };
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municvd' + id + '.js', function (geojson1) {
                    geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };

                    RenderByElectionVotesMap(ElectionMap, isCouncil, "", province, OverView, "PklWardID", "PklWardID", geojson1, highLightData, colorAxis, "VDNumber", "VDNumber", "ward", "PklWardID", top, "", null, null);


                    ElectionMap.PreviousLevel = "Munic"
                    ElectionMap.PreviousId = id;
                });
            });

        },
        ShowMunicByElectionPartySupport: function (ElectionMap, year, eeid, id, electionData, isCouncil, partyId, userObject) {

            var provinceData = []
            if (electionData) {
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];
                var OverViewData = [];
                var highLightData = [];
                var counter = 0;
                var colorAxis = [];
                var partyName = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": electionData.PartyBallotResults[ii].CouncilsWon,
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }
                    top = {
                        "Name": electionData.Municipality,
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.WardResults.length; i++) {
                        for (ii = 0; ii < electionData.WardResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.WardResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.WardResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": 'N/A',
                                    "WardSeatsWon": electionData.WardResults[i].PartyBallotResults[ii].TotalSeatsWon,
                                    "TotalValidVotes": electionData.WardResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }

                        leadingPer = 0;
                        var json = electionData.WardResults[i];
                        OverView[i] = {
                            "Ward": json.WardID,
                            "Name": json.WardID,
                            "PklWardID": electionData.WardResults[i].WardID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "Party": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };
                    }
                } catch (err) { }
                try {
                    for (i = 0; i < electionData.WardResults.length; i++) {
                        for (ii = 0; ii < electionData.WardResults[i].VotingDistrictResults.length; ii++) {

                            var json1 = electionData.WardResults[i].VotingDistrictResults[ii];


                            var added = false;
                            for (c = 0; c < json1.PartyBallotResults.length; c++) {
                                if (json1.PartyBallotResults[c].ID == partyId) {
                                    var _partyID = 0;
                                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                                        if (ElectionMap.partyList[p].ID == partyId) {
                                            _partyID = p;
                                        }
                                    }
                                    added = true;
                                    highLightData[counter] = {
                                        "VDNumber": json1.VotingDistrictID,
                                        "Party": ElectionMap.partyList[_partyID].Name,
                                        "per": json1.PartyBallotResults[c].PercOfVotes,
                                        "value": json1.PartyBallotResults[c].PercOfVotes

                                    }
                                }
                            }
                            if (!added) {
                                highLightData[counter] = {
                                    "VDNumber": json1.VotingDistrictID,
                                    "Party": "",
                                    "per": "",
                                    "value": 8888,

                                };
                            }
                            counter++;

                        }
                    }
                }
                catch (err) { }
            }
            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municward' + id + '.js', function (province) {
                province["hc-transform"] = { "default": { "crs": "WGS84" } };
                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/municvd' + id + '.js', function (geojson1) {
                    geojson1["hc-transform"] = { "default": { "crs": "WGS84" } };

                    RenderByElectionVotesMap(ElectionMap, isCouncil, "", province, OverView, "PklWardID", "PklWardID", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "VDNumber", "VDNumber", "ward", "PklWardID", top, "", partyId, null);


                    ElectionMap.PreviousLevel = "Munic"
                    ElectionMap.PreviousId = id;
                });
            });
        },
        ShowWardByElection: function (ElectionMap, year, eeid, id, electionData, isCouncil) {
            $.getJSON(ElectionMap.Settings.server.url + "MapData/vs.js", function (dt) {

                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];

                //provinceReturnResults += "{\"ProvinceID\":\"" + electionData.ProvinceID + "\",\"Province\":\"" + electionData.Province + "\",\"PercVoterTurnout\":\"" + electionData.PercVoterTurnout + "\",\"RegisteredVoters\":\"" + electionData.RegisteredVoters + "\",\"SpecialVotes\":\"" + electionData.SpecialVotes + "\",\"SpoiltVotes\":\"" + electionData.SpoiltVotes + "\",\"TotalValidVotes\":\"" + electionData.TotalValidVotes + "\",\"TotalVotesCast\":\"" + electionData.TotalVotesCast + "\",\"VDCount\":\"" + electionData.VDCount + "\",\"VDWithResultsCaptured\":\"" + electionData.VDWithResultsCaptured + "\",\"PartyResults\":[";
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var party = electionData.PartyBallotResults[ii];
                    provinceReturnResultsArray[ii] = { "Name": party.Name, "PR_ValidVotes": party.PR_ValidVotes, "DC_ValidVotes": party.DC40Perc_ValidVotes, "ID": party.ID, "PercOfVotes": party.PercOfVotes, "TotalValidVotes": party.TotalValidVotes, "Ward_ValidVotes": party.Ward_ValidVotes };

                }

                provinceReturnResults[0] = {
                    "ProvinceID": electionData.ProvinceID,
                    "Province": electionData.Province,
                    "Municipality": electionData.Municipality,
                    "MunicipalityID": electionData.MunicipalityID,
                    "WardID": electionData.WardID,
                    "PercVoterTurnout": electionData.PercVoterTurnout,
                    "RegisteredVoters": electionData.RegisteredVoters,
                    "SpecialVotes": electionData.SpecialVotes,
                    "SpoiltVotes": electionData.SpoiltVotes,
                    "TotalValidVotes": electionData.TotalValidVotes,
                    "TotalVotesCast": electionData.TotalVotesCast,
                    "VDCount": electionData.VDCount,
                    "VDWithResultsCaptured": electionData.VDWithResultsCaptured,
                    "PartyResults": provinceReturnResultsArray

                }
                var partyName = [];
                var colorAxis = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": parseFloat(electionData.PartyBallotResults[ii].PercOfVotes),
                        "CouncilsWon": 'N/A',
                        "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                    }
                    arrParty.push(topsecondParty);
                }
                arrParty.sort(electionMapVotes.compare);
                top = {
                    "Name": electionData.WardID.toString().substr(electionData.WardID.toString().length - 3),
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],

                };
                leadingPer = 0;
                for (i = 0; i < electionData.VotingDistrictResults.length; i++) {
                    var arrParty1 = [];
                    for (ii = 0; ii < electionData.VotingDistrictResults[i].PartyBallotResults.length; ii++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == electionData.VotingDistrictResults[i].PartyBallotResults[ii].ID) {
                                _partyID = p;
                            }
                        }
                        secondParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.VotingDistrictResults[i].PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": 'N/A',
                            "WardSeatsWon": 'N/A',
                            "TotalValidVotes": electionData.VotingDistrictResults[i].PartyBallotResults[ii].TotalValidVotes,
                        }
                        arrParty1.push(secondParty);

                    }
                    var json = electionData.VotingDistrictResults[i];
                    leadingPer = 0;
                    var station = "";
                    for (vs = 0; vs < dt.length; vs++) {
                        if (parseInt(dt[vs].vdnumber) == json.VotingDistrictID) {
                            station = dt[vs].name;
                        }
                    }
                    arrParty1.sort(electionMapVotes.compare);
                    OverView[i] = {
                        "VDNumber": json.VotingDistrictID,
                        "Name": json.VotingDistrictID + "-" + station,
                        "per": arrParty1[0].per,
                        "partyName": arrParty1[0].partyName,
                        "FirstParty": arrParty1[0],
                        "SecondParty": arrParty1[1],
                        "Other": arrParty1[2],

                    };
                }

                var highLightData = []
                for (ii = 0; ii < electionData.VotingDistrictResults.length ; ii++) {

                    var json1 = electionData.VotingDistrictResults[ii];
                    var perVotes = Math.round(json1.PartyBallotResults[0].PercOfVotes);

                    for (c = 0; c < json1.PartyBallotResults.length; c++) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                _partyID = p;
                            }
                        }
                        if (partyName.indexOf(ElectionMap.partyList[_partyID].Name) == -1 && partyName.length < 13 && json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                            var colid = json1.PartyBallotResults[c].ID;
                            color = ElectionMap.partyList[_partyID].sWebColour
                            partyName.push(ElectionMap.partyList[_partyID].Name);
                            colorAxis.push({
                                from: json1.PartyBallotResults[c].ID,
                                to: json1.PartyBallotResults[c].ID,
                                name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                                color: color,
                                title: ElectionMap.partyList[_partyID].Name
                            });
                        }
                    }
                    var found = false;
                    for (c = 0; c < json1.PartyBallotResults.length; c++) {
                        if (json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                    _partyID = p;
                                }
                            }
                            found = true;
                            highLightData[ii] = {
                                "VDNumber": json1.VotingDistrictID,
                                "Party": ElectionMap.partyList[_partyID].Name,
                                "per": json1.PartyBallotResults[c].PercOfVotes,
                                "value": json1.PartyBallotResults[c].ID,
                                "TotalValidVotes": json1.TotalValidVotes,
                                //"color": color + 1 + ")"
                            };
                        }
                    }
                    if (!found) {
                        highLightData[ii] = {
                            "VDNumber": json1.VotingDistrictID,
                            "Party": "",
                            "per": 0,
                            "value": -3,
                            "TotalValidVotes": 0,
                            //"color": color + 1 + ")"
                        };
                    }
                }

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/ward' + id + '.js', function (geojson1) {

                    RenderByElectionVotesMap(ElectionMap, isCouncil, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, colorAxis, "VDNumber", "VDNumber", "VD", "VDNumber", top, null);
                    ElectionMap.PreviousLevel = "Ward"
                    ElectionMap.PreviousId = id;
                });

            });

        },
        ShowWardByElectionPartySupport: function (ElectionMap, year, eeid, id, electionData, isCouncil, partyId) {
            try {
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];

                //provinceReturnResults += "{\"ProvinceID\":\"" + electionData.ProvinceID + "\",\"Province\":\"" + electionData.Province + "\",\"PercVoterTurnout\":\"" + electionData.PercVoterTurnout + "\",\"RegisteredVoters\":\"" + electionData.RegisteredVoters + "\",\"SpecialVotes\":\"" + electionData.SpecialVotes + "\",\"SpoiltVotes\":\"" + electionData.SpoiltVotes + "\",\"TotalValidVotes\":\"" + electionData.TotalValidVotes + "\",\"TotalVotesCast\":\"" + electionData.TotalVotesCast + "\",\"VDCount\":\"" + electionData.VDCount + "\",\"VDWithResultsCaptured\":\"" + electionData.VDWithResultsCaptured + "\",\"PartyResults\":[";
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var party = electionData.PartyBallotResults[ii];
                    provinceReturnResultsArray[ii] = { "Name": party.Name, "PR_ValidVotes": party.PR_ValidVotes, "DC_ValidVotes": party.DC40Perc_ValidVotes, "ID": party.ID, "PercOfVotes": party.PercOfVotes, "TotalValidVotes": party.TotalValidVotes, "Ward_ValidVotes": party.Ward_ValidVotes };

                }

                provinceReturnResults[0] = {
                    "ProvinceID": electionData.ProvinceID,
                    "Province": electionData.Province,
                    "Municipality": electionData.Municipality,
                    "MunicipalityID": electionData.MunicipalityID,
                    "WardID": electionData.WardID,
                    "PercVoterTurnout": electionData.PercVoterTurnout,
                    "RegisteredVoters": electionData.RegisteredVoters,
                    "SpecialVotes": electionData.SpecialVotes,
                    "SpoiltVotes": electionData.SpoiltVotes,
                    "TotalValidVotes": electionData.TotalValidVotes,
                    "TotalVotesCast": electionData.TotalVotesCast,
                    "VDCount": electionData.VDCount,
                    "VDWithResultsCaptured": electionData.VDWithResultsCaptured,
                    "PartyResults": provinceReturnResultsArray

                }
                var partyName = [];
                var colorAxis = [];
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                try {
                    for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                        if (electionData.PartyBallotResults[ii].ID == partyId) {
                            var _partyID = 0;
                            for (p = 0; p < ElectionMap.partyList.length; p++) {
                                if (ElectionMap.partyList[p].ID == partyId) {
                                    _partyID = p;
                                }
                            }
                            topfirstParty = {
                                "partyName": ElectionMap.partyList[_partyID].Name,
                                "per": electionData.PartyBallotResults[ii].PercOfVotes,
                                "CouncilsWon": 'N/A',
                                "WardSeatsWon": electionData.PartyBallotResults[ii].TotalSeatsWon,
                                "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                            }
                        }

                    }
                    top = {
                        "Name": electionData.WardID,
                        "FirstParty": topfirstParty,
                        "SecondParty": topsecondParty,
                        "Other": topOther,
                        "Independants": topIndependants
                    };
                    leadingPer = 0;
                    for (i = 0; i < electionData.VotingDistrictResults.length; i++) {
                        for (ii = 0; ii < electionData.VotingDistrictResults[i].PartyBallotResults.length; ii++) {
                            if (electionData.VotingDistrictResults[i].PartyBallotResults[ii].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                firstParty = {
                                    "partyName": ElectionMap.partyList[_partyID].Name,
                                    "per": electionData.VotingDistrictResults[i].PartyBallotResults[ii].PercOfVotes,
                                    "CouncilsWon": 'N/A',
                                    "WardSeatsWon": 'N/A',
                                    "TotalValidVotes": electionData.VotingDistrictResults[i].PartyBallotResults[ii].TotalValidVotes,
                                }
                            }


                        }
                        leadingPer = 0;

                        var json = electionData.VotingDistrictResults[i];
                        OverView[i] = {
                            "VDNumber": json.VotingDistrictID,
                            "Name": json.VotingDistrictID,
                            "per": json.PartyBallotResults[0].PercOfVotes,
                            "partyName": firstParty.partyName,
                            "FirstParty": firstParty,
                            "SecondParty": secondParty,
                            "Other": Other,
                            "Independants": Independants
                        };
                    }
                } catch (err) { }
                var highLightData = []
                var counter = 0;
                try {
                    for (ii = 0; ii < electionData.VotingDistrictResults.length ; ii++) {

                        var json = electionData.VotingDistrictResults[ii];
                        var perVotes = Math.round(json.PartyBallotResults[0].PercOfVotes);

                        var added = false;
                        for (c = 0; c < json.PartyBallotResults.length; c++) {
                            if (json.PartyBallotResults[c].ID == partyId) {
                                var _partyID = 0;
                                for (p = 0; p < ElectionMap.partyList.length; p++) {
                                    if (ElectionMap.partyList[p].ID == partyId) {
                                        _partyID = p;
                                    }
                                }
                                added = true;
                                highLightData[counter] = {
                                    "VDNumber": json.VotingDistrictID,
                                    "Party": ElectionMap.partyList[_partyID].Name,
                                    "per": json.PartyBallotResults[c].PercOfVotes,
                                    "value": json.PartyBallotResults[c].PercOfVotes,

                                }
                            }
                        }
                        if (!added) {
                            highLightData[counter] = {
                                "VDNumber": json.VDNumber,
                                "Party": "",
                                "per": "",
                                "value": 8888,

                            };
                        }
                        counter++;
                    }
                } catch (err) { }
            } catch (err) { }

            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/ward' + id + '.js', function (geojson1) {
                RenderByElectionVotesMap(ElectionMap, isCouncil, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "VDNumber", "VDNumber", "VD", "VDNumber", top, "", partyId, null);
                ElectionMap.PreviousLevel = "Ward"
                ElectionMap.PreviousId = id;
            });
        },
        showVDByElection: function (ElectionMap, year, eeid, id, electionData, isCouncil) {
            $.getJSON(ElectionMap.Settings.server.url + "MapData/vs.js", function (dt) {
                var station = "";
                for (vs = 0; vs < dt.length; vs++) {
                    if (parseInt(dt[vs].vdnumber) == id) {
                        station = dt[vs].name;
                    }
                }
                var provinceReturnResults = [];
                var provinceReturnResultsArray = [];
                var highLightData = [];
                var partyName = [];
                var colorAxis = []


                //provinceReturnResults += "{\"ProvinceID\":\"" + electionData.ProvinceID + "\",\"Province\":\"" + electionData.Province + "\",\"PercVoterTurnout\":\"" + electionData.PercVoterTurnout + "\",\"RegisteredVoters\":\"" + electionData.RegisteredVoters + "\",\"SpecialVotes\":\"" + electionData.SpecialVotes + "\",\"SpoiltVotes\":\"" + electionData.SpoiltVotes + "\",\"TotalValidVotes\":\"" + electionData.TotalValidVotes + "\",\"TotalVotesCast\":\"" + electionData.TotalVotesCast + "\",\"VDCount\":\"" + electionData.VDCount + "\",\"VDWithResultsCaptured\":\"" + electionData.VDWithResultsCaptured + "\",\"PartyResults\":[";

                json1 = electionData;
                var OverViewData = [];
                var OverViewData1 = [];
                var firstParty = [];
                var secondParty = [];
                var Independants = [];
                var Other = [];
                var topfirstParty = [];
                var topsecondParty = [];
                var topIndependants = [];
                var topOther = [];
                var top = [];
                var OverView = [];
                var leadingPer = 0;
                var secondLeading = 0;
                var arrParty = [];
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    var _partyID = 0;
                    for (p = 0; p < ElectionMap.partyList.length; p++) {
                        if (ElectionMap.partyList[p].ID == electionData.PartyBallotResults[ii].ID) {
                            _partyID = p;
                        }
                    }
                    topsecondParty = {
                        "partyName": ElectionMap.partyList[_partyID].Name,
                        "per": electionData.PartyBallotResults[ii].PercOfVotes,
                        "CouncilsWon": 'N/A',
                        "WardSeatsWon": 'N/A',
                        "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,


                    }
                    arrParty.push(topsecondParty);

                }
                arrParty.sort(electionMapVotes.compare);
                top = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID + "-" + station,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],

                };
                OverView[0] = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID + "-" + station,
                    "per": json1.PartyBallotResults[0].PercOfVotes,
                    "Party": arrParty[0].partyName,
                    "FirstParty": arrParty[0],
                    "SecondParty": arrParty[1],
                    "Other": arrParty[2],

                };


                for (c = 0; c < json1.PartyBallotResults.length; c++) {
                    if (partyName.indexOf(json1.PartyBallotResults[c].Name) == -1 && partyName.length < 13 && json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                _partyID = p;
                            }
                        }
                        var colid = json1.PartyBallotResults[c].ID;
                        color = ElectionMap.partyList[_partyID].sWebColour
                        partyName.push(ElectionMap.partyList[_partyID].Name);
                        colorAxis.push({
                            from: json1.PartyBallotResults[c].ID,
                            to: json1.PartyBallotResults[c].ID,
                            name: "<a title='" + ElectionMap.partyList[_partyID].PartyFullName + "'>" + ElectionMap.partyList[_partyID].Name + "</a>",
                            color: color
                            , title: ElectionMap.partyList[_partyID].Name
                        });
                    }
                }

                var found = false;
                for (c = 0; c < json1.PartyBallotResults.length; c++) {
                    if (json1.PartyBallotResults[c].IsLeadingPartyVotes) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == json1.PartyBallotResults[c].ID) {
                                _partyID = p;
                            }
                        }
                        found = true;
                        highLightData[0] = {
                            "VDNumber": json1.VotingDistrictID,
                            "Party": ElectionMap.partyList[_partyID].Name,
                            "per": json1.PartyBallotResults[c].PercOfVotes,
                            "value": json1.PartyBallotResults[c].ID,
                            "TotalValidVotes": json1.TotalValidVotes,
                            //"color": color + 1 + ")"
                        };
                    }
                }
                if (!found) {
                    highLightData[0] = {
                        "VDNumber": json1.VotingDistrictID,
                        "Party": "",
                        "per": 0,
                        "value": -3,
                        "TotalValidVotes": 0,
                        //"color": color + 1 + ")"
                    };
                }
                $("#btnWards").hide();

                $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/vd' + id + '.js', function (geojson1) {
                    RenderByElectionVotesMap(ElectionMap, isCouncil, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, colorAxis, "VDNumber", "VDNumber", "VD", "VDNumber", top, "" , null, null);
                    ElectionMap.PreviousLevel = "vd"
                    ElectionMap.PreviousId = id;
                });

            });

        },
        showVDByElectionPartySupport: function (ElectionMap, year, eeid, id, electionData, isCouncil, partyId) {

            var provinceReturnResults = [];
            var provinceReturnResultsArray = [];
            var highLightData = [];
            var partyName = [];
            var colorAxis = []
            json1 = electionData;
            var OverViewData = [];
            var OverViewData1 = [];
            var firstParty = [];
            var secondParty = [];
            var Independants = [];
            var Other = [];
            var topfirstParty = [];
            var topsecondParty = [];
            var topIndependants = [];
            var topOther = [];
            var top = [];
            var OverView = [];
            var leadingPer = 0;
            try {
                for (ii = 0; ii < electionData.PartyBallotResults.length; ii++) {
                    if (electionData.PartyBallotResults[ii].ID == partyId) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == partyId) {
                                _partyID = p;
                            }
                        }
                        topfirstParty = {
                            "partyName": ElectionMap.partyList[_partyID].Name,
                            "per": electionData.PartyBallotResults[ii].PercOfVotes,
                            "CouncilsWon": 'N/A',
                            "WardSeatsWon": 'N/A',
                            "TotalValidVotes": electionData.PartyBallotResults[ii].TotalValidVotes,
                        }
                    }

                }

                top = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID,
                    "FirstParty": topfirstParty,
                    "SecondParty": topsecondParty,
                    "Other": topOther,

                };
                OverView[0] = {
                    "VDNumber": json1.VotingDistrictID,
                    "Name": json1.VotingDistrictID,
                    "per": json1.PartyBallotResults[0].PercOfVotes,
                    "Party": topfirstParty.partyName,
                    "FirstParty": topfirstParty,
                    "SecondParty": topsecondParty,
                    "Other": topOther,

                };



                for (c = 0; c < json1.PartyBallotResults.length; c++) {
                    if (json1.PartyBallotResults[c].ID == partyId) {
                        var _partyID = 0;
                        for (p = 0; p < ElectionMap.partyList.length; p++) {
                            if (ElectionMap.partyList[p].ID == partyId) {
                                _partyID = p;
                            }
                        }
                        highLightData[0] = {
                            "VDNumber": json1.VotingDistrictID,
                            "Party": ElectionMap.partyList[_partyID].Name,
                            "per": json1.PartyBallotResults[c].PercOfVotes,
                            "value": Math.round(json1.PartyBallotResults[c].PercOfVotes),
                            "TotalValidVotes": json1.TotalValidVotes,
                            //"color": color + 1 + ")"
                        };
                    }
                }
            } catch (err) { }

            $.getJSON(ElectionMap.Settings.server.url + 'MapData/' + year + '/vd' + id + '.js', function (geojson1) {
                RenderByElectionVotesMap(ElectionMap, isCouncil, "", geojson1, OverView, "VDNumber", "VDNumber", geojson1, highLightData, ElectionMap.PartySupportColorAxis(), "VDNumber", "VDNumber", "VD", "VDNumber", top, "", partyId, null);
                ElectionMap.PreviousLevel = "vd"
                ElectionMap.PreviousId = id;
            });
        },
        //*****************************************
    };
    return electionMapVotes;
}());



