

//Description: This code retrieves data from the static files and load it on the map component, and paint the leaders as per the captured results
var ElectionData = {};
var ByElectionData = {};
var BiFileData = null;
var MunicData = null;
var Httpreq = null;
var TypeShowing = "2";
var UserMunicId = "0";
var HiddenVd = "0";
var SelectedYear = 2026;
var CurrentMunicData = null;
var PartyList = {};
var showing = "national";
var partyIdshowing = "0";
var PartyFile = {};
var availableTags = null;
var bisLoad = false;
var CurrentYear = '2026';
var IsByElection = false;
var SelectedByElection = '395';
var ByElectionType = 'WARDS';
var ByElectionsList = {};
var HistoryNationalYears = {};
var WardHistoryYears = {};
var VDHistoryYears = {};
var MunicHistoryYears = {};
var VdsPerWardHistoryYears = {};

//initialize the mapping component
electionMap.init("map", returnFunction, "", true, true);

if (bLoadMaintenance == 'Yes') {
    window.open('Maintenance.aspx', '_self')
}

$.getJSON('MapsJason/HistoryYears/HistoryYearsNational.js', function (data) {
    HistoryNationalYears = data;
});
//load the party list that is used to lookup all the party details. It is read from the 2016 folder for every year,
//2026 included (results team, 27 Oct 2026): the list is maintained in that folder, and a request into the newest
//year's folder carries a cache-busting timestamp, so a list kept there would be downloaded again on every page load.
$.getJSON('MapsJason/2016/PartyList.js', function (data) {
   
    PartyList = data;
    RenderSizes();
    electionMap.SetPartyList(data);
    LoadDataMap();
    //initAutoComplete()
});


//activate the auto party search textbox
$.getJSON('MapsJason/2016/NewSearchPartyList.js?rnd=' + Math.random(), function (data) {
    availableTags = data;
    LoadPartySearch();
});

$("#hrresulttype").click(function (e) {
    if (!IsByElection) {

        $("#hrresulttype").attr("href", "http://results.elections.org.za/home/Downloads/ME-Results/")
    }
    else {
        $("#hrresulttype").attr("href", "http://www.elections.org.za/content/Elections/Municipal-by-elections-results/")
    }
});

function LoadPartySearch() {
    //this section activates the auto search feature on the parties
    $("#tags").autocomplete({
        source: availableTags,
        select: function (event, ui) {
            $(document.getElementById("dvSearchResultsForParty")).show();
            showPartyViewById(ui.item.key);
            $("#valueKey").val(ui.item.key);
            $("#linkclear2").css("display", "Inline");

            $('.partyColumn').css("display", "block");
            document.getElementById("partyattop").src = "Party_Images/" + GetImage(ui.item.key);
            //return false;
        }

    }).data("ui-autocomplete")._renderItem = function (ul, item) {

        var inner_html = null;
        var inner_html2 = null;
        var inputval = $("#tags").val();
        var weightAbrr = 0;
        var weightFullName = 0;
        var TotalWeight = 0;

        if ($(window).width() < 600) {
            inner_html = '<a style=\"font-size: 12px; border-bottom: 1px solid #eeeeee;\"><div class="list_item_container"><div class="image" style="float:none;">' + item.value + '</div><div class="list_item_container" style=display:none >' + item.label + '</div></div></a>';
        }
        else {

            inner_html = '<a style=\"font-size: 12px; border-bottom: 1px solid #eeeeee;\"><div class="list_item_container"><div class="image" style="float:none;"><img height=30 width=30 src="Party_Images/' + item.PartyImage.replace(' ', '%20') + '"/> ' + item.value + '</div><div class="list_item_container" style=display:none >' + item.label + '</div></div></a>';

        }

        ul.css({ "width": "195px", "position": "absolute", "z-index": "10005" });
        // if (TotalWeight > 0.5) {
        return $("<li></li>")

            .data("item.autocomplete", item)
            .append(inner_html)
            .appendTo(ul);
        //  }

    }
}

var TagData = 'MapsJason/2026/' + EEID2026 + 'LiteMapsNational.js?rnd=' + Math.random();


function LoadDataMap() {
    $.getJSON(TagData, function (data) {
        ElectionData = data;
        //electionMap.ShowNational(2011, data, electionMap.MapType.VOTES,electionMap.MapDetailType.Normal);

        document.getElementById("lblLevel").innerText = "South Africa";
        

        var a = ElectionData.PartyBallotResults;
        $('#MainContent_HiddenYear').val(2021)
        LoadStatsBars(ElectionData)

        $('#MainContent_HiddenMapData').val(data);
        $('#ddlProvince').val("0");
        $('#loading').show();
        TypeShowing = electionMap.MapType.VOTES;
        
        if (!IsByElection)
        {
            electionMap.ShowNational(SelectedYear, ElectionData, electionMap.MapType.VOTES, electionMap.MapDetailType.Normal);

            bisLoad = true;
            MapCompleted();
        }     
    });
}
function MapCompleted() {

    $('#loading').hide();
    if (bisLoad) {
        if (!IsByElection) {
            DisplayGrid(ElectionData.PartyBallotResults, ElectionData)
        }
        else
        {
            if (ByElectionType == "PR/WARD")
            {
                DisplayGrid(ByElectionData.PartyBallotResults, ByElectionData)
            }            
        }        
    }
    bisLoad = false;
}

function LoadStatsBars(Object) {
    //this function load the statistics bars per level on the Map

    $('.vdbar').css("width", Object.Perc_VDsComplete + "%");

    var percetage = null;
    if (checkDevice()) {
        percetage = "<div style=\"height: 32px; padding-top: 0px; font-size: 32px; color: #0a5dab;\">" + Object.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 5px; padding-top: 5px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
    }
    else {
        percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + Object.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
    }

    document.getElementById("lblPecentcomplete").innerHTML = percetage; //

    //document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "% Complete";
    document.getElementById("lblvdbarPercent").innerText = Object.Perc_VDsComplete + "%";
    document.getElementById("lblvdbar").innerText = Object.VDsComplete + " of " + Object.VDExpected + " Voting Districts completed";

    $('.wardbar').css("width", Object.Perc_WardsComplete + "%");
    document.getElementById("lblwardbarPercent").innerText = Object.Perc_WardsComplete + "%";
    document.getElementById("lblwardbar").innerText = Object.WardsComplete + " of " + Object.WardExpected + " Wards completed";

    $('.municbar').css("width", Object.Perc_MunicipalityComplete + "%");
    document.getElementById("lblmunicbarPercent").innerText = Object.Perc_MunicipalityComplete + "%";
    document.getElementById("lblmunicbar").innerText = Object.MuncipalitiesComplete + " of " + Object.MunicExpected + " Municipalities completed";

    if (!IsByElection) {
        $('#trseatbar').css("display", "inline");
        $('.seatbar').css("width", Object.Perc_SeatsComplete + "%");
        document.getElementById("lblseatbarPercent").innerText = Object.Perc_SeatsComplete + "%";
        document.getElementById("lblseatbar").innerText = Object.SeatsComplete + " of " + Object.SeatsExpected + " Seats allocated";
    }
    else {
        $('#trseatbar').css("display", "none");
    }
}
function formMunicName(filename, year) {
    if (year == '2016') {
        filename = EEID2016 + 'Munic' + filename;
    }
    if (year == '2011') {
        filename = EEID2011 + 'Munic' + filename;
    }
    if (year == '2006') {
        filename = EEID2006 + 'Munic' + filename;
    }
    if (year == '2000') {
        filename = EEID2000 + 'Munic' + filename;
    }
    if (year == '2021') {
        filename = EEID2021 + 'Munic' + filename;
    }
    if (year == '2026') {
        filename = EEID2026 + 'Munic' + filename;
    }
    if (IsByElection) {
        filename = 'EEID' + SelectedByElection + 'Munic' + filename;
    }
    return filename;
}
function formProvinceName(filename, year) {
    if (year == '2016') {
        filename = EEID2016 + 'Province' + filename;
    }
    if (year == '2011') {
        filename = EEID2011 + 'Province' + filename;
    }
    if (year == '2006') {
        filename = EEID2006 + 'Province' + filename;
    }
    if (year == '2000') {
        filename = EEID2000 + 'Province' + filename;
    }
    if (IsByElection) {
        filename = 'EEID' + SelectedByElection + 'Province' + filename;
    }
    if (year == '2021') {
        filename = EEID2021 + 'Province' + filename;
    }
    if (year == '2026') {
        filename = EEID2026 + 'Province' + filename;
    }
    return filename;
}
function formPartyName(filename, year) {
    if (year == '2016') {
        filename = EEID2016 + 'Party' + filename;
    }
    if (year == '2011') {
        filename = EEID2011 + 'Party' + filename;
    }
    if (year == '2006') {
        filename = EEID2006 + 'Party' + filename;
    }
    if (year == '2000') {
        filename = EEID2000 + 'Party' + filename;
    }
    if (year == '2021') {
        filename = EEID2021 + 'Party' + filename;
    }
    if (year == '2026') {
        filename = EEID2026 + 'Party' + filename;
    }
    if (IsByElection) {
        filename = 'EEID' + SelectedByElection + 'Party' + filename;
    }
    return filename;
}
function formNationalName(year) {
    if (year == '2016') {
        filename = EEID2016 + 'LiteMapsNational';
    }
    if (year == '2011') {
        filename = EEID2011 + 'LiteMapsNational';
    }
    if (year == '2006') {
        filename = EEID2006 + 'LiteMapsNational';
    }
    if (year == '2000') {
        filename = EEID2000 + 'LiteMapsNational';
    }
    if (year == '2021') {
        filename = EEID2021 + 'LiteMapsNational';
    }
    if (year == '2026') {
        filename = EEID2026 + 'LiteMapsNational';
    }
    if (IsByElection) {
        filename = 'EEID' + SelectedByElection + 'BigMapsNational';
    }

    return filename;
}
function formBigNationalName(year) {
    if (year == '2016') {
        filename = EEID2016 + 'BigMapsNational';
    }
    if (year == '2011') {
        filename = EEID2011 + 'BigMapsNational';
    }
    if (year == '2006') {
        filename = EEID2006 + 'BigMapsNational';
    }
    if (year == '2000') {
        filename = EEID2000 + 'BigMapsNational';
    }
    if (year == '2021') {
        filename = EEID2021 + 'BigMapsNational';
    }
    if (year == '2026') {
        filename = EEID2026 + 'BigMapsNational';
    }
    if (IsByElection) {
        filename = 'EEID' + SelectedByElection + 'BigMapsNational';
    }

    return filename;
}

function GetFullName(PartyID) {

    var FullName = '';
    for (var z = 0; z < PartyList.length; z++) {

        if (PartyList[z].ID == PartyID) {
            FullName = PartyList[z].PartyFullName;
        }
    }
    return FullName;
}

function GetImage(PartyID) {

    var Image = '';
    for (var z = 0; z < PartyList.length; z++) {
        if (PartyList[z].ID == PartyID) {
            Image = PartyList[z].PartyImage;
        }
    }

    return Image;
}
function GetAbrivation(PartyID) {

    var Abrr = '';
    for (var z = 0; z < PartyList.length; z++) {
        if (PartyList[z].ID == PartyID) {
            Abrr = PartyList[z].Name;
        }
    }

    return Abrr;
}

function GetPartyColor(PartyID) {

    var sWebColour = '';
    for (var z = 0; z < PartyList.length; z++) {

        if (PartyList[z].ID == PartyID) {
            sWebColour = PartyList[z].sWebColour;
        }
    }

    return sWebColour;
}
function ServerLoad() {
    RenderSizes();

    ClearFields();
    //electionMap.init("map", returnFunction, "");
    $("#dvSearchResultsForParty").hide();

    $("#dvResultParty").empty();
    $(".partyColumn").css("display", "none");

    if (document.getElementById("MainContent_HiddenAddressSearch").value == "No") {
        electionMap.init("map", returnFunction, false, "");
        $('#MainContent_HiddenYear').val(SelectedYear);
        //SelectedYear = '2016';
        $('#ddlYear').val(SelectedYear);
    }

    if (IsByElection)
    {
        $("#dvSponsors").css("display", "none");
        $("#dvbyElectionstopbar").css("display", "Inline");
    }
    else
    {
        $("#dvSponsors").css("display", "Inline");
        $("#dvbyElectionstopbar").css("display", "none");
    }

    ElectionData = $('#MainContent_HiddenMapData').val();
    //var SelectedYear =
    //reload data
    //reload by-Elections Dropdown
    $.getJSON('MapsJason/2016/ByElections.js', function (data) {
        var sel = $('#ddlByElection');
        for (var z = 0; z < data.length; z++) {
            sel.append('<option value="' + data[z].EEID + '">' + data[z].Name + '</option>');
        }
    });
    ////reload data/////////////////////////////


    if (document.getElementById("MainContent_HiddenFindResult").value == "Yes") {
        var UserMunicId = $('#MainContent_HiddenUserMunicID').val();
        var provid = $('#MainContent_HiddenUserProvinceID').val();
        var wardId = $('#MainContent_HiddenWardID').val();
        var vd = $('#MainContent_HiddenVDNumber').val();// document.getElementById("MainContent_HiddenVDNumber").innerText;

        ElectionData = $('#MainContent_HiddenMapData').val();

        if (!IsByElection) {
            $("#txtIDNumber").prop('disabled', true);

            $("#dvNoResults").css("display", "none");

            //document.getElementById("partylevel").style.display = 'none';
            ElectionData = $('#MainContent_HiddenMapData').val();

            //SelectedYear = '2016';
            // var UserMunicId = $('#MainContent_HeddenmunicID').val();

            UserMunicId = $('#MainContent_HiddenUserMunicID').val();

            //var provid = $('#MainContent_HiddenUserProvinceID').val();


            // $('#MainContent_HiddenProvinceID').val(provid);

            $('#ddlProvince').val(provid);
            $('#ddlMunics').val(UserMunicId);
            $('#MainContent_HeddenmunicID').val(UserMunicId);
            //$('#MainContent_HiddenUserProvinceID').val(UserMunicId)
            //electionMap.ShowNational('2011', ElectionData, electionMap.MapType.VOTES);

            RenderSizes()

            $("#ddlMunics").css("display", "");
            ////////////////////////////////////////////
            // if (SelectedYear == '2016') {

            //$(".clsLiveResults").empty();
            //$(".clsLiveResults").append($("<span>LIVE RESULTS</span>"));

            document.getElementById("lblliveresult").innerText = "LIVE RESULTS";// Commented by Dobson
            document.getElementById("lblLevel").innerText = $('#MainContent_HiddenMunicName').val();

          
        }

        // $('#MainContent_HiddenWardID').val(wardId);

        //showVD(vd, electionMap.MapType.VOTES)

        var file = formMunicName(UserMunicId, SelectedYear, 'Munic');
        var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        if (IsByElection) {
            //temp
            $("#dvbyElectionstopbar").show();
            //UserMunicId = "1001";
            file = formMunicName(UserMunicId, SelectedByElection, 'Munic');
            TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
        }

        if (!IsByElection) {
            $.getJSON(TagData, function (data) {
                var NewMunicData = null;
                NewMunicData = data;

                var MunicData = data;

                electionMap.ProvinceID = provid;
                electionMap.MunicID = UserMunicId;
                electionMap.WardId = wardId;
                electionMap.VDNumber = vd;
                electionMap.ProvinceNameCurrent = GetProvinceName(parseInt(provid));
                electionMap.MunicNameCurrent = $('#MainContent_HiddenMunicName').val();
                electionMap.WardNameCurrent = vd;
                electionMap.VDNameCurrent = vd;

                $('#MainContent_HiddenWardID').val(electionMap.WardId);


                $('#MainContent_HiddenVDNumber').val(vd);

                MunicData = data;
                //document.getElementById("MainContent_lbllABEL").innerText = "" + id + " Summary Results";
                var wardindex = 0;
                for (i = 0; i < MunicData.WardResults.length; i++) {
                    if (wardId == MunicData.WardResults[i].WardID) {
                        wardindex = i;
                    }
                }
                var vdNumber = vd;
                var vdindex = 0
                for (z = 0; z < MunicData.WardResults[wardindex].VotingDistrictResults.length; z++) {
                    if (vdNumber == MunicData.WardResults[wardindex].VotingDistrictResults[z].VotingDistrictID) {
                        vdindex = z;
                    }
                }
                var a = MunicData.WardResults[wardindex].VotingDistrictResults[vdindex].PartyBallotResults;
                showing = "vd";
                //LoadStatsBars(MunicData)
                DisplayGrid(a, MunicData);
                electionMap.showVD(SelectedYear, vd, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], 2);

                showing = "vd";
            });

            document.getElementById("MainContent_lbllABEL").innerText = "" + document.getElementById("MainContent_lblMunic").innerText + " Summary Results";

            var provinceid = document.getElementById("MainContent_HiddenUserProvinceID").value

            partyIdshowing = "0";
            document.getElementById("dvResultsSearch").style.display = '';
            showing = "vd";

            var file = formNationalName(SelectedYear);
            //load the national views
            $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random(), function (data) {
                ElectionData = data;

                var a = ElectionData.PartyBallotResults;
                //DisplayGrid(a, ElectionData)

                $('#MainContent_HiddenMapData').val(data);

            });
        }
        else {
            $.getJSON(TagData)
              .done(function (data) {
                  // exists code
                  var NewMunicData = null;
                  NewMunicData = data;

                  var MunicData = data;
                  //provid = "1";
                  //UserMunicId = "1001";
                  //wardId = "29300004";
                  //vd = "10250031";

                  ElectionData = data;

                  electionMap.ProvinceID = provid;
                  electionMap.MunicID = UserMunicId;
                  electionMap.WardId = wardId;
                  electionMap.VDNumber = vd;
                  electionMap.ProvinceNameCurrent = GetProvinceName(parseInt(provid));
                  electionMap.MunicNameCurrent = $('#MainContent_HiddenMunicName').val();
                  electionMap.WardNameCurrent = vd;
                  electionMap.VDNameCurrent = vd;

                  $('#MainContent_HiddenWardID').val(wardId);


                  $('#MainContent_HiddenVDNumber').val(vd);

                  MunicData = data;
                  //document.getElementById("MainContent_lbllABEL").innerText = "" + id + " Summary Results";
                  var wardindex = 0;
                  for (i = 0; i < MunicData.WardResults.length; i++) {
                      if (wardId == MunicData.WardResults[i].WardID) {
                          wardindex = i;
                      }
                  }
                  var vdNumber = vd;
                  var vdindex = 0
                  for (z = 0; z < MunicData.WardResults[wardindex].VotingDistrictResults.length; z++) {
                      if (vdNumber == MunicData.WardResults[wardindex].VotingDistrictResults[z].VotingDistrictID) {
                          vdindex = z;
                      }
                  }
                  var a = MunicData.WardResults[wardindex].VotingDistrictResults[vdindex].PartyBallotResults;
                  showing = "vd";
                  //LoadStatsBars(MunicData)
                  DisplayGrid(a, MunicData);                 

                  if (ByElectionType == "WARD") {
                      electionMap.showVDByElection(2016, SelectedByElection, vd, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], 2);
                  }
                  else {
                      if (ByElectionType == "PR/WARD") {
                          electionMap.showVDByElection(2016, SelectedByElection, vd, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], 2, null, null, true);
                          //electionMap.showVD(2016, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type);
                      }
                      else {
                          //PR/WARD/DC
                      }
                  }

                  document.getElementById("dvResultsSearch").style.display = '';
                  showing = "vd";
                 
                  document.getElementById("lblliveresult").innerText = $("#ddlByElection option[value='" + SelectedByElection + "']").text();// "09 NOV 2016";
                  document.getElementById("lbltopbyElection").innerText = $("#ddlByElection option[value='" + SelectedByElection + "']").text();// "09 NOV 2016";
                  $('#ddlByElection').val(SelectedByElection)
                  //new code
                  if ($('#ddlByElection').val() != null) {                     
                      for (var z = 0; z < ByElectionsList.length; z++) {

                          if (ByElectionsList[z].EEID == SelectedByElection) {
                              ByElectionType = ByElectionsList[z].Type;

                              if ($(window).width() < 760) {

                              }
                              else {
                                  document.getElementById("lbltopbyElectiontype").innerText = ByElectionsList[z].Type;
                                  document.getElementById("lbltopbyElection").innerText = ByElectionsList[z].Name;
                              }
                          }
                      }
                  }

              }).fail(function () {
                  //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
                  $('#ddlByElection').val(SelectedByElection)
                  showing = "national";
                  LoadByElections();
              })          
        }
    }
    else {
        $("#dvNoResults").css("display", "inline");
        var file = formNationalName(SelectedYear);

        var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        if (IsByElection) {
            //temp
             file = formNationalName(SelectedByElection);
             TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
        }
        //ElectionData = null;
        $.getJSON(TagData, function (data) {
            ElectionData = data;
            showing = "national";
            //  document.getElementById("MainContent_lblliveresultsLabel").innerText = "LIVE RESULTS";
            if (!IsByElection) {
                electionMap.ShowNational(SelectedYear, ElectionData, electionMap.MapType.VOTES);
                LoadStatsBars(ElectionData);
            }
            else
            {
                LoadStatsBars(ElectionData);

                if (ByElectionType == "WARD") {
                    electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, electionMap.MapType.VOTES);
                    DisplayGrid(data.PartyBallotResults, data)
                }
                else {
                   
                    if (ByElectionType == "PR/WARD") {

                        electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, electionMap.MapType.VOTES, null, null, true);
                        //electionMap.ShowNational(2016, data, electionMap.MapType.VOTES);
                        
                    }
                    else {
                        //PR/WARD/DC to come here
                    }

                }

            }
            $('#ddlByElection').val(SelectedByElection)
            var a = ElectionData.PartyBallotResults;

            DisplayGrid(a, ElectionData)
            //LoadStatsBars(ElectionData);

            $(document.getElementById("HungStates")).parent().show();
            document.getElementById("lblLevel").innerText = "South Africa";


        });

        //  DisplayGrid(a, ElectionData)
    }
    //re load data after post back
    if (!IsByElection) {
        if (SelectedYear == '2026') {

            document.getElementById("lblliveresult").innerText = "LIVE RESULTS";// Commented by Dobson
        }
        else {

            document.getElementById("lblliveresult").innerText = SelectedYear + " RESULTS";// Commented by Dobson
        }
    }
    else {
        $("#dvbyElectionstopbar").show();
        //new code
        $("#btnresultssummary").css("display", "none");
        // if ($('#ddlByElection').val() != null) {
        $('#ddlByElection').val(SelectedByElection)
            for (var z = 0; z < ByElectionsList.length; z++) {

                if (ByElectionsList[z].EEID == SelectedByElection) {
                    ByElectionType = ByElectionsList[z].Type;

                    if ($(window).width() < 760) {

                    }
                    else {
                        document.getElementById("lbltopbyElectiontype").innerText = ByElectionsList[z].Type;
                        document.getElementById("lbltopbyElection").innerText = ByElectionsList[z].Name;
                        document.getElementById("lblliveresult").innerText = ByElectionsList[z].Name;
                    }
                }
            }
       // }

       

    }


    initAutoComplete();
}

function checkDevice() {
    var device = new Device();
    return (device.iPad() || device.iPhone() || device.iPod() || device.Android() || device.Blackberry() || device.Windows());
}
function RenderSizes() {
    if ($(window).width() < 350) {
        $("#enlarge").css("display", "none");
        $('.theMap_1').css("width", "100%");
        //$('.theMap_1').css("height", "620px");
        $('.theMap_1').css("float", "none");

        //$('.thegrid_1').css("overflow-y", "scroll");
        //$('.thegrid_1').css("height", "620px");

        $('.thegrid_1').css("width", "100%");
        $('.SearchTable').css("width", "100%");
        $('.Parties').css("width", "100%");
        $('.headerlabel2').css("font-size", "8px");
        $('.headerlabel').css("font-size", "16px");
        $('.headerlabel3').css("font-size", "7px");
        $('.divider').css("width", "0");
        // $('.container').addClass('panel panel-default').removeClass('container');
        $('.panel panel-primary clearfix pad-panel-bottom').css("boder", "none");
        $('.panel panel-primary clearfix pad-panel-bottom').css("border-color", "white");

        $('.headerlabel1 Column1 light').addClass('headerlabel1 Column1Mobile light').removeClass('headerlabel1 Column1 light');
        $('.Column2').addClass('Column2Mobile').removeClass('Column2');
        $('.Column3').addClass('Column3Mobile').removeClass('Column3');
        $('.Column4').addClass('Column4Mobile').removeClass('Column4');

        $("#divbrowser").css("display", "none");
        $("#lblPecentcomplete").css("padding-top", "7px");

    }
    else if ($(window).width() > 351 && $(window).width() < 800) {
        $("#enlarge").css("display", "none");
        $('.theMap_1').css("width", "100%");
        //$('.theMap_1').css("height", "620px");
        $('.theMap_1').css("float", "none");

        $('.thegrid_1').css("width", "100%");

        // $('.thegrid_1').css("overflow-y", "scroll");
        //$('.thegrid_1').css("height", "620px");

        $('.SearchTable').css("width", "100%");
        $('.Parties').css("width", "100%");
        $('.headerlabel2').css("font-size", "8px");
        $('.headerlabel').css("font-size", "16px");
        $('.headerlabel3').css("font-size", "9px");
        $('.divider').css("width", "0");
        //$('.container').addClass('panel panel-default').removeClass('container');
        $('.panel panel-primary clearfix pad-panel-bottom').css("boder", "none");
        $('.panel panel-primary clearfix pad-panel-bottom').css("border-color", "white");

        $('.headerlabel1 Column1 light').addClass('headerlabel1 Column1Mobile light').removeClass('headerlabel1 Column1 light');
        $('.Column2').addClass('Column2Mobile').removeClass('Column2');
        $('.Column3').addClass('Column3Mobile').removeClass('Column3');
        $('.Column4').addClass('Column4Mobile').removeClass('Column4');
        $("#divbrowser").css("display", "none");

        $("#lblPecentcomplete").css("padding-top", "7px");

    }
    else {
        $("#enlarge").css("display", "inline");
        $("#divbrowser").css("display", "inline-block");
        var isiPad = /ipad/i.test(navigator.userAgent.toLowerCase());
        if (!isiPad) {
            if ($(window).width() > 1024) {
                $('.theMap_1').css("height", "680px");
            }
        }
        else {

        }

        $('.SearchTable').css("width", "49%");
        $('.Parties').css("width", "49%");
        $('.headerlabel2').css("font-size", "22px");
        $('.headerlabel').css("font-size", "28px");
        $('.headerlabel3').css("font-size", "14px");

        $('.divider').css("width", "2%");

    }
}

function DisplayGrid(object, hungObject) {
    LoadStatsBars(hungObject);

    a = object;

    //$("#MainContent_grdResults").empty();
    $("#NewGrid").empty();

    document.getElementById("panelImage").style.display = 'none';
    // event.preventDefault()

    document.getElementById("panelImage").src = "";

    if ($(window).width() < 760) {

        if (!IsByElection) {
            /**/$("#NewGrid").append("<table id=\"trtfulasmall\" cellspacing=\"0\" cellpadding=\"0\" class=\"table-striped\" style=\"border: 1px solid #ddd; width: 100%;\"><tr style=\"font-weight: bold; height: 50px; color: #0d5cab; width: 100%;\"><td style=\"width: 35%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Councils</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Seats</td><td style=\"width: 25%; text-align: center; vertical-align: middle; color: #000;  padding-right:5px; font-weight: bold !Important;\">% Support</td></tr>");
        }
        else {
            if (ByElectionType == "WARD")
            {
                /**/$("#NewGrid").append("<table id=\"trtfulasmall\" cellspacing=\"0\" cellpadding=\"0\" class=\"table-striped\" style=\"border: 1px solid #ddd; width: 100%;\"><tr style=\"font-weight: bold; height: 50px; color: #0d5cab; width: 100%;\"><td style=\"width: 35%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Wards won</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width: 25%; text-align: center; vertical-align: middle; color: #000;  padding-right:5px; font-weight: bold !Important;\">% Support</td></tr>");
            }
            else
            {
                if (ByElectionType == "PR/WARD") {
                    if (showing == "national" || showing == "province" || showing == "munic") {
                        /**/$("#NewGrid").append("<table id=\"trtfulasmall\" cellspacing=\"0\" cellpadding=\"0\" class=\"table-striped\" style=\"border: 1px solid #ddd; width: 100%;\"><tr style=\"font-weight: bold; height: 50px; color: #0d5cab; width: 100%;\"><td style=\"width: 35%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Councils</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Seats</td><td style=\"width: 25%; text-align: center; vertical-align: middle; color: #000;  padding-right:5px; font-weight: bold !Important;\">% Support</td></tr>");

                    }
                    else
                    {
                        /**/$("#NewGrid").append("<table id=\"trtfulasmall\" cellspacing=\"0\" cellpadding=\"0\" class=\"table-striped\" style=\"border: 1px solid #ddd; width: 100%;\"><tr style=\"font-weight: bold; height: 50px; color: #0d5cab; width: 100%;\"><td style=\"width: 35%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">Seats</td><td style=\"width: 20%; text-align: center; vertical-align: middle; color: #000;  font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width: 25%; text-align: center; vertical-align: middle; color: #000;  padding-right:5px; font-weight: bold !Important;\">% Support</td></tr>");
                    }
                }
                else {

                }

            }
            
        }
    }
    else {
        if (!IsByElection) {
            if (showing == "national") {
                /*Sharon*/$("#NewGrid").append("<table id=\"trtfula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; height: 50px;\"><td title=\'Comparative Ward & PR Vote percentage for past elections' style=\"width:15%; vertical-align: middle; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support<br /> comparison</td><td style=\"width:35%; text-align: center; vertical-align: middle; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width:20%; text-align: center; border-right: 5px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td tilte=\'Metro & Local councils' colspan=\"2\" style=\"width: 100%; height: 30px; vertical-align: top; width: 100%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important;\">Councils</td></tr><tr style=\"height: 20px;\"><td title=\'Highest number of seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; vertical-align: bottom; border-right: 1px solid gray;\">Leading</td><td title=\'Gained by a Party that has more than 50% seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; vertical-align: bottom;\">Control</td></tr></table></td><td title=\'Number of seats won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">Seats</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:17.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
            }
            else
            {
                /*Sharon*/$("#NewGrid").append("<table id=\"trtfula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; height: 50px;\"><td style=\"width:35%; text-align: center; vertical-align: middle; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width:20%; text-align: center; border-right: 5px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td tilte=\'Metro & Local councils' colspan=\"2\" style=\"width: 100%; height: 30px; vertical-align: top; width: 100%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important;\">Councils</td></tr><tr style=\"height: 20px;\"><td title=\'Highest number of seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; vertical-align: bottom; border-right: 1px solid gray;\">Leading</td><td title=\'Gained by a Party that has more than 50% seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; vertical-align: bottom;\">Control</td></tr></table></td><td title=\'Number of seats won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">Seats</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:17.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
            }
            

        }
        else {
            if (showing == "national" || showing == "province" || showing == "munic") {
                if (ByElectionType == "WARD")
                {
                    /*Sharon*/$("#NewGrid").append("<table id=\"trtfula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; height: 50px;\"><td style=\"width:35%; text-align: center; vertical-align: middle; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td title=\'Number of seats won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">Wards won</td><td title=\'Number of votes won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">VOTES</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:17.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
                }
                else
                {
                    if(ByElectionType=="PR/WARD")
                    {
                        /*Sharon*/$("#NewGrid").append("<table id=\"trtfula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; height: 50px;\"><td style=\"width:35%; text-align: center; vertical-align: middle; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Party</td><td style=\"width:20%; text-align: center; border-right: 5px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td tilte=\'Metro & Local councils' colspan=\"2\" style=\"width: 100%; height: 30px; vertical-align: top; width: 100%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important;\">Councils</td></tr><tr style=\"height: 20px;\"><td title=\'Highest number of seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; vertical-align: bottom; border-right: 1px solid gray;\">Leading</td><td title=\'Gained by a Party that has more than 50% seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; vertical-align: bottom;\">Control</td></tr></table></td><td title=\'Number of seats won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">Seats</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:17.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
                    }
                    {
                        //PR/WARD/DC
                    }
                }
            }
            else {
                //02/05/2017
                /*Sharon*/$("#NewGrid").append("<table id=\"trtfula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; height: 50px;\"><td style=\"width:35%; text-align: center; vertical-align: middle; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Party (CANDIDATE NAME)</td><td title=\'Number of seats won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">Wards won</td><td title=\'Number of votes won' style=\"width:12.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">VOTES</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:17.5%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
             
                
            }

        }


    }
    var INDPartyColor = null;
    var INDCouncilsWon = null;
    var INDMajorityWon = null;
    var INDTotalSeatsWon = null;
    var INDImage = null;
    var INDPercOfVotes = null;
    var bINDexist = false;
    var INDYear2000 = null;
    var INDYear2006 = null;
    var INDYear2011 = null;
    var INDYear2016 = null
    var INDYear2021 = null;

    var INDTotalValidVotes = null;
    var INDCandidateName = null;

    var OTHERPartyColor = null;
    var OTHERCouncilsWon = null;
    var OTHERMajorityWon = null;
    var OTHERTotalSeatsWon = null;
    var OTHERImage = null;
    var OTHERPercOfVotes = null;
    var bOTHERexist = false;
    var OTHERYear2000 = null;
    var OTHERYear2006 = null;
    var OTHERYear2011 = null;
    var OTHERYear2016 = null;
    var OTHERYear2021 = null;
    var OTHERTotalValidVotes = null;

    for (var i = 0; i < a.length; i++) {
        // if (i === 12) { break; }


        var Image = GetImage(a[i].ID).replace(' ', '%20') //a[i].PartyImage.replace(".jpg", ".png");
        var PartyColor = GetPartyColor(a[i].ID);

        if (a[i].CouncilsWon == null)
            a[i].CouncilsWon = 0;

        if (a[i].MajorityWon == null)
            a[i].MajorityWon = 0;

        if (a[i].TotalSeatsWon == null)
            a[i].TotalSeatsWon = 0;

        var Name = GetAbrivation(a[i].ID);
        var FullName = GetFullName(a[i].ID)
        a[i].TotalSeatsWon = numberWithCommas(a[i].TotalSeatsWon)
        a[i].TotalValidVotes = numberWithCommas(a[i].TotalValidVotes)

        if (a[i].ID == "0")//indipendent
        {
            bINDexist = true;
            INDPartyColor = GetPartyColor(a[i].ID);
            INDCouncilsWon = a[i].CouncilsWon;
            INDMajorityWon = a[i].MajorityWon;
            INDTotalSeatsWon = a[i].TotalSeatsWon;
            INDPercOfVotes = a[i].PercOfVotes;
            INDImage = GetImage(a[i].ID);
            INDYear2000 = a[i].Year2000;
            INDYear2006 = a[i].Year2006;
            INDYear2011 = a[i].Year2011;
            INDYear2016 = a[i].Year2011;
            INDYear2021 = a[i].Year2011;//to bo updated when new value comes
            INDTotalValidVotes = a[i].TotalValidVotes;
            INDCandidateName = a[i].CandidateName;
        }
        if (a[i].ID == "-2") {
            bOTHERexist = true;
            OTHERPartyColor = GetPartyColor(a[i].ID);
            OTHERCouncilsWon = a[i].CouncilsWon;
            OTHERMajorityWon = a[i].MajorityWon;
            OTHERTotalSeatsWon = a[i].TotalSeatsWon;
            OTHERPercOfVotes = a[i].PercOfVotes;
            OTHERImage = GetImage(a[i].ID);
            OTHERYear2000 = a[i].Year2000;
            OTHERYear2006 = a[i].Year2006;
            OTHERYear2011 = a[i].Year2011;
            OTHERYear2016 = a[i].Year2016;
            OTHERYear2021 = a[i].Year2016;//to bo updated when new value comes
            OTHERTotalValidVotes = a[i].TotalValidVotes;
        }

        //get the Party History years
        var Year2000 = 0;
        var Year2006 = 0;
        var Year2011 = 0;
        var Year2016 = 0;
        var Year2021 = 0;
        var DataObject = {}
        if (showing == "national")
        {
            DataObject = HistoryNationalYears.National;
        }
        if (showing == "province")
        {
            DataObject = HistoryNationalYears.Provinces;
        }
        if (showing == "munic")
        {
            DataObject = HistoryNationalYears.Municipalities;
        }
        if (showing == "ward")
        {
            DataObject = WardHistoryYears;
        }
        if (showing == "vd")
        {
            DataObject = VDHistoryYears;
        }

        for (x = 0; x < DataObject.length; x++) {
           
            if (DataObject[x].lPartyId == a[i].ID && DataObject[x].lYear==2000) {
                Year2000 = DataObject[x].iPercentageSupport;
            }
            if (DataObject[x].lPartyId == a[i].ID && DataObject[x].lYear==2006) {
                Year2006 = DataObject[x].iPercentageSupport;
            }
            if (DataObject[x].lPartyId == a[i].ID && DataObject[x].lYear==2011) {
                Year2011 = DataObject[x].iPercentageSupport;
            }
            if (DataObject[x].lPartyId == a[i].ID && DataObject[x].lYear==2016) {
                Year2016 = DataObject[x].iPercentageSupport;
            }
            if (DataObject[x].lPartyId == a[i].ID && DataObject[x].lYear == 2021) {
                Year2021 = DataObject[x].iPercentageSupport;
            }
        }


        if ($(window).width() < 760) {
            //
            if (a[i].ID == "-2" || a[i].ID == "0") {
                //    $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + PartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + Image + " /><span style=\" font-weight: bold !Important; color: #000;\">" + Name + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + a[i].CouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + a[i].TotalSeatsWon + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + a[i].PercOfVotes + " %</td></tr>");

            }
            else {

                if (!IsByElection) {
                    $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr><td stye=\"width:5%; \"><table style=\"background-color:" + PartyColor + "; width:10px; height:20px; \"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 95%; text-align: left; padding-left:5px;\"><div style=\"display: inline-block;\"><a href=\"#\" onclick=showPartyViewById('" + a[i].ID + "')><img  style=\"cursor: pointer;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + Image + "" + " /><span style=\" font-weight: bold !Important; color: #000;\">" + Name + "</span></a></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + a[i].CouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + a[i].TotalSeatsWon + "&nbsp; </td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + a[i].PercOfVotes + " %</td></tr>");
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr><td stye=\"width:5%; \"><table style=\"background-color:" + PartyColor + "; width:10px; height:20px; \"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 95%; text-align: left; padding-left:5px;\"><div style=\"display: inline-block;\"><a href=\"#\" onclick=showPartyViewById('" + a[i].ID + "')><img  style=\"cursor: pointer;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + Image + "" + " /><span style=\" font-weight: bold !Important; color: #000;\">" + Name + "</span></a></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + a[i].TotalSeatsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + a[i].TotalValidVotes + "&nbsp; </td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + a[i].PercOfVotes + " %</td></tr>");
                    }
                    else
                    {
                        if (ByElectionType == "PR/WARD") {
                            if (showing == "national" || showing == "province" || showing == "munic") {
                                $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr><td stye=\"width:5%; \"><table style=\"background-color:" + PartyColor + "; width:10px; height:20px; \"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 95%; text-align: left; padding-left:5px;\"><div style=\"display: inline-block;\"><a href=\"#\" onclick=showPartyViewById('" + a[i].ID + "')><img  style=\"cursor: pointer;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + Image + "" + " /><span style=\" font-weight: bold !Important; color: #000;\">" + Name + "</span></a></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + a[i].CouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + a[i].TotalSeatsWon + "&nbsp; </td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + a[i].PercOfVotes + " %</td></tr>");
                            }
                            else
                            {
                                $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr><td stye=\"width:5%; \"><table style=\"background-color:" + PartyColor + "; width:10px; height:20px; \"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 95%; text-align: left; padding-left:5px;\"><div style=\"display: inline-block;\"><a href=\"#\" onclick=showPartyViewById('" + a[i].ID + "')><img  style=\"cursor: pointer;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + Image + "" + " /><span style=\" font-weight: bold !Important; color: #000;\">" + Name + "</span></a></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + a[i].TotalSeatsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + a[i].TotalValidVotes + "&nbsp; </td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + a[i].PercOfVotes + " %</td></tr>");
                            }
                        }
                        else {
                            //PR/WARD/DC
                        }
                    }
                    
                }
            }

        }
        else {

            /*sharo latest*/
            if (a[i].ID == "-2" || a[i].ID == "0") {
                // $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"vertical-align: bottom; width: 15%;\"><div><table style=\"width: 90%; left: 5%; position: relative;\"><tr class=\"BarVertical\"><td style=\"vertical-align: bottom;\"><div style=\"height: " + a[i].Year2000 + "%;  width: 90%; left: 5%; position: relative; background-color:#d7e0ea; cursor: pointer; vertical-align: bottom;\" title=\"" + a[i].Year2000 + "%\"></div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + a[i].Year2006 + "%; background-color:#d7e0ea;  width: 90%; left: 5%; position: relative; cursor: pointer; vertical-align: bottom;\" title=\"" + a[i].Year2006 + "%\"></div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + a[i].Year2011 + "%; background-color:#d7e0ea;  width: 90%; left: 5%; position: relative; cursor: pointer;\" title=\"" + a[i].Year2011 + "%\"></div></td></tr><tr ><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2000</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2006</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2011</span></div></td></tr></table></div></td><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + Name + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + a[i].CouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + a[i].MajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
            }
            else {
                if (!IsByElection) {
                    if (showing == "national") {
                        // $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"vertical-align: bottom; width: 15%;\"><div><table style=\"width: 90%; left: 5%; position: relative;\"><tr class=\"BarVertical\"><td style=\"vertical-align: bottom;\"><div style=\"height: " + a[i].Year2000 + "%; width: 90%; left: 5%; position: relative; background-color:#d7e0ea; cursor: pointer; vertical-align: bottom;\" title=\"" + a[i].Year2000 + "%\"></div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + a[i].Year2006 + "%; background-color:#d7e0ea; width: 90%; left: 5%; position: relative; cursor: pointer; vertical-align: bottom;\" title=\"" + a[i].Year2006 + "%\"></div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + a[i].Year2011 + "%; background-color:#d7e0ea;  width: 90%; left: 5%; position: relative; cursor: pointer;\" title=\"" + a[i].Year2011 + "%\"></div></td></tr><tr ><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2000</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2006</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2011</span></div></td></tr></table></div></td><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;   font-size: 14px !Important; font-weight: bold !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><a href=# onclick=showPartyViewById('" + a[i].ID + "')><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + Name + "</a></td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + a[i].CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-size: 14px !Important; font-weight: lighter !Important; vertical-align: middle;\">" + a[i].MajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
                        $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"vertical-align: bottom; width: 15%;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\" font-size: 10px !Important; text-align: center;\">2000</td><td style=\" font-size: 10px !Important; text-align: center;\">2006</td><td style=\" font-size: 10px !Important; text-align: center;\">2011</td><td style=\" font-size: 10px !Important; text-align: center;\">2016</td><td style=\" font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table></td><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;   font-size: 14px !Important; font-weight: bold !Important; color: #000;\" align=\"left\"><span style=\"width: 5px; padding-left:5px;\"></span><a title=\'" + FullName + "' href=# onclick=showPartyViewById('" + a[i].ID + "')><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px; padding-left:5px;\"></span >" + Name + "</a></td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + a[i].CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-size: 14px !Important; font-weight: lighter !Important; vertical-align: middle;\">" + a[i].MajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
                    }
                    else
                    {
                        $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;   font-size: 14px !Important; font-weight: bold !Important; color: #000;\" align=\"left\"><span style=\"width: 5px; padding-left:5px;\"></span><a title=\'" + FullName + "' href=# onclick=showPartyViewById('" + a[i].ID + "')><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px; padding-left:5px;\"></span >" + Name + "</a></td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + a[i].CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-size: 14px !Important; font-weight: lighter !Important; vertical-align: middle;\">" + a[i].MajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
                    }
                }
                else {
                    if (showing == "national" || showing == "province" || showing == "munic") {
                        if (ByElectionType == "WARD")
                        {
                            $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;   font-size: 14px !Important; font-weight: bold !Important; color: #000;\" align=\"left\"><span style=\"width: 5px; padding-left:5px;\"></span><a title=\'" + FullName + "' href=# onclick=showPartyViewById('" + a[i].ID + "')><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px; padding-left:5px;\"></span >" + Name + "</a></td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalValidVotes + "</td><td style=\"font-size: 14px; text-align: right;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
                        }
                        else
                        {
                            if(ByElectionType=="PR/WARD")
                            {
                                $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;   font-size: 14px !Important; font-weight: bold !Important; color: #000;\" align=\"left\"><span style=\"width: 5px; padding-left:5px;\"></span><a title=\'" + FullName + "' href=# onclick=showPartyViewById('" + a[i].ID + "')><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px; padding-left:5px;\"></span >" + Name + "</a></td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + a[i].CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-size: 14px !Important; font-weight: lighter !Important; vertical-align: middle;\">" + a[i].MajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
                            }
                            else
                            {
                                //PR/WARD/DC
                            }
                        }
                        
                    }
                    else {

                        
                        $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;   font-size: 14px !Important; font-weight: bold !Important; color: #000;\" align=\"left\"><span style=\"width: 5px; padding-left:5px;\"></span><a title=\'" + FullName + "' href=# onclick=showPartyViewById('" + a[i].ID + "')><img width=45px height=45px src=\"Party_Images/" + Image + "\" /><span style=\"width: 5px; padding-left:5px;\"></span >" + Name + " ( " + a[i].CandidateName + ")" + "</a></td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: center; !Important; font-weight: lighter !Important; vertical-align: middle; width: 12.5%;\">" + a[i].TotalValidVotes + "</td><td style=\"font-size: 14px; text-align: right;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 17.5%;\">" + a[i].PercOfVotes + "%</td></tr>");
                        
                        
                    }


                }
            }

        }

    }
    if (bOTHERexist) {
        if ($(window).width() < 760) {
            if (!IsByElection) {
                $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + OTHERPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + OTHERImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "OTHER" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + OTHERCouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + OTHERTotalSeatsWon + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + OTHERPercOfVotes + " %</td></tr>");
            }
            else {
                $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + OTHERPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + OTHERImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "OTHER" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + OTHERCouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + OTHERTotalSeatsWon + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + OTHERPercOfVotes + " %</td></tr>");
                
              
                
            }
        }
        else {
            if (!IsByElection) {
                if (showing == "national") {
                    $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"vertical-align: bottom; width: 15%;\"></td><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + OTHERPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + OTHERImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'OTHER' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + OTHERCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + OTHERMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + OTHERTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + OTHERPercOfVotes + "%</td></tr>");
                }
                else
                {
                    $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + OTHERPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + OTHERImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'OTHER' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + OTHERCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + OTHERMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + OTHERTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + OTHERPercOfVotes + "%</td></tr>");
                }                
                
            }
            else {
                if (ByElectionType == "WARD")
                {
                    $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + OTHERPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + OTHERImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'OTHER' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + OTHERTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + OTHERTotalValidVotes + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + OTHERPercOfVotes + "%</td></tr>");
                }
                else
                {
                    if (ByElectionType == "PR/WARD")
                    {
                        $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + OTHERPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + OTHERImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'OTHER' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + OTHERCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + OTHERMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + OTHERTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + OTHERPercOfVotes + "%</td></tr>");
                    }
                    else
                    {
                        //PR/WARD/DC
                    }
                    
                }
            }
        }
    }
    if (bINDexist) {
        if ($(window).width() < 760) {
            if (!IsByElection) {
                $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + INDPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + INDImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "IND" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + INDCouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + INDTotalSeatsWon + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + INDPercOfVotes + " %</td></tr>");
                //$("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + INDPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + INDImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "IND" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + INDCouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + INDTotalSeatsWon + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + INDPercOfVotes + " %</td></tr>");
            }
            else {
                if (ByElectionType == "WARD")
                {
                    $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + INDPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + INDImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "IND" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + INDTotalSeatsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + INDTotalValidVotes + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + INDPercOfVotes + " %</td></tr>");
                }
                else
                {
                    if (ByElectionType == "PR/WARD") {
                        if (showing == "national" || showing == "province" || showing == "munic") {

                            $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + INDPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + INDImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "IND" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + INDCouncilsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + INDTotalSeatsWon + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + INDPercOfVotes + " %</td></tr>");

                        }
                        else
                        {
                            $("#trtfulasmall").append("<tr style=\"width: 100%;\"><td style=\"width: 35%; padding-left:5px;\"><table style=\"width: 100%;\"><tr>&nbsp;<td style=\"width: 10%;\"><table style=\"background-color:" + INDPartyColor + "; width:10px; height:20px;\"><tr><td></td></tr><tr><td></td></tr></table></td><td style=\"width: 90%; text-align: left;\"><div display: inline-block;><img style=\"text-align: left;  font-weight: lighter !Important; color: #0047ba;\" width=\"30\" height=\"30\" src=" + "Party_Images/" + INDImage + " /><span style=\" font-weight: bold !Important; color: #000;\">" + "IND" + "</span></div></td></tr></table></td><td style=\"width:15%; vertical-align: middle; text-align:center;\"><span style=\"left: 2%; position: relative;  font-weight: lighter !Important; color: #0047ba;\">" + INDTotalSeatsWon + "</span></td><td style=\"width: 25%; vertical-align: middle; text-align: center;  font-weight: lighter !Important; color: #0047ba; text-align: center;\">" + INDTotalValidVotes + "</td><td style=\"width:25%;   font-weight: lighter !Important; color: #0047ba; vertical-align: middle; text-align: center;\">" + INDPercOfVotes + " %</td></tr>");
                        }
                    }
                    else {

                    }
                }
            }
        }
        else {
            if (!IsByElection) {
                if (showing == "national")
                {
                    $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"vertical-align: bottom; width: 15%;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + INDYear2000 + ", " + INDYear2006 + ", " + INDYear2011 + ", " + INDYear2016 + ", " + INDYear2021 + "; column\" /></tr><tr><td style=\" font-size: 10px !Important; text-align: center;\">2000</td><td style=\" font-size: 10px !Important; text-align: center;\">2006</td><td style=\" font-size: 10px !Important; text-align: center;\">2011</td><td style=\" font-size: 10px !Important; text-align: center;\">2016</td><td style=\" font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table></td><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + INDPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + INDImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'IND' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + INDPercOfVotes + "%</td></tr>");
                }
                else
                {
                    $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + INDPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + INDImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'IND' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + INDPercOfVotes + "%</td></tr>");
                }
                
                //$("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"vertical-align: bottom; width: 15%;\"><div><table style=\"width: 90%; left: 5%; position: relative;\"><tr class=\"BarVertical\"><td style=\"vertical-align: bottom;\"><div style=\"height: " + INDYear2000 + "%;  width: 90%; left: 5%; position: relative; background-color:#d7e0ea; cursor: pointer; vertical-align: bottom;\" title=\"" + INDYear2000 + "%\"></div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + INDYear2006 + "%; background-color:#d7e0ea;  width: 90%; left: 5%; position: relative; cursor: pointer; vertical-align: bottom;\" title=\"" + INDYear2006 + "%\"></div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + INDYear2011 + "%; background-color:#d7e0ea;  width: 90%; left: 5%; position: relative; cursor: pointer;\" title=\"" + INDYear2011 + "%\"></div></td></tr><tr ><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2000</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2006</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged; font-size:10px;\">2011</span></div></td></tr></table></div></td><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + INDPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + INDImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + "IND" + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + INDPercOfVotes + "%</td></tr>");
            }
            else {
                if (showing == "national" || showing == "province" || showing == "munic") {
                    if (ByElectionType == "WARD")
                    {
                        $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + INDPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + INDImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'IND' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalValidVotes + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + INDPercOfVotes + "%</td></tr>");
                    }
                    else
                    {
                        if(ByElectionType=="PR/WARD")
                        {
                            $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + INDPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + INDImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'IND' + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"vertical-align: middle; width: 20%;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 14px; vertical-align: middle;\"><tr><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDCouncilsWon + "</td><td style=\"width: 50%; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle;\">" + INDMajorityWon + "</td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + INDPercOfVotes + "%</td></tr>");
                        }
                        else
                        {
                            //PR/WARD/DC
                        }
                    }
                    
                }
                else {
                    
                    $("#trtfula").append("<tr style=\"color: #0d5cab; width: 100%;\"><td style=\"width: 35%;\"><table style=\"width: 100%; vertical-align: middle;\"><tr><td style=\"background-color:" + INDPartyColor + "; width:10px; height:35px;\">&nbsp;&nbsp;&nbsp;</td><td style=\"width: 100%;  font-size: 14px !Important; font-weight: lighter !Important; color: #000;\" align=\"left\"><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span><img width=45px height=45px src=\"Party_Images/" + INDImage + "\" /><span style=\"width: 5px;\">&nbsp;&nbsp;&nbsp;</span>" + 'IND (' + INDCandidateName + " )" + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalSeatsWon + "</td><td style=\"font-size: 14px; text-align: center;  font-size: 14px !Important; font-weight: lighter !Important; color: #0047ba; vertical-align: middle; width: 12.5%;\">" + INDTotalValidVotes + "</td><td style=\"font-size: 14px; text-align: right;  !Important; font-weight: lighter !Important; vertical-align: middle; width: 17.5%;\">" + INDPercOfVotes + "%</td></tr>");

                    
                }

            }
        }
    }

    if (showing == "national" || showing == "province" || showing == "munic") {
        var cnc = (hungObject.MunicExpected - hungObject.MuncipalitiesComplete)
        $("#HungStates").empty();
        if ($(window).width() < 760) {

            if (!IsByElection) {
                /**/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:33%; text-align: left;  border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: left;\">&nbsp;Councils not yet calculated:&nbsp;<span style=\"font-weight: bold;\">" + cnc + "</span></td></tr></table></td><td style=\"text-align: left; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 33%; border-right: 1px solid #ccc; text-align: left;\">&nbsp;Total controlled councils:&nbsp;<span style=\"font-weight: bold;\">" + hungObject.MajorityCouncils + "</span></td><td style=\"width:33%; text-align: left; color: #000;  font-size: 10px !Important; vertical-align: middle;\">&nbsp;Total Councils:&nbsp;<span style=\"font-weight: bold;\">" + hungObject.MunicExpected + "</span></td></tr>");
            }
            else {
                if (ByElectionType == "WARD")
                {
                    /**/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:33%; text-align: left;  border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: left;\">&nbsp;WARDS:&nbsp;<span style=\"font-weight: bold;\">" + hungObject.WardExpected + "</span></td></tr></table></td><td style=\"text-align: left; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 33%; border-right: 1px solid #ccc; text-align: left;\">&nbsp;VOTING DISTRICTS:&nbsp;<span style=\"font-weight: bold;\">" + hungObject.VDExpected + "</span></td><td style=\"width:33%; text-align: left; color: #000;  font-size: 10px !Important; vertical-align: middle;\">&nbsp;Registered voters:&nbsp;<span style=\"font-weight: bold;\">" + numberWithCommas(hungObject.RegPop) + "</span></td></tr>");
                }
                else
                {
                    if (ByElectionType == "PR/WARD")
                    {
                        /**/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:33%; text-align: left;  border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: left;\">&nbsp;Councils not yet calculated:&nbsp;<span style=\"font-weight: bold;\">" + cnc + "</span></td></tr></table></td><td style=\"text-align: left; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 33%; border-right: 1px solid #ccc; text-align: left;\">&nbsp;Total controlled councils:&nbsp;<span style=\"font-weight: bold;\">" + hungObject.MajorityCouncils + "</span></td><td style=\"width:33%; text-align: left; color: #000;  font-size: 10px !Important; vertical-align: middle;\">&nbsp;Total Councils:&nbsp;<span style=\"font-weight: bold;\">" + hungObject.MunicExpected + "</span></td></tr>");
                    }
                    else
                    {
                        //PR/WARD/DC
                    }

                }

            }

        }
        else {
            if (!IsByElection) {
                /**/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:21.5%; vertical-align: middle; text-align: center; color: #000;  font-size: 10px !Important;  width: 25%; border-right: 1px solid #ccc;\">&nbsp;Councils with no outright winner (< 50% seats)&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.HungCouncils + "</span></td><td style=\" text-align: center; vertical-align: middle; font-size: 10px; color: #000;  font-size: 10px !Important; width: 18%; border-right: 1px solid #ccc;\">&nbsp;Councils DRAWN (= 50% seats)&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.DeadLockDrawnCouncils + "</span></td><td style=\"width: 22.5%; text-align: center; border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: center;\">&nbsp;Councils not yet calculated&nbsp;<span style=\"font-weight: bold; font-size: 14px;\"></br>" + cnc + "</span></td></tr></table></td><td style=\"text-align: center; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 22%; border-right: 1px solid #ccc; text-align: center;\">&nbsp;Total controlled councils:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.MajorityCouncils + "</span></td><td style=\"text-align: center; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 10%;\">&nbsp;TOTAL Councils&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.MunicExpected + "</span></td></tr>");

            }
            else {
                if (ByElectionType == "WARD")
                {
                    /*Sharon*/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:21.5%; vertical-align: middle; text-align: center; color: #000;  font-size: 10px !Important;  width: 22.5%; border-right: 1px solid #ccc;\">&nbsp;Municipalities:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.MunicExpected + "</span></td><td style=\" text-align: center; vertical-align: middle; font-size: 10px; color: #000;  font-size: 10px !Important; width: 21.5%; border-right: 1px solid #ccc;\">&nbsp;WARDS:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.WardExpected + "</span></td><td style=\"width: 22.5%; text-align: center; border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: center;\">&nbsp;VOTING DISTRICTS:&nbsp;<span style=\"font-weight: bold; font-size: 14px;\"></br>" + hungObject.VDExpected + "</span></td></tr></table></td><td style=\"text-align: center; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 22%; border-right: 1px solid #ccc; text-align: center;\">&nbsp;Registered voters:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + numberWithCommas(hungObject.RegPop) + "</span></td></tr>");
                }
                else
                {
                    if(ByElectionType=="PR/WARD")
                    {
                        
                        /**/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:21.5%; vertical-align: middle; text-align: center; color: #000;  font-size: 10px !Important;  width: 22.5%; border-right: 1px solid #ccc;\">&nbsp;Municipalities:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.MunicExpected + "</span></td><td style=\" text-align: center; vertical-align: middle; font-size: 10px; color: #000;  font-size: 10px !Important; width: 21.5%; border-right: 1px solid #ccc;\">&nbsp;WARDS:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.WardExpected + "</span></td><td style=\"width: 22.5%; text-align: center; border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: center;\">&nbsp;VOTING DISTRICTS:&nbsp;<span style=\"font-weight: bold; font-size: 14px;\"></br>" + hungObject.VDExpected + "</span></td></tr></table></td><td style=\"text-align: center; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 22%; border-right: 1px solid #ccc; text-align: center;\">&nbsp;Registered voters:&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + numberWithCommas(hungObject.RegPop) + "</span></td></tr>");
                       
                        /*Current*/$("#HungStates").append("<tr style=\"font-size: 10px; height: 35px; width: 100%;\"><td style=\"width:21.5%; vertical-align: middle; text-align: center; color: #000;  font-size: 10px !Important;  width: 25%; border-right: 1px solid #ccc;\">&nbsp;Councils with no outright winner ( < 50% seats ):&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.HungCouncils + "</span></td><td style=\" text-align: center; vertical-align: middle; font-size: 10px; color: #000;  font-size: 10px !Important; width: 18%; border-right: 1px solid #ccc;\">&nbsp;Councils DRAWN ( = 50% seats ):&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.DeadLockDrawnCouncils + "</span></td><td style=\"width: 22.5%; text-align: center; border-right: 1px solid #ccc;\"><table style=\"width: 100%; height: 35px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\" width: 100%; height: 35px; vertical-align: middle; width: 100%; text-align: center; color: #000;  font-size: 10px !Important; text-align: center;\">&nbsp;Councils not yet calculated&nbsp;<span style=\"font-weight: bold; font-size: 14px;\"></br>" + cnc + "</span></td></tr></table></td><td style=\"text-align: center; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 22%; border-right: 1px solid #ccc; text-align: center;\">&nbsp;Total controlled councils&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.MajorityCouncils + "</span></td><td style=\"text-align: center; color: #000;  font-size: 10px !Important; vertical-align: middle; width: 10%;\">&nbsp;TOTAL Councils&nbsp;<span style=\"font-weight: bold;font-size: 14px;\"></br>" + hungObject.MunicExpected + "</span></td></tr>");
                    }
                    else
                    {
                        //PR/WARD/DC
                    }
                }
                
            }
        }
    }

    $("#NewGrid").append("</table>");

    if ($(window).width() < 760) {
    }
    else
    {
        buildSparksLine();
    }
   

}

function DisplayGridForPop(object) {

    a = object;

    //$("#MainContent_grdResults").empty();
    $("#NewGrid").empty();

    document.getElementById("panelImage").style.display = 'none';
    // event.preventDefault()

    document.getElementById("panelImage").src = "";


    $("#NewGrid").append("<table id=\"trtfula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"border-bottom: 4px solid #0a4a88; font-weight: bold; font-size: 14px; height: 94px;\"><td style=\"width:25%; vertical-align: middle; text-align: center; color: #0d5cab; border-right: 1px dotted #000;\">Party</td></tr>");
    

    for (var i = 0; i < a.length; i++) {
        if (i === 12) { break; }


        var Image = GetImage(a[i].ID) //a[i].PartyImage.replace(".jpg", ".png");
        var PartyColor = GetPartyColor(a[i].ID);

        if (a[i].CouncilsWon == null)
            a[i].CouncilsWon = 0;

        if (a[i].MajorityWon == null)
            a[i].MajorityWon = 0;

        if (a[i].TotalSeatsWon == null)
            a[i].TotalSeatsWon = 0;

        var Name = GetAbrivation(a[i].ID);


        if (a[i].ID == "-2" || a[i].ID == "0") {
            
            $("#trtfula").append("<tr style=\"color: #0d5cab;\"><td style=\"border-right: 1px dotted #999;\"><div><table><tr class=\"BarVertical\"><td style=\"vertical-align: bottom;\"><div style=\"height: " + a[i].Year2000 + "%; background-color: #62A60A; width: 90%; left: 5%; position: relative; cursor: pointer;\" title=\"" + a[i].Year2000 + "%\">&nbsp;</div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + a[i].Year2006 + "%; background-color: #FFB718; width: 90%; left: 5%; position: relative; cursor: pointer;\" title=\"" + a[i].Year2006 + "%\">&nbsp;</div></td><td style=\"height:20px; vertical-align: bottom;\"><div style=\"height: " + a[i].Year2011 + "%; background-color: #00A0DF; width: 90%; left: 5%; position: relative; cursor: pointer;\" title=\"" + a[i].Year2011 + "%\">&nbsp;</div></td></tr><tr style=background-color:#eaf4f4><td><div class=\"BarLabel\"><span style=\"color: oranged;\">2000</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged;\">2006</span></div></td><td><div class=\"BarLabel\"><span style=\"color: oranged;\">2011</span></div></td></tr></table></div></td><td style=\" border-right: 1px dotted #999;\"><table style=\"width: 100%;\"><tr><td style=\"background-color:" + PartyColor + "; width:10px; height:20px;\">&nbsp;&nbsp;&nbsp;</td><td style\"width: 78%;\" align=\"left\">&nbsp<img src=\"Party_Images/" + Image + "\" />&nbsp;" + Name + "</td><td style=\"vertical-align: middle; text-align: left; width: 2%; color: #000;\" align=\"left\"></td></tr></table></td><td style=\"border-right: 1px dotted #999;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 18px;\"><tr><td style=\"width: 50%; text-align: center;\">" + a[i].CouncilsWon + "</td><td style=\"width: 50%; text-align: center;\">" + a[i].MajorityWon + "</td></tr></table></td><td style=\"font-size: 18px; text-align: right; color: #0d5cab; border-right: 1px dotted #999;\">" + a[i].TotalSeatsWon + "</td><td style=\"font-size: 18px; text-align: right; color: #0d5cab; border-right: 1px dotted #999;\">" + a[i].PercOfVotes + "%</td></tr>");
        }
        else {
            $("#trtfula").append("<tr style=\"color: #0d5cab;\"><td><table><tr> <td style=\"background-color:" + PartyColor + "; width:10px; height:20px;\">&nbsp;&nbsp;&nbsp;</td>&nbsp<a href=# onclick=showPartyViewById('" + a[i].ID + "')><img src=\"Party_Images/" + Image + "\" /></a>&nbsp;" + Name + "</td></tr></table></td></tr>");

        }


    }

    $("#NewGrid").append("</table>");
}
function DisplayGridForParty(level, id) {

    $("#NewGrid").empty();

    if (level == "national") {

        if ($(window).width() < 760) {

            if (!IsByElection) {
                $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; font-weight: bold !Important; color: #000;\"><td style=\"width:25%; text-align: center; vertical-align: middle; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Province</td><td style=\"width:25%; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">Councils</td><td style=\"Width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Seats</td><td style=\"width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% Support</td></tr>");
            }
            else {
                if (ByElectionType == "WARD") {
                    $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; font-weight: bold !Important; color: #000;\"><td style=\"width:25%; text-align: center; vertical-align: middle; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">PROVINCE</td><td style=\"width:25%; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">Wards won</td><td style=\"Width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Votes</td><td style=\"width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% Support</td></tr>");
                }
                else
                {
                    if (ByElectionType == "PR/WARD") {
                        if (showing == "national" || showing == "province" || showing == "munic") {
                            $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; font-weight: bold !Important; color: #000;\"><td style=\"width:25%; text-align: center; vertical-align: middle; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">PROVINCE</td><td style=\"width:25%; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">Councils</td><td style=\"Width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Seats</td><td style=\"width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% Support</td></tr>");
                        }
                        else
                        {
                            $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; font-weight: bold !Important; color: #000;\"><td style=\"width:25%; text-align: center; vertical-align: middle; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">PROVINCE</td><td style=\"width:25%; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">Wards won</td><td style=\"Width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Votes</td><td style=\"width:25%; vertical-align: middle; text-align: center;  font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% Support</td></tr>");
                        }
                    }   
                }
            }

        }
        else {
            if (!IsByElection) {
                $("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px;\"><td title=\'Comparative Ward & PR Vote percentage for past elections' style=\"width:20%; vertical-align: middle; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 4px solid #FFF;\">% Support<br /> comparison</td><td style=\"border-right: 1px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 4px solid #FFF;\">Province</td><td style=\"width:20%; text-align: center; border-right: 4px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td title=\'Metro & Local councils' colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\"height: 30px; vertical-align: top; width: 100%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important;\">Councils</td></tr><tr><td title=\'Highest number of seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; height: 20px; vertical-align: bottom; border-right: 1px solid gray;\">Leading</td><td style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; height: 20px; vertical-align: bottom;\">Control</td></tr></table></td><td title=\'Number of seats won' style=\"width:15%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 4px solid #FFF;\">Seats</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:20%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
            }
            else {
                if (ByElectionType == "WARD")
                {
                    $("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px;\"><td style=\"border-right: 1px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 4px solid #FFF;\">PROVINCE</td><td title=\'Number of wards won' style=\"width:15%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 4px solid #FFF;\">Wards won</td><td title=\'Number of votes won' style=\"width:15%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 4px solid #FFF;\">VOTES</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:20%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
                }
                else
                {
                    if(ByElectionType=="PR/WARD")
                    {
                        $("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px;\"><td style=\"border-right: 1px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000;  font-size: 15px !Important; font-weight: bold !Important; border-right: 4px solid #FFF;\">PROVINCE</td><td style=\"width:20%; text-align: center; border-right: 4px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td title=\'Metro & Local councils' colspan=\"2\" cellspacing=\"0\" cellpadding=\"0\" style=\"height: 30px; vertical-align: top; width: 100%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important;\">Councils</td></tr><tr><td title=\'Highest number of seats in a council' style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; height: 20px; vertical-align: bottom; border-right: 1px solid gray;\">Leading</td><td style=\"width: 50%; text-align: center; color: #00a0df;  font-size: 14px !Important; font-weight: lighter !Important; height: 20px; vertical-align: bottom;\">Control</td></tr></table></td><td title=\'Number of seats won' style=\"width:15%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 4px solid #FFF;\">Seats</td><td title=\'Total Party Ward & PR votes as a percentage of total valid votes' style=\"width:20%; text-align: center; color: #000;  font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
                    }
                    else
                    {
                        //PR/WARD/DC
                    }
                }
                
            }
        }
        
        DisplayProvincePartyGrid("Eastern Cape", 0, id)

    }
    $("#NewGrid").append("</table>");
}

function PopulateMunicsFromMapDropDown(object) {
    var i = 0;

    var provinceid = $('#ddlProvince').val()
    if (provinceid != 0) {
        $("#ddlMunics").css("display", "");
        $("#ddlVds").css("display", "none");
    }
    else {
        $("#ddlMunics").css("display", "none");
        $("#ddlWards").css("display", "none");
        $("#ddlVds").css("display", "none");
    }
    var list = [];

    $("#ddlMunics").empty();
    var option = '';
    option += '<option value=0>' + "All Municipalities" + '</option>';
    $('#ddlMunics').append(option);


    for (var z = 0; z < object.MunicipalityResults.length; z++) {

        //  if (ElectionData.ProvinceResults[provinceid - 1].MunicipalityResults[z].ProvinceID == provinceid)
        //  {
        option += '<option value="' + object.MunicipalityResults[z].MunicipalityID + '">' + object.MunicipalityResults[z].Municipality + '</option>';
        $("#ddlMunics").empty();
        //list.push(ElectionData.ProvinceResults[provinceid - 1].MunicipalityResults[z].MunicipalityID);
        if (optionExists(object.MunicipalityResults[z].MunicipalityID, document.getElementById('ddlMunics'))) {

        }
        else {
            $('#ddlMunics').append(option);
        }

    }
    if ($('#ddlMunics option:selected').val() == 0) {
        $("#ddlWards").css("display", "none");
    }

}
function ShowSearchControl() {

    var show = $('#ddlSearchBy').val();
    var provinceid = $('#ddlSearchBy').val();
    var test = $('#ddlSearchBy option:selected').val()

    if ($('#ddlSearchBy').val() == "1") {
        $('.IdSearchField').css("display", "inline");
        $('.AddressSearchField').css("display", "none");
        $('.PartiesSearchField').css("display", "none");

    }
    if ($('#ddlSearchBy').val() == "2") {
        $('.AddressSearchField').css("display", "inline");
        $('.IdSearchField').css("display", "none");
        $('.PartiesSearchField').css("display", "none");
    }
    if ($('#ddlSearchBy').val() == "3") {
        $('.PartiesSearchField').css("display", "inline");
        $('.AddressSearchField').css("display", "none");
        $('.IdSearchField').css("display", "none");

    }

}
function LoadByElections() {

    // ClearParty();

    $("#divLocator").hide();

    $(".partyColumn").css("display", "none");
    $("#dvSearchResultsForParty").hide();

    $("#dvResultParty").empty();
    $("#mobile-pin-visible").css("display", "none");
    $('#ValueKey').val("");
    $('#tags').val("");

    document.getElementById("lblLevel").innerText = "South Africa";

    HiddenIsByElection = "Yes";

    partyIdshowing = "0";
    IsByElection = true;
    if ($('#ddlByElection').val() != null)
    {        
        SelectedByElection = $('#ddlByElection').val();  
        for (var z = 0; z < ByElectionsList.length; z++) {

            if (ByElectionsList[z].EEID == SelectedByElection) {
                ByElectionType = ByElectionsList[z].Type;

                if ($(window).width() < 760) {

                }
                else {
                    document.getElementById("lbltopbyElectiontype").innerText = ByElectionsList[z].Type;
                    document.getElementById("lbltopbyElection").innerText = ByElectionsList[z].Name;
                }               
            }
        }
    }
    else
    {
       // $.getJSON('MapsJason/2016/ByElections.js', function (data) {
           // var sel = $('#ddlByElection');
            for (var z = 0; z < ByElectionsList.length; z++) {

               // sel.append('<option value="' + data[z].EEID + '">' + data[z].Name + '</option>');

                if (ByElectionsList[z].IsActive == "Yes") {
                    SelectedByElection = ByElectionsList[z].EEID;
                    $('#ddlByElection').val(SelectedByElection)
                }
            }
            for (var z = 0; z < ByElectionsList.length; z++) {

                if (ByElectionsList[z].EEID == SelectedByElection) {
                    ByElectionType = ByElectionsList[z].Type;
                    if ($(window).width() < 760) {

                    }
                    else {
                        document.getElementById("lbltopbyElectiontype").innerText = ByElectionsList[z].Type;
                        document.getElementById("lbltopbyElection").innerText = ByElectionsList[z].Name;
                    }
                }
            }

        //});
    }    
    
    level = "national"
    SelectedYear = '2026';
    var file = formNationalName(SelectedByElection);
    var TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

    $("#linkclear").css("display", "none");
    $("#linkclear2").css("display", "none");
    $("#linkclear3").css("display", "none");

    $("#dvSponsors").css("display", "none");
    $("#dvbyElectionstopbar").css("display", "Inline");

    $("#txtIDNumber").prop("disabled", "false");

    $("#btnresultssummary").css("display", "none");

    document.getElementById("lblliveresult").innerText = $("#ddlByElection option[value='" + SelectedByElection + "']").text();
    if ($(window).width() < 760) {

    }
    else {
      //  document.getElementById("lbltopbyElection").innerText = $("#ddlByElection option[value='" + SelectedByElection + "']").text();
    }

    $("#top10").empty();
    $("#NewGrid").empty();

    //SelectedYear = year;
    var Data = {}

    $('#MainContent_HiddenYear').val(SelectedYear);

    $.getJSON(TagData, function (data) {

        ByElectionData = data;
        Data = data;
        var a = ByElectionData.PartyBallotResults;

        /////////////////////////////////
        //load the bars

        if (level === "national") {

            // showNational(SelectedYear)
            if (partyIdshowing == "0") {
                //DisplayGrid(data.PartyBallotResults, data)
                //electionMap.ShowNational(SelectedYear, data, TypeShowing);
               if (ByElectionType == "WARD") {
                    electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES);
                    DisplayGrid(data.PartyBallotResults, data)
                }
                else
                {
                    if (ByElectionType == "PR/WARD") {

                        electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES, null, null, true);
                        //electionMap.ShowNational(2016, data, electionMap.MapType.VOTES);
                       
                        if (bisLoad)
                        {
                            MapCompleted();
                        }
                        else
                        {
                            DisplayGrid(data.PartyBallotResults, data)
                        }
                        
                    }
                    else
                    {
                        //PR/WARD/DC to come here
                    }
                   
                }               
               // DisplayGrid(data.PartyBallotResults, data)
                LoadStatsBars(data)
            }
            else {
                var file = formPartyName(partyIdshowing, SelectedYear);

                //formPartyName
                $('#tags').val(GetAbrivation(partyIdshowing));
                PartyFile = null;

                var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
                if (SelectedYear == '2016') {
                    TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
                }

                var response = $.getJSON(TagData, function (data) {

                    electionMap.ShowNational(SelectedYear, data, TypeShowing, 0, partyIdshowing);
                    PartyFile = data;

                    DisplayGridForParty("national", partyIdshowing);
                    showing = "bynational";
                    var wardid = $('#ddlWards').val();
                });

                $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
                     .done(function () {
                         // exists code
                     }).fail(function () {
                         electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, partyIdshowing);

                     })
                $(document.getElementById("HungStates")).parent().hide();
            }

            showing = "national";
            $('#ddlProvince').val("0");
        }

        //Block below changed by Dobson
        $(document.getElementById(".clsliveResults")).empty();
        $(document.getElementById(".clsliveResults")).text("LIVE RESULTS");
        //   DisplayGrid(ElectionData.PartyBallotResults)

        $('#MainContent_HiddenMapData').val(ElectionData);

    });

    //--------------------------
    if (level === "national") {
        $(document.getElementById("HungStates")).parent().show();

        showing = "national";
    }
    if (level === "province") {
        $(document.getElementById("HungStates")).parent().show();
        id = $('#MainContent_HiddenProvinceID').val();

        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        showProvince(id, TypeShowing)
        $('#ddlProvince').val(id);

        showing = "province";
    }
    if (level === "munic") {
        $(document.getElementById("HungStates")).parent().show();
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        id = $('#MainContent_HeddenmunicID').val();
        showMunic(id, TypeShowing);
        showing = "munic";
    }
    if (level === "ward") {
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        id = $('#MainContent_HiddenWardID').val();
        showWard(id, TypeShowing)
        showing = "ward";
    }
    if (level === "vd") {
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        showing = "vd";
        id = $('#MainContent_HiddenVDNumber').val();
        HiddenVd = id;
        showVD(id, TypeShowing)
    }

    //-------------------------------------
    //var a = ElectionData.PartyBallotResults;

    $('#MainContent_HiddenMapData').val(ElectionData);


    ClearFields();

    RenderSizes();
    //start every thing from scratch
    //var sYear = year;


    $('#txtIDNumber').val("");



}
function ChangeYears() {

   // $("#divLGE").css("display", "inline");
   // $("#divBy-Elections").css("display", "none");
    
    
    if (IsByElection) {
        $(".partyColumn").css("display", "none");
        $("#dvSearchResultsForParty").hide();

        $("#dvResultParty").empty();
        $("#mobile-pin-visible").css("display", "none");
        $('#ValueKey').val("");
        $('#tags').val("");

        partyIdshowing = "0";
    }
   // $("#divLocator").show();

    HiddenIsByElection = "No";
    IsByElection = false;
    $("#linkclear").css("display", "none");
    $("#linkclear2").css("display", "none");
    $("#linkclear3").css("display", "none");
    $("#txtIDNumber").prop('disabled', false);
    // $(".partyColumn").css("display", "none");2016/07/24
    $("#dvNoResults").css("display", "none");

    
    $("#dvSponsors").css("display", "Inline");
    $("#dvbyElectionstopbar").css("display", "none");

    $("#btnresultssummary").css("display", "none");

    $('#ValueKey').val("");
    $('#tags').val("");


    if ($('#ddlYear').val() == "2000") {

        SelectedYear = "2000";
        $('#MainContent_HiddenYear').val('2000')
        //showNational('2000');

    }
    if ($('#ddlYear').val() == "2006") {
        SelectedYear = "2006";
        $('#MainContent_HiddenYear').val('2006')
    }
    if ($('#ddlYear').val() == "2011") {
        SelectedYear = "2011";
        $('#MainContent_HiddenYear').val('2011')

    }
    if ($('#ddlYear').val() == "2016") {
        SelectedYear = "2016";
        $('#MainContent_HiddenYear').val('2016')
    }
    if ($('#ddlYear').val() == "2021") {
        SelectedYear = "2021";
        $('#MainContent_HiddenYear').val('2021')
        $("#btnresultssummary").css("display", "Inline");

    }
    //new changes for 2026 lge
    if ($('#ddlYear').val() == "2026") {
        SelectedYear = "2026";
        $('#MainContent_HiddenYear').val('2026')
        $("#btnresultssummary").css("display", "Inline");

    }
    returntoprevLevel();

    
    if (SelectedYear === '2026') {

        //$(".clsLiveResults").empty();
        //$(".clsLiveResults").append($("<span>LIVE RESULTS</span>"));

        document.getElementById("lblliveresult").innerText = "LIVE RESULTS";// Commented by Dobson
    }
    else {

        //  $(".clsLiveResults").empty();
        // $(".clsLiveResults").append($("<span>" + SelectedYear + " RESULTS</span>"));
        document.getElementById("lblliveresult").innerText = SelectedYear + " RESULTS";// Commented by Dobson
    }
}
function PopulateMunicsDropDown() {
    var i = 0;
    var provinceid = $('#ddlProvince').val();

    if (provinceid == "0") {

        $("#ddlMunics").css("display", "none");
        $("#ddlWards").css("display", "none");
        $("#ddlVds").css("display", "none");
        showing = "national";
        DisplayGrid(ElectionData.PartyBallotResults, ElectionData)
        document.getElementById("MainContent_lbllABEL").innerText = "National Summary Results";


    }
    else {
        $("#ddlMunics").css("display", "");
        $("#ddlVds").css("display", "none");
        showing = "province";
        $('#ddlProvince').val(provinceid);
        DisplayGrid(ElectionData.ProvinceResults[provinceid - 1].PartyBallotResults, ElectionData)

        document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlProvince option:selected').text() + " Summary Results";
    }

    var list = [];

    $("#ddlMunics").empty();
    var option = '';
    option += '<option value=0>' + "All Municipalities" + '</option>';
    $('#ddlMunics').append(option);

    // showProvince(provinceid);
    for (var z = 0; z < ElectionData.ProvinceResults[provinceid - 1].MunicipalityResults.length; z++) {

        showing = "province";
        //  if (ElectionData.ProvinceResults[provinceid - 1].MunicipalityResults[z].ProvinceID == provinceid)
        //  {
        option += '<option value="' + ElectionData.ProvinceResults[provinceid - 1].MunicipalityResults[z].MunicipalityID + '">' + ElectionData.ProvinceResults[provinceid - 1].MunicipalityResults[z].Municipality + '</option>';
        $("#ddlMunics").empty();

        $('#ddlMunics').append(option);

    }

    if ($('#ddlMunics option:selected').val() == "0") {
        $("#ddlWards").css("display", "none");
    }
    //partyIdshowing = "0";


}
function optionExists(needle, haystack) {
    var optionExists = false,
        optionsLength = haystack.length;

    while (optionsLength--) {
        if (haystack.options[optionsLength].value === needle) {
            optionExists = true;
            break;
        }
    }
    return optionExists;
}
function PopulateWardsDropDownFromMap(object) {


    var municd = $('#ddlMunics').val();

    // var TagData2 = "MapsJason/2016/" + municd + ".js?rnd=" + Math.random();

    if (municd != 0) {
        $("#ddlWards").css("display", "");
    }
    else {
        $("#ddlWards").css("display", "none");
        $("#ddlVds").css("display", "none");
    }

    var showing = "Munic";
    $("#ddlWards").empty();
    var option = '';
    option += '<option value=0>' + "All Wards" + '</option>';
    $('#ddlWards').append(option);

    //$(document).ready(function () {

    // $.getJSON(TagData2, function (datamunic) {

    //   var MunicData = datamunic;

    for (var z = 0; z < object.WardResults.length; z++) {

        $("#ddlWards").empty();
        option += '<option value="' + object.WardResults[z].WardID + '">' + object.WardResults[z].WardID + '</option>';
        $('#ddlWards').append(option);

    }

}
function PopulateWardsDropDown() {


    var municd = $('#ddlMunics').val();
    showing = "munic";

    var file = formMunicName(municd, SelectedYear, 'Munic');
    var TagData2 = "MapsJason/" + SelectedYear + "/" + file + ".js?rnd=" + Math.random();


    //$.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random(), function (data) {


    if (municd !== "0") {
        $("#ddlWards").css("display", "");
        document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlMunics option:selected').text() + " Summary Results";
    }
    else {
        $("#ddlWards").css("display", "none");
        $("#ddlVds").css("display", "none");
    }


    $("#ddlWards").empty();
    var option = '';
    option += '<option value=0>' + "All Wards" + '</option>';
    $('#ddlWards').append(option);

    $.getJSON(TagData2, function (datamunic) {

        var MunicData = datamunic;

        for (var z = 0; z < MunicData.WardResults.length; z++) {

            $("#ddlWards").empty();
            option += '<option value="' + MunicData.WardResults[z].WardID + '">' + MunicData.WardResults[z].WardID + '</option>';
            $('#ddlWards').append(option);
        }
        DisplayGrid(MunicData.PartyBallotResults, MunicData)

    });

    //special case
    if (municd == "0") {
        var provinceid = $('#ddlProvince').val();
        showing = "province";
        DisplayGrid(ElectionData.ProvinceResults[provinceid - 1].PartyBallotResults, ElectionData)

        document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlProvince option:selected').text() + " Summary Results";
    }



}
function PopulateVDDropDownFromMap(object) {


    var municd = $('#ddlMunics').val();
    var wardIdd = $('#ddlWards').val();

    //var TagData2 = "MapsJason/2016/" + municd + ".js?rnd=" + Math.random();


    $("#ddlVds").empty();
    if (wardIdd != 0) {
        $("#ddlVds").css("display", "");
    }
    else {

        $("#ddlVds").css("display", "none");
    }


    var showing = "ward";

    // $(document).ready(function () {

    //$.getJSON(TagData2, function (datamunic) {

    // var MunicData = datamunic;

    $("#ddlVds").empty();

    var option = '';
    option += '<option value=0>' + "All Voting District" + '</option>';
    $('#ddlVds').append(option);

    //for (var z = 0; z < object.VotingDistrictResults.length; z++) {

    for (var y = 0; y < object.VotingDistrictResults.length; y++) {

        if (object.VotingDistrictResults[y].WardID == wardIdd) {

            $("#ddlVds").empty();

            option += '<option value="' + object.VotingDistrictResults[y].VotingDistrictID + '">' + object.VotingDistrictResults[y].VotingDistrictID + '</option>';
            $('#ddlVds').append(option);
        }

    }

    //}
    // showWard(wardIdd);

    //});

    // });




}
function PopulateVDDropDown() {


    var municd = $('#ddlMunics').val();
    var wardIdd = $('#ddlWards').val();

    var file = formMunicName(municd, SelectedYear, 'Munic');

    var TagData2 = "MapsJason/" + SelectedYear + "/" + file + ".js?rnd=" + Math.random();

    $("#ddlVds").empty();
    if (wardIdd !== "0") {
        $("#ddlVds").css("display", "");
    }
    else {

        $("#ddlVds").css("display", "none");
    }
    document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlWards option:selected').text() + " Summary Results";

    showing = "ward";

    $.getJSON(TagData2, function (datamunic) {

        var MunicData = datamunic;
        // CurrentMunicData = datamunic;
        //  localStorage['myKey'] = JSON.stringify(myVar);
        $("#ddlVds").empty();

        var option = '';
        option += '<option value=0>' + "All Voting District" + '</option>';
        $('#ddlVds').append(option);
        var object = null;

        for (var z = 0; z < MunicData.WardResults.length; z++) {

            for (var y = 0; y < MunicData.WardResults[z].VotingDistrictResults.length; y++) {

                if (MunicData.WardResults[z].WardID == wardIdd) {

                    $("#ddlVds").empty();
                    object = MunicData.WardResults[z].PartyBallotResults;
                    option += '<option value="' + MunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + '">' + MunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + '</option>';
                    $('#ddlVds').append(option);
                }

            }

        }
        if (object !== null) {
            DisplayGrid(object, MunicData)
        }

        if (wardIdd == "0") {

            showing = "munic";
            DisplayGrid(MunicData.PartyBallotResults, MunicData)
            document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlMunics option:selected').text() + " Summary Results";
        }

    });


    //special case




}
function PopulateSingleVdDropDown() {

    showing = "vd";

    var municd = $('#ddlMunics').val();

    var file = formMunicName(municd, SelectedYear, 'Munic');

    var TagData2 = "MapsJason/" + SelectedYear + "/" + file + ".js?rnd=" + Math.random();

    $.getJSON(TagData2, function (datamunic) {
        var vd = $('#ddlVds').val();
        var wardid = $('#ddlWards').val();



        var wardindex = 0;
        var CurrentMunicData = datamunic;
        if (vd == "0") {
            showing = "ward";
            document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlWards option:selected').text() + " Summary Results";
            var object = null;
            for (var z = 0; z < CurrentMunicData.WardResults.length; z++) {

                for (var y = 0; y < CurrentMunicData.WardResults[z].VotingDistrictResults.length; y++) {

                    if (CurrentMunicData.WardResults[z].WardID == wardid) {

                        // $("#ddlVds").empty();
                        object = CurrentMunicData.WardResults[z].PartyBallotResults;
                        //  option += '<option value="' + CurrentMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + '">' + CurrentMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + '</option>';
                        //  $('#ddlVds').append(option);
                    }
                }

            }
            if (object !== null) {
                DisplayGrid(object, CurrentMunicData)
            }
        }
        else {

            for (i = 0; i < CurrentMunicData.WardResults.length; i++) {
                if (wardid == CurrentMunicData.WardResults[i].WardID) {
                    wardindex = i;
                }
            }
            // var vdNumber = id;
            var vdindex = 0
            for (i = 0; i < CurrentMunicData.WardResults[wardindex].VotingDistrictResults.length; i++) {
                if (vd == CurrentMunicData.WardResults[wardindex].VotingDistrictResults[i].VotingDistrictID) {
                    vdindex = i;
                }
            }
            a = CurrentMunicData.WardResults[wardindex].VotingDistrictResults[vdindex].PartyBallotResults;
            DisplayGrid(a, CurrentMunicData);
            document.getElementById("MainContent_lbllABEL").innerText = "" + $('#ddlVds option:selected').text() + " Summary Results";
            showing = "vd";
        }
    });

}
function DisplayProvincePartyGrid(province, index, id) {

    var ID = id;
    var ProvID = index + 1;
    var PartyID = id;

    var Year2000 = 0;
    var Year2006 = 0;
    var Year2011 = 0;
    var Year2016 = 0;
    var Year2021 = 0;
    var DataObject = {}
    DataObject = HistoryNationalYears.Provinces;   

    for (var z = 0; z < PartyFile.ProvinceResults.length; z++) {

        if (PartyFile.ProvinceResults[z].PartyBallotResults[0].ID == ID) {
            a = PartyFile.ProvinceResults[z].PartyBallotResults[0];

            var myArray = ['Red', 'Yellow', 'Green', 'Blue', 'black'];
            var myyear = ['10', '15', '20', '30', '40'];

            document.getElementById("panelImage").style.display = ''

            var ProvinceName = PartyFile.ProvinceResults[z].Province;

            if ($(window).width() < 760) {
            }
            else {
                for (x = 0; x < DataObject.length; x++) {

                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2000 && DataObject[x].lProvinceId == PartyFile.ProvinceResults[z].ProvinceID) {
                        Year2000 = DataObject[x].iPercentageSupport;
                    }
                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2006 && DataObject[x].lProvinceId == PartyFile.ProvinceResults[z].ProvinceID) {
                        Year2006 = DataObject[x].iPercentageSupport;
                    }
                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2011 && DataObject[x].lProvinceId == PartyFile.ProvinceResults[z].ProvinceID) {
                        Year2011 = DataObject[x].iPercentageSupport;
                    }
                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2016 && DataObject[x].lProvinceId == PartyFile.ProvinceResults[z].ProvinceID) {
                        Year2016 = DataObject[x].iPercentageSupport;
                    }
                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2021 && DataObject[x].lProvinceId == PartyFile.ProvinceResults[z].ProvinceID) {
                        Year2021 = DataObject[x].iPercentageSupport;
                    }

                    
                }
            }

            if ($(window).width() < 760) {
                if (!IsByElection) {
                    $("#tahula").append("<tr style=\"color: #0d5cab;\"><td style=\"width:25%; vertical-align: middle; padding-left:5px; color: #000;\">" + ProvinceName + "</td><td  style=\"width:25%; vertical-align: middle;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 12px;\"><tr><td style=\"width: 100%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td></tr></table></td><td style=\"width:25%; text-align: center; vertical-align: middle;\">" + a.TotalSeatsWon + "</td><td style=\"width:25%; text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "</td></tr>");
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        $("#tahula").append("<tr style=\"color: #0d5cab;\"><td style=\"width:25%; vertical-align: middle; padding-left:5px; color: #000;\">" + ProvinceName + "</td><td  style=\"width:25%; vertical-align: middle;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 12px;\"><tr><td style=\"width: 100%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + numberWithCommas(a.TotalSeatsWon) + "</td></tr></table></td><td style=\"width:25%; text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:25%; text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "</td></tr>");
                    }
                    else
                    {
                        if (ByElectionType == "PR/WARD") {                            

                            $("#tahula").append("<tr style=\"color: #0d5cab;\"><td style=\"width:25%; vertical-align: middle; padding-left:5px; color: #000;\">" + ProvinceName + "</td><td  style=\"width:25%; vertical-align: middle;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 12px;\"><tr><td style=\"width: 100%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td></tr></table></td><td style=\"width:25%; text-align: center; vertical-align: middle;\">" + a.TotalSeatsWon + "</td><td style=\"width:25%; text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "</td></tr>");
                            
                        }
                        else {

                        }
                    }
                    
                }
            }
            else {
                if (!IsByElection) {
                    $("#tahula").append("<tr style=\"color: #0d5cab;\"><td style=\"width:20%; height: 35px !Important; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:25%;  text-align: left; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 14px !Important; font-weight: lighter !Important; color: #000;\">" + ProvinceName + "</td><td  style=\"width:20%; text-align: center; vertical-align: middle;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 12px;\"><tr><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.MajorityWon + "</td></tr></table></td><td style=\"width:15%;  text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.TotalSeatsWon + "</td><td style=\"width:20%;  text-align: right; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + "%</td></tr>");
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        $("#tahula").append("<tr style=\"color: #0d5cab;\"><td style=\"width:25%;  text-align: left; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 14px !Important; font-weight: lighter !Important; color: #000;\">" + ProvinceName + "</td><td  style=\"width:20%; text-align: center; vertical-align: middle;\">" + a.TotalSeatsWon + "</td><td style=\"width:15%;  text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:20%;  text-align: right; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + "%</td></tr>");
                    }
                    else
                    {
                        if (ByElectionType == "PR/WARD")
                        {
                            $("#tahula").append("<tr style=\"color: #0d5cab;\"><td style=\"width:25%;  text-align: left; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 14px !Important; font-weight: lighter !Important; color: #000;\">" + ProvinceName + "</td><td  style=\"width:20%; text-align: center; vertical-align: middle;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 12px;\"><tr><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.MajorityWon + "</td></tr></table></td><td style=\"width:15%;  text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.TotalSeatsWon + "</td><td style=\"width:20%;  text-align: right; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + "%</td></tr>");
                        }
                        else
                        {

                        }
                        
                    }
                   
                }

            }
        }

    }
    $("#NewGrid").append("</table>");
    buildSparksLine();
}
function DisplayMunicsPerProvincePartyGrid(provinceid, PartyID) {
    var i = 0;
    // while(i<=9)

    //var PartyID = id;

    var Year2000 = 0;
    var Year2006 = 0;
    var Year2011 = 0;
    var Year2016 = 0;
    var Year2021 = 0;
    var DataObject = {}
  
    DataObject = HistoryNationalYears.Municipalities;
    //   {
    $("#NewGrid").empty();

    if ($(window).width() < 760) {
        if (!IsByElection) {
            $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:40%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Municipality</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Councils</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Seats</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% Support</td></tr>");
        }
        else {
            if (ByElectionType == "WARD")
            {
                $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:40%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">Municipality</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">WARDS WON</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% SUPPORT</td></tr>");
            }
            else
            {
                if(ByElectionType=="PR/WARD")
                {
                    $("#NewGrid").append("<table id=\"tahula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:40%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">MUNICIPALITY</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">COUNCILS</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">SEATS</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: bold !Important; color: #000; border-right: 5px solid #FFF;\">% SUPPORT</td></tr>");
                }
                else
                {

                }
            }
            
        }

    }
    else {
        if (!IsByElection) {
            $("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\" font-weight: bold; font-size: 15px; height: 50px;\"><td style=\"width:25%; vertical-align: middle; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support<br /> Comparison</td><td style=\"border-right: 5px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Municipality</td><td style=\"width:25%; text-align: center; border-right: 5px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" style=\"width: 100%; height: 30px; vertical-align: middle; width: 100%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">Councils</td></tr><tr><td style=\"width: 50%; text-align: center; color: #00a0df; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; height: 20px; vertical-align: middle; border-right: 1px solid gray; vertical-align: bottom;\">Leading</td><td style=\"width: 50%; text-align: center; color: #00a0df; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; height: 20px; vertical-align: bottom;\">Control</td></tr></table></td><td style=\"width:10%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">Seats</td><td style=\"width:15%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% Support</td></tr>");
        }
        else {
            
            //$("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\" font-weight: bold; font-size: 15px; height: 50px;\"><td style=\"border-right: 5px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">MUNICIPALITY</td><td style=\"border-right: 5px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">WARDS WON</td><td style=\"width:10%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:15%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% SUPPORT</td></tr>");
            if (ByElectionType == "WARD")
            {
                $("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\" font-weight: bold; font-size: 15px; height: 50px;\"><td style=\"border-right: 5px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">MUNICIPALITY</td><td style=\"border-right: 5px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">WARDS WON</td><td style=\"width:10%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:15%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% SUPPORT</td></tr>");
            }
            else
            {
                if(ByElectionType=="PR/WARD")
                {
                    $("#NewGrid").append("<table id=\"tahula\" class=\"table table-striped\" cellspacing=\"0\" cellpadding=\"0\"><tr style=\" font-weight: bold; font-size: 15px; height: 50px;\"><td style=\"border-right: 5px solid #FFF; width:25%; text-align: center; vertical-align: middle; font-size: 15px; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">MUNICIPALITY</td><td style=\"width:25%; text-align: center; border-right: 5px solid #FFF;\"><table style=\"width: 100%; height: 50px; border-collapse: separate; border-spacing: 0px;\"><tr><td colspan=\"2\" style=\"width: 100%; height: 30px; vertical-align: middle; width: 100%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">COUNCILS</td></tr><tr><td style=\"width: 50%; text-align: center; color: #00a0df; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; height: 20px; vertical-align: middle; border-right: 1px solid gray; vertical-align: bottom;\">LEADING</td><td style=\"width: 50%; text-align: center; color: #00a0df; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; height: 20px; vertical-align: bottom;\">CONTROL</td></tr></table></td><td style=\"width:10%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle; border-right: 5px solid #FFF;\">SEATS</td><td style=\"width:15%; text-align: center; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; vertical-align: middle;\">% SUPPORT</td></tr>");
                }
                else
                {

                }
            }
        }


    }
    for (i = 0; i < PartyFile.ProvinceResults.length; i++) {

        if (PartyFile.ProvinceResults[i].ProvinceID == provinceid) {//party contesting in this prov
            for (var y = 0; y < PartyFile.ProvinceResults[i].MunicipalityResults.length; y++) {
                if (PartyFile.ProvinceResults[i].MunicipalityResults[y].PartyBallotResults[0].ID == PartyID) {
                    a = PartyFile.ProvinceResults[i].MunicipalityResults[y].PartyBallotResults[0];
                    //document.getElementById("MainContent_lbllABEL").innerText = "" + ElectionData.ProvinceResults[provinceid - 1].Province + " Results";

                    document.getElementById("panelImage").style.display = ''
                    // event.preventDefault()
                    if ($(window).width() < 760) {
                    }
                    else {
                        for (x = 0; x < DataObject.length; x++) {

                            if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2000 && DataObject[x].lMunicipalityId == PartyFile.ProvinceResults[i].MunicipalityResults[y].MunicipalityID) {
                                Year2000 = DataObject[x].iPercentageSupport;
                            }
                            if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2006 && DataObject[x].lMunicipalityId == PartyFile.ProvinceResults[i].MunicipalityResults[y].MunicipalityID) {
                                Year2006 = DataObject[x].iPercentageSupport;
                            }
                            if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2011 && DataObject[x].lMunicipalityId == PartyFile.ProvinceResults[i].MunicipalityResults[y].MunicipalityID) {
                                Year2011 = DataObject[x].iPercentageSupport;
                            }
                            if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2016 && DataObject[x].lMunicipalityId == PartyFile.ProvinceResults[i].MunicipalityResults[y].MunicipalityID) {
                                Year2016 = DataObject[x].iPercentageSupport;
                            }
                            if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2021 && DataObject[x].lMunicipalityId == PartyFile.ProvinceResults[i].MunicipalityResults[y].MunicipalityID) {
                                Year2021 = DataObject[x].iPercentageSupport;
                            }

                            
                        }
                    }



                    if ($(window).width() < 760) {
                        if (!IsByElection) {
                            $("#tahula").append("<tr style=\"color: #0d5cab; height: 35px !important; font-size: 12px !Important;\"><td style=\"width:30%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + PartyFile.ProvinceResults[i].MunicipalityResults[y].Municipality + "</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-weight: bold; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td><td style=\"width:10%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.TotalSeatsWon + "</td><td style=\"width:40%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + "</td></tr>");

                        }
                        else {

                            if (ByElectionType == "WARD")
                            {
                                $("#tahula").append("<tr style=\"color: #0d5cab; height: 35px !important; font-size: 12px !Important;\"><td style=\"width:30%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + PartyFile.ProvinceResults[i].MunicipalityResults[y].Municipality + "</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-weight: bold; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + numberWithCommas(a.TotalSeatsWon) + "</td><td style=\"width:10%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:40%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + "</td></tr>");
                            }
                            else
                            {
                                if(ByElectionType=="PR/WARD")
                                {
                                    $("#tahula").append("<tr style=\"color: #0d5cab; height: 35px !important; font-size: 12px !Important;\"><td style=\"width:30%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + PartyFile.ProvinceResults[i].MunicipalityResults[y].Municipality + "</td><td style=\"width:20%; vertical-align: middle; text-align: center; font-weight: bold; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td><td style=\"width:10%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.TotalSeatsWon + "</td><td style=\"width:40%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + "</td></tr>");
                                }
                                else
                                {
                                    //PR/WARD/DC
                                }
                            }

                        }

                    }
                    else {
                        if (!IsByElection) {

                            $("#tahula").append("<tr style=\"height:15px; color: #0d5cab; height: 35px !important; font-size: 12px !Important;\"><td style=\"width:25%;height:15px; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:25%; vertical-align: middle; text-align: left; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;\">" + PartyFile.ProvinceResults[i].MunicipalityResults[y].Municipality + "</td><td  style=\"width:25%; vertical-align: middle; text-align: center;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 18px;\"><tr><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.MajorityWon + "</td></tr></table></td><td style=\"width:10%; vertical-align: middle; text-align: right; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; \">" + numberWithCommas(a.TotalSeatsWon) + "</td><td style=\"width:15%; vertical-align: middle; text-align: right; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; margin-right: 3px;\">" + a.PercOfVotes + "%</td></tr>");
                        }
                        else {
                         
                            if (ByElectionType == "WARD")
                            {
                                $("#tahula").append("<tr style=\"height:15px; color: #0d5cab; height: 35px !important; font-size: 12px !Important;\"><td style=\"width:25%; vertical-align: middle; text-align: left; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;\">" + PartyFile.ProvinceResults[i].MunicipalityResults[y].Municipality + "</td><td style=\"width:15%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; margin-right: 3px;\">" + numberWithCommas(a.TotalSeatsWon) + "</td><td style=\"width:10%; vertical-align: middle; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; \">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:15%; vertical-align: middle; text-align: right; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; margin-right: 3px;\">" + a.PercOfVotes + "%</td></tr>");
                            }
                            else
                            {
                                if(ByElectionType=="PR/WARD")
                                {
                                    $("#tahula").append("<tr style=\"height:15px; color: #0d5cab; height: 35px !important; font-size: 12px !Important;\"><td style=\"width:25%; vertical-align: middle; text-align: left; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;\">" + PartyFile.ProvinceResults[i].MunicipalityResults[y].Municipality + "</td><td  style=\"width:25%; vertical-align: middle; text-align: center;\"><table style=\"width: 100%;  color: #0d5cab; font-size: 18px;\"><tr><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.CouncilsWon + "</td><td style=\"width: 50%; text-align: center; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.MajorityWon + "</td></tr></table></td><td style=\"width:10%; vertical-align: middle; text-align: right; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; \">" + numberWithCommas(a.TotalSeatsWon) + "</td><td style=\"width:15%; vertical-align: middle; text-align: right; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; margin-right: 3px;\">" + a.PercOfVotes + "%</td></tr>");
                                }
                                else
                                {
                                    //PR/WARD/DC
                                }
                            }
                            
                        }
                    }
                }
            }
        }
    }
    $("#NewGrid").append("</table>");
    buildSparksLine();

}
function DisplayWardsPerMunicPartyGridforObject(Data, PartyID) {
    var i = 0;

    var showing = "munic";

    var Year2000 = 0;
    var Year2006 = 0;
    var Year2011 = 0;
    var Year2016 = 0;
    var Year2021 = 0;
    var DataObject = {}
    DataObject = MunicHistoryYears.Wards;

    $("#NewGrid").empty();


    var ElectionMunicData = Data;

    //$("#MainContent_grdResults").empty();
    if ($(window).width() < 760) {
        if (!IsByElection) {
            $("#NewGrid").append("<table id=\"tafula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:33%;  color: #000;  text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">Ward</td><td style=\"width:33%; color: #000; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\" >Seats</td><td style=\"width:33%; color: #000; text-align: center; border-right: 5px solid #FFF; vertical-align: middle;\">% Support</td></tr>");
        }
        else {
            if (ByElectionType == "WARD")
            {
                $("#NewGrid").append("<table id=\"tafula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:33%;  color: #000;  text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">WARD</td><td style=\"width:33%; color: #000; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\" >VOTES</td><td style=\"width:33%; color: #000; text-align: center; border-right: 5px solid #FFF; vertical-align: middle;\">% SUPPORT</td></tr>");
            }
            else
            {
                if(ByElectionType=="PR/WARD")
                {
                    $("#NewGrid").append("<table id=\"tafula\" class=\"table-striped\"><tr style=\"border-top: 1px solid #FFF; font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:33%;  color: #000;  text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\">SEATS</td><td style=\"width:33%; color: #000; text-align: center; vertical-align: middle; border-right: 5px solid #FFF;\" >VOTES</td><td style=\"width:33%; color: #000; text-align: center; border-right: 5px solid #FFF; vertical-align: middle;\">% SUPPORT</td></tr>");
                   
                }
                else
                {
                    //PR/WARD/DC
                }
            }
            
        }
        
    }
    else {
        if (!IsByElection) {
            /**/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:25%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support<br/> Comparison</td><td style=\"width:25%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Ward</td><td style=\"width:25%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Seats</td><td style=\"width:25%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">% Support</td></tr>");

        }
        else {

           
            /**/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:25%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">WARD</td><td style=\"width:25%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:25%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">% SUPPORT</td></tr>");

            
        }

    }

    for (var z = 0; z < ElectionMunicData.WardResults.length; z++) {

        for (var y = 0; y < ElectionMunicData.WardResults[z].PartyBallotResults.length; y++) {
            if (ElectionMunicData.WardResults[z].PartyBallotResults[y].ID == PartyID) {

                a = ElectionMunicData.WardResults[z].PartyBallotResults[y];


                //a = ElectionMunicData.WardResults[z].PartyBallotResults;
                document.getElementById("MainContent_lbllABEL").innerText = "" + ElectionMunicData.WardResults[z].Municipality + " Results";

                document.getElementById("panelImage").style.display = ''
                if ($(window).width() < 760) {
                }
                else {
                    for (x = 0; x < DataObject.length; x++) {

                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2000 && DataObject[x].lWardId == ElectionMunicData.WardResults[z].WardID) {
                            Year2000 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2006 && DataObject[x].lWardId == ElectionMunicData.WardResults[z].WardID) {
                            Year2006 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2011 && DataObject[x].lWardId == ElectionMunicData.WardResults[z].WardID) {
                            Year2011 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2016 && DataObject[x].lWardId == ElectionMunicData.WardResults[z].WardID) {
                            Year2016 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2021 && DataObject[x].lWardId == ElectionMunicData.WardResults[z].WardID) {
                            Year2021 = DataObject[x].iPercentageSupport;
                        }
                    }
                }

                if ($(window).width() < 760) {
                    if (!IsByElection) {
                        $("#tafula").append("<tr style=\"width:100%; height: 35px !Important; font-size: 12px !Important;\"><td style=\"width:33%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:33%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.TotalSeatsWon + "</td><td style=\"width:33%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + " </td></tr>");
                    }
                    else
                    {
                        if (ByElectionType == "WARD")
                        {
                            $("#tafula").append("<tr style=\"width:100%; height: 35px !Important; font-size: 12px !Important;\"><td style=\"width:33%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:33%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + " </td></tr>");
                        }
                        else
                        {
                            if(ByElectionType=="PR/WARD")
                            {
                                $("#tafula").append("<tr style=\"width:100%; height: 35px !Important; font-size: 12px !Important;\"><td style=\"width:33%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:33%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + " </td></tr>");
                                
                            }
                            else
                            {

                            }
                        }
                        
                    }

                    
                }
                else {

                    if (!IsByElection) {
                        $("#tafula").append("<tr style=\"height: 35px !Important; font-size: 12px !Important;\"><td style=\"width:25%; height: 35px !Important; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:25%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;  text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:23%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; text-align: center; vertical-align: middle;\">" + a.TotalSeatsWon + "</td><td style=\"width:25%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                    }
                    else {

                        
                        $("#tafula").append("<tr style=\"height: 35px !Important; font-size: 12px !Important;\"><td style=\"width:25%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;  text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:23%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:25%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                
                        
                    }

                }


            }
        }
    }
    $("#NewGrid").append("</table>");
    buildSparksLine();

}
function DisplayWardsPerMunicPartyGrid(MunicId, PartyID) {

    var Year2000 = 0;
    var Year2006 = 0;
    var Year2011 = 0;
    var Year2016 = 0;
    var Year2021 = 0;
    var DataObject = {}
    
    DataObject = MunicHistoryYears;

    
    var i = 0;

    var file = formMunicName(MunicId, SelectedYear, 'Munic');

    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();

    var showing = "munic";
    $("#NewGrid").empty();
    //$(document).ready(function () {

    $.getJSON(TagData, function (data) {
        //show Munic Map here is required
        // electionMap.ShowNational(2011, data, electionMap.MapType.VOTES);
        var ElectionMunicData = data;

        //$("#MainContent_grdResults").empty();
        if ($(window).width() < 760) {
            $("#NewGrid").append("<table id=\"tafula\" class=\"table-striped\"><tr style=\"font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:45%;  text-align: center; vertical-align: middle;\">WARD</td><td style=\"width:60%;  text-align: center; vertical-align: middle;\" >SEATS</td><td style=\"width:30%; border-right: 5px solid #FFF;  text-align: center; vertical-align: middle;\">% SUPPORT</td></tr>");
        }
        else {
            if (ByElectionType == "WARD")
            {
                /**/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:30%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 1px solid #FFF;\">% SUPPORT<br/> COMPARISON</td><td style=\"width:38%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 1px solid #FFF;\">WARD</td><td style=\"width:29%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 20px !Important; font-weight: bold !Important; border-right: 1px solid #FFF;\">SEATS</td><td style=\"width:37%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">% SUPPORT</td></tr>");
            }
            else
            {
                if(ByElectionType=="PR/WARD")
                {
                    $("#NewGrid").append("<table id=\"tafula\" class=\"table-striped\"><tr style=\"font-weight: bold; height: 50px; color: #0d5cab;\"><td style=\"width:45%;  text-align: center; vertical-align: middle;\">WARD</td><td style=\"width:60%;  text-align: center; vertical-align: middle;\" >SEATS</td><td style=\"width:30%; border-right: 5px solid #FFF;  text-align: center; vertical-align: middle;\">% SUPPORT</td></tr>");
                }
                else
                {

                }
            }
            
            

        }


        for (var z = 0; z < ElectionMunicData.WardResults.length; z++) {

            for (var y = 0; y < ElectionMunicData.WardResults[z].PartyBallotResults.length; y++) {
                if (ElectionMunicData.WardResults[z].PartyBallotResults[y].ID == PartyID) {

                    a = ElectionMunicData.WardResults[z].PartyBallotResults[y];


                    //a = ElectionMunicData.WardResults[z].PartyBallotResults;
                    document.getElementById("MainContent_lbllABEL").innerText = "" + ElectionMunicData.WardResults[z].Municipality + " Results";

                    document.getElementById("panelImage").style.display = ''

                    for (x = 0; x < DataObject.length; x++) {

                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2000) {
                            Year2000 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2006) {
                            Year2006 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2011) {
                            Year2011 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2016) {
                            Year2016 = DataObject[x].iPercentageSupport;
                        }
                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2021) {
                            Year2021 = DataObject[x].iPercentageSupport;
                        }
                    }
                   

                    if ($(window).width() < 760) {
                        $("#tafula").append("<tr style=\"width:100%; height:35px !Important; font-size: 12px !Important;\"><td style=\"width:45%; vertical-align: middle; padding-left:5px; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #000;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:60%; text-align: right; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.TotalSeatsWon + "</td><td style=\"width:30%; text-align: center; vertical-align: middle; font-family: 'Open Sans', sans-serif !Important; font-weight: lighter !Important; color: #0047ba;\">" + a.PercOfVotes + " </td></tr>");
                    }
                    else {
                        $("#tafula").append("<tr style=\"height:35px !Important; font-size: 12px !Important;\"><td style=\"width:30%;height:15px; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:40%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;  text-align: left; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].WardID + "</td><td style=\"width:29%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; text-align: right; vertical-align: middle;\">" + a.TotalSeatsWon + "</td><td style=\"width:35%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba; text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                    }


                }
            }
        }
    });
    $("#NewGrid").append("</table>");

    buildSparksLine()

}
function DisplayVDsPerWardPartyGrid(Wardid, PartyID) {

    var Year2000 = 0;
    var Year2006 = 0;
    var Year2011 = 0;
    var Year2016 = 0;
    var Year2021 = 0;
    var DataObject = {}

   
    DataObject = VdsPerWardHistoryYears;
    

    var municd = $('#MainContent_HeddenmunicID').val();// $('#ddlMunics').val();
    var wardIdd = Wardid;//$('#ddlWards').val();

    var file = formMunicName(municd, SelectedYear, 'Munic');

    var TagData2 = "MapsJason/" + SelectedYear + "/" + file + ".js?rnd=" + Math.random();

    if (IsByElection) {
        file = formMunicName(municd, SelectedByElection);
        TagData2 = "MapsJason/" + SelectedByElection + "/" + file + ".js?rnd=" + Math.random();
    }

    $("#NewGrid").empty();

    
    if ($(window).width() < 760) {
        if (!IsByElection) {
            /*Sharon*/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 12px; height: 50px; color: #0d5cab;\"><td style=\"width:60%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Voting District</td><td style=\"width:40%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support</td></tr>");
        }
        else {
            if (ByElectionType == "WARD")
            {
                /*Sharon*/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 12px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTING DISTRICT</td><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% SUPPORT</td></tr>");
            }
            else
            {
                if (ByElectionType == "PR/WARD")
                {
                    /*Sharon*/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 12px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTING DISTRICT</td><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support</td></tr>");
                   
                }
            }
            
        }
    }
    else {
        if (!IsByElection) {
            /*Sharon*/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support<br/>Comparison</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Voting District</td><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">% Support</td></tr>");

        }
        else {
           
            /*Sharon*/$("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTING DISTRICT</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:33%;  text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important;\">% Support</td></tr>");

        }



    }

    var showing = "ward";

    // $(document).ready(function () {

    $.getJSON(TagData2, function (datamunic) {

        var ElectionMunicData = datamunic;


        for (var z = 0; z < ElectionMunicData.WardResults.length; z++) {

            if (ElectionMunicData.WardResults[z].WardID == Wardid) {
                for (var y = 0; y < ElectionMunicData.WardResults[z].VotingDistrictResults.length; y++) {

                    for (var r = 0; r < ElectionMunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults.length; r++) {
                        if (ElectionMunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults[r].ID == PartyID) {

                            a = ElectionMunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults[r];


                            //a = ElectionMunicData.WardResults[z].PartyBallotResults;
                            document.getElementById("MainContent_lbllABEL").innerText = "" + Wardid + " Results";

                            document.getElementById("panelImage").style.display = ''
                            // event.preventDefault()

                            document.getElementById("panelImage").src = "Party_Images/" + GetImage(a.ID);

                            if ($(window).width() < 760) {
                            }
                            else {
                                for (x = 0; x < DataObject.length; x++) {

                                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2000 && DataObject[x].lVotingDistrict == ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID) {
                                        Year2000 = DataObject[x].iPercentageSupport;
                                    }
                                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2006 && DataObject[x].lVotingDistrict == ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID) {
                                        Year2006 = DataObject[x].iPercentageSupport;
                                    }
                                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2011 && DataObject[x].lVotingDistrict == ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID) {
                                        Year2011 = DataObject[x].iPercentageSupport;
                                    }
                                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2016 && DataObject[x].lVotingDistrict == ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID) {
                                        Year2016 = DataObject[x].iPercentageSupport;
                                    }
                                    if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2021 && DataObject[x].lVotingDistrict == ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID) {
                                        Year2021 = DataObject[x].iPercentageSupport;
                                    }

                                    
                                }
                            }
                           if (($(window).width() < 760)) {
                                if (!IsByElection) {
                                    $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:60%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:40%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                }
                                else {
                                    if (ByElectionType == "WARD")
                                    {
                                        $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                    }
                                    else
                                    {
                                        if(ByElectionType=="PR/WARD")
                                        {
                                            $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                           
                                        }
                                        else
                                        {

                                        }
                                    }
                                    

                                }
                            }
                            else {
                                if (!IsByElection) {
                                    $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                }
                                else {                                   
                                    $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                    
                                }

                            }

                            //  }
                            break;

                        }
                    }
                }
            }

        }
        $("#NewGrid").append("</table>");
        buildSparksLine()
    });

}
function DisplaySingleVDsPerWardPartyGrid(Wardid, vd, PartyID) {

    //get the party History years
    var Year2000 = 0;
    var Year2006 = 0;
    var Year2011 = 0;
    var Year2016 = 0;
    var Year2021 = 0;
    var DataObject = {}
   
    DataObject = VDHistoryYears;
   

    var municd = $('#MainContent_HeddenmunicID').val(); //$('#ddlMunics').val();
    var wardIdd = Wardid;// $('#ddlWards').val();

    var file = formMunicName(municd, SelectedYear, 'Munic');

    var TagData2 = "MapsJason/" + SelectedYear + "/" + file + ".js?rnd=" + Math.random();

    if (!IsByElection) {
        TagData2 = "MapsJason/" + SelectedYear + "/" + file + ".js?rnd=" + Math.random();
    }
    else {
        file = formMunicName(municd, SelectedByElection, 'Munic');
        TagData2 = "MapsJason/" + SelectedByElection + "/" + file + ".js?rnd=" + Math.random();
    }
    $("#NewGrid").empty();

    document.getElementById("MainContent_lbllABEL").innerText = "" + vd + " Summary Results";

    //removed the mobile view 2016/07/24
    if ($(window).width() < 760) {
        if (!IsByElection) {
            $("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 12px; height: 50px; color: #0d5cab;\"><td style=\"width:60%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Voting District</td><td style=\"width:40%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support</td></tr>");
        }
        else {
            if (ByElectionType == "WARD")
            {
                $("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 12px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTING DISTRICT</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% SUPPORT</td></tr>");
            }
            else
            {
                if (ByElectionType == "PR/WARD")
                {
                    $("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 12px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTING DISTRICT</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% SUPPORT</td></tr>");
                    
                }
                else
                {
                    //PR/WARD/DC
                }                
            }
            
        }
    }
    else {

        if (!IsByElection) {
            $("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support<br />Comparison</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">Voting District</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% Support</td></tr>");
        }
        else {

        
            $("#NewGrid").append("<table id=\"tafula\" class=\"table table-striped\"><tr style=\"font-weight: bold; font-size: 15px; height: 50px; color: #0d5cab;\"><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTING DISTRICT</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">VOTES</td><td style=\"width:33%; text-align: center; vertical-align: middle; color: #000; font-family: 'Open Sans', sans-serif !Important; font-size: 15px !Important; font-weight: bold !Important; border-right: 5px solid #FFF;\">% SUPPORT</td></tr>");

           
        }

    }

    var showing = "ward";

    // $(document).ready(function () {

    $.getJSON(TagData2, function (datamunic) {

        var ElectionMunicData = datamunic;


        for (var z = 0; z < ElectionMunicData.WardResults.length; z++) {

            if (ElectionMunicData.WardResults[z].WardID == Wardid) {
                for (var y = 0; y < ElectionMunicData.WardResults[z].VotingDistrictResults.length; y++) {

                    if (ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID == vd) {
                        for (var r = 0; r < ElectionMunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults.length; r++) {

                            if (ElectionMunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults[r].ID == PartyID) {

                                a = ElectionMunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults[r];

                                //a = ElectionMunicData.WardResults[z].PartyBallotResults;
                                document.getElementById("MainContent_lbllABEL").innerText = "" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + " Results";

                                document.getElementById("panelImage").style.display = ''
                                // event.preventDefault()
                                if ($(window).width() < 760) {
                                }
                                else {
                                    for (x = 0; x < DataObject.length; x++) {

                                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2000) {
                                            Year2000 = DataObject[x].iPercentageSupport;
                                        }
                                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2006) {
                                            Year2006 = DataObject[x].iPercentageSupport;
                                        }
                                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2011) {
                                            Year2011 = DataObject[x].iPercentageSupport;
                                        }
                                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2016) {
                                            Year2016 = DataObject[x].iPercentageSupport;
                                        }
                                        if (DataObject[x].lPartyId == PartyID && DataObject[x].lYear == 2021) {
                                            Year2021 = DataObject[x].iPercentageSupport;
                                        }
                                    }
                                }

                                if (($(window).width() < 760)) {
                                    if (!IsByElection) {
                                        $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:60%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:40%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                    }
                                    else {
                                        if (ByElectionType == "WARD")
                                        {
                                            $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                        }
                                        else
                                        {
                                            if (ByElectionType == "PR/WARD")
                                            {
                                                $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                               // $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; vertical-align: middle;\"><table><tbody><tr><td colspan=\"3\" data-sparkline=\"" + a.Year2000 + ", " + a.Year2006 + ", " + a.Year2011 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td></tr></tbody></table> </td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                            }
                                            else
                                            {
                                                $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                            }
                                        }                                        
                                    }

                                }
                                else {
                                    if (!IsByElection) {

                                        $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; vertical-align: middle;\"><table><tbody><tr><td colspan=\"5\" data-sparkline=\"" + Year2000 + ", " + Year2006 + ", " + Year2011 + ", " + Year2016 + ", " + Year2021 + "; column\" /></tr><tr><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2000</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2006</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2011</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2016</td><td style=\"font-family: 'Open Sans', sans-serif !Important; font-size: 10px !Important; text-align: center;\">2021</td></tr></tbody></table> </td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");
                                    }
                                    else {                                        

                                        $("#tafula").append("<tr style=\"height:35px !important;\"><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #000;text-align: center; vertical-align: middle;\">" + ElectionMunicData.WardResults[z].VotingDistrictResults[y].VotingDistrictID + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: center; vertical-align: middle;\">" + numberWithCommas(a.TotalValidVotes) + "</td><td style=\"width:33%; font-family: 'Open Sans', sans-serif !Important; font-size: 12px !Important; font-weight: lighter !Important; color: #0047ba;text-align: right; vertical-align: middle;\">" + a.PercOfVotes + "%</td></tr>");

                                                                   
                                    }

                                }
                                break;

                            }
                        }

                    }

                }

            }


        }
        $("#NewGrid").append("</table>");
        buildSparksLine()
    });

}
function showPartyMap(id) {    
    var textdisplay = null;
    if (showing == "national") {
        showing = "national";

        document.getElementById("MainContent_lbllABEL").innerText = "" + "National" + " Summary Results";
        textdisplay = $('#ddlProvince option:selected').text()
        // electionMap.ShowNational(2011, ElectionData, TypeShowing, electionMap.nationalDetail, id);
    }
    if (showing == "province") {
        showing = "province";
        textdisplay = $('#ddlProvince option:selected').text()
        // document.getElementById("MainContent_lbllABEL").innerText = "" + "Province" + " Summary Results";
    }
    if (showing == "munic") {
        showing = "munic";
        textdisplay = $('#ddlMunics option:selected').text()

        //document.getElementById("MainContent_lbllABEL").innerText = "" + "Municipality" + " Summary Results";
    }
    if (showing == "ward") {
        showing = "ward";
        textdisplay = $('#ddlWards option:selected').text()
        //document.getElementById("MainContent_lbllABEL").innerText = "" + "Ward" + " Summary Results";
    }
    if (showing == "vd") {
        showing = "vd";
        textdisplay = $('#ddlVds option:selected').text()
        //document.getElementById("MainContent_lbllABEL").innerText = "" + "Voting District" + " Summary Results";
    }

    returnFunction(showing, '', electionMap.MapType.VOTES, id, textdisplay);
}


function returnFunction(level, id, type, partyid, name) {

    // document.getElementById("MainContent_lbllABEL").innerHTML = name;
   // $('#tblBlock').css("height", "0");
    TypeShowing = type;
    partyIdshowing = partyid;
    if (partyid == null) {
        partyIdshowing = "0";
    }

    if (level == "national") {
        $(document.getElementById("HungStates")).parent().show();
        $('#ddlProvince').val("0");
        $("#ddlMunics").css("display", "none");
        $("#ddlWards").css("display", "none");
        $("#ddlVds").css("display", "none");
        document.getElementById("lblLevel").innerText = "South Africa";
        if (partyIdshowing == "0") {
            //if ((electionMap.nationalDetail == null || electionMap.nationalDetail == 0) && type != 1) {
            if (type == 2) {

                if (electionMap.nationalDetail === 0 || electionMap.nationalDetail == null) {

                    if (!IsByElection) {
                        var file = formNationalName(SelectedYear);
                        $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random(), function (data) {
                            ElectionData = data;
                            electionMap.ShowNational(SelectedYear, ElectionData, 2, 0);
                            DisplayGrid(ElectionData.PartyBallotResults, ElectionData);
                        });
                    }//new code for by elections
                    else {
                        var file = formNationalName(SelectedByElection);
                        var TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

                        $.getJSON(TagData, function (data) {
                            ElectionData = data;
                            if (ByElectionType == "WARD")
                            {
                                electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES);
                            }
                            else
                            {
                                if(ByElectionType=="PR/WARD")
                                {
                                    //electionMap.ShowNational(2016, data, 2, 0);
                                    electionMap.ShowNationalByElection(2016, SelectedByElection, data, type,null,null,true);
                                }
                                else
                                {

                                }

                            }
                            DisplayGrid(ElectionData.PartyBallotResults, ElectionData);
                        });
                    }


                }

                if (electionMap.nationalDetail === 1) {

                    if (!IsByElection) {
                        var file = formBigNationalName(SelectedYear);

                        $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random(), function (data) {
                            electionMap.ShowNational(SelectedYear, data, type, 1);
                            BiFileData = data;
                        });
                    }
                    else {
                        var file = formBigNationalName(SelectedByElection);
                        var TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

                        $.getJSON(TagData, function (data) {
                            ElectionData = data;
                            //electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES);

                            if (ByElectionType == "WARD") {
                                electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES);
                            }
                            else {
                                if (ByElectionType == "PR/WARD") {

                                    electionMap.ShowNationalByElection(2016, SelectedByElection, data, type,null,null,true);
                                    //electionMap.ShowNational(2016, data, type, 1);
                                }
                                else {

                                }
                            }
                            DisplayGrid(ElectionData.PartyBallotResults, ElectionData);
                            BiFileData = data;
                        });
                    }
                }
            }
            if (type == 0) {

                if (!IsByElection) {
                    electionMap.ShowNational(SelectedYear, ElectionData, 0, 0);
                }
                else
                {
                    var file = formBigNationalName(SelectedByElection);
                    var TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

                    $.getJSON(TagData, function (data) {
                        ElectionData = data;
                        //electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES);

                        if (ByElectionType == "WARD") {
                            electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, 0);
                        }
                        else {
                            if (ByElectionType == "PR/WARD") {

                                electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, type, null, null, true);
                                //electionMap.ShowNational(2016, ElectionData, 1, 0);
                            }
                            else {

                            }
                        }
                        DisplayGrid(ElectionData.PartyBallotResults, ElectionData);
                        BiFileData = data;
                    });

                }

                
            }

            if (type == 1) {
                if (!IsByElection) {
                    electionMap.ShowNational(SelectedYear, ElectionData, 1, 0);
                }
                else {
                    //electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, electionMap.MapType.VOTES);

                    var file = formBigNationalName(SelectedByElection);
                    var TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

                    $.getJSON(TagData, function (data) {
                        ElectionData = data;
                        //electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.VOTES);

                        if (ByElectionType == "WARD") {
                            electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, electionMap.MapType.VOTES);
                        }
                        else {
                            if (ByElectionType == "PR/WARD") {

                                electionMap.ShowNationalByElection(2016, SelectedByElection, ElectionData, type, null, null, true);
                                //electionMap.ShowNational(2016, ElectionData, 1, 0);
                            }
                            else {

                            }
                        }
                        DisplayGrid(ElectionData.PartyBallotResults, ElectionData);
                        BiFileData = data;
                    });
                  
                }

            }
            document.getElementById("MainContent_lbllABEL").innerText = "" + "National" + " Summary Results";
            // ClearFields();
            showing = "national";
            if (!IsByElection) {
                DisplayGrid(ElectionData.PartyBallotResults, ElectionData);
            }

        }
        else {
            showing = "national";
            // electionMap.ShowNational(SelectedYear, ElectionData, type, electionMap.nationalDetail, partyIdshowing);
            showPartyViewByIdReload(partyIdshowing, type, electionMap.nationalDetail);
            $(document.getElementById("HungStates")).parent().hide();
            // showPartyView(partyIdshowing)
        }
    }
    if (level === "province") {
        //$(document.getElementById("HungStates")).parent().show();
        if (id == null) {
            id = $('#MainContent_HiddenUserProvinceID').val();
        }
        $('#MainContent_HiddenProvinceID').val(id);
        //$('#MainContent_HiddenUserProvinceID').val(id)
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        showProvince(id, type)

        showing = "province";
    }
    if (level === "munic") {
        //$(document.getElementById("HungStates")).parent().show();
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        $('#MainContent_HeddenmunicID').val(id);
        //$('#MainContent_HiddenUserMunicID').val(id);
        showMunic(id, type);
        showing = "munic";

    }
    if (level === "ward") {

        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        $('#MainContent_HiddenWardID').val(id);
        showWard(id, type)
        showing = "ward";
        $(document.getElementById("HungStates")).parent().hide();
       // $(document.getElementById("tblBlock")).parent().hide();
        //$('#tblBlock').css("height", "35px");
        
    }
    if (level === "vd") {
        $(document.getElementById("HungStates")).parent().hide();

        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        showing = "vd";
        $('#MainContent_HiddenVDNumber').val(id);
        HiddenVd = id;
        showVD(id, type)
        $(document.getElementById("HungStates")).parent().hide();
    }
    if (level === "popup") {

        if (showing === "national") {
            $(document.getElementById("HungStates")).parent().show();
            DisplayGridForPop(ElectionData.PartyBallotResults, ElectionData)


        }

    }
}
function showPartyViewByIdReload(PartyId, type, nationalDetail) {

    $('#tags').text("");
    ClearFields();
    $("#NewGrid").empty();

    partyIdshowing = PartyId;




    var partyId = PartyId

    $('.partyColumn').css("display", "block");
  
    $(document.getElementById("dvSearchResultsForParty")).show();
    $(document.getElementById("HungStates")).parent().hide();
    document.getElementById("partyattop").src = "Party_Images/" + GetImage(PartyId);
    document.getElementById("lblpartytoplabel").innerText = GetAbrivation(PartyId).substring(0, 8);


    $("#linkclear2").css("display", "Inline");

    $('#tags').text(GetAbrivation(PartyId))


    // $("#partyattop").css("src", ' Party_Images/' + GetImage(PartyId));


    if (showing == "national") {


        var file = formPartyName(PartyId, SelectedYear);
        var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?'

        if (IsByElection) {
            file = formPartyName(PartyId, SelectedByElection);
            TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?'
        }
        //formPartyName

        $.getJSON(TagData, function (data) {

            PartyFile = data;
            if (!IsByElection) {
                electionMap.ShowNational(SelectedYear, data, 2, 0, PartyId);
            }
            else {
                if (ByElectionType == "WARD")
                {
                    electionMap.ShowNationalByElection(2016, SelectedByElection, data, 2, PartyId);
                }
                else
                {
                    if (ByElectionType == "PR/WARD")
                    {
                       // electionMap.ShowNationalByElection(2016, SelectedByElection, data, electionMap.MapType.COUNCIL, PartyId,null,true);
                        //electionMap.ShowNational(2016, data, 2, 0, PartyId);
                    }
                    else
                    {

                    }

                }
                
            }

            if (type == 2) {

                if (nationalDetail === 0) {
                    if (!IsByElection) {
                        electionMap.ShowNational(SelectedYear, data, 2, 0, PartyId);
                    }
                    else {
                        //electionMap.ShowNationalByElection(2016, SelectedYear, data, 2, PartyId);

                        if (ByElectionType == "WARD") {
                            electionMap.ShowNationalByElection(2016, SelectedByElection, data, 2, PartyId);
                        }
                        else {
                            if (ByElectionType == "PR/WARD") {

                                electionMap.ShowNationalByElection(2016, SelectedByElection, data, 2, PartyId, null, true);
                                //electionMap.ShowNational(2016, data, 2, 0, PartyId);
                            }
                            else {
                                //PR/WARD/DC here
                            }

                        }
                    }

                }

                else {

                    if (!IsByElection) {
                        electionMap.ShowNational(SelectedYear, data, 2, 1, PartyId);
                    }
                    else {
                        

                        if (ByElectionType == "WARD") {
                            //electionMap.ShowNational(2016, SelectedByElection, data, 2, PartyId);
                            electionMap.ShowNationalByElection(2016, SelectedByElection, data, 2, PartyId);
                        }
                        else {
                            if (ByElectionType == "PR/WARD") {

                                electionMap.ShowNationalByElection(2016, SelectedByElection, data, 2, PartyId,null,true);
                                //electionMap.ShowNational(2016, data, 2, 1, PartyId);
                            }
                            else {
                                //PR/WARD/DC here
                            }

                        }
                    }
                }
            }
            if (type == 0) {
                if (!IsByElection) {
                    electionMap.ShowNational(SelectedYear, data, 0, 0, PartyId);
                }
                else {
                    

                    if (ByElectionType == "WARD") {
                        electionMap.ShowNationalByElection(2016, SelectedByElection, data, 0, PartyId);
                    }
                    else {
                        if (ByElectionType == "PR/WARD") {

                            electionMap.ShowNationalByElection(2016, SelectedByElection, data, 0, PartyId,null,true);
                           
                           // electionMap.ShowNational(2016, data, 0, 0, PartyId);

                        }
                        else {
                            //PR/WARD/DC here
                        }

                    }
                }
            }

            if (type == 1) {
                if (!IsByElection) {
                    electionMap.ShowNational(SelectedYear, data, 1, 0, PartyId);
                }
                else {                    

                    if (ByElectionType == "WARD") {

                        electionMap.ShowNationalByElection(2016, SelectedByElection, data, 1, PartyId);
                    }
                    else {
                        if (ByElectionType == "PR/WARD") {

                            electionMap.ShowNationalByElection(2016, SelectedByElection, data, 1, PartyId,null,true);
                            //electionMap.ShowNational(SelectedYear, data, 1, 0, PartyId);
                        }
                        else {
                            //PR/WARD/DC here
                        }

                    }
                }

            }

            DisplayGridForParty("national", PartyId);
            showing = "national";
            var wardid = $('#ddlWards').val();
        });
        if (!IsByElection) {
            $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
            .done(function () {
                // exists code
            }).fail(function () {
                $(document.getElementById("HungStates")).parent().hide();
                electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
            })
        }
        else {
            $.getJSON('MapsJason/' + SelectedByElection + '/' + file + '.js')
            .done(function () {
                // exists code
            }).fail(function () {

                if (ByElectionType == "WARD") {
                    electionMap.ShowNationalByElection(2016, SelectedByElection, {}, TypeShowing, PartyId);
                }
                else {
                    if (ByElectionType == "PR/WARD") {

                        electionMap.ShowNationalByElection(2016, SelectedByElection, {}, TypeShowing, PartyId, null, true);
                        //electionMap.ShowNational(2016, {}, TypeShowing, 0, PartyId);
                    }
                    else {
                        //PR/WARD/DC
                    }
                }

                $(document.getElementById("HungStates")).parent().hide();
            })
        }
        //else {



        //    if (ByElectionType == "WARD") {

        //        electionMap.ShowNationalByElection(2016, SelectedByElection, {}, 1, PartyId);
        //    }
        //    else {
        //        if (ByElectionType == "PR/WARD") {

        //            electionMap.ShowNationalByElection(2016, SelectedByElection, {}, 1, PartyId, null, true);
        //            //electionMap.ShowNational(SelectedYear, data, 1, 0, PartyId);
        //        }
        //        else {
        //            //PR/WARD/DC here
        //        }

        //    }
        //}


        //electionMap.ShowNational(SelectedYear, ElectionData, TypeShowing, electionMap.nationalDetail, PartyId);
    }


    if (document.getElementById("MainContent_HiddenOnOff").value == "On") {
        //document.getElementById("MainContent_HiddenOnOff").value = "Off";
        //document.getElementById("imageOnOff").src = "Images/off.png";
        document.getElementById("partylevel").style.display = 'none';
    }

    showPartyNameById(PartyId); //Added by dobson
    //    showPartyMap(PartyId);
    $(document.getElementById("dvSearchResultsForParty")).show();
    initAutoComplete();
    $(document.getElementById("HungStates")).parent().hide();
}
function ClearParty() {
    partyIdshowing = "0";
    if (!IsByElection) {
        //2017/01/26 removing the sponcers $("#dvSponsors").show();
        //$("#dvSponsors").show();
        $("#dvbyElectionstopbar").show();
    }
    else {
        $("#dvbyElectionstopbar").show();
    }
    returntoprevLevel();
}
function returntoprevLevel() {

    if (partyIdshowing == "0") {
        $(".partyColumn").css("display", "none");
        $("#dvSearchResultsForParty").hide();

        $("#dvResultParty").empty();
        $("#mobile-pin-visible").css("display", "none");
        $('#ValueKey').val("");
        $('#tags').val("");
    }
    else {
        //2017/03/15 for hiding the sponsors
        $("#dvSponsors").css("display", "none");
    }

    $("#MainContent_lnkSearchbyID").css("display", "Inline");
    $("#linkclear").css("display", "none");
    $("#linkclear2").css("display", "none");
    $("#linkclear3").css("display", "none");
    $("#txtIDNumber").prop('disabled', false);
    $("#dvNoResults").css("display", "none");

    $("#top10").empty();
    //----------------------------------
    var id = 0;
    var level = showing;

    //-------------------------

    document.getElementById("partylevel").style.display = 'none';
    // SelectedYear = year;
    var file = formNationalName(SelectedYear);
    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?'
    if (!IsByElection) {


        if (SelectedYear == '2016') {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        }
    }
    else// by election
    {
        file = formNationalName(SelectedByElection);
        TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

    }




    $("#linkclear").css("display", "none");
    $("#linkclear2").css("display", "none");
    $("#linkclear3").css("display", "none");

    $("#txtIDNumber").prop("disabled", "false");

    $("#top10").empty();
    $("#NewGrid").empty();

    //SelectedYear = year;
    var Data = {}

    $('#MainContent_HiddenYear').val(SelectedYear);


    $.getJSON(TagData, function (data) {

        ElectionData = data;
        Data = data;
        var a = ElectionData.PartyBallotResults;

        /////////////////////////////////
        //load the bars

        if (level === "national") {

            // showNational(SelectedYear)
            if (partyIdshowing == "0") {
                DisplayGrid(data.PartyBallotResults, data)
                if (!IsByElection) {
                    electionMap.ShowNational(SelectedYear, data, TypeShowing);
                }
                else {
                    
                    if(ByElectionType=="WARD")
                    {
                        electionMap.ShowNationalByElection(2016, SelectedByElection, data, TypeShowing);
                    }
                    else
                    {
                        if (ByElectionType == "PR/WARD") {
                            electionMap.ShowNationalByElection(2016, SelectedByElection, data, TypeShowing,null,null,false);
                            //electionMap.ShowNational(2016, data, TypeShowing);                        
                        }
                        else
                        {
                            //PR/WARD/DC
                        }

                    }
                }

                LoadStatsBars(data)
            }
            else {
                var file = formPartyName(partyIdshowing, SelectedYear);

                //formPartyName
                $('#tags').val(GetAbrivation(partyIdshowing));
                PartyFile = null;

                var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'

                if (!IsByElection) {

                    if (SelectedYear == '2016') {
                        TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
                    }
                }
                else {
                    file = formPartyName(partyIdshowing, SelectedByElection);
                    TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
                }





                var response = $.getJSON(TagData, function (data) {
                    if (!IsByElection) {
                        electionMap.ShowNational(SelectedYear, data, TypeShowing, 0, partyIdshowing);
                    }
                    else {
                        
                        if (ByElectionType == "WARD") {
                            electionMap.ShowNationalByElection(2016, SelectedByElection, data, TypeShowing, 0, partyIdshowing);
                        }
                        else {
                            if (ByElectionType == "PR/WARD") {

                                electionMap.ShowNationalByElection(2016, SelectedByElection, data, TypeShowing, 0, partyIdshowing,null,true);
                                //electionMap.ShowNational(SelectedYear, data, TypeShowing, 0, partyIdshowing);
                            }
                            else {
                                //PR/WARD/DC
                            }

                        }
                    }

                    PartyFile = data;

                    DisplayGridForParty("national", partyIdshowing);
                    showing = "national";
                    var wardid = $('#ddlWards').val();
                });

                $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
                     .done(function () {
                         // exists code
                     }).fail(function () {
                         electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, partyIdshowing);

                     })
                $(document.getElementById("HungStates")).parent().hide();
            }

            showing = "national";
            $('#ddlProvince').val("0");
        }

        //Block below changed by Dobson
        $(document.getElementById(".clsliveResults")).empty();
        $(document.getElementById(".clsliveResults")).text("LIVE RESULTS");
        //   DisplayGrid(ElectionData.PartyBallotResults)

        $('#MainContent_HiddenMapData').val(ElectionData);


    });


    //--------------------------
    if (level === "national") {
        $(document.getElementById("HungStates")).parent().show();
        // showNational(SelectedYear)

        // electionMap.ShowNational(SelectedYear, Data, electionMap.MapType.VOTES);
        //DisplayGrid(Data.PartyBallotResults)

        showing = "national";
    }
    if (level === "province") {
        $(document.getElementById("HungStates")).parent().show();
        id = $('#MainContent_HiddenProvinceID').val();

        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        showProvince(id, TypeShowing)
        $('#ddlProvince').val(id);

        showing = "province";
    }
    if (level === "munic") {
        $(document.getElementById("HungStates")).parent().show();
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        id = $('#MainContent_HeddenmunicID').val();
        showMunic(id, TypeShowing);
        showing = "munic";
    }
    if (level === "ward") {
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        id = $('#MainContent_HiddenWardID').val();
        showWard(id, TypeShowing)
        showing = "ward";
    }
    if (level === "vd") {
        document.getElementById("MainContent_lbllABEL").innerText = "" + name + " Summary Results";
        showing = "vd";
        id = $('#MainContent_HiddenVDNumber').val();
        HiddenVd = id;
        showVD(id, TypeShowing)
    }

    //-------------------------------------
    //var a = ElectionData.PartyBallotResults;


    $('#MainContent_HiddenMapData').val(ElectionData);
    //$('#ddlProvince').val("0");
    //$("#top10").empty();

    // SelectedYear=year;

    ClearFields();
    $("#ddlMunics").css("display", "none");
    $("#ddlWards").css("display", "none");
    $("#ddlVds").css("display", "none");
    $("#ddlMunics").empty();
    $("#ddlWards").empty();
    $("#ddlVds").empty();
    //$('#ddlProvince').val("0")


    //need to get a data for the selected




    RenderSizes();
    //start every thing from scratch
    //var sYear = year;


    $('#txtIDNumber').val("");


    var selected = document.getElementById("MainContent_Hiddentabselected").innerText;


}
function showNationalForClear() {

    $(".partyColumn").css("display", "none");
    //document.getElementById("partylevel").style.display = 'none';
    // $("#partylevel").css("display", "");
    //document.getElementById("partylevel").style.display = '';
    //var TagData = 'MapsJason/'+SelectedYear+'/LiteMapsNational.js?rnd=' + Math.random();
    $("#MainContent_lnkSearchbyID").css("display", "Inline");
    $("#linkclear").css("display", "none");
    $("#linkclear2").css("display", "none");
    $("#linkclear3").css("display", "none");
    $("#txtIDNumber").prop('disabled', false);
    $("#dvNoResults").css("display", "none");

    $('#ValueKey').val("");
    $('#tags').val("");
    $("#dvSearchResultsForParty").hide();

    $("#dvResultParty").empty();
    $("#top10").empty();
    if (ElectionData == null) {
        showNational(SelectedYear)
    }
    else {
        electionMap.ShowNational(SelectedYear, ElectionData, electionMap.MapType.VOTES);
        DisplayGrid(ElectionData.PartyBallotResults, ElectionData)


        //var percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
        var percetage = null;

        if (checkDevice()) {
            percetage = "<div style=\"height: 32px; padding-top: 0px; font-size: 32px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 5px; padding-top: 5px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
        }
        else {
            percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
        }

        document.getElementById("lblPecentcomplete").innerHTML = percetage; //Changed by Dobson

        //document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "% Complete";
        document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "%";
        document.getElementById("lblvdbar").innerText = ElectionData.VDsComplete + " of " + ElectionData.VDExpected + " Voting Districts completed";

        $('.wardbar').css("width", ElectionData.Perc_WardsComplete + "%");
        document.getElementById("lblwardbarPercent").innerText = ElectionData.Perc_WardsComplete + "%";
        document.getElementById("lblwardbar").innerText = ElectionData.WardsComplete + " of " + ElectionData.WardExpected + " Wards completed";

        $('.municbar').css("width", ElectionData.Perc_MunicipalityComplete + "%");
        document.getElementById("lblmunicbarPercent").innerText = ElectionData.Perc_MunicipalityComplete + "%";
        document.getElementById("lblmunicbar").innerText = ElectionData.MuncipalitiesComplete + " of " + ElectionData.MunicExpected + " Municipalities completed";

        $('.seatbar').css("width", ElectionData.Perc_SeatsComplete + "%");
        document.getElementById("lblseatbarPercent").innerText = ElectionData.Perc_SeatsComplete + "%";
        document.getElementById("lblseatbar").innerText = ElectionData.SeatsComplete + " of " + ElectionData.SeatsExpected + " Seats allocated";


    }

    var a = ElectionData.PartyBallotResults;



    $('#MainContent_HiddenMapData').val(ElectionData);
    $('#ddlProvince').val("0");
    //$("#top10").empty();

    // SelectedYear=year;

    ClearFields();
    $("#ddlMunics").css("display", "none");
    $("#ddlWards").css("display", "none");
    $("#ddlVds").css("display", "none");
    $("#ddlMunics").empty();
    $("#ddlWards").empty();
    $("#ddlVds").empty();
    $('#ddlProvince').val("0")


    //need to get a data for the selected



    showing = "national";
    RenderSizes();
    //start every thing from scratch
    var sYear = year;


    $('#txtIDNumber').val("");


    document.getElementById("MainContent_lblVd").innerText = "";
    document.getElementById("MainContent_lblWard").innerText = "";
    document.getElementById("MainContent_lblMunic").innerText = "";



    var selected = document.getElementById("MainContent_Hiddentabselected").innerText;

    if (document.getElementById("MainContent_HiddenOnOff").value == "On") {

    }

}
function showNational(year) {

    //$("#partylevel").css("display", "");
    document.getElementById("partylevel").style.display = 'none';
    SelectedYear = year;
    var file = formNationalName(year);

    var TagData = 'MapsJason/' + year + '/' + file + '.js?rnd=' + Math.random();

    $("#linkclear").css("display", "none");
    $("#linkclear2").css("display", "none");
    $("#linkclear3").css("display", "none");

    $("#txtIDNumber").prop("disabled", "false");

    $("#top10").empty();
    $("#NewGrid").empty();

    SelectedYear = year;

    $('#MainContent_HiddenYear').val(year);

    if (year == '2016') {
        $.getJSON(TagData, function (data) {

            ElectionData = data;
            electionMap.ShowNational(year, ElectionData, electionMap.MapType.VOTES);

            var a = ElectionData.PartyBallotResults;

            /////////////////////////////////
            //load the bars
            //var percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
            var percetage = null;
            if (checkDevice()) {
                percetage = "<div style=\"height: 32px; padding-top: 0px; font-size: 32px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 5px; padding-top: 5px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
            }
            else {
                percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
            }

            document.getElementById("lblPecentcomplete").innerHTML = percetage; //Changed by Dobson

            //document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "% Complete";
            document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "%";
            document.getElementById("lblvdbar").innerText = ElectionData.VDsComplete + " of " + ElectionData.VDExpected + " Voting Districts completed";

            $('.wardbar').css("width", ElectionData.Perc_WardsComplete + "%");
            document.getElementById("lblwardbarPercent").innerText = ElectionData.Perc_WardsComplete + "%";
            document.getElementById("lblwardbar").innerText = ElectionData.WardsComplete + " of " + ElectionData.WardExpected + " Wards completed";

            $('.municbar').css("width", ElectionData.Perc_MunicipalityComplete + "%");
            document.getElementById("lblmunicbarPercent").innerText = ElectionData.Perc_MunicipalityComplete + "%";
            document.getElementById("lblmunicbar").innerText = ElectionData.MuncipalitiesComplete + " of " + ElectionData.MunicExpected + " Municipalities completed";

            $('.seatbar').css("width", ElectionData.Perc_SeatsComplete + "%");
            document.getElementById("lblseatbarPercent").innerText = ElectionData.Perc_SeatsComplete + "%";
            document.getElementById("lblseatbar").innerText = ElectionData.SeatsComplete + " of " + ElectionData.SeatsExpected + " Seats allocated";


            //Block below changed by Dobson
            $(document.getElementById(".clsliveResults")).empty();
            $(document.getElementById(".clsliveResults")).text("LIVE RESULTS");
            DisplayGrid(ElectionData.PartyBallotResults, ElectionData)


            $('#MainContent_HiddenMapData').val(ElectionData);
            $('#ddlProvince').val("0");

        });
    }
    else {
        ElectionData = null;

        //Block below changed by Dobson
        $(document.getElementById(".clsliveResults")).empty();
        $(document.getElementById(".clsliveResults")).text(SelectedYear + "RESULTS");
        //document.getElementById("MainContent_lblliveresultsLabel").innerText = SelectedYear + " RESULTS";
        //get data
        $.getJSON(TagData, function (data) {
            ElectionData = data;
            //electionMap.ShowNational(2011, data, electionMap.MapType.VOTES,electionMap.MapDetailType.Normal);
            // electionMap.ShowNational(2011, ElectionData, electionMap.MapType.VOTES);


            electionMap.ShowNational(year, ElectionData, electionMap.MapType.VOTES);

            /////////////////////////////////
            //var percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
            var percetage = null;
            if (checkDevice()) {
                percetage = "<div style=\"height: 32px; padding-top: 0px; font-size: 32px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 5px; padding-top: 5px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
            }
            else {
                percetage = "<div style=\"height: 64px; padding-top: 0px; font-size: 64px; color: #0a5dab;\">" + ElectionData.Perc_VDsComplete + "%</div><div class=complete style=\"font-size: 16px; padding-top: 15px; color: #0a5dab; font-weight: bold;\">COMPLETE</div>";
            }

            document.getElementById("lblPecentcomplete").innerHTML = percetage; //Changed by Dobson

            //document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "% Complete";
            document.getElementById("lblvdbarPercent").innerText = ElectionData.Perc_VDsComplete + "%";
            document.getElementById("lblvdbar").innerText = ElectionData.VDsComplete + " of " + ElectionData.VDExpected + " Voting Districts completed";

            $('.wardbar').css("width", ElectionData.Perc_WardsComplete + "%");
            document.getElementById("lblwardbarPercent").innerText = ElectionData.Perc_WardsComplete + "%";
            document.getElementById("lblwardbar").innerText = ElectionData.WardsComplete + " of " + ElectionData.WardExpected + " Wards completed";

            $('.municbar').css("width", ElectionData.Perc_MunicipalityComplete + "%");
            document.getElementById("lblmunicbarPercent").innerText = ElectionData.Perc_MunicipalityComplete + "%";
            document.getElementById("lblmunicbar").innerText = ElectionData.MuncipalitiesComplete + " of " + ElectionData.MunicExpected + " Municipalities completed";

            $('.seatbar').css("width", ElectionData.Perc_SeatsComplete + "%");
            document.getElementById("lblseatbarPercent").innerText = ElectionData.Perc_SeatsComplete + "%";
            document.getElementById("lblseatbar").innerText = ElectionData.SeatsComplete + " of " + ElectionData.SeatsExpected + " Seats allocated";


            /////////////////////////////////

            var a = ElectionData.PartyBallotResults;


            DisplayGrid(ElectionData.PartyBallotResults, ElectionData)

            SelectedYear = year;
            //electionMap.ShowNational(SelectedYear, ElectionData, electionMap.MapType.VOTES);
            //  $("#top10").append("</tr></table>")


            $('#MainContent_HiddenMapData').val(ElectionData);
            $('#ddlProvince').val("0");

        });

    }



    ClearFields();
    $("#ddlMunics").css("display", "none");
    $("#ddlWards").css("display", "none");
    $("#ddlVds").css("display", "none");
    $("#ddlMunics").empty();
    $("#ddlWards").empty();
    $("#ddlVds").empty();
    $('#ddlProvince').val("0")


    //need to get a data for the selected



    showing = "national";
    RenderSizes();
    //start every thing from scratch
    var sYear = year;

    $('#MainContent_txtIDNumber').val("");

    $('#ValueKey').val("");
    $('#tags').val("");


    document.getElementById("MainContent_lbllABEL").innerText = "National Summary Results";


    //electionMap.ShowNational(2011, ElectionData, TypeShowing);

    // DisplayGrid(ElectionData.PartyBallotResults)

    var selected = document.getElementById("MainContent_Hiddentabselected").innerText;

    if (document.getElementById("MainContent_HiddenOnOff").value == "On") {
        //document.getElementById("MainContent_HiddenOnOff").value = "Off";
        //document.getElementById("imageOnOff").src = "Images/off.png";
        document.getElementById("partylevel").style.display = 'none';
    }

}
function ClearFields() {
    //$("#partylevel").css("display", "");
    //document.getElementById("partylevel").style.display = '';

    $("#divShowresults").empty();
    $("#dvNoResults").css("display", "none");


    // document.getElementById("dvResultsSearch").style.display = 'none';

    // partyIdshowing = "0";
    $('#MainContent_txtIDNumber').val("");

    //$('#ValueKey').val("");
    $('#searchValue').val("");


}
function showProvince(strprovinceid, type) {

    showing = "province";
    var provinceid = strprovinceid;
    var ProvinceData = null;
    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
    if (!IsByElection) {
        var file = formProvinceName(strprovinceid, SelectedYear);
        if (SelectedYear == '2021') {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        }
        else {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
        }
    }
    else//new code for byelections
    {
        var file = formProvinceName(strprovinceid, SelectedByElection);

        TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
    }

    $.getJSON(TagData, function (data) {
        ProvinceData = data;

        if (partyIdshowing == "0") {

            DisplayGrid(ProvinceData.PartyBallotResults, ProvinceData)
            if (!IsByElection) {
                electionMap.ShowProvince(SelectedYear, provinceid, data, type);
            }
            else {
                
                if (ByElectionType == "WARD")
                {
                    electionMap.ShowProvinceByElection(2016, SelectedByElection, provinceid, data, type);
                }
                else
                {
                    if (ByElectionType == "PR/WARD") {
                        electionMap.ShowProvinceByElection(2016, SelectedByElection, provinceid, data, type, null, null, true);
                        //electionMap.ShowProvince(2016, provinceid, data, type);
                    }
                    else
                    {

                    }                   
                }
            }

            document.getElementById("lblLevel").innerText = GetProvinceName(parseInt(provinceid));
            $(document.getElementById("HungStates")).parent().show();

        }
        else {
            //new code----------
            $(document.getElementById("HungStates")).parent().hide();
            var file = formPartyName(partyIdshowing, SelectedYear);

            var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'

            if (!IsByElection) {
                if (SelectedYear == '2016') {
                    TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
                }
            }
            else {
                file = formPartyName(partyIdshowing, SelectedByElection);
                TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
            }


            $.getJSON(TagData, function (data) {

                var ProvinceParty = data;
                PartyFile = data;
                var provindex = 0;
                var bexist = false;
                for (i = 0; i < ProvinceParty.ProvinceResults.length; i++) {
                    if (ProvinceParty.ProvinceResults[i].ProvinceID == strprovinceid) {
                        provindex = i;
                        bexist = true;
                    }
                }

                if (bexist == true) {

                    DisplayMunicsPerProvincePartyGrid(strprovinceid, partyIdshowing)
                    if (!IsByElection) {
                        electionMap.ShowProvince(SelectedYear, strprovinceid, ProvinceParty.ProvinceResults[provindex], type, partyIdshowing);
                    }
                    else {
                        if (ByElectionType == 'WARD')
                        {
                            electionMap.ShowProvinceByElection(2016, SelectedByElection, strprovinceid, ProvinceParty.ProvinceResults[provindex], 2, partyIdshowing);
                        }
                        else
                        {
                            if (ByElectionType == "PR/WARD") {
                                electionMap.ShowProvinceByElection(2016, SelectedByElection, strprovinceid, ProvinceParty.ProvinceResults[provindex], type, partyIdshowing, null, true);
                                //electionMap.ShowProvince(2016, strprovinceid, ProvinceParty.ProvinceResults[provindex], type, partyIdshowing);
                            }
                            else
                            {

                            }
                        }
                        
                    }
                }
                else {
                    $("#NewGrid").empty();
                    electionMap.ShowProvince(SelectedYear, strprovinceid, {}, type, partyIdshowing);
                    $(document.getElementById("HungStates")).parent().hide();
                }


            });

            if (!IsByElection) {
                $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
                 .done(function () {
                     // exists code
                 }).fail(function () {
                     $("#NewGrid").empty();
                     electionMap.ShowProvince(SelectedYear, strprovinceid, {}, type, partyIdshowing);
                     $(document.getElementById("HungStates")).parent().hide();
                 })
            }
            else {

                $.getJSON('MapsJason/' + SelectedByElection + '/' + file + '.js')
             .done(function () {
                 // exists code
             }).fail(function () {

                 if (ByElectionType == "WARD") {
                     electionMap.ShowProvinceByElection(2016, SelectedByElection, strprovinceid, {}, type, partyIdshowing);
                 }
                 else {
                     if (ByElectionType == "PR/WARD") {
                         electionMap.ShowProvinceByElection(2016, SelectedByElection, strprovinceid, {}, type, partyIdshowing, null, true);
                         //electionMap.ShowProvince(2016, provinceid, ProvinceParty.ProvinceResults[wardindex], TypeShowing, partyId);
                     }
                     else {
                         //PR/WARD/DC
                     }
                 }
                 $(document.getElementById("HungStates")).parent().hide();
             })


            }


            // }
            showing = "province";
            //----------------

            /*old
            electionMap.ShowProvince(SelectedYear, provinceid, data, type, partyIdshowing);

            DisplayMunicsPerProvincePartyGrid(provinceid, partyIdshowing);*/
            $(document.getElementById("HungStates")).parent().hide();
            $('#tags').val(GetAbrivation(partyIdshowing));
        }
        //var level = electionMap.getPreviousLevel();

        $("#ddlProvince").val(strprovinceid);
        PopulateMunicsFromMapDropDown(ProvinceData)


    });

    $('#MainContent_HiddenProvinceID').val(strprovinceid)
    //document.getElementById("MainContent_HiddenProvinceID").value = provinceid;

}

function showMunic(strmunicId, type) {

    showing = "munic";
    var municId = strmunicId;
    //electionMap.showMunic($("#year").val(), municId);
    var NewMunicData = null;
    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
    if (!IsByElection) {

        var file = formMunicName(municId, SelectedYear);

        if (SelectedYear == '2016') {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        }
        else {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
        }

    }
    else {
        var file = formMunicName(municId, SelectedByElection);

        TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
    }

    $.getJSON('MapsJason/HistoryYears/M' + strmunicId + '.js', function (data) {
        MunicHistoryYears = data;
    });

    $.getJSON(TagData, function (d) {
        var NewMunicData = d;
        MunicData = d;
        var municid = strmunicId;

        if (partyIdshowing == "0") {
            document.getElementById("lblLevel").innerText = NewMunicData.Municipality;
            DisplayGrid(NewMunicData.PartyBallotResults, NewMunicData);
            if (!IsByElection) {
                electionMap.showMunic(SelectedYear, municId, d, type);
            }
            else {
                if (ByElectionType == "WARD")
                {
                    electionMap.showMunicByElection(2016, SelectedByElection, municId, d, type);
                }
                else
                {
                    if(ByElectionType=="PR/WARD")
                    {
                        electionMap.showMunicByElection(2016, SelectedByElection, municId, d, type, null, null, true);
                        //electionMap.showMunic(2016, municId, d, type);
                    }
                    else
                    {

                    }
                }
                
            }

            $(document.getElementById("HungStates")).parent().show();

        }
        else {
            //electionMap.showMunic(SelectedYear, municId, d, type, partyIdshowing);
            // DisplayWardsPerMunicPartyGrid(municid, partyIdshowing)
            //2017-07-13
            var Exist = false;
            for (var z = 0; z < d.WardResults.length; z++) {
                for (var y = 0; y < d.WardResults[z].PartyBallotResults.length; y++) {
                    if (d.WardResults[z].PartyBallotResults[y].ID == partyIdshowing) {
                        /// a = ElectionMunicData.WardResults[z].PartyBallotResults[y];
                        Exist = true;
                    }
                }
            }
            //for the blank party map
            if (Exist == true) {
                if (!IsByElection) {
                    electionMap.showMunic(SelectedYear, municId, d, type, partyIdshowing);
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        electionMap.showMunicByElection(2016, SelectedByElection, municId, d, type, partyIdshowing);
                    }
                    else
                    {
                        if(ByElectionType=="PR/WARD")
                        {
                            electionMap.showMunicByElection(2016, SelectedByElection, municId, d, type, partyIdshowing,null,true);
                            //electionMap.showMunic(2016, municId, d, type, partyIdshowing);
                        }
                        else
                        {

                        }
                    }
                    
                }

                DisplayWardsPerMunicPartyGridforObject(d, partyIdshowing);
            }
            else {
                $(document.getElementById("HungStates")).parent().hide();

                if (!IsByElection) {
                    electionMap.showMunic(SelectedYear, municId, {}, type, partyIdshowing);
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        electionMap.showMunicByElection(2016, SelectedByElection, municId, {}, type, partyIdshowing);
                    }
                    else
                    {
                        if(ByElectionType=="PR/WARD")
                        {
                            electionMap.showMunicByElection(2016, SelectedByElection, municId, {}, type, partyIdshowing,null,true);
                            //electionMap.showMunic(2016, municId, {}, type, partyIdshowing);
                        }
                        else
                        {

                        }
                    }
                    
                }

            }
            $(document.getElementById("HungStates")).parent().hide();
            $('#tags').val(GetAbrivation(partyIdshowing));
        }

        $("#ddlMunics").val(municid);
        PopulateWardsDropDownFromMap(NewMunicData);

        //var level = electionMap.getPreviousLevel();
    });
    if (!IsByElection) {
        $.getJSON(TagData)
               .done(function () {
                   // exists code
               }).fail(function () {
                   //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
                   var provId = $('#MainContent_HiddenProvinceID').val();
                   showProvince(provId, type)
                   $(document.getElementById("HungStates")).parent().hide();
               })
    }

}
function showMunicwithControl(strmunicId) {
    showing = "munic";
    RenderSizes();

    $('.partyColumn').css("display", "none");
    $(document.getElementById("dvSearchResultsForParty")).hide();
    $(document.getElementById("HungStates")).parent().show();

    var municId = document.getElementById(strmunicId).value;
    var NewMunicData = null;

    municId = $('#MainContent_HiddenUserMunicID').val();

    var file = formMunicName(municId, SelectedYear);
    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
    if (SelectedYear == '2016') {
        TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
    }

    $.getJSON(TagData, function (data) {

        NewMunicData = data;
        MunicData = data;

        document.getElementById("lblLevel").innerText = MunicData.Municipality;
        LoadStatsBars(MunicData);
        electionMap.ProvinceID = $('#MainContent_HiddenUserProvinceID').val();
        electionMap.MunicID = municId;
        // electionMap.WardId = wardId
        electionMap.VDNumber = document.getElementById("MainContent_lblVd").innerText;
        electionMap.ProvinceNameCurrent = GetProvinceName(parseInt(electionMap.ProvinceID));
        electionMap.MunicNameCurrent = document.getElementById("MainContent_lblMunic").innerText;
        // electionMap.WardNameCurrent = wardId;
        electionMap.VDNameCurrent = document.getElementById("MainContent_lblVd").innerText;

        electionMap.showMunic(SelectedYear, municId, data, electionMap.MapType.VOTES);
        //MunicData = data;
        //var level = electionMap.getPreviousLevel();

        DisplayGrid(NewMunicData.PartyBallotResults, NewMunicData)

        $("#ddlMunics").val(municId);
        PopulateWardsDropDownFromMap(NewMunicData);
    });
    $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
           .done(function () {
               // exists code
           }).fail(function () {
               //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
               var provId = $('#MainContent_HiddenUserProvinceID').val();
               showProvince(provId, type)
           })

    document.getElementById("MainContent_lbllABEL").innerText = "" + document.getElementById("MainContent_lblMunic").innerText + " Summary Results";

    var provinceid = document.getElementById("MainContent_HiddenUserProvinceID").value

}

function showWardwithControl(strwardId) {


    $(document.getElementById("HungStates")).parent().hide();
    showing = "ward";
    RenderSizes();
    partyIdshowing = "0";
    $('.partyColumn').css("display", "none");
    $(document.getElementById("dvSearchResultsForParty")).hide();

    var wardId = document.getElementById(strwardId).innerText
    //electionMap.showWard($("#year").val(), wardId);
    document.getElementById("MainContent_lbllABEL").innerText = "" + wardId + " Summary Results";
    //------------------------------

    //---------------------------------
    showWardForUser(wardId, 2)
    showing = "ward";
}

function showVD(id, type) {
    currentMap = "vd"
    currentID = id;
    var wardindex = 0;
    showing = "vd";

    //var municId = $('#ddlMunics').val();
    //var wardid = $('#ddlWards').val();

    var wardid = $('#MainContent_HiddenWardID').val();//$('#ddlWards').val();
    var municId = $('#MainContent_HeddenmunicID').val();

    
    // $('#MainContent_HiddenVDNumber').val(id);
    id = $('#MainContent_HiddenVDNumber').val();

    var file = formMunicName(municId, SelectedYear);



    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'

    if (!IsByElection) {

        var file = formMunicName(municId, SelectedYear);

        if (SelectedYear == '2016') {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        }
        else {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
        }
        $.getJSON('MapsJason/HistoryYears/VD' + id + '.js', function (data) {
            VDHistoryYears = data;
        });

    }
    else {
        var file = formMunicName(municId, SelectedByElection);

        TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
    }

    $.getJSON('MapsJason/HistoryYears/VD' + id + '.js', function (data) {
        VDHistoryYears = data;
    });
    var MunicData = null;

    $.getJSON(TagData, function (data) {
        MunicData = data;
        document.getElementById("MainContent_lbllABEL").innerText = "" + id + " Summary Results";

        for (i = 0; i < MunicData.WardResults.length; i++) {
            if (wardid == MunicData.WardResults[i].WardID) {
                wardindex = i;
            }
        }
        var vdNumber = id;
        var vdindex = 0
        for (i = 0; i < MunicData.WardResults[wardindex].VotingDistrictResults.length; i++) {
            if (vdNumber == MunicData.WardResults[wardindex].VotingDistrictResults[i].VotingDistrictID) {
                vdindex = i;
            }
        }
        a = MunicData.WardResults[wardindex].VotingDistrictResults[vdindex].PartyBallotResults;

        //electionMap.showVD(2011, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, partyIdshowing);

        if (partyIdshowing == "0") {
            if (!IsByElection) {
                electionMap.showVD(SelectedYear, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type);
            }
            else {
                if (ByElectionType == "WARD")
                {
                    electionMap.showVDByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type);
                }
                else
                {
                    if(ByElectionType=="PR/WARD")
                    {
                        electionMap.showVDByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type,null,null,true);
                        //electionMap.showVD(2016, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type);
                    }
                    else
                    {
                        //PR/WARD/DC
                    }
                }                

            }

            DisplayGrid(a, data);
        }
        else {

            var bexist = false;

            for (var z = 0; z < data.WardResults.length; z++) {

                if (data.WardResults[z].WardID == wardid) {
                    for (var y = 0; y < data.WardResults[z].VotingDistrictResults.length; y++) {

                        if (data.WardResults[z].VotingDistrictResults[y].VotingDistrictID == vdNumber) {
                            for (var r = 0; r < data.WardResults[z].VotingDistrictResults[y].PartyBallotResults.length; r++) {

                                if (data.WardResults[z].VotingDistrictResults[y].PartyBallotResults[r].ID == partyIdshowing) {

                                    bexist = true;
                                }
                            }

                        }

                    }

                }

            }
            if (bexist == true) {
                if (!IsByElection) {
                    electionMap.showVD(SelectedYear, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, partyIdshowing);
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        electionMap.showVDByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, partyIdshowing);
                    }
                    else
                    {
                        if (ByElectionType == "PR/WARD")
                        {
                            electionMap.showVDByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, partyIdshowing,null,true);
                            //electionMap.showVD(2016, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, partyIdshowing);
                        }
                        else
                        {
                            //PR/WARD/DC
                        }
                        
                    }
                    
                }
                showing = "vd";
                DisplaySingleVDsPerWardPartyGrid(wardid, id, partyIdshowing);
            }
            else {
                if (!IsByElection)
                {
                    electionMap.showVD(SelectedYear, id, {}, type, partyIdshowing);
                }
                else
                {
                    if (ByElectionType == "WARD") {
                        electionMap.showVDByElection(2016, SelectedByElection, id, {}, type, partyIdshowing);
                    }
                    else {
                        if (ByElectionType == "PR/WARD") {
                            electionMap.showVDByElection(2016, SelectedByElection, id, {}, type, partyIdshowing, null, true);
                            //electionMap.showVD(2016, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, partyIdshowing);
                        }
                        else {
                            //PR/WARD/DC
                        }

                    }
                }
                $(document.getElementById("HungStates")).parent().hide();
            }

            //DisplayVDsPerWardPartyGrid(wardid, partyIdshowing)
            $('#tags').val(GetAbrivation(partyIdshowing));
        }
        $("#ddlVds").val(id);
    });
    if (!IsByElection) {
        $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
              .done(function () {
                  // exists code
              }).fail(function () {
                  //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
                  var provId = $('#MainContent_HiddenProvinceID').val();
                  showProvince(provId, type)
              })
    }
}
function showVDWithControl() {
    currentMap = "vd"

    $('.partyColumn').css("display", "none");
    $(document.getElementById("dvSearchResultsForParty")).hide();
    $(document.getElementById("HungStates")).parent().hide();
    document.getElementById("MainContent_lbllABEL").innerText = "" + document.getElementById("MainContent_lblVd").innerText + " Summary Results";

    // var SelectedYear = $('#MainContent_HiddenYear').val();


    //var provid = $('#MainContent_HiddenUserProvinceID').val();
    var municId = $('#MainContent_HiddenUserMunicID').val();

    var file = formMunicName(municId, SelectedYear);
    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
    if (SelectedYear == '2016') {
        TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
    }

    if (IsByElection)
    {
        file = formMunicName(municId, SelectedByElection);
        TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
    }

    $.getJSON(TagData, function (data) {

        var wardindex = 0;
        var vdindex = 0
        var MunicData = data;
        var wardid = document.getElementById("MainContent_lblWard").innerText
        var vdNumber = document.getElementById("MainContent_lblVd").innerText;

        for (i = 0; i < MunicData.WardResults.length; i++) {
            if (wardid == MunicData.WardResults[i].WardID) {
                wardindex = i;
            }
        }

        for (i = 0; i < MunicData.WardResults[wardindex].VotingDistrictResults.length; i++) {
            if (vdNumber == MunicData.WardResults[wardindex].VotingDistrictResults[i].VotingDistrictID) {
                vdindex = i;
            }
        }

        electionMap.ProvinceID = $('#MainContent_HiddenUserProvinceID').val();
        electionMap.MunicID = $('#MainContent_HiddenUserMunicID').val();
        electionMap.WardId = wardid
        electionMap.VDNumber = vdNumber
        electionMap.ProvinceNameCurrent = GetProvinceName(parseInt(electionMap.ProvinceID));
        electionMap.MunicNameCurrent = document.getElementById("MainContent_lblMunic").innerText;
        electionMap.WardNameCurrent = wardid;
        electionMap.VDNameCurrent = vdNumber;

        //$('#MainContent_HiddenVDNumber').val(vdNumber);

        if (!IsByElection)
        {
            electionMap.showVD(SelectedYear, vdNumber, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], electionMap.MapType.VOTES);

        }
        else
        {
            if (ByElectionType == "WARD") {
                electionMap.showVDByElection(2016, SelectedByElection, vdNumber, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type);
            }
            else {
                if (ByElectionType == "PR/WARD") {
                    electionMap.showVDByElection(2016, SelectedByElection, vdNumber, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type, null, null, true);
                    //electionMap.showVD(2016, id, MunicData.WardResults[wardindex].VotingDistrictResults[vdindex], type);
                }
                else {
                    //PR/WARD/DC
                }
            }
        }

        
        a = MunicData.WardResults[wardindex].VotingDistrictResults[vdindex].PartyBallotResults;

        DisplayGrid(a, MunicData);

    });
    showing = "vd";
    if (!IsByElection)
    {
        $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
        .done(function () {
            // exists code
        }).fail(function () {
            //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
            var provId = $('#MainContent_HiddenUserProvinceID').val();
            showProvince(provId, type)
        })
    }
    else
    {
        $.getJSON('MapsJason/' + SelectedByElection + '/' + file + '.js')
        .done(function () {
            // exists code
        }).fail(function () {
            //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
            var provId = $('#MainContent_HiddenUserProvinceID').val();
            showProvince(provId, type)
        })
    }
   

    

}
var wardid = 0;
function showWard(id, type) {
    currentMap = "ward"
    currentID = id;
    wardid = id;

    $(document.getElementById("HungStates")).parent().hide();

    showing = "ward";
    var wardId = id
    //electionMap.showWard($("#year").val(), wardId);
    var municid = $('#MainContent_HeddenmunicID').val();

    document.getElementById("MainContent_HiddenWardID").value = wardId;

    var provinceid = document.getElementById("MainContent_HiddenProvinceID").value
    var file = formMunicName(municid, SelectedYear);

    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'

    if (!IsByElection) {

        var file = formMunicName(municid, SelectedYear);

        if (SelectedYear == '2016') {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
        }
        else {
            TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
        }

        $.getJSON('MapsJason/HistoryYears/WD'+ wardid+'.js', function (data) {
            WardHistoryYears = data;
        });
        $.getJSON('MapsJason/HistoryYears/WDVDs' + wardid + '.js', function (data) {
            VdsPerWardHistoryYears = data;
        });

    }
    else {
        var file = formMunicName(municid, SelectedByElection);

        TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
    }


    $.getJSON(TagData, function (data) {

        var MunicData = null;
        MunicData = data;
        var wardindex = 0;
        bwardexist = false;
        for (i = 0; i < MunicData.WardResults.length; i++) {
            if (MunicData.WardResults[i].WardID == wardId) {
                wardindex = i;
                bwardexist = true;
            }
        }

        //var level = electionMap.getPreviousLevel();
        //electionMap.showWard(2011, wardId, MunicData.WardResults[wardindex], electionMap.MapType.VOTES,undefined);
        if (partyIdshowing == "0") {
            if (!IsByElection) {
                if (bwardexist) {
                    electionMap.showWard(SelectedYear, wardId, MunicData.WardResults[wardindex], type);
                    DisplayGrid(MunicData.WardResults[wardindex].PartyBallotResults, MunicData);
                }
                else {
                    electionMap.showMunic(SelectedYear, municid, MunicData, type);
                    DisplayGrid(MunicData.PartyBallotResults, MunicData)
                }
            }
            else {
                if (ByElectionType == "WARD")
                {
                    electionMap.showWardByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex], type);
                }
                else
                {
                    if(ByElectionType=="PR/WARD")
                    {
                        electionMap.showWardByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex], type,null,null,true);
                        //electionMap.showWard(2016, wardId, MunicData.WardResults[wardindex], type);
                    }
                    else
                    {
                        //PR/WARD/DC
                    }
                }
                
                DisplayGrid(MunicData.WardResults[wardindex].PartyBallotResults, MunicData);
            }

            //DisplayGrid(MunicData.PartyBallotResults, MunicData)

        }
        else {

            var bexist = false;

            for (var z = 0; z < MunicData.WardResults.length; z++) {

                if (MunicData.WardResults[z].WardID == wardId) {
                    for (var y = 0; y < MunicData.WardResults[z].VotingDistrictResults.length; y++) {

                        for (var r = 0; r < MunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults.length; r++) {
                            if (MunicData.WardResults[z].VotingDistrictResults[y].PartyBallotResults[r].ID == partyIdshowing) {

                                bexist = true;
                            }
                        }
                    }
                }

            }
            if (bexist == true) {
                //old code
                if (!IsByElection) {
                    electionMap.showWard(SelectedYear, wardId, MunicData.WardResults[wardindex], type, partyIdshowing);
                }
                else {
                    if (ByElectionType == "WARD")
                    {
                        electionMap.showWardByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex], type, partyIdshowing);
                    }
                    else
                    {
                        if (ByElectionType == "PR/WARD")
                        {
                            electionMap.showWardByElection(2016, SelectedByElection, id, MunicData.WardResults[wardindex], type, partyIdshowing,null,true);
                            //electionMap.showWard(2016, wardId, MunicData.WardResults[wardindex], type, partyIdshowing);
                        }
                        else
                        {

                        }
                    }
                   
                }

                DisplayVDsPerWardPartyGrid(id, partyIdshowing)
            }
            else {
                if (!IsByElection) {
                    electionMap.showWard(SelectedYear, wardId, {}, type, partyIdshowing);
                }
                else
                {
                    if (ByElectionType == "WARD") {
                        electionMap.showWardByElection(2016, SelectedByElection, id, {}, type, partyIdshowing);
                    }
                    else {
                        if (ByElectionType == "PR/WARD") {
                            electionMap.showWardByElection(2016, SelectedByElection, id, {}, type, partyIdshowing, null, true);
                            //electionMap.showWard(2016, wardId, MunicData.WardResults[wardindex], type, partyIdshowing);
                        }
                        else {

                        }
                    }
                }
                $(document.getElementById("HungStates")).parent().hide();
            }
            $('#tags').val(GetAbrivation(partyIdshowing));

        }

        $("#ddlWards").val(wardId);
        PopulateVDDropDownFromMap(MunicData.WardResults[wardindex])
    });
    $.getJSON(TagData)
          .done(function () {
              // exists code
          }).fail(function () {
              //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
              var provId = $('#MainContent_HiddenProvinceID').val();
              showProvince(provId, type)
          })

}
function showWardForUser(id, type) {
    currentMap = "ward"
    currentID = id;
    wardid = id;

    showing = "ward";
    var wardId = id
    $(document.getElementById("HungStates")).parent().hide();
    //electionMap.showWard($("#year").val(), wardId);
    var municid = $('#MainContent_HiddenUserMunicID').val();

    document.getElementById("MainContent_HiddenWardID").value = wardId;

    var provinceid = $('#MainContent_HiddenUserProvinceID').val();// document.getElementById("MainContent_HiddenUserProvinceID").value
    var file = formMunicName(municid, SelectedYear);

    var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
    if (SelectedYear == '2016') {
        TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
    }

    $.getJSON(TagData, function (data) {

        var MunicData = data;
        var wardindex = 0;
        for (i = 0; i < MunicData.WardResults.length; i++) {
            if (MunicData.WardResults[i].WardID == wardId) {
                wardindex = i;
            }
        }

        electionMap.ProvinceID = $('#MainContent_HiddenUserProvinceID').val();
        electionMap.MunicID = $('#MainContent_HiddenUserMunicID').val();
        electionMap.WardId = wardId
        electionMap.VDNumber = document.getElementById("MainContent_lblVd").innerText;
        electionMap.ProvinceNameCurrent = GetProvinceName(parseInt(electionMap.ProvinceID));
        electionMap.MunicNameCurrent = document.getElementById("MainContent_lblMunic").innerText;
        electionMap.WardNameCurrent = wardId;
        electionMap.VDNameCurrent = document.getElementById("MainContent_lblVd").innerText;

        //var level = electionMap.getPreviousLevel();
        //electionMap.showWard(2011, wardId, MunicData.WardResults[wardindex], electionMap.MapType.VOTES,undefined);
        if (partyIdshowing == "0") {
            electionMap.showWard(SelectedYear, wardId, MunicData.WardResults[wardindex], type);
            DisplayGrid(MunicData.WardResults[wardindex].PartyBallotResults, MunicData);
        }
        else {
            electionMap.showWard(SelectedYear, wardId, MunicData.WardResults[wardindex], type, partyIdshowing);
            DisplayVDsPerWardPartyGrid(id, partyIdshowing)
        }

        $("#ddlWards").val(wardId);
        PopulateVDDropDownFromMap(MunicData.WardResults[wardindex])
    });
    $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
         .done(function () {
             // exists code
         }).fail(function () {
             //electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
             var provId = $('#MainContent_HiddenUserProvinceID').val();
             showProvince(provId, type)
         })

}
function showPartyView(PartyID) {
    //showing = "party";
    var partyId = PartyID;
    $("#NewGrid").empty();

    DisplayGridForParty("national", partyId);
}
function showPartySearchView() {
    ClearFields();

    if (document.getElementById("ValueKey").value != "") {

        var partyId = document.getElementById("ValueKey").value
        if ($('#ddlProvince').val() == 0) {
            showPartyView(partyId)
            $('#ddlMunics').empty();
            $('#ddlWards').empty();
        }
        if ($('#ddlMunics').val() == "0" && $('#ddlProvince').val() != 0) {
            DisplayMunicsPerProvincePartyGrid($('#ddlProvince').val(), partyId)
        }
        if ($('#ddlMunics').val() != "0" && $('#ddlWards').val() == "0") {
            DisplayWardsPerMunicPartyGrid($('#ddlMunics').val(), partyId)
        }
        if ($('#ddlWards').val() != "0" && $('#ddlProvince').val() != 0 && $('#ddlMunics').val() != "0") {
            DisplayVDsPerWardPartyGrid($('#ddlWards').val(), partyId)
        }
    }
    else {
        alert("Search Party");
        return false;
    }


}

function showPartyViewById(PartyId) {
    ////30 oct
    //if (ElectionData.ProvinceResults == null || ElectionData.ProvinceResults == {})
    //{
    //    return;
    //}   
    
    $('#tags').text("");
    ClearFields();
    $("#NewGrid").empty();

    //if ($(window).width() < 1438) {
    $("#dvSponsors").hide();
    $("#dvbyElectionstopbar").hide();
    // }



    partyIdshowing = PartyId;




    var partyId = PartyId
    $('.partyColumn').css("display", "block");
    if ($(window).width() < 600) {
        //
        $('.mobile-pin-visible').css("display", "block");
    }
    else {
        // $('.partyColumn').css("display", "none");
        $('.mobile-pin-visible').css("display", "none");
    }

    $(document.getElementById("dvSearchResultsForParty")).show();
    $(document.getElementById("HungStates")).parent().hide();
    document.getElementById("partyattop").src = "Party_Images/" + GetImage(PartyId);

    var Abbr = GetAbrivation(PartyId);
    //var short = truncate.apply(Abbr, [3, false]);
    // myString.substring(0, length);
    document.getElementById("lblpartytoplabel").innerText = Abbr.substring(0, 8);

    $("#tags").val(Abbr);

    //document.getElementById("tags").innerText = Abbr;

    $("#linkclear2").css("display", "Inline");

    $('#tags').text(GetAbrivation(PartyId))


    // $("#partyattop").css("src", ' Party_Images/' + GetImage(PartyId));
    document.getElementById("lblLevel").innerText = "South Africa";

    LoadStatsBars(ElectionData);

    if (showing == "national") {

        var file = formPartyName(PartyId, SelectedYear);

        //formPartyName

        var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'

        if (!IsByElection) {
            if (SelectedYear == '2016') {
                TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
            }
        }
        else {
            file = formPartyName(PartyId, SelectedByElection);
            TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
        }




        var response = $.getJSON(TagData, function (data) {

            PartyFile = data;
            DisplayGridForParty("national", PartyId);
            if (!IsByElection) {
                electionMap.ShowNational(SelectedYear, data, TypeShowing, 0, PartyId);
            }
            else//by elections
            {
                if (ByElectionType == "WARD")
                {
                    electionMap.ShowNationalByElection(2016, SelectedByElection, data, TypeShowing, PartyId);
                }
                else
                {
                    if (ByElectionType == "PR/WARD")
                    {
                        electionMap.ShowNationalByElection(2016, SelectedByElection, data, TypeShowing, PartyId,null,true);
                        //electionMap.ShowNational(2016, data, TypeShowing, 0, PartyId);
                    }
                    else
                    {
                        //PR/WARD/DC
                    }
                }
                
            }

            showing = "national";
            var wardid = $('#ddlWards').val();
        });

        if (!IsByElection) {
            $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
             .done(function () {
                 // exists code
             }).fail(function () {
                 electionMap.ShowNational(SelectedYear, {}, TypeShowing, 0, PartyId);
                 $(document.getElementById("HungStates")).parent().hide();
             })
        }
        else {
            $.getJSON('MapsJason/' + SelectedByElection + '/' + file + '.js')
            .done(function () {
                // exists code
            }).fail(function () {

                if (ByElectionType == "WARD") {
                    electionMap.ShowNationalByElection(2016, SelectedByElection, {}, TypeShowing, PartyId);
                }
                else {
                    if (ByElectionType == "PR/WARD") {

                        electionMap.ShowNationalByElection(2016, SelectedByElection, {}, TypeShowing, PartyId,null,true);
                        //electionMap.ShowNational(2016, {}, TypeShowing, 0, PartyId);
                    }
                    else {
                        //PR/WARD/DC
                    }
                }
               
                $(document.getElementById("HungStates")).parent().hide();
               
            })
        }

        var newone = response;


        //electionMap.ShowNational(SelectedYear, ElectionData, TypeShowing, electionMap.nationalDetail, PartyId);


    }
    if (showing == "province") {


        //if (document.getElementById("MainContent_HiddenOnOff").value == "On") {
        var provinceid = $('#ddlProvince').val();
        $('#MainContent_HiddenProvinceID').val(provinceid);
        showing = "province";
        var ProvinceData = null;

        var file = formPartyName(partyId, SelectedYear);

        // document.getElementById("lblLevel").innerText = GetProvinceName(provinceid);
        var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
        if (!IsByElection) {
            if (SelectedYear == '2016') {
                TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
            }
        }
        else {
            var file = formPartyName(partyId, SelectedByElection);
            TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();
        }


        $.getJSON(TagData, function (data) {

            var ProvinceParty = data;
            PartyFile = data;
            var wardindex = 0;
            for (i = 0; i < ProvinceParty.ProvinceResults.length; i++) {
                if (ProvinceParty.ProvinceResults[i].ProvinceID == provinceid) {
                    wardindex = i;
                }
            }

            if (!IsByElection) {
                electionMap.ShowProvince(SelectedYear, provinceid, ProvinceParty.ProvinceResults[wardindex], TypeShowing, partyId);
            }
            else {
                
                if (ByElectionType == "WARD") {
                    electionMap.ShowProvinceByElection(2016, SelectedByElection, provinceid, ProvinceParty.ProvinceResults[wardindex], TypeShowing, partyId);
                }
                else {
                    if (ByElectionType == "PR/WARD") {
                        electionMap.ShowProvinceByElection(2016, SelectedByElection, provinceid, ProvinceParty.ProvinceResults[wardindex], TypeShowing, partyId,null,true);
                        //electionMap.ShowProvince(2016, provinceid, ProvinceParty.ProvinceResults[wardindex], TypeShowing, partyId);
                    }
                    else {
                        //PR/WARD/DC
                    }
                }
            }

            DisplayMunicsPerProvincePartyGrid($('#ddlProvince').val(), partyId)

        });

        if (!IsByElection) {
            $.getJSON('MapsJason/' + SelectedYear + '/' + file + '.js')
           .done(function () {
               // exists code
           }).fail(function () {
               electionMap.ShowProvince(SelectedYear, provinceid, {}, TypeShowing, PartyId);
               $(document.getElementById("HungStates")).parent().hide();
           })
        }
        else {

            $.getJSON('MapsJason/' + SelectedByElection + '/' + file + '.js')
         .done(function () {
             // exists code
         }).fail(function () {

             if (ByElectionType == "WARD") {
                 electionMap.ShowProvinceByElection(2016, SelectedByElection, provinceid, {}, TypeShowing, partyId);
             }
             else {
                 if (ByElectionType == "PR/WARD") {
                     electionMap.ShowProvinceByElection(2016, SelectedByElection, provinceid, {}, TypeShowing, partyId, null, true);
                     //electionMap.ShowProvince(2016, provinceid, ProvinceParty.ProvinceResults[wardindex], TypeShowing, partyId);
                 }
                 else {
                     //PR/WARD/DC
                 }
             }
             $(document.getElementById("HungStates")).parent().hide();
            
         })

           
        }

        // }
        showing = "province";
    }
    if (showing == "munic") {

        //if (document.getElementById("MainContent_HiddenOnOff").value == "On") {
        var municid = $('#MainContent_HeddenmunicID').val();// $('#ddlMunics').val();
        showMunic(municid, TypeShowing)
        $("#NewGrid").empty();
        //}
        //DisplayWardsPerMunicPartyGrid(municid, partyId)
        $("#NewGrid").empty();
        document.getElementById("lblLevel").innerText = "South Africa";
        showing = "munic";
    }
    if (showing == "ward") {

        $(document.getElementById("HungStates")).parent().hide();
        //if (document.getElementById("MainContent_HiddenOnOff").value == "On") {
        var wardid = $('#MainContent_HiddenWardID').val();//$('#ddlWards').val();
        var municid = $('#MainContent_HeddenmunicID').val();

        $('#ddlWards').val(wardid);
        $('#ddlMunics').val(municid);


        var file = formMunicName(municid, SelectedYear);

        var TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js'
        if (!IsByElection) {
            if (SelectedYear == '2016') {
                TagData = 'MapsJason/' + SelectedYear + '/' + file + '.js?rnd=' + Math.random();
            }
        }
        else {
            file = formMunicName(municid, SelectedByElection);
            TagData = 'MapsJason/' + SelectedByElection + '/' + file + '.js?rnd=' + Math.random();

        }



        $.getJSON(TagData, function (data) {

            MunicData = data;
            // var municid = strmunicId;
            showWard(wardid, TypeShowing)
            $("#NewGrid").empty();
        });
        //}

        DisplayVDsPerWardPartyGrid(wardid, partyId)
        // $("#NewGrid").empty();
        showing = "ward";
    }
    if (showing == "vd") {
        $(document.getElementById("HungStates")).parent().hide();
        var vd = $('#MainContent_HiddenVDNumber').val();//$('#ddlVds').val();
        vd = HiddenVd;
        $('#ddlVds').val(vd);
        $("#NewGrid").empty();
        showVD(vd, TypeShowing)
        // }
        // $("#NewGrid").empty();
        showing = "vd";
    }

    if (document.getElementById("MainContent_HiddenOnOff").value == "On") {
        //document.getElementById("MainContent_HiddenOnOff").value = "Off";
        //document.getElementById("imageOnOff").src = "Images/off.png";
        document.getElementById("partylevel").style.display = 'none';
    }

    showPartyNameById(PartyId); //Added by dobson
    //    showPartyMap(PartyId);
    $(document.getElementById("dvSearchResultsForParty")).show();
    $(document.getElementById("HungStates")).parent().hide();

    document.getElementById("lblLevel").innerText = "South Africa";
    //LoadStatsBars(ElectionData);
    //  initAutoComplete();
}

function showMapRow(itemID) {

    if (document.getElementById("MainContent_HiddenOnOff").value == "Off") {
        document.getElementById("imageOnOff").src = "Images/on.png"
        document.getElementById("MainContent_HiddenOnOff").value = "On";
        document.getElementById("partylevel").style.display = 'none';

    }
    else {
        document.getElementById("MainContent_HiddenOnOff").value = "Off";
        document.getElementById("imageOnOff").src = "Images/off.png";
        document.getElementById("partylevel").style.display = '';

    }
    $("#partylevel").slideToggle('slow', function () {

    });
}
function truncate(n, useWordBoundary) {
    var isTooLong = this.length > n,
        s_ = isTooLong ? this.substr(0, n) : this;
    //s_ = (useWordBoundary && isTooLong) ? s_.substr(0, s_.lastIndexOf(' ')) : s_;
    return isTooLong;
}



function GetProvinceName(val) {
    var province = "";
    switch (val) {
        case 1:
            province = "Eastern Cape";
            break;
        case 2:
            province = "Free State";
            break;
        case 3:
            province = "Gauteng";
            break;
        case 4:
            province = "KwaZulu-Natal";
            break;
        case 5:
            province = "Mpumalanga";
            break;
        case 6:
            province = "Northern Cape";
            break;
        case 7:
            province = "Limpopo";
            break;
        case 8:
            province = "North West";
            break;
        case 9:
            province = "Western Cape";
            break;
    }
    return province;
}


function numberWithCommas(x) {
    x = String(x);
    var pattern = /(-?\d+)(\d{3})/;
    while (pattern.test(x))
        x = x.replace(pattern, "$1,$2");
    return x;
}

function hideModal() {
    $(".modalWindow").remove();
    $.mobile.hidePageLoadingMsg();

}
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
                    // $("#ui-id-1").css({ "width": "200px", "position": "fixed", "z-index": "10005" });
                    response($.map(data.predictions, function (item) {
                        return {
                            sPartyFilterText: item.description,
                            Name: item.seoid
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
            $(this).val(ui.item.sPartyFilterText);
            // hideMap();

            $.ajax({
                url: g_searchAttrURL,
                dataType: "jsonp",
                data: {
                    ils_reference: ui.item.Name
                },
                success: function (data) {
                    ReceiveAutoCompleteResult(data);
                }
            });

        }
    });

    var availableTags = {};

    $.getJSON('MapsJason/2016/NewSearchPartyList.js', function (data) {
        availableTags = data;
        LoadPartySearch();
    });
    loadPanel(); //Added by Dobson
    //});
}
function msieversion() {
    var ua = window.navigator.userAgent
    var msie = ua.indexOf("MSIE ")

    if (msie > 0)      // If Internet Explorer, return version number
        return parseInt(ua.substring(msie + 5, ua.indexOf(".", msie)))
    else                 // If another browser, return 0
        return msie;

}

function buildSparksLine() {
    Highcharts.SparkLine = function (a, b, c) {
        var hasRenderToArg = typeof a === 'string' || a.nodeName,
            options = arguments[hasRenderToArg ? 1 : 0],
            defaultOptions = {
                chart: {
                    renderTo: (options.chart && options.chart.renderTo) || this,
                    backgroundColor: null,
                    borderWidth: 0,
                    type: 'area',
                    margin: [2, 0, 2, 0],
                    width: 120,
                    height: 20,
                    style: {
                        overflow: 'visible'
                    },
                    skipClone: true
                },
                title: {
                    text: ''
                },
                credits: {
                    enabled: false
                },
                xAxis: {
                    labels: {
                        enabled: false
                    },
                    title: {
                        text: null
                    },
                    startOnTick: false,
                    endOnTick: false,
                    tickPositions: []
                },
                yAxis: {
                    endOnTick: false,
                    startOnTick: false,
                    labels: {
                        enabled: false
                    },
                    title: {
                        text: null
                    },
                    tickPositions: [0]
                },
                legend: {
                    enabled: false
                },
                tooltip: {
                    backgroundColor: null,
                    borderWidth: 0,
                    shadow: false,
                    useHTML: true,
                    hideDelay: 0,
                    shared: true,
                    padding: 0,
                    positioner: function (w, h, point) {
                        return { x: point.plotX - w / 2, y: point.plotY - h };
                    }
                },
                plotOptions: {
                    series: {
                        animation: false,
                        lineWidth: 1,
                        shadow: false,
                        states: {
                            hover: {
                                lineWidth: 1
                            }
                        },
                        marker: {
                            radius: 1,
                            states: {
                                hover: {
                                    radius: 2
                                }
                            }
                        },
                        fillOpacity: 0.25
                    },
                    column: {
                        negativeColor: '#0d5cab',
                        borderColor: '#0d5cab'
                    }
                }
            };

        options = Highcharts.merge(defaultOptions, options);

        return hasRenderToArg ?
            new Highcharts.Chart(a, options, c) :
            new Highcharts.Chart(options, b);
    };

    var start = +new Date(),
        $tds = $('td[data-sparkline]'),
        fullLen = $tds.length,
        n = 0;

    function doChunk() {
        var time = +new Date(),
            i,
            len = $tds.length,
            $td,
            stringdata,
            arr,
            data,
            chart;

        for (i = 0; i < len; i += 1) {
            $td = $($tds[i]);
            stringdata = $td.data('sparkline');
            arr = stringdata.split('; ');
            data = $.map(arr[0].split(', '), parseFloat);
            chart = {};

            if (arr[1]) {
                chart.type = arr[1];
            }
            $td.highcharts('SparkLine', {
                series: [{
                    data: data,
                    pointStart: 1
                }],
                tooltip: {
                    headerFormat: '',//'<span style="font-size: 10px">' + $td.parent().find('th').html() + ', Q{point.x}:</span><br/>',
                    pointFormat: '<b>{point.y}</b> % SUPPORT'
                },
                chart: chart
            });

            n += 1;

            // If the process takes too much time, run a timeout to allow interaction with the browser
            if (new Date() - time > 500) {
                $tds.splice(0, i + 1);
                setTimeout(doChunk, 0);
                break;
            }

            // Print a feedback on the performance
            if (n === fullLen) {
                //$('#result').html();
            }
        }
    }
    doChunk();
}