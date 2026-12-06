/*
    lgeresultsdashboard_render.js  -  LGEResultsDashboard.aspx only. Loaded after main_functions.js.

    Re-declares the functions that turn already-loaded results data into markup, using the
    Results-Dashboard-2026 template's classes. Data loading, drill-down, the map callbacks and
    the page methods are untouched: they live in main_functions.js and keep calling these names,
    so a later declaration here replaces the original one for this page only.

    About.aspx never loads this file and keeps its original rendering.

    Overridden:  DisplayGrid, DisplayGridForPop, DisplayGridForParty, DisplayProvincePartyGrid,
                 DisplayMunicsPerProvincePartyGrid, DisplayWardsPerMunicPartyGridforObject,
                 DisplayWardsPerMunicPartyGrid, DisplayVDsPerWardPartyGrid,
                 DisplaySingleVDsPerWardPartyGrid, LoadStatsBars, buildSparksLine.
    Not overridden: LoadByElections, showNational, showProvince, returntoprevLevel (they fetch data
                 as well as render; they call the names above).
    Wrapped:     showPartyViewById (does nothing in the awaiting-results state, see lgerdNationalLoaded, nor for a
                 party with no results file for the year on screen, see openParty); LoadPartySearch (the party
                 search's select handler then opens the party through showPartyViewById alone).
*/
(function (G, $) {
    "use strict";

    var YEARS = [2000, 2006, 2011, 2016, 2021];
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var TREND_LINE = "#b3c0d0", TREND_DOT = "#7890ac", TREND_LAST = "#0052a4";

    /* ------------------------------------------------------------------ helpers */
    function esc(s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
    function num(x) { return G.numberWithCommas(x == null ? 0 : x); }
    function pct(x) { return (x == null ? 0 : x) + "%"; }
    function isByElection() { return G.IsByElection === true; }
    function byType() { return G.ByElectionType; }
    function level() { return G.showing; }
    function el(id) { return document.getElementById(id); }
    function setText(id, text) { var e = el(id); if (e) { e.textContent = text; } }

    /* Historical support per election year for one party.
       `match` narrows the rows to a province / municipality / ward / voting district.
       The feed carries no 2021 row yet for some levels; About.aspx shows the 2016 value there,
       so the same fallback keeps the two pages comparable. */
    function yearsFor(rows, partyId, match) {
        var found = {}, i, r, vals;
        rows = rows || [];
        for (i = 0; i < rows.length; i++) {
            r = rows[i];
            if (r.lPartyId == partyId && (!match || match(r))) { found[r.lYear] = r.iPercentageSupport; }
        }
        vals = YEARS.map(function (y) { return found[y] != null ? found[y] : 0; });
        if (found[2021] == null && found[2016] != null) { vals[4] = found[2016]; }
        return vals;
    }

    /* ------------------------------------------------------------ cell builders */
    function trendHead() { return { html: "% Support<br> Comparison", cls: "trend" }; }
    // Leading and Control councils are two columns under one "Councils" heading that spans them both (they were one
    // column with both figures in the cell). councilsHead() and councilsCell() each return the pair, spread into the
    // head and row arrays below; table() groups headings that share a `group` label into the spanning cell and puts
    // their `sub` labels on a second heading row.
    function councilsHead() {
        // tip: the tooltip on the sub-heading (lgeresultsdashboard_chrome.js shows data-tip)
        return [{ group: "Councils", sub: "Leading", tip: "Highest number of seats in a council", cls: "councils-head leading-head" },
                { group: "Councils", sub: "Control", tip: "Gained by a party that has more than 50% seats in a council", cls: "councils-head control-head" }];
    }
    function trendCell(vals) {
        return '<td class="trend-cell" data-sparkline="' + vals.join(", ") + '" data-years="' + YEARS.join(", ") + '"></td>';
    }
    function emptyTrendCell() { return '<td class="trend-cell"></td>'; }
    /* The full party name shows as a styled tooltip on every abbreviation (wired once in lgeresultsdashboard_chrome.js).
       Nothing is added when the party has no full name (OTHER) or the full name is the abbreviation itself (ACTIONSA). */
    function nameAttr(id, abbr) {
        var full = id == null ? "" : String(G.GetFullName(id) || "");
        return full && full !== abbr ? ' data-party-name="' + esc(full) + '"' : "";
    }
    function partyCell(id, abbr, fullName, color, image, linkable, extra) {
        var label = esc(abbr) + (extra ? ' <span class="party-extra">(' + esc(extra) + ')</span>' : "");
        var tip = fullName && fullName !== abbr ? ' data-party-name="' + esc(fullName) + '"' : "";
        var body = linkable
            ? '<a href="#" class="party-link"' + tip + ' onclick="showPartyViewById(\'' + esc(id) + '\'); return false;">' + label + "</a>"
            : "<span" + tip + ">" + label + "</span>";
        return '<td class="party-cell"><span class="party-identity">' +
            '<span class="party-dot" style="background:' + esc(color) + '"></span>' +
            '<img class="party-logo" src="Party_Images/' + esc(image) + '" alt="" />' + body + "</span></td>";
    }
    function textCell(v) { return '<td class="text-cell">' + esc(v) + "</td>"; }
    function numCell(v) { return '<td class="num">' + esc(v) + "</td>"; }
    function councilsCell(leading, control) {
        return ['<td class="num councils-cell">' + esc(leading) + "</td>",
                '<td class="num councils-cell">' + esc(control) + "</td>"];
    }
    function table(id, head, rows) {
        // Two heading rows when any heading is grouped: a grouped heading is one cell spanning its columns on the first
        // row and one cell per column on the second; the others span both rows. One row as before when none is grouped.
        var grouped = head.some(function (c) { return c.group; }), top = "", bottom = "", i, c, span;
        for (i = 0; i < head.length; i++) {
            c = head[i];
            if (c.group) {
                for (span = 1; i + span < head.length && head[i + span].group === c.group; span++) { /* count the group's columns */ }
                top += '<th scope="colgroup" class="group-head" colspan="' + span + '">' + esc(c.group) + "</th>";
                while (span-- > 0) { bottom += '<th scope="col" class="sub-head' + (head[i].cls ? " " + head[i].cls : "") + '"' + (head[i].tip ? ' data-tip="' + esc(head[i].tip) + '"' : "") + ">" + esc(head[i].sub) + "</th>"; i++; }
                i--;
            } else {
                top += '<th scope="col"' + (grouped ? ' rowspan="2"' : "") + (c.cls ? ' class="' + c.cls + '"' : "") + ">" + c.html + "</th>";
            }
        }
        return '<div class="results-table-wrap"><table id="' + id + '" class="table results-table' + (grouped ? " has-group-heads" : "") + '"><thead><tr>' + top +
            "</tr>" + (grouped ? "<tr>" + bottom + "</tr>" : "") + "</thead><tbody>" + rows.join("") + "</tbody></table></div>";
    }
    function hidePanelImage() { var p = el("panelImage"); if (p) { p.style.display = "none"; p.src = ""; } }
    function showPanelImage(src) { var p = el("panelImage"); if (p) { p.style.display = ""; if (src) { p.src = src; } } }

    /* ------------------------------------------------- party results grid (DisplayGrid) */
    /* Column set and row shape for the party grid at the current level, same rules as About.aspx. */
    function partyGridShape() {
        var lv = level(), be = isByElection(), t = byType();
        if (!be) {
            if (lv === "national") {
                return { head: [trendHead(), { html: "Party" }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }]),
                         row: function (p, c, trend) { return [trend, c].concat(councilsCell(p.CouncilsWon, p.MajorityWon), [numCell(num(p.TotalSeatsWon)), numCell(pct(p.PercOfVotes))]); } };
            }
            return { head: [{ html: "Party" }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }]),
                     row: function (p, c) { return [c].concat(councilsCell(p.CouncilsWon, p.MajorityWon), [numCell(num(p.TotalSeatsWon)), numCell(pct(p.PercOfVotes))]); } };
        }
        if (lv === "national" || lv === "province" || lv === "munic") {
            if (t === "WARD") {
                return { head: [{ html: "Party" }, { html: "Wards won" }, { html: "Votes" }, { html: "% Support" }],
                         row: function (p, c) { return [c, numCell(num(p.TotalSeatsWon)), numCell(num(p.TotalValidVotes)), numCell(pct(p.PercOfVotes))]; } };
            }
            return { head: [{ html: "Party" }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }]),
                     row: function (p, c) { return [c].concat(councilsCell(p.CouncilsWon, p.MajorityWon), [numCell(num(p.TotalSeatsWon)), numCell(pct(p.PercOfVotes))]); } };
        }
        return { head: [{ html: "Party <small>(candidate name)</small>" }, { html: "Wards won" }, { html: "Votes" }, { html: "% Support" }],
                 row: function (p, c) { return [c, numCell(num(p.TotalSeatsWon)), numCell(num(p.TotalValidVotes)), numCell(pct(p.PercOfVotes))]; }, candidate: true };
    }
    function historyRowsForLevel() {
        var h = G.HistoryNationalYears || {};
        switch (level()) {
            case "national": return h.National;
            case "province": return h.Provinces;
            case "munic": return h.Municipalities;
            case "ward": return G.WardHistoryYears;
            case "vd": return G.VDHistoryYears;
        }
        return [];
    }

    /* The last grid drawn with sparklines, so it can be drawn again when the history file its sparklines read arrives
       after it: the boot script calls lgerdHistoryLoaded once any HistoryYears file is stored. The national file (the
       party grid's values) is requested first but can arrive after the much smaller results file; the municipality,
       ward and voting-district files (the pinned party's area grids) are requested beside a municipality results file
       the browser often has cached, which then answers first, and the grid shows every sparkline flat (tech lead,
       3 Nov 2026). Each grid records how to draw itself again from the data it already holds, reading the history
       object afresh, and is redrawn only while a grid with sparkline cells is still the one on screen (a grid without
       them, or an emptied #NewGrid while the next level's file loads, is left alone). */
    var lastGrid = null;
    function drawn(redraw) { lastGrid = redraw; }
    G.lgerdHistoryLoaded = function () {
        if (lastGrid && $("#NewGrid td[data-sparkline]").length) { lastGrid(); }
    };
    G.DisplayGrid = function (object, hungObject) {
        var shape = partyGridShape(), hist = historyRowsForLevel(), rows = [], i, p, cells;
        var showTrend = !isByElection() && level() === "national";
        var ind = null, other = null;

        // In the no-data state the scripts can still call in with the emptied national object (for example when
        // the map's View-map-by changes); the "Awaiting Results Capture" grid stays as it is.
        if (!object || !object.length) { if (G.__lgerdNoData) { return; } object = object || []; }
        else { G.__lgerdNoData = false; }

        G.LoadStatsBars(hungObject, object);   // the rows identify the province, ward or voting district inside hungObject
        if (showTrend && String(G.SelectedYear) === "2026") { remember2026(object); }   // the Compare Parties window's 2026 point
        G.a = object; // main_functions.js keeps this implicit global
        drawn(showTrend ? function () { G.DisplayGrid(object, hungObject); } : null);   // a redraw is the same call with the same objects
        hidePanelImage();
        // The heading follows the object just drawn. The shared script builds it from a variable that is not set on
        // every path (a year switch at province or municipality level leaves About.aspx with a blank name), so the
        // name comes from the results object itself here. Ward and voting-district headings are left to the script.
        if (hungObject && !isByElection()) {
            if (level() === "national") { setText("MainContent_lbllABEL", "National Summary Results"); }
            else if (level() === "province" && hungObject.Province) { setText("MainContent_lbllABEL", hungObject.Province + " Summary Results"); }
            else if (level() === "munic" && hungObject.Municipality) { setText("MainContent_lbllABEL", hungObject.Municipality + " Summary Results"); }
        }

        function build(p, abbr, linkable, trendVals) {
            var c = partyCell(p.ID, abbr, G.GetFullName(p.ID), G.GetPartyColor(p.ID), G.GetImage(p.ID).replace(" ", "%20"), linkable,
                              shape.candidate ? p.CandidateName : null);
            var r = shape.row(p, c, showTrend ? (trendVals ? trendCell(trendVals) : emptyTrendCell()) : null);
            return "<tr>" + r.join("") + "</tr>";
        }

        for (i = 0; i < object.length; i++) {
            p = object[i];
            if (p.CouncilsWon == null) { p.CouncilsWon = 0; }
            if (p.MajorityWon == null) { p.MajorityWon = 0; }
            if (p.TotalSeatsWon == null) { p.TotalSeatsWon = 0; }
            if (String(p.ID) === "0") { ind = p; continue; }
            if (String(p.ID) === "-2") { other = p; continue; }
            rows.push(build(p, G.GetAbrivation(p.ID), !awaiting, showTrend ? yearsFor(hist, p.ID) : null));   // no party links in the awaiting-results state
        }
        if (other) { rows.push(build(other, "OTHER", false, null)); }
        if (ind) {
            // the feed carries the independents' own history on the row itself
            rows.push(build(ind, "IND", false, showTrend ? [ind.Year2000 || 0, ind.Year2006 || 0, ind.Year2011 || 0,
                ind.Year2016 != null ? ind.Year2016 : (ind.Year2011 || 0), ind.Year2021 != null ? ind.Year2021 : (ind.Year2011 || 0)] : null));
        }

        $("#NewGrid").html(table("trtfula", shape.head, rows));
        renderPartyCards(object);
        renderCouncilSummary(hungObject);
        G.buildSparksLine();
    };

    /* Party list used by the "pop" view: party names only, as on About.aspx. */
    G.DisplayGridForPop = function (object) {
        var rows = [], i, p, abbr;
        G.a = object;
        hidePanelImage();
        for (i = 0; i < object.length && i < 12; i++) {
            p = object[i];
            abbr = String(p.ID) === "0" ? "IND" : String(p.ID) === "-2" ? "OTHER" : G.GetAbrivation(p.ID);
            rows.push("<tr>" + partyCell(p.ID, abbr, G.GetFullName(p.ID), G.GetPartyColor(p.ID), G.GetImage(p.ID), abbr !== "IND" && abbr !== "OTHER" && !awaiting) + "</tr>");
        }
        $("#NewGrid").html(table("trtfula", [{ html: "Party" }], rows));
    };

    /* ------------------------------------------- one party across areas (drill-down grids) */
    function areaShape(areaLabel, variant) {
        // variant: "councils" (national/province/munic levels) or "seats" (ward level) or "votes-only" (the ward's list of
        // voting districts) or "votes-only-last" (the single voting district, the party view's last level)
        var be = isByElection(), t = byType();
        if (variant === "councils") {
            if (!be) { return { head: [trendHead(), { html: areaLabel }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }]), trend: true,
                                row: function (a, nameCell, trend) { return [trend, nameCell].concat(councilsCell(a.CouncilsWon, a.MajorityWon), [numCell(num(a.TotalSeatsWon)), numCell(pct(a.PercOfVotes))]); } }; }
            if (t === "WARD") { return { head: [{ html: areaLabel }, { html: "Wards won" }, { html: "Votes" }, { html: "% Support" }],
                                row: function (a, nameCell) { return [nameCell, numCell(num(a.TotalSeatsWon)), numCell(num(a.TotalValidVotes)), numCell(pct(a.PercOfVotes))]; } }; }
            return { head: [{ html: areaLabel }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }]),
                     row: function (a, nameCell) { return [nameCell].concat(councilsCell(a.CouncilsWon, a.MajorityWon), [numCell(num(a.TotalSeatsWon)), numCell(pct(a.PercOfVotes))]); } };
        }
        if (variant === "seats") {
            if (!be) { return { head: [trendHead(), { html: areaLabel }, { html: "Seats" }, { html: "% Support" }], trend: true,
                                row: function (a, nameCell, trend) { return [trend, nameCell, numCell(num(a.TotalSeatsWon)), numCell(pct(a.PercOfVotes))]; } }; }
            return { head: [{ html: areaLabel }, { html: "Votes" }, { html: "% Support" }],
                     row: function (a, nameCell) { return [nameCell, numCell(num(a.TotalValidVotes)), numCell(pct(a.PercOfVotes))]; } };
        }
        /* The ward's list of voting districts keeps the "% Support Comparison" column; the single district, the party view's
           last level, has none (tech lead, 4 Nov 2026) and shows the shared script's own no-comparison set for this level
           (Voting District, % Support), so the single-district history file (VD<id>.js) the shared script still requests is
           read by nothing. By-elections keep their Votes column. On all three the district heading sits left, over its
           left-aligned cells (Kevin, 4 Nov 2026). */
        if (!be && variant === "votes-only") { return { head: [trendHead(), { html: areaLabel, cls: "left-head" }, { html: "% Support" }], trend: true,
                            row: function (a, nameCell, trend) { return [trend, nameCell, numCell(pct(a.PercOfVotes))]; } }; }
        if (!be) { return { head: [{ html: areaLabel, cls: "left-head" }, { html: "% Support" }],
                            row: function (a, nameCell) { return [nameCell, numCell(pct(a.PercOfVotes))]; } }; }
        return { head: [{ html: areaLabel, cls: "left-head" }, { html: "Votes" }, { html: "% Support" }],
                 row: function (a, nameCell) { return [nameCell, numCell(num(a.TotalValidVotes)), numCell(pct(a.PercOfVotes))]; } };
    }
    /* `drill` ({ level, id }) turns the area name into a link that drills down the way a click on that area of the
       map does (see the #NewGrid click handler below); without it the name stays plain text. */
    function areaRow(shape, a, name, trendVals, drill) {
        var nameCell = drill
            ? '<td class="text-cell"><a href="#" class="area-link" data-drill-level="' + esc(drill.level) + '" data-drill-id="' + esc(drill.id) + '">' + esc(name) + "</a></td>"
            : textCell(name);
        return "<tr>" + shape.row(a, nameCell, shape.trend ? trendCell(trendVals) : null).join("") + "</tr>";   // a: the pinned party's entry for the area
    }
    // returnFunction is the map engine's own click callback in main_functions.js: it records the area, sets the
    // heading and calls showProvince / showMunic / showWard / showVD, keeping the pinned party, so the grid link and the map
    // stay in step.
    $(document).on("click", "#NewGrid a.area-link", function (e) {
        e.preventDefault();
        if (typeof G.returnFunction !== "function") { return; }
        G.returnFunction(this.getAttribute("data-drill-level"), this.getAttribute("data-drill-id"), G.TypeShowing, G.partyIdshowing, $(this).text());
    });

    // provinces for one party (PartyFile is the party's national file)
    function provinceRows(shape, partyId) {
        var rows = [], pf = G.PartyFile, hist = (G.HistoryNationalYears || {}).Provinces, z, pr, a;
        if (!pf || !pf.ProvinceResults) { return rows; }
        for (z = 0; z < pf.ProvinceResults.length; z++) {
            pr = pf.ProvinceResults[z];
            if (!pr.PartyBallotResults || !pr.PartyBallotResults[0] || pr.PartyBallotResults[0].ID != partyId) { continue; }
            a = pr.PartyBallotResults[0];
            G.a = a;
            showPanelImage();
            rows.push(areaRow(shape, a, pr.Province, shape.trend ? yearsFor(hist, partyId, function (r) { return r.lProvinceId == pr.ProvinceID; }) : null, { level: "province", id: pr.ProvinceID }));
        }
        return rows;
    }
    /* The party view's grids are drawn by the shared script's own drill-down, which never refreshes the figures (the
       percentage complete is the area's, whichever party is pinned), so each grid refreshes them for its level from
       the file it drew from: the municipality file for wards and voting districts, the national file otherwise. */
    function refreshStats(o) { if (o && o.PartyBallotResults) { G.LoadStatsBars(o); } }
    G.DisplayProvincePartyGrid = function (province, index, id) {
        var shape = areaShape("Province", "councils");
        $("#NewGrid").html(table("tahula", shape.head, provinceRows(shape, id)));
        G.buildSparksLine();
        drawn(function () { G.DisplayProvincePartyGrid(province, index, id); });
        refreshStats(G.ElectionData);
    };
    G.DisplayGridForParty = function (lv, id) {
        $("#NewGrid").empty();
        if (lv === "national") {
            // returning to national with a party pinned (breadcrumb home) leaves the province heading in place on
            // About.aspx; the national party grid is drawn here, so the heading follows it
            setText("MainContent_lbllABEL", "National Summary Results");
            G.DisplayProvincePartyGrid("Eastern Cape", 0, id);
        }
    };

    G.DisplayMunicsPerProvincePartyGrid = function (provinceid, partyId) {
        var shape = areaShape("Municipality", "councils"), rows = [], pf = G.PartyFile, hist = (G.HistoryNationalYears || {}).Municipalities, i, y, pr, mr, a;
        if (pf && pf.ProvinceResults) {
            for (i = 0; i < pf.ProvinceResults.length; i++) {
                pr = pf.ProvinceResults[i];
                if (pr.ProvinceID != provinceid || !pr.MunicipalityResults) { continue; }
                for (y = 0; y < pr.MunicipalityResults.length; y++) {
                    mr = pr.MunicipalityResults[y];
                    if (!mr.PartyBallotResults || !mr.PartyBallotResults[0] || mr.PartyBallotResults[0].ID != partyId) { continue; }
                    a = mr.PartyBallotResults[0];
                    G.a = a;
                    showPanelImage();
                    rows.push(areaRow(shape, a, mr.Municipality, shape.trend ? yearsFor(hist, partyId, (function (id) { return function (r) { return r.lMunicipalityId == id; }; })(mr.MunicipalityID)) : null, { level: "munic", id: mr.MunicipalityID }));
                }
            }
        }
        $("#NewGrid").html(table("tahula", shape.head, rows));
        G.buildSparksLine();
        drawn(function () { G.DisplayMunicsPerProvincePartyGrid(provinceid, partyId); });
        refreshStats(G.ElectionData);
    };

    function wardRows(shape, data, partyId, hist, matchWard) {
        var rows = [], z, y, wr, a;
        if (!data || !data.WardResults) { return rows; }
        for (z = 0; z < data.WardResults.length; z++) {
            wr = data.WardResults[z];
            for (y = 0; y < (wr.PartyBallotResults || []).length; y++) {
                if (wr.PartyBallotResults[y].ID != partyId) { continue; }
                a = wr.PartyBallotResults[y];
                G.a = a;
                // the ward entries carry no Municipality field (About.aspx shows "undefined Results" here); use the file's
                setText("MainContent_lbllABEL", (wr.Municipality || data.Municipality || "") + " Results");
                showPanelImage();
                rows.push(areaRow(shape, a, wr.WardID, shape.trend ? yearsFor(hist, partyId, matchWard ? (function (id) { return function (r) { return r.lWardId == id; }; })(wr.WardID) : null) : null, { level: "ward", id: wr.WardID }));
            }
        }
        return rows;
    }
    G.DisplayWardsPerMunicPartyGridforObject = function (data, partyId) {
        var shape = areaShape("Ward", "seats");
        $("#NewGrid").html(table("tafula", shape.head, wardRows(shape, data, partyId, (G.MunicHistoryYears || {}).Wards, true)));
        G.buildSparksLine();
        drawn(function () { G.DisplayWardsPerMunicPartyGridforObject(data, partyId); });
        refreshStats(data);
    };
    G.DisplayWardsPerMunicPartyGrid = function (municId, partyId) {
        // same file and URL as About.aspx; only the drawing differs
        var file = G.formMunicName(municId, G.SelectedYear, "Munic");
        var url = "MapsJason/" + G.SelectedYear + "/" + file + ".js?rnd=" + Math.random();
        var shape = areaShape("Ward", "seats");
        $("#NewGrid").empty();
        $.getJSON(url, function (data) {
            function draw() { $("#NewGrid").html(table("tafula", shape.head, wardRows(shape, data, partyId, G.MunicHistoryYears, false))); G.buildSparksLine(); }
            draw();
            drawn(draw);   // from the file already fetched
            refreshStats(data);
        });
    };

    function municFileUrl() {
        var municId = $("#MainContent_HeddenmunicID").val(), file, event;
        if (isByElection()) { event = G.SelectedByElection; file = G.formMunicName(municId, event, "Munic"); }
        else { event = G.SelectedYear; file = G.formMunicName(municId, event, "Munic"); }
        return "MapsJason/" + event + "/" + file + ".js?rnd=" + Math.random();
    }
    function vdRows(shape, data, wardId, partyId, onlyVd, hist, matchVd) {
        var rows = [], z, y, r, wr, vr, a;
        if (!data || !data.WardResults) { return rows; }
        for (z = 0; z < data.WardResults.length; z++) {
            wr = data.WardResults[z];
            if (wr.WardID != wardId) { continue; }
            for (y = 0; y < (wr.VotingDistrictResults || []).length; y++) {
                vr = wr.VotingDistrictResults[y];
                if (onlyVd != null && vr.VotingDistrictID != onlyVd) { continue; }
                for (r = 0; r < (vr.PartyBallotResults || []).length; r++) {
                    if (vr.PartyBallotResults[r].ID != partyId) { continue; }
                    a = vr.PartyBallotResults[r];
                    G.a = a;
                    setText("MainContent_lbllABEL", (onlyVd != null ? vr.VotingDistrictID : wardId) + " Results");
                    showPanelImage(onlyVd == null ? "Party_Images/" + G.GetImage(a.ID) : null);
                    rows.push(areaRow(shape, a, vr.VotingDistrictID, shape.trend ? yearsFor(hist, partyId, matchVd ? (function (id) { return function (h) { return h.lVotingDistrict == id; }; })(vr.VotingDistrictID) : null) : null,
                        onlyVd == null ? { level: "vd", id: vr.VotingDistrictID } : null));   // the single-district view is already at the last level
                    break;
                }
            }
        }
        return rows;
    }
    G.DisplayVDsPerWardPartyGrid = function (wardId, partyId) {
        var shape = areaShape("Voting district", "votes-only"), url = municFileUrl();
        $("#NewGrid").empty();
        $.getJSON(url, function (data) {
            function draw() { $("#NewGrid").html(table("tafula", shape.head, vdRows(shape, data, wardId, partyId, null, G.VdsPerWardHistoryYears, true))); G.buildSparksLine(); }
            draw();
            drawn(draw);
            refreshStats(data);
        });
    };
    G.DisplaySingleVDsPerWardPartyGrid = function (wardId, vd, partyId) {
        var shape = areaShape("Voting district", "votes-only-last"), url = municFileUrl();
        $("#NewGrid").empty();
        setText("MainContent_lbllABEL", vd + " Summary Results");
        $.getJSON(url, function (data) {
            function draw() { $("#NewGrid").html(table("tafula", shape.head, vdRows(shape, data, wardId, partyId, vd, G.VDHistoryYears, false))); G.buildSparksLine(); }
            draw();
            drawn(draw);
            refreshStats(data);
        });
    };

    /* ------------------------------------------------------------- party cards */
    /* The cards follow the map's "View map by" choice (votes, seats or councils), as the engine's
       own leading-party banner does on About.aspx. The engine re-runs the page's return function on
       that change, which redraws the grid and these cards; the change listener below covers the
       cards on their own as well. */
    var lastParties = null;
    function currentMapMetric() {
        var sel = isByElection() ? el("cbByMapType") : el("cbMapType");
        var type = (sel && sel.value) || "VOTES";
        if (type === "SEATS") { return { key: "TotalSeatsWon", label: "seats", fmt: num }; }
        if (type === "COUNCIL") { return { key: "CouncilsWon", label: "councils leading", fmt: num }; }
        return { key: "PercOfVotes", label: "of valid votes", fmt: pct };
    }
    function renderPartyCards(parties) {
        var host = el("party-cards"), list, i, p, html = "", be = isByElection() && byType() === "WARD", m = currentMapMetric();
        lastParties = parties;
        if (!host) { return; }
        if (awaiting) { host.innerHTML = emptyCardHtml("No Result"); return; }   // awaiting-results state: no leading parties yet
        // Independents (ID 0) rank like any party, as in the engine's banner on About.aspx (an independent can lead a
        // ward). OTHER (ID -2) is the aggregate of the remaining parties, not a party, and is left out.
        list = (parties || []).filter(function (p) { return String(p.ID) !== "-2"; })
            .sort(function (x, y) { return (parseFloat(y[m.key]) || 0) - (parseFloat(x[m.key]) || 0); }).slice(0, 3);
        for (i = 0; i < list.length; i++) {
            p = list[i];
            // a lone card (the party view shows only the selected party) takes two of the row's three columns on wider screens
            html += '<' + (i === 0 ? 'section class="leading-card' + (list.length === 1 ? ' leading-card-wide' : '') + '"' : 'article class="party-card"') + ' style="border-left-color:' + esc(G.GetPartyColor(p.ID)) + '" aria-label="' + esc(G.GetAbrivation(p.ID)) + ' result">' +
                '<div class="leading-result"><img class="party-logo-slot" src="Party_Images/' + esc(G.GetImage(p.ID)) + '" alt="" width="42" height="42" />' +
                "<div><h3" + nameAttr(p.ID, G.GetAbrivation(p.ID)) + ">" + esc(G.GetAbrivation(p.ID)) + "</h3><p><strong>" + esc(m.fmt(p[m.key])) + "</strong><span>" + esc(m.label) + "</span></p></div></div>" +
                '<dl class="party-totals">' +
                (be ? "<div><dt>Wards won</dt><dd>" + esc(num(p.TotalSeatsWon)) + "</dd></div>"
                    : "<div><dt>Councils</dt><dd>" + esc(num(p.CouncilsWon)) + "</dd></div><div><dt>Seats</dt><dd>" + esc(num(p.TotalSeatsWon)) + "</dd></div>") +
                "<div><dt>Votes</dt><dd>" + esc(num(p.TotalValidVotes)) + "</dd></div></dl>" +
                (i === 0 ? "</section>" : "</article>");
        }
        host.innerHTML = html;
    }
    $(document).on("change", "#cbMapType, #cbByMapType", function () { if (lastParties) { renderPartyCards(lastParties); } });
    /* A year switch with a party pinned reloads only the party's file (shared script), so the header percentage,
       Last updated, the More Info figures and the Key Councils year would stay on the previous year. Fetch the
       year's national file as well and refresh those from it; a missing file (no results yet) goes through the
       same no-data handling as a normal load. */
    $(document).on("change", "#ddlYear", function () {
        var year = this.value, file;
        if (!partyView() || !year || typeof G.formNationalName !== "function") { return; }
        file = G.formNationalName(year);
        if (!file) { return; }
        $.getJSON("MapsJason/" + year + "/" + file + ".js", function (data) { if (data && data.PartyBallotResults) { G.LoadStatsBars(data); } });
    });

    /* ------------------------------------ hover preview, mirrored from the engine's banner */
    /* About.aspx shows the map engine's own banner, which the engine rewrites as the pointer moves over provinces,
       municipalities, wards and voting districts. That banner is hidden on this page; each rewrite is mirrored into
       the heading above the cards (the banner's title, see mirrorTitle) and the party cards (the engine's own parties
       and figures), and the level's heading and cards return when the pointer leaves the map or the engine writes the
       level's own banner again. */
    var hoverActive = false;
    // Several entries of the party list can share one abbreviation: the 2026 list has four named "ANC", the party and
    // three placeholder entries without a logo or a colour of their own (seen 2 Nov 2026). The entry with a logo on
    // file is the party itself; failing that, the first one listed.
    function pickParty(keys) { var i; for (i = 0; i < keys.length; i++) { if (G.GetImage(keys[i])) { return keys[i]; } } return keys[0]; }
    function partyIdByAbbr(abbr) {
        // The engine shortens long abbreviations in its banner ("VF PLU\u2026"); resolve those by prefix, and in the
        // party view the banner's only party is the pinned one.
        var tags = G.availableTags, i, prefix, hits = [], names = {}, distinct = 0;
        if (!(tags && tags.length)) { return null; }
        for (i = 0; i < tags.length; i++) { if (tags[i].value === abbr) { hits.push(String(tags[i].key)); } }
        if (hits.length) { return pickParty(hits); }
        prefix = String(abbr || "").replace(/(\u2026|\.\.\.)\s*$/, "");
        if (prefix !== abbr && prefix) {
            for (i = 0; i < tags.length; i++) {
                if (String(tags[i].value).indexOf(prefix) === 0) { hits.push(String(tags[i].key)); if (!names[tags[i].value]) { names[tags[i].value] = true; distinct++; } }
            }
            if (hits.length && distinct === 1) { return pickParty(hits); }   // one abbreviation matches, however many entries carry it
            if (partyView() && hits.indexOf(String(G.partyIdshowing)) >= 0) { return String(G.partyIdshowing); }
            if (partyView() && String(G.GetAbrivation(G.partyIdshowing) || "").indexOf(prefix) === 0) { return String(G.partyIdshowing); }
        }
        return null;
    }
    function titleCase(s) { s = String(s || "").toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
    function parseBanner() {
        var b = el("mapbanner"), raw, title, parties = [];
        if (!b) { return null; }
        raw = $.trim((b.querySelector(".MapTitle") || {}).textContent || "");
        title = $.trim(raw.replace(/-\s*Leading Party\s*$/i, ""));
        $(b).find(".partyNameDiv").each(function () {
            var block = this.parentElement, abbr = $.trim($(this).find("a").text()), pairs = [];
            if (!abbr || /^no result/i.test(abbr)) { return; }
            $(block).find(".BannerHeadings").each(function () { pairs.push({ label: $.trim($(this).text()), value: $.trim($(this).next().text()) }); });
            parties.push({ abbr: abbr, id: partyIdByAbbr(abbr), color: (this.querySelector(".partyColorBanner") || { style: {} }).style.backgroundColor,
                           big: $.trim($(block).find(".percentageBig").text()), pairs: pairs });
        });
        return { title: title, rawTitle: raw, parties: parties };
    }
    /* A card with the full skeleton (logo slot, figure line, totals) but no figures: used for a hovered area without a
       result ("No Results") and for the awaiting-results and no-data states ("No Result"), so the cards row keeps its height
       and the map never moves under the pointer. */
    function emptyCardHtml(text) {   // the only card on the row, so it takes two columns like the party view's (leading-card-wide)
        var m = currentMapMetric();
        return '<section class="leading-card leading-card-wide hover-card hover-card-empty" style="border-left-color:#c3c4d5">' +
            '<div class="leading-result"><span class="party-logo-slot" aria-hidden="true"></span><div><h3>' + esc(text) + '</h3><p><strong>&ndash;</strong><span>' + esc(m.label) + "</span></p></div></div>" +
            '<dl class="party-totals">' + (isByElection() && byType() === "WARD" ? "<div><dt>Wards won</dt><dd>&ndash;</dd></div>" : "<div><dt>Councils</dt><dd>&ndash;</dd></div><div><dt>Seats</dt><dd>&ndash;</dd></div>") +
            "<div><dt>Votes</dt><dd>&ndash;</dd></div></dl></section>";
    }
    function renderHoverCards(info) {
        var host = el("party-cards"), html = "", m = currentMapMetric(), i, j, p, colour;
        if (!host) { return; }
        if (!info.parties.length) { host.innerHTML = emptyCardHtml("No Results"); return; }
        for (i = 0; i < info.parties.length && i < 3; i++) {
            p = info.parties[i];
            // The party's own colour, by id. The engine's banner colour is only the fallback for an abbreviation that
            // resolves to no party: the engine looks that colour up by name and keeps the last entry of the name, so
            // with the 2026 list ANC came out in the placeholder light blue of the three stray "ANC" entries (dev
            // server, 2 Nov 2026).
            colour = (p.id != null && G.GetPartyColor(p.id)) || p.color || "#c3c4d5";
            // the party view's card comes through here as the only one (see renderPartyCards for the wide class)
            html += "<" + (i === 0 ? 'section class="leading-card hover-card' + (info.parties.length === 1 ? ' leading-card-wide' : '') + '"' : 'article class="party-card hover-card"') + ' style="border-left-color:' + esc(colour) + '" aria-label="' + esc(p.abbr) + ' result">' +
                '<div class="leading-result">' + (p.id != null ? '<img class="party-logo-slot" src="Party_Images/' + esc(G.GetImage(p.id)) + '" alt="" width="42" height="42" />' : "") +
                "<div><h3" + nameAttr(p.id, p.abbr) + ">" + esc(p.id != null ? (G.GetAbrivation(p.id) || p.abbr) : p.abbr) + "</h3><p><strong>" + esc(p.big) + "</strong><span>" + esc(m.label) + "</span></p></div></div>" +
                '<dl class="party-totals">';
            for (j = 0; j < p.pairs.length; j++) { html += "<div><dt>" + esc(titleCase(p.pairs[j].label)) + "</dt><dd>" + esc(p.pairs[j].value) + "</dd></div>"; }
            html += "</dl>" + (i === 0 ? "</section>" : "</article>");
        }
        host.innerHTML = html;
    }
    function partyView() { return G.partyIdshowing != null && String(G.partyIdshowing) !== "0" && String(G.partyIdshowing) !== ""; }

    /* Pinned-party chip above the grid: its left edge takes the party's colour (the stylesheet draws the bar from
       --party-colour). main_functions.js shows the chip, in three places, by setting display:block on it right after it
       records the party, so the colour is written whenever the chip's inline style changes to shown. */
    (function () {
        var chip = document.querySelector(".results-toolbar .partyColumn"), label = el("lblpartytoplabel");
        if (!chip || !("MutationObserver" in window)) { return; }
        function colourChip() {
            var colour = partyView() ? (G.GetPartyColor(G.partyIdshowing) || "") : "";
            if (chip.style.display === "none" || !colour) { return; }
            if (chip.style.getPropertyValue("--party-colour") !== colour) { chip.style.setProperty("--party-colour", colour); }
        }
        // The chip's label reads "ANC - AFRICAN NATIONAL CONGRESS": the shared script writes the abbreviation alone (cut
        // to eight characters) whenever it pins a party, so the full form is written back over it from the party's id.
        function labelChip() {
            var abbr, full, text;
            if (!label || !partyView()) { return; }
            abbr = String(G.GetAbrivation(G.partyIdshowing) || $.trim(label.textContent));
            full = String(G.GetFullName(G.partyIdshowing) || "");
            text = full && full !== abbr ? abbr + " - " + full : abbr;
            if ($.trim(label.textContent) !== text) { label.textContent = text; }
        }
        new MutationObserver(function () { colourChip(); labelChip(); }).observe(chip, { attributes: true, attributeFilter: ["style"] });
        // the label is rewritten on every pin, also when the chip is already showing (another party picked), so the colour follows it too
        if (label) { new MutationObserver(function () { colourChip(); labelChip(); }).observe(label, { childList: true, characterData: true, subtree: true }); }
        colourChip();
        labelChip();
    })();
    /* Header badge: green while it reads LIVE RESULTS, blue for anything else ("2021 RESULTS", a by-election's name).
       main_functions.js writes the text in several places, so the class follows the text rather than the callers. */
    (function () {
        var label = el("lblliveresult"), status = label && label.closest(".live-status");
        if (!label || !status) { return; }
        function syncBadge() { status.classList.toggle("past-results", $.trim(label.textContent).toUpperCase() !== "LIVE RESULTS"); }
        if ("MutationObserver" in window) { new MutationObserver(syncBadge).observe(label, { childList: true, characterData: true, subtree: true }); }
        syncBadge();
    })();
    /* The heading above the cards (#MainContent_lbllABEL) shows the map engine's own banner title, word for word as
       About.aspx shows it in its banner: "South Africa - Leading Party" at rest, "Northern Cape - Leading Party" while
       the pointer is over that province, "FS196 - Mantsopa - Leading Party" over that municipality, and the level's own
       title again when the pointer leaves the map. The shared script (and this one) write "<area> Summary Results" into
       the same element at every level change; once the engine has written a title, those writes are put back to it at
       once, so the heading only changes when the engine redraws its banner, exactly as on About.aspx. Until the first
       title arrives (engine not loaded, no map yet, or the no-data state's reset) the scripts' own text stays. */
    var bannerTitle = null, titleLabel = el("MainContent_lbllABEL");
    function mirrorTitle(text) {
        if (!titleLabel || !text) { return; }
        bannerTitle = text;
        if ($.trim(titleLabel.textContent) !== text) { titleLabel.textContent = text; }
    }
    function releaseTitle() { bannerTitle = null; }
    if (titleLabel && G.MutationObserver) {
        new G.MutationObserver(function () {
            if (bannerTitle !== null && $.trim(titleLabel.textContent) !== bannerTitle) { titleLabel.textContent = bannerTitle; }
        }).observe(titleLabel, { childList: true, characterData: true, subtree: true });
    }
    var lastBannerWrite = 0;
    function endHover() {
        if (!hoverActive) { return; }
        // In the party view the engine's banner (the pinned party's support for the level) is the cards' only source:
        // the level's own parties were never loaded for the cards, so redrawing from them would show stale figures.
        if (partyView()) { return; }
        hoverActive = false;
        if (lastParties) { renderPartyCards(lastParties); } else { $("#party-cards").html(emptyCardHtml("No Result")); }
    }
    (function watchBanner() {
        var map = el("map"), pending = null;
        if (!map || !G.MutationObserver) { return; }
        new G.MutationObserver(function () {
            lastBannerWrite = Date.now();
            if (pending) { return; }
            pending = setTimeout(function () {
                var info, current;
                pending = null;
                info = parseBanner();
                if (!info || !info.title || info.title === "undefined") { return; }
                if (awaiting) { return; }   // awaiting-results state: the heading and the card stay as they are, whatever the pointer is over
                mirrorTitle(info.rawTitle);
                if (G.__lgerdNoData) { return; }
                current = $.trim($("#lblLevel").text());
                // the engine wrote the level's own banner (after a return from voting-district level it prefixes the
                // level name with "VD - ", as About.aspx shows in its banner; that is still the level's own banner)
                if (info.title === current || info.title.replace(/^(VD|Ward|Munic\w*)\s*-\s*/i, "") === current) { endHover(); return; }
                hoverActive = true;
                renderHoverCards(info);
            }, 30);
        }).observe(map, { childList: true, subtree: true, characterData: true });
        // The engine restores the level's banner on mouse-out and the observer above redraws from it. Redrawing the
        // cards here as well showed the level's cards for a frame before the banner arrived (a visible flash), so the
        // fallback only runs when no banner rewrite follows the pointer leaving the map.
        map.addEventListener("mouseleave", function () {
            var at = Date.now();
            setTimeout(function () { if (hoverActive && lastBannerWrite < at) { endHover(); } }, 150);
        });
    })();

    /* ------------------------------------ council summary (block under the map, About's HungStates table) */
    /* Same figures and levels as About.aspx (national, province and municipality only; the shared script hides the
       table's parent at ward and voting district level). One row of tiles per group instead of About's inline rows. */
    function renderCouncilSummary(h) {
        var t = el("HungStates"), lv = level(), rows = [], be = isByElection(), ty = byType(), cnc;
        if (!t) { return; }
        if (!h || !(lv === "national" || lv === "province" || lv === "munic")) { t.innerHTML = ""; return; }
        cnc = (h.MunicExpected || 0) - (h.MuncipalitiesComplete || 0);
        // label: the full wording (desktop), its bracketed note ("(< 50% seats)") on a line of its own; short: the one-line
        // wording the stylesheet shows below 992px, where five tiles share a narrow row. cls marks the total, which the
        // phone layout lifts out as a headline over the rest.
        function tile(label, value, short, cls) {
            var at = label.indexOf(" ("), text = at < 0 ? esc(label) : esc(label.slice(0, at)) + '<span class="cs-label-note">' + esc(label.slice(at + 1)) + "</span>";
            return "<td" + (cls ? ' class="' + cls + '"' : "") + '><span class="cs-label">' + text + "</span>" +
                   (short ? '<span class="cs-label cs-label-short">' + esc(short) + "</span>" : "") +
                   '<strong class="cs-value">' + esc(value) + "</strong></td>";
        }
        if (be && (ty === "WARD" || ty === "PR/WARD")) {
            rows.push("<tr>" + tile("Municipalities", num(h.MunicExpected)) + tile("Wards", num(h.WardExpected)) +
                      tile("Voting districts", num(h.VDExpected)) + tile("Registered voters", num(h.RegPop)) + "</tr>");
        }
        if (!be || ty === "PR/WARD") {
            rows.push("<tr>" + tile("Hung - No outright winner (< 50% seats)", num(h.HungCouncils), "Hung") + tile("Drawn (= 50% seats)", num(h.DeadLockDrawnCouncils), "Drawn") +
                      tile("Not yet calculated", num(cnc)) + tile("Controlled councils", num(h.MajorityCouncils), "Controlled") +
                      tile("Total councils", num(h.MunicExpected), null, "cs-total") + "</tr>");
        }
        t.innerHTML = rows.join("");
    }

    /* ------------------------------------------------------- key councils drawer */
    /* The metropolitan councils of the selected year, from the national results file (each municipality entry
       there carries its leading party and council flags). Names, order and headings follow the template; the ids
       are the same in every year's file. Buffalo City and Mangaung became metros in 2011. */
    var METROS = [
        { id: 1117, name: "Buffalo City", prov: "EC", since: 2011 },
        { id: 1001, name: "Nelson Mandela Bay", prov: "EC", since: 2000 },
        { id: 2207, name: "Mangaung", prov: "FS", since: 2011 },
        { id: 3003, name: "City of Johannesburg", prov: "GP", since: 2000 },
        { id: 3004, name: "City of Tshwane", prov: "GP", since: 2000 },
        { id: 3002, name: "Ekurhuleni", prov: "GP", since: 2000 },
        { id: 4005, name: "eThekwini", prov: "KZN", since: 2000 },
        { id: 9006, name: "City of Cape Town", prov: "WC", since: 2000 }
    ];
    function keyCouncilsYear() {
        var year = isByElection() ? "" : ($("#ddlYear").val() || G.SelectedYear || "");
        setText("lgerd-key-councils-year", year ? "(" + year + ")" : "");
        setText("lgerd-top-parties-year", year ? "(" + year + ")" : "");   // the More Info drawer's title: Top 10 Performing Parties (year)
        setText("lgerd-info-year", year);            // the More Info drawer's year, next to Results Progress
        footerYear();
    }
    // The footer's year follows the election year picked in the header. A by-election has no year of its own in that
    // list, so the footer keeps the year it last showed.
    // 2026, the current election, shows the template's 2026.png artwork (the brush stroke over the digits) instead of the
    // text; there is no such artwork for the earlier elections. The image is added here, beside the text, the first time
    // it is needed, and the stylesheet's .year-art rules size it as they did in the template.
    function footerYear() {
        var year = String($("#ddlYear").val() || G.SelectedYear || ""), text = el("lgerd-footer-year"), art = el("lgerd-footer-year-art"), current;
        if (!/^\d{4}$/.test(year) || !text) { return; }
        current = year === "2026";
        setText("lgerd-footer-year", year);
        if (current && !art) {
            art = document.createElement("img");
            art.id = "lgerd-footer-year-art";
            art.className = "year-art";
            art.src = "Content/Includes/images/lgeresultsdashboard/2026.png";
            art.alt = "2026";
            text.parentNode.insertBefore(art, text);
        }
        if (art) { art.hidden = !current; }
        text.hidden = current;
    }
    $(document).on("change", "#ddlYear", footerYear);   // at once on a change of year, before the results have loaded
    /* the boot script put the picker back after a failed year switch (2c): the footer year follows it again */
    G.lgerdYearRestored = function () { footerYear(); };
    function keyCouncilsMessage(text) {
        keyCouncilsYear();
        $("#lgerd-key-councils tbody").html('<tr class="no-data"><td colspan="6">' + esc(text) + "</td></tr>");
    }
    function keyCouncilRow(metro, m) {
        var pbr = m.PartyBallotResults || [], lead = null, i, seats, total, majority, gap, developing, status, partyCell;
        for (i = 0; i < pbr.length && !lead; i++) { if (pbr[i].IsLeadingPartySeats) { lead = pbr[i]; } }
        for (i = 0; i < pbr.length && !lead; i++) { if (pbr[i].IsLeadingPartyVotes) { lead = pbr[i]; } }
        if (!lead) { lead = pbr[0] || null; }
        seats = lead ? (lead.TotalSeatsWon || 0) : 0;
        total = (lead && lead.AvailableSeats) || m.SeatsExpected || 0;
        majority = total ? Math.floor(total / 2) + 1 : 0;
        gap = seats - majority;
        developing = (m.SeatsComplete || 0) < (m.SeatsExpected || 0);
        status = developing ? ["Developing", "developing"]
               : (lead && lead.MajorityWon) ? ["Majority", "majority"]
               : m.DeadLockDrawnCouncils ? ["Drawn", "drawn"]
               : ["Hung council", "hung"];
        partyCell = lead
            ? '<span class="party-identity council-party"><span class="party-dot" style="background:' + esc(G.GetPartyColor(lead.ID)) + '" aria-hidden="true"></span>' +
              '<img src="Party_Images/' + esc(G.GetImage(lead.ID)) + '" alt="" class="council-party-logo" /><span' + nameAttr(lead.ID, G.GetAbrivation(lead.ID)) + ">" + esc(G.GetAbrivation(lead.ID)) + "</span></span>"
            : "–";
        return '<tr><th scope="row">' + esc(metro.name) + " (" + metro.prov + ")</th><td>" + partyCell + "</td><td>" + num(seats) + "</td><td>" + num(majority) + "</td>" +
            '<td class="' + (gap >= 0 ? "change-up" : "change-down") + '">' + (gap >= 0 ? "+" + gap : (-gap) + " short") + "</td>" +
            '<td><span class="council-status council-status-' + status[1] + '">' + status[0] + "</span></td></tr>";
    }
    /* Before the first voting district is captured the national file lists every party at zero votes. The drawers then
       have nothing to rank or compare (the top ten would be the first ten parties in file order, and "Compare to 2021"
       would show each party's whole 2021 share as a fall), so both say "Awaiting Results Capture" until the file carries
       any valid votes, exactly as they do when the file is missing altogether. */
    function noVotesYet(national) {
        var list = (national && national.PartyBallotResults) || [], i;
        for (i = 0; i < list.length; i++) { if ((parseFloat(list[i].TotalValidVotes) || 0) > 0) { return false; } }
        return true;
    }
    function renderKeyCouncils(national) {
        var byId = {}, rows = [], year = parseInt(G.SelectedYear, 10) || 0, i, j, p, m, metro;
        if (!el("lgerd-key-councils")) { return; }
        if (isByElection()) { keyCouncilsMessage("Not applicable to by-elections"); return; }
        if (!national || !national.ProvinceResults || noVotesYet(national)) { keyCouncilsMessage("Awaiting Results Capture"); return; }
        for (i = 0; i < national.ProvinceResults.length; i++) {
            p = national.ProvinceResults[i];
            for (j = 0; j < (p.MunicipalityResults || []).length; j++) { m = p.MunicipalityResults[j]; byId[m.MunicipalityID] = m; }
        }
        for (i = 0; i < METROS.length; i++) {
            metro = METROS[i];
            if (year && year < metro.since) { continue; }
            if (byId[metro.id]) { rows.push(keyCouncilRow(metro, byId[metro.id])); }
        }
        if (rows.length) { keyCouncilsYear(); $("#lgerd-key-councils tbody").html(rows.join("")); } else { keyCouncilsMessage("Awaiting Results Capture"); }
    }
    G.lgerdRenderKeyCouncils = renderKeyCouncils;

    /* ----------------------------------------------- top ten parties (More Info drawer) */
    /* The first ten parties of the national results file of the selected year, in the file's own order (OTHER and the
       independents are aggregates and are left out). That order is the results grid's order: the grid draws the file as
       it comes, and the results system writes it by leading councils, then seats, then % support (2 Nov 2026, Kevin:
       the drawer must be in the grid's order; it used to re-sort by % support). Columns: votes, % support, leading and
       controlled councils (the grid's "Leading · Control" pair: CouncilsWon and MajorityWon) and total seats.
       "Compare to <year>" is the change in % support against the
       previous election, whose figure comes from the national history file; its heading names that election, so it
       reads "Compare to 2021" for 2026. A party without a figure for that election (a new party, or 2000, which has
       no earlier election) shows a dash. */
    var TOP_PARTIES_COLS = 7;
    function previousElection(year) { return year === 2026 ? 2021 : (YEARS[$.inArray(year, YEARS) - 1] || null); }
    // The comparison column's heading follows the year dropdown, so it is also right in the no-data state, where the
    // message below is written without any results having been drawn.
    function topPartiesHeading() {
        var prev = previousElection(parseInt($("#ddlYear").val() || G.SelectedYear, 10) || 0);
        setText("lgerd-top-parties-compare", prev ? "Compare to " + prev : "Compare");
    }
    function topPartiesMessage(text) {
        topPartiesHeading();
        $("#lgerd-top-parties tbody").html('<tr class="no-data"><td colspan="' + TOP_PARTIES_COLS + '">' + esc(text) + "</td></tr>");
    }
    function previousSupport(partyId, year) {
        var prevYear = previousElection(year), rows = (G.HistoryNationalYears || {}).National || [], i;
        if (!prevYear) { return null; }
        for (i = 0; i < rows.length; i++) { if (rows[i].lPartyId == partyId && rows[i].lYear == prevYear) { return rows[i].iPercentageSupport; } }
        return null;
    }
    function renderTopParties(national) {
        var year = parseInt(G.SelectedYear, 10) || 0, list, rows = [], i, p, prev, delta, cls, text, logo;
        if (!el("lgerd-top-parties")) { return; }
        topPartiesHeading();
        if (isByElection()) { topPartiesMessage("Not applicable to by-elections"); return; }
        if (!national || !national.PartyBallotResults || noVotesYet(national)) { topPartiesMessage("Awaiting Results Capture"); return; }
        list = national.PartyBallotResults.filter(function (r) { return String(r.ID) !== "0" && String(r.ID) !== "-2"; }).slice(0, 10);   // file order = grid order (no re-sort)
        for (i = 0; i < list.length; i++) {
            p = list[i];
            prev = previousSupport(p.ID, year);
            if (prev == null || p.PercOfVotes == null) { cls = "change-neutral"; text = "–"; }
            else {
                delta = Math.round((parseFloat(p.PercOfVotes) - parseFloat(prev)) * 100) / 100;
                cls = delta > 0 ? "change-up" : delta < 0 ? "change-down" : "change-neutral";
                text = (delta > 0 ? "▲ " : delta < 0 ? "▼ " : "") + Math.abs(delta).toFixed(2) + "pp";
            }
            // party logo and abbreviation, as in the Key Councils table (the template had a colour dot here; the dot stays
            // only for a party without a logo on file)
            logo = G.GetImage(p.ID);
            rows.push('<tr><th scope="row"><span class="party-identity">' +
                (logo ? '<img src="Party_Images/' + esc(String(logo).replace(" ", "%20")) + '" alt="" class="council-party-logo" />'
                      : '<span class="party-dot" style="background:' + esc(G.GetPartyColor(p.ID)) + '" aria-hidden="true"></span>') +
                "<span" + nameAttr(p.ID, G.GetAbrivation(p.ID)) + ">" + esc(G.GetAbrivation(p.ID)) + "</span></span></th>" +
                "<td>" + esc(num(p.TotalValidVotes)) + "</td><td>" + esc(pct(p.PercOfVotes)) + "</td>" +
                '<td class="' + cls + '">' + text + "</td>" +
                "<td>" + esc(num(p.CouncilsWon)) + "</td><td>" + esc(num(p.MajorityWon)) + "</td><td>" + esc(num(p.TotalSeatsWon)) + "</td></tr>");
        }
        if (rows.length) { $("#lgerd-top-parties tbody").html(rows.join("")); } else { topPartiesMessage("Awaiting Results Capture"); }
    }
    G.lgerdRenderTopParties = renderTopParties;

    /* ------------------------------------------------------ header + footer stats */
    /* ReportDate is ISO 8601 with the results system's own offset (e.g. 2022-01-15T17:50:57.5263201+02:00).
       The wall-clock time in the string is shown as-is, so every viewer sees the same time regardless
       of their own time zone; converting through Date() would shift it for viewers outside SAST. */
    function formatReportDate(iso) {
        var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(iso || "")), d;
        if (m) { return parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1] + ", " + m[4] + ":" + m[5]; }
        d = new Date(iso);
        if (isNaN(d.getTime())) { return null; }
        function two(n) { return (n < 10 ? "0" : "") + n; }
        return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() + ", " + two(d.getHours()) + ":" + two(d.getMinutes());
    }
    /* The footer toggle at the foot of the rail shows the percentage complete ("87%") above the word "complete".
       Without a percentage it shows a grey dash. */
    function railPercent(value) {
        var span = el("lgerd-footer-pct"), n;
        if (!span) { return; }
        n = value === "" || value == null ? NaN : parseFloat(value);
        if (isNaN(n)) { span.textContent = "–"; span.parentElement.classList.remove("has-percent"); return; }
        n = Math.max(0, Math.min(100, n));
        span.textContent = pct(Math.round(n));
        span.parentElement.classList.add("has-percent");
    }
    function setStat(key, done, total) {   // footer and the More Info drawer carry the same figures
        setText("stat-" + key + "-done", num(done));
        setText("stat-" + key + "-total", num(total));
        setText("lgerd-info-" + key + "-done", num(done));
        setText("lgerd-info-" + key + "-total", num(total));
    }
    /* The area the figures belong to. The rail button gets the short form ("South Africa", the province, the
       municipality's code - the part of "JHB - City of Johannesburg" before the dash, as About.aspx's banner shows it -
       "Ward 135", "VD 32860728"), the footer drawer's heading the long form. A province, ward or voting district is
       found inside the file just loaded by the rows DisplayGrid drew (the entry's own PartyBallotResults array), which
       holds whichever way the user got there; the other LoadStatsBars callers pass no rows, so those fall back to the
       dropdown the user picked from, then to the id main_functions.js stored on the drill-down. Those hidden fields are
       never cleared on the way back up, so the level itself always comes from `showing`. */
    function municParts(name) {   // "JHB - City of Johannesburg" -> code and name
        var m = /^\s*(\S+)\s*-\s*(.+?)\s*$/.exec(String(name || ""));
        return m ? { code: m[1], name: m[2] } : { code: String(name || ""), name: String(name || "") };
    }
    function wardNo(id) { return parseInt(String(id || "").slice(-3), 10) || id || ""; }   // the last three digits: 79800135 is ward 135 of municipality 79800, 24401026 ward 26 of 24401
    function pickedId(ddl, hidden) {
        var v = $("#" + ddl).val();
        if (!v || v === "0") { v = $("#" + hidden).val(); }
        return v && v !== "0" ? String(v) : "";
    }
    function first(list, test) { var i; for (i = 0; list && i < list.length; i++) { if (test(list[i])) { return list[i]; } } return null; }
    function withRows(list, rows) { return rows ? first(list, function (e) { return e.PartyBallotResults === rows; }) : null; }
    function levelEntry(o, rows) {   // { entry, ward, munic }: the current level's entry inside o, when o is a level above it, and the municipality it is in
        var lv = level(), id, i, w, v, munic = null;
        if (!o) { return { entry: null, ward: null, munic: null }; }
        if (lv === "province" && o.ProvinceResults) {   // the province picker draws a province from the national file
            id = pickedId("ddlProvince", "MainContent_HiddenProvinceID");
            return { entry: withRows(o.ProvinceResults, rows) || first(o.ProvinceResults, function (p) { return String(p.ProvinceID) === id; }), ward: null, munic: null };
        }
        if ((lv === "munic" || lv === "ward" || lv === "vd") && o.ProvinceResults) {
            // pinning a party (main_functions.js showPartyViewById) refreshes the figures from the national file at any
            // level: the municipality's own entry there carries its counts and name (its wards carry none, so a ward or
            // voting district shows the municipality's figures, as it does from the municipality file)
            id = pickedId("ddlMunics", "MainContent_HeddenmunicID");
            // a ward's or voting district's own counts are only in the municipality file, which the shared script keeps
            // as MunicData while it is the one on screen
            if (lv !== "munic" && G.MunicData && G.MunicData.WardResults && String(G.MunicData.MunicipalityID) === id) { return levelEntry(G.MunicData, null); }
            for (i = 0; i < o.ProvinceResults.length && !munic; i++) {
                munic = first(o.ProvinceResults[i].MunicipalityResults, function (m) { return String(m.MunicipalityID) === id; });
            }
            return { entry: lv === "munic" ? munic : null, ward: null, munic: munic };
        }
        if ((lv === "ward" || lv === "vd") && o.WardResults) {   // ward and voting district views draw from the municipality file
            for (i = 0; i < o.WardResults.length; i++) {
                w = o.WardResults[i];
                if (lv === "ward" && w.PartyBallotResults === rows) { return { entry: w, ward: w, munic: o }; }
                if (lv === "vd") { v = withRows(w.VotingDistrictResults, rows); if (v) { return { entry: v, ward: w, munic: o }; } }
            }
            id = pickedId("ddlWards", "MainContent_HiddenWardID");
            w = first(o.WardResults, function (x) { return String(x.WardID) === id; });
            if (lv === "ward" || !w) { return { entry: w, ward: w, munic: o }; }
            id = pickedId("ddlVds", "MainContent_HiddenVDNumber");
            return { entry: first(w.VotingDistrictResults, function (x) { return String(x.VotingDistrictID) === id; }), ward: w, munic: o };
        }
        return { entry: null, ward: null, munic: o.WardResults ? o : null };
    }
    function levelNames(o, found) {
        var lv = level(), mp, prov, w, vd;
        if (lv === "province") {
            prov = (found.entry && found.entry.Province) || (o && o.Province) || $("#ddlProvince option:selected").text() || "";
            return { short: prov, long: prov };
        }
        if (lv === "munic" || lv === "ward" || lv === "vd") {
            mp = municParts((found.munic || o || {}).Municipality);
            if (lv === "munic") { return { short: mp.code, long: mp.name }; }
            w = found.ward ? found.ward.WardID : pickedId("ddlWards", "MainContent_HiddenWardID");
            if (lv === "ward") { return { short: "Ward " + wardNo(w), long: "Ward " + wardNo(w) + ", " + mp.name }; }
            vd = found.entry ? found.entry.VotingDistrictID : pickedId("ddlVds", "MainContent_HiddenVDNumber");
            return { short: "VD " + vd, long: "VD " + vd + ", Ward " + wardNo(w) + ", " + mp.name };
        }
        return { short: "South Africa", long: "South Africa" };   // national, and the by-election views
    }
    function railLevel(names) {
        setText("lgerd-footer-level", names.short);
        setText("lgerd-footer-area", names.long);
    }
    G.LoadStatsBars = function (o, rows) {   // rows: the PartyBallotResults DisplayGrid drew, when it is the caller
        var p, seats, t, found, s;
        if (!o || (o.VDExpected == null && o.PartyBallotResults == null)) { return; }   // nothing loaded (no-data state)
        found = levelEntry(o, rows);
        // the level's own counts when the file carries them (the lite files have none below municipality, so a ward or
        // voting district shows its municipality's, as About.aspx does)
        s = found.entry && found.entry.VDExpected > 0 ? found.entry : (found.munic && found.munic !== o && found.munic.VDExpected > 0 ? found.munic : o);
        p = s.Perc_VDsComplete != null ? s.Perc_VDsComplete : 0;
        if (isNationalObject(o)) { renderKeyCouncils(o); renderTopParties(o); }   // the national file (also with ProvinceResults null): refresh the Metro Councils and Top 10 drawers

        // template header and footer
        railLevel(levelNames(o, found));
        setText("lblPecentcomplete", pct(p));
        setText("votes-counted-percent", pct(p));
        setText("lgerd-info-pct", pct(p));
        railPercent(p);
        // Custom.css (FindYourResults control) pins .progress-bar to 40% with !important, so the width goes through a CSS variable
        $(".election-progress").each(function () { this.style.setProperty("--lgerd-progress", p + "%"); });
        $(".election-progress").attr("aria-valuenow", p);
        setStat("vd", s.VDsComplete, s.VDExpected);
        setStat("ward", s.WardsComplete, s.WardExpected);
        setStat("munic", s.MuncipalitiesComplete, s.MunicExpected);
        $.each(["stat-seats", "lgerd-info-seats"], function (i, id) {
            seats = el(id);
            if (!seats) { return; }
            if (isByElection()) { seats.setAttribute("hidden", "hidden"); }
            else { seats.removeAttribute("hidden"); }
        });
        if (!isByElection()) { setStat("seats", (s.SeatsExpected != null ? s : o).SeatsComplete, (s.SeatsExpected != null ? s : o).SeatsExpected); }   // ward and voting-district entries carry no seat figures
        // Last updated shows the ReportDate of the results file just loaded (every level's file carries one, written
        // in the same batch run), so it always belongs to the selected year, also after a year switch at province level
        if (o.ReportDate) {
            t = el("lblLastUpdated");
            if (t) { t.textContent = formatReportDate(o.ReportDate) || ""; t.setAttribute("datetime", o.ReportDate); }
        }
        // header title year follows the year the user picked; the scripts treat the live election as 2021 internally
        if (!isByElection()) { $("#site-header h1 strong").text($("#ddlYear").val() || G.SelectedYear || ""); }

        // legacy elements (parked in the holding area); other code paths still write them directly
        $(".vdbar").css("width", p + "%");
        setText("lblvdbarPercent", pct(p));
        setText("lblvdbar", o.VDsComplete + " of " + o.VDExpected + " Voting Districts completed");
        $(".wardbar").css("width", o.Perc_WardsComplete + "%");
        setText("lblwardbarPercent", pct(o.Perc_WardsComplete));
        setText("lblwardbar", o.WardsComplete + " of " + o.WardExpected + " Wards completed");
        $(".municbar").css("width", o.Perc_MunicipalityComplete + "%");
        setText("lblmunicbarPercent", pct(o.Perc_MunicipalityComplete));
        setText("lblmunicbar", o.MuncipalitiesComplete + " of " + o.MunicExpected + " Municipalities completed");
        if (!isByElection()) {
            $("#trseatbar").css("display", "inline");
            $(".seatbar").css("width", o.Perc_SeatsComplete + "%");
            setText("lblseatbarPercent", pct(o.Perc_SeatsComplete));
            setText("lblseatbar", o.SeatsComplete + " of " + o.SeatsExpected + " Seats allocated");
        } else {
            $("#trseatbar").css("display", "none");
        }
    };

    /* ------------------------------------------------------ inline-SVG sparklines */
    /* Draws every td[data-sparkline] as the template's trend graphic: a thin line through the
       elections and a filled dot per election, in the template's greys and blue. Years come from data-years, or from
       a label row below the cell (the About.aspx markup shape) as a fallback. */
    G.buildSparksLine = function () {
        var W = 120, H = 42, PX = 8, TOP = 5, BOT = 24, LABEL_Y = 38;
        function r1(v) { return Math.round(v * 10) / 10; }
        $("td[data-sparkline]").each(function () {
            var $td = $(this), raw = String($td.attr("data-sparkline") || ""), parts = raw.split(";")[0].split(","),
                years = ($td.attr("data-years") || "").split(",").map(function (s) { return s.replace(/^\s+|\s+$/g, ""); }).filter(Boolean),
                line = TREND_LINE, dot = TREND_DOT, last = TREND_LAST,
                values = [], n, i, v, x, y, min = Infinity, max = -Infinity, range, step, path = "", dots = "", axis = "", labels = [], pen = false;
            if (!years.length) {
                years = $td.closest("tr").next("tr").children("td").map(function () { return $.trim($(this).text()); }).get();
            }
            for (i = 0; i < parts.length; i++) {
                v = parseFloat(parts[i]);
                values.push(isNaN(v) ? null : v);
                if (!isNaN(v)) { if (v < min) { min = v; } if (v > max) { max = v; } }
            }
            n = values.length;
            if (!isFinite(min)) { $td.empty(); return; }
            range = max - min;
            step = n > 1 ? (W - 2 * PX) / (n - 1) : 0;
            for (i = 0; i < n; i++) {
                v = values[i];
                x = r1(n > 1 ? PX + i * step : W / 2);
                // year label under every point, as on About.aspx
                if (years[i]) { axis += '<text x="' + x + '" y="' + LABEL_Y + '" text-anchor="middle" font-size="8.5" font-family="Arial, sans-serif" fill="' + TREND_DOT + '">' + esc(years[i]) + "</text>"; }
                if (v === null) { pen = false; continue; }
                y = r1(range ? BOT - (v - min) / range * (BOT - TOP) : (TOP + BOT) / 2);
                path += (pen ? " L" : (path ? " M" : "M")) + x + " " + y;
                pen = true;
                labels.push((years[i] ? years[i] + ": " : "") + v + "% support");
                // visible dot plus a larger invisible hit area that carries the tooltip text
                dots += '<circle cx="' + x + '" cy="' + y + '" r="3" fill="' + (i === n - 1 ? last : dot) + '"/>' +
                    '<circle class="trend-hit" cx="' + x + '" cy="' + y + '" r="8" fill="transparent" data-year="' + esc(years[i] || "") + '" data-value="' + esc(v + "%") + '"/>';
            }
            $td.html('<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" style="display:block;margin:0 auto;overflow:visible" role="img" aria-label="' + esc(labels.join(", ")) + '">' +
                '<path d="' + path + '" fill="none" stroke="' + line + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>' + dots + axis + "</svg>");
        });
    };
    /* Tooltip for the sparkline points: one floating box, shown while a point is hovered (or tapped). */
    var $trendTip = null;
    function trendTip() {
        if (!$trendTip) { $trendTip = $('<div class="lgerd-trend-tip" role="tooltip" hidden></div>').appendTo(document.body); }
        return $trendTip;
    }
    /* Native listeners: the page's jQuery (1.9) cannot match SVG elements in delegated selectors. */
    function hitOf(e) { var t = e.target; return t && t.closest ? t.closest("td[data-sparkline] circle.trend-hit") : null; }
    document.addEventListener("mouseover", function (e) {
        var hit = hitOf(e), r, $tip, left, top;
        if (!hit) { return; }
        r = hit.getBoundingClientRect(); $tip = trendTip();
        $tip.html("<strong>" + esc(hit.getAttribute("data-year")) + "</strong> " + esc(hit.getAttribute("data-value")) + " support").prop("hidden", false);
        left = r.left + r.width / 2 + window.pageXOffset - $tip.outerWidth() / 2;
        top = r.top + window.pageYOffset - $tip.outerHeight() - 6;
        $tip.css({ left: Math.max(4, left) + "px", top: Math.max(4, top) + "px" });
    });
    document.addEventListener("mouseout", function (e) {
        if (hitOf(e) && $trendTip) { $trendTip.prop("hidden", true); }
    });
    document.addEventListener("touchstart", function (e) {
        if ($trendTip && !(e.target && e.target.closest && e.target.closest("td[data-sparkline]"))) { $trendTip.prop("hidden", true); }
    }, { passive: true });
    /* ------------------------------------------------------ compare parties (modal) */
    /* Two parties' national % support on one larger trend chart. The figures are the ones the results grid already
       holds and they do not depend on the election being viewed: each party's sparkline values (yearsFor over the
       national history file, 2000 to 2021), plus the 2026 % Support figure once the grid has drawn the 2026 results
       (see compareSeries). Nothing further is loaded. */
    var COMPARE_YEARS = YEARS.concat([2026]);
    var COMPARE_FALLBACK = ["#0047ba", "#40c2b2"];
    function loadedNational() {
        var d = G.ElectionData;
        return !isByElection() && d && typeof d === "object" && $.isArray(d.PartyBallotResults) ? d.PartyBallotResults : [];
    }
    function loadedParty(id) {
        var list = loadedNational(), i;
        for (i = 0; i < list.length; i++) { if (String(list[i].ID) === String(id)) { return list[i]; } }
        return null;
    }
    /* Parties of the results on screen first (grid order), then every other party of the history file, the most
       recently and most strongly supported first. OTHER is an aggregate without a history and is left out. */
    function compareParties() {
        var loaded = loadedNational(), hist = (G.HistoryNationalYears || {}).National || [], seen = {}, current = [], others = {}, i, r, id, o;
        for (i = 0; i < loaded.length; i++) {
            id = String(loaded[i].ID);
            if (id === "-2" || seen[id]) { continue; }
            seen[id] = true;
            current.push({ id: id, abbr: id === "0" ? "IND" : (G.GetAbrivation(id) || id) });
        }
        for (i = 0; i < hist.length; i++) {
            r = hist[i]; id = String(r.lPartyId);
            if (seen[id] || id === "-2") { continue; }
            o = others[id] || (others[id] = { id: id, abbr: r.sPartyAbbr || G.GetAbrivation(id) || id, year: 0, value: 0 });
            if (r.lYear >= o.year) { o.year = r.lYear; o.value = parseFloat(r.iPercentageSupport) || 0; }
        }
        others = $.map(others, function (p) { return p; }).sort(function (a, b) { return (b.year - a.year) || (b.value - a.value); });
        return { current: current, others: others };
    }
    /* 2000 to 2021 are exactly the grid sparkline's values (the same yearsFor call as DisplayGrid), whichever election is
       on screen. 2026 is not part of the sparklines: it is each party's % Support as drawn in the grid while the 2026
       results were on screen, remembered here so that it too stays the same when another election is selected. */
    var COMPARE_2026 = {};
    function remember2026(parties) {
        var i;
        for (i = 0; i < parties.length; i++) { if (parties[i].PercOfVotes != null) { COMPARE_2026[String(parties[i].ID)] = parseFloat(parties[i].PercOfVotes) || 0; } }
    }
    function compareSeries(id) {
        var row = loadedParty(id), vals, latest = COMPARE_2026[String(id)];
        if (String(id) === "0") {   // the feed carries the independents' own history on the row itself (see DisplayGrid)
            vals = row ? [row.Year2000 || 0, row.Year2006 || 0, row.Year2011 || 0, row.Year2016 != null ? row.Year2016 : (row.Year2011 || 0),
                          row.Year2021 != null ? row.Year2021 : (row.Year2011 || 0)] : [null, null, null, null, null];
        } else {
            vals = yearsFor((G.HistoryNationalYears || {}).National, id);
        }
        return vals.concat([latest != null ? latest : null]);
    }
    function compareColours(a, b) {
        var ca = G.GetPartyColor(a) || COMPARE_FALLBACK[0], cb = G.GetPartyColor(b) || COMPARE_FALLBACK[1];
        return { a: ca, b: cb, same: String(ca).toLowerCase() === String(cb).toLowerCase() };
    }
    function compareChart(names, series, colours) {
        var W = 760, H = 340, L = 48, R = 24, T = 26, B = 44, n = COMPARE_YEARS.length, max = 0, i, s, v, x, y, top, step, ticks,
            STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50], grid = "", axis = "", lines = "", dots = "", labels = "", path, pen, other, above;
        function r1(z) { return Math.round(z * 10) / 10; }
        function px(k) { return r1(L + 22 + k * (W - L - R - 44) / (n - 1)); }   // first and last year inset, so their value labels clear the tick labels and the edge
        function py(z) { return r1(H - B - (z / top) * (H - T - B)); }
        for (s = 0; s < 2; s++) { for (i = 0; i < n; i++) { if (series[s][i] != null && series[s][i] > max) { max = series[s][i]; } } }
        // a round step that gives about five gridlines, and the axis ends on the first gridline at or above the highest figure
        step = STEPS[STEPS.length - 1];
        for (i = 0; i < STEPS.length; i++) { if (STEPS[i] >= max / 5) { step = STEPS[i]; break; } }
        ticks = Math.max(1, Math.ceil(max / step - 1e-9));
        top = ticks * step;
        for (i = 0; i <= ticks; i++) {
            y = py(i * step);
            grid += '<line x1="' + L + '" y1="' + y + '" x2="' + (W - R) + '" y2="' + y + '" class="compare-gridline' + (i === 0 ? " compare-baseline" : "") + '"/>' +
                '<text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="compare-tick">' + r1(i * step) + "%</text>";
        }
        for (i = 0; i < n; i++) {
            x = px(i);
            grid += '<line x1="' + x + '" y1="' + T + '" x2="' + x + '" y2="' + (H - B) + '" class="compare-gridline compare-gridline-x"/>';
            axis += '<text x="' + x + '" y="' + (H - B + 22) + '" text-anchor="middle" class="compare-year">' + COMPARE_YEARS[i] + "</text>";
        }
        for (s = 0; s < 2; s++) {
            path = ""; pen = false;
            for (i = 0; i < n; i++) {
                v = series[s][i];
                if (v == null) { pen = false; continue; }
                x = px(i); y = py(v);
                path += (pen ? " L" : (path ? " M" : "M")) + x + " " + y;
                pen = true;
                // the higher of the two figures is labelled above its point, the lower one below, so they do not collide
                other = series[1 - s][i];
                above = other == null || v > other || (v === other && s === 0) || y + 19 > H - B;   // nor may a label drop onto the year labels under the baseline
                dots += '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + esc(colours[s]) + '" class="compare-dot"><title>' + esc(names[s] + " " + COMPARE_YEARS[i] + ": " + v + "% support") + "</title></circle>";
                labels += '<text x="' + x + '" y="' + r1(above ? y - 10 : y + 19) + '" text-anchor="middle" class="compare-value">' + esc(v + "%") + "</text>";
            }
            lines += '<path d="' + path + '" class="compare-casing"/>' +
                '<path d="' + path + '" class="compare-line" stroke="' + esc(colours[s]) + '"' + (s === 1 && colours.same ? ' stroke-dasharray="9 6"' : "") + "/>";
        }
        return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(names[0] + " and " + names[1] + ": national % support by election year; the figures are in the table below") + '">' +
            grid + axis + lines + dots + labels + "</svg>";
    }
    function compareTable(names, series, colours) {
        var head = '<tr><th scope="col">Party</th>', rows = "", gap = '<tr class="compare-gap"><th scope="row">Difference</th>', i, s, d;
        for (i = 0; i < COMPARE_YEARS.length; i++) { head += '<th scope="col">' + COMPARE_YEARS[i] + "</th>"; }
        for (s = 0; s < 2; s++) {
            rows += '<tr><th scope="row"><span class="party-dot" style="background:' + esc(colours[s]) + '" aria-hidden="true"></span>' + esc(names[s]) + "</th>";
            for (i = 0; i < COMPARE_YEARS.length; i++) { rows += "<td>" + (series[s][i] == null ? "–" : esc(series[s][i] + "%")) + "</td>"; }
            rows += "</tr>";
        }
        for (i = 0; i < COMPARE_YEARS.length; i++) {
            d = series[0][i] == null || series[1][i] == null ? null : Math.round((series[0][i] - series[1][i]) * 100) / 100;
            gap += "<td>" + (d == null ? "–" : (d > 0 ? "+" : "") + d + "pp") + "</td>";
        }
        return "<thead>" + head + "</tr></thead><tbody>" + rows + gap + "</tr></tbody>";
    }
    function drawCompare() {
        var a = $("#lgerd-compare-a").val(), b = $("#lgerd-compare-b").val(), names, series, colours, c;
        if (a == null || b == null) { $("#lgerd-compare-chart, #lgerd-compare-table").empty(); setText("lgerd-compare-note", "No party history is available yet."); return; }
        names = [$("#lgerd-compare-a option:selected").text(), $("#lgerd-compare-b option:selected").text()];
        series = [compareSeries(a), compareSeries(b)];
        c = compareColours(a, b);
        colours = [c.a, c.b]; colours.same = c.same;
        $("#lgerd-compare-swatch-a").css("background", c.a);
        $("#lgerd-compare-swatch-b").css("background", c.b).toggleClass("is-dashed", c.same);
        $("#lgerd-compare-chart").html(compareChart(names, series, colours));
        $("#lgerd-compare-table").html(compareTable(names, series, colours));
        setText("lgerd-compare-note", series[0][5] == null && series[1][5] == null
            ? "2026 is added for each party once its 2026 results are captured."
            : "");
    }
    function fillComparePickers() {
        var parties = compareParties(), keepA = $("#lgerd-compare-a").val(), keepB = $("#lgerd-compare-b").val(), all = parties.current.concat(parties.others), html = "";
        function options(list) { return $.map(list, function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.abbr) + "</option>"; }).join(""); }
        function has(id) { return id != null && $.grep(all, function (p) { return p.id === String(id); }).length > 0; }
        if (parties.current.length) { html += '<optgroup label="Results on screen">' + options(parties.current) + "</optgroup>"; }
        if (parties.others.length) { html += '<optgroup label="' + (parties.current.length ? "Other parties" : "Parties") + '">' + options(parties.others) + "</optgroup>"; }
        $("#lgerd-compare-a, #lgerd-compare-b").html(html);
        // keep the previous choice while it is still listed; otherwise the first two parties
        if (all.length) {
            $("#lgerd-compare-a").val(has(keepA) ? keepA : all[0].id);
            $("#lgerd-compare-b").val(has(keepB) ? keepB : (all[1] || all[0]).id);
        }
    }
    if (el("compare-modal")) {
        el("compare-modal").addEventListener("show.bs.modal", function () { fillComparePickers(); drawCompare(); });
        $(document).on("change", "#lgerd-compare-a, #lgerd-compare-b", drawCompare);
    }

    /* ------------------------------------------------------ awaiting-results state */
    /* The results system publishes the national file with ProvinceResults null or empty until the first province has
       anything to report. The results team's rule (31 Oct 2026): while that is so, nothing on the page offers a way into
       the results. The party cards give way to the "No Result" card (the no-data state's card; that wording from Kevin, 31 Oct), the party
       names in the grid are plain text and a party cannot be opened whichever way it is asked for (showPartyViewById
       returns at once, for the grid and the party search alike), the row above the map (the engine's breadcrumb and its
       View-map-by controls) shows nothing but keeps its place so the map does not move, every control in the search
       drawer is disabled, and the Metro Councils and Top
       10 drawers say "Awaiting Results Capture" (renderKeyCouncils, renderTopParties). The boot script (2d) hands every
       national file of a picker year to lgerdNationalLoaded before the shared script draws from it, so the state follows
       the file: one with ProvinceResults (another year, or the first captured results after a refresh) ends it and puts
       everything back. The map itself is left to the engine, which draws the file as it is.
       The state is the national view only. A year switch carries the other year's view over - a pinned party (the shared
       script would reload the party's file and draw its province grid and map) or a drilled level (it would reload that
       level's file) - so a pinned party is taken off before the shared script draws, which then draws the plain national
       grid and map itself, and a request for anything below national is not sent by the boot script (2e), which asks
       for lgerdAwaitingReset: back to national the shared script's own way (ClearParty). */
    var awaiting = false;
    function hasProvinceResults(o) {
        var pr = o && o.ProvinceResults, k;
        if (!pr) { return false; }
        if (Array.isArray(pr)) { return pr.length > 0; }
        for (k in pr) { if (Object.prototype.hasOwnProperty.call(pr, k)) { return true; } }   // {} counts as empty
        return false;
    }
    /* The national file, also when its ProvinceResults are null or missing: it has neither MunicipalityResults (a province
       file) nor WardResults (a municipality file). */
    function isNationalObject(o) {
        return !!o && typeof o === "object" && (o.ProvinceResults !== undefined ||
            (o.PartyBallotResults !== undefined && o.MunicipalityResults === undefined && o.WardResults === undefined && o.ProvinceExpected != null));
    }
    /* Every control in the search drawer (ID number box and button, party box, province and municipality selects, reset)
       is disabled for the state and put back exactly as it was: the municipality select has a disabled state of its own
       until a province is picked. The hidden server controls the ID search posts back through are not in the drawer. */
    function setSearchDrawer(enabled) {
        var form = el("results-search-form");
        if (!form) { return; }
        $(form).find("input:not([type=hidden]), select, button").each(function () {
            if (!enabled) {
                if (!this.hasAttribute("data-lgerd-was-disabled")) { this.setAttribute("data-lgerd-was-disabled", this.disabled ? "1" : "0"); }
                this.disabled = true;
            } else if (this.hasAttribute("data-lgerd-was-disabled")) {
                this.disabled = this.getAttribute("data-lgerd-was-disabled") === "1";
                this.removeAttribute("data-lgerd-was-disabled");
            }
        });
        form.classList.toggle("is-disabled", !enabled);
        form.setAttribute("aria-disabled", enabled ? "false" : "true");
        if (!enabled) { $("#linkclear2").hide(); }   // the party box's clear cross
    }
    /* Takes a pinned party off the page as the shared script's own clear does, without its reload: the party box, its
       clear cross, the chip above the grid and the phone's copy of it; the council summary under the map comes back. */
    function unpin() {
        G.partyIdshowing = "0";
        $(".partyColumn, #mobile-pin-visible").css("display", "none");
        $("#dvSearchResultsForParty").hide();
        $("#ValueKey, #tags").val("");
        $("#linkclear2").hide();
        $("#HungStates").parent().show();
    }
    function setAwaiting(on) {
        on = !!on;
        awaiting = on;
        G.__lgerdAwaiting = on;
        if (document.body) { document.body.classList.toggle("lgerd-awaiting", on); }   // the stylesheet empties the row above the map
        setSearchDrawer(!on);
        if (!on) { return; }
        // A party pinned in another year's view: without it the shared script's callback, which runs next, takes its
        // no-party branch and draws the plain national grid and map from this file instead of reloading the party's.
        if (partyView()) { unpin(); }
        // A level below national carried over from another year's view: the shared script asked for that level's file
        // on the switch, before this file answered (its answer is not drawn: boot script 2e); back to national.
        if (!isByElection() && level() && level() !== "national") { G.lgerdAwaitingReset(); }
        // The shared script draws the grid and the cards right after this call, and both follow the flag. A grid already
        // on screen (the render script's own national fetch after a year switch in the party view) loses its links here.
        $("#NewGrid a.party-link").replaceWith(function () { return $("<span></span>").attr("data-party-name", this.getAttribute("data-party-name")).html(this.innerHTML); });
        $("#party-cards").html(emptyCardHtml("No Result"));
        releaseTitle();   // the heading keeps the scripts' own text: there is no leading party for the engine's banner to name
        if (!isByElection() && (!level() || level() === "national")) { setText("MainContent_lbllABEL", "National Summary Results"); }
    }
    G.lgerdNationalLoaded = function (data) {
        if (!data || typeof data !== "object") { return; }
        setAwaiting(!hasProvinceResults(data));
    };
    /* The boot script (2e) did not send a request for a level below national - a level, or a pinned party's drill-down,
       that a year switch carried over. Back to the national view the shared script's own way: ClearParty reloads the
       national file at national level and draws grid and map from it without a party, and the state follows that file
       as it always does. The level's own markers the shared script set before its request are put back first. */
    var resetTimer = null;
    function resetToNational() {
        if (!awaiting) { return; }
        unpin();
        G.showing = "national";
        $("#ddlProvince").val("0");
        $("#ddlMunics, #ddlWards, #ddlVds").css("display", "none");
        setText("lblLevel", "South Africa");
        if (typeof G.ClearParty === "function") { G.ClearParty(); }
    }
    // Asked for from inside the shared script's flows (a request it makes, an answer it is waiting for), so the reset
    // runs once the current flow has finished with the page, and once however many times it was asked for meanwhile.
    G.lgerdAwaitingReset = function () {
        if (resetTimer || !awaiting) { return; }
        resetTimer = setTimeout(function () { resetTimer = null; resetToNational(); }, 0);
    };

    /* ------------------------------------------------------------ opening a party */
    /* Every way of opening (pinning) a party calls showPartyViewById: the party search, the grid's party links and the
       Top 10 drawer. It does nothing in the awaiting-results state (above). Otherwise the party's own results file for
       the year on screen is looked for first (tech lead, 4 Nov 2026): the search list carries every party that ever
       contested, so a party can have no file for the year (it did not contest it, or the year's party files are not
       published yet), and the shared script would show the chip above the grid, empty the grid and put the figures back
       to national before it asks for the file, then leave the page that way when the file is not there. With no file
       nothing is done at all: no chip, no request, the page stays as it is, and a line in the console says why. The
       question is a HEAD request for the URL the shared script itself will ask for (the file runs to 1.3 MB, and the
       newest year's copy is never cached, so it is not fetched twice); only a definite "not found" (404) stops the open,
       any other answer, including none, leaves the shared script to its own handling (boot script 2c). When a second
       party is picked before the first answer, the first is dropped. */
    var openPartyView = G.showPartyViewById, openAsked = 0;   // the shared script's; the last open asked for
    function partyFileUrl(id) {
        var year = isByElection() ? G.SelectedByElection : G.SelectedYear;
        return "MapsJason/" + year + "/" + G.formPartyName(id, year) + ".js";
    }
    function openParty(id, open) {
        var url, asked = ++openAsked;
        if (awaiting) { return false; }
        if (typeof G.formPartyName !== "function") { return open(); }
        url = partyFileUrl(id);
        $.ajax({ type: "HEAD", url: url, cache: false })
            .done(function () { if (asked === openAsked) { open(); } })
            .fail(function (jq) {
                if (asked !== openAsked) { return; }
                if (jq && jq.status === 404) {
                    if (G.console && G.console.info) { G.console.info("LGEResultsDashboard: party " + id + " has no results file for " + (isByElection() ? "by-election " + G.SelectedByElection : G.SelectedYear) + ", not opened: " + url); }
                    return;
                }
                open();
            });
    }
    if (typeof openPartyView === "function") {
        G.showPartyViewById = function () {
            var self = this, args = arguments;
            return openParty(args[0], function () { return openPartyView.apply(self, args); });
        };
    }
    /* The party search's own select handler (main_functions.js LoadPartySearch) calls showPartyViewById and then shows
       the chip and the clear cross itself, whatever that call did. Once the shared script has built the autocomplete
       (when the search list arrives, and again after the ID search's postback) the handler is replaced by one that only
       opens the party as above, which shows chip and cross itself; a party with no file leaves the box reading the name
       picked and changes nothing else. (The original also writes the key to #valueKey, which this page does not have.) */
    (function () {
        var build = G.LoadPartySearch;
        if (typeof build !== "function") { return; }
        G.LoadPartySearch = function () {
            var result = build.apply(this, arguments), box = $("#tags");
            if (box.data("ui-autocomplete")) {
                box.autocomplete("option", "select", function (event, ui) { G.showPartyViewById(ui.item.key); });
            }
            return result;
        };
    })();

    /* ------------------------------------------------------------- no-data state */
    /* Called by lgeresultsdashboard_boot.js when the national results file fails to load on a first load, with
       nothing on screen yet (a failure after that leaves the page as it is: boot script 2c). Shows the grid
       headings with a single "Awaiting Results Capture" row, clears the cards and the header/footer figures,
       and keeps the title on the selected year. No map is drawn: the map area stays as it is. */
    G.lgerdRenderNoData = function (url, status) {
        var lv = level(), be = isByElection(), head;
        /* No national file for the year means no results at any level: a year switch made at province or
           municipality level comes back to the national view (outline map, empty grid) as a fresh load would. */
        if (!be && lv && lv !== "national") {
            G.showing = lv = "national";
            releaseTitle();
            setText("MainContent_lbllABEL", "National Summary Results");
            $("#ddlProvince").val("0");
            $(".partyColumn").css("display", "none");
        }
        if (!lv || lv === "national") {
            head = be ? [{ html: "Party" }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }])
                      : [trendHead(), { html: "Party" }].concat(councilsHead(), [{ html: "Seats" }, { html: "% Support" }]);
        } else {
            head = partyGridShape().head;
        }
        $("#NewGrid").html(table("trtfula", head, ['<tr class="no-data"><td colspan="' + head.length + '">Awaiting Results Capture</td></tr>']));
        G.__lgerdNoData = true;
        lastParties = null;                     // the map-type change listener must not redraw the previous year's cards
        if (!be && (!lv || lv === "national")) { G.ElectionData = {}; }   // nothing of the previous year may be redrawn as this year
        $("#party-cards").html(emptyCardHtml("No Result"));   // keeps the cards row's height (the map sits under it)
        $("#HungStates").empty();
        $(".partyColumn").css("display", "none");
        setText("lblPecentcomplete", "\u2013");
        setText("votes-counted-percent", "\u2013");
        setText("lgerd-info-pct", "\u2013");
        railPercent("");                        // no percentage: the rail button shows its grey dash
        if (!lv || lv === "national") { railLevel({ short: "South Africa", long: "South Africa" }); }
        $(".election-progress").each(function () { this.style.setProperty("--lgerd-progress", "0%"); });
        $(".election-progress").attr("aria-valuenow", 0);
        $.each(["vd", "ward", "munic", "seats"], function (i, k) { setStat(k, "\u2013", "\u2013"); });
        var t = el("lblLastUpdated"); if (t) { t.textContent = ""; t.removeAttribute("datetime"); }
        if (!be) { $("#site-header h1 strong").text($("#ddlYear").val() || ""); }
        if (!lv || lv === "national") { keyCouncilsMessage("Awaiting Results Capture"); topPartiesMessage("Awaiting Results Capture"); }
        /* No national file on a first load: mirror the state main_functions.js LoadDataMap would have set (map type,
           province picker, level label) so later interactions start from a known state. The map is not drawn (2c). */
        if ((!lv || lv === "national") && !be && /LiteMapsNational/.test(url) && G.electionMap && G.electionMap.MapType) {
            G.TypeShowing = G.electionMap.MapType.VOTES;
            $("#ddlProvince").val("0");
            setText("lblLevel", "South Africa");
        }
        if (G.console && G.console.info) { G.console.info("LGEResultsDashboard: no results file yet (" + status + "): " + url); }
    };

    /* overrides are installed: release the data callbacks lgeresultsdashboard_boot.js is holding */
    if (typeof G.lgerdRenderReady === "function") { G.lgerdRenderReady(); }
})(window, jQuery);
