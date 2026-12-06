/*
    lgeresultsdashboard_boot.js  -  LGEResultsDashboard.aspx only. Loaded after the election map
    loader and BEFORE main_functions.js.

    1. Data-callback hold. 2. Selected-year data requests, the no-data state, failed loads (2c) and the awaiting-results state (2d, 2e). 3. Map engine start-up race guard. The election map loader appends its module scripts (votes,
    Highmaps, ...) when init() runs and exposes no ready signal, while main_functions.js fetches
    the national results file at the same time. When that fetch wins, ShowNational runs before
    electionMap.votes exists and throws inside the engine; MapCompleted then never fires and no
    grid is drawn. Waiting for the modules here removes the race without touching main_functions.js.
    It must run before main_functions.js because its data callbacks can fire while a later
    script is still downloading.
*/
(function (G, $) {
    "use strict";

    /* 1. Hold data callbacks until lgeresultsdashboard_render.js has installed its overrides.
       main_functions.js starts its $.getJSON calls while it is still being parsed, and their
       success callbacks can run while the next script tag is still downloading. If that happens,
       the original DisplayGrid draws the old grid (and fails on Highcharts) before the override
       exists. Every getJSON success callback is queued here until render.js calls
       lgerdRenderReady(); then they run in their original order. */
    var ready = false, queue = [], originalGetJSON = $.getJSON;

    /* 2. main_functions.js hard-codes the 2021 results folder for the first load. On this page the request
       follows the year dropdown instead, so a year without a data folder shows the no-data state rather
       than another year's figures. When the national results file is missing on a first load (no folder
       yet, 404) the render script draws the grid headings with "Awaiting Results Capture"; a failure
       after that leaves the page as it is (2c). */
    function selectedYearUrl(url) {
        var sel = document.getElementById("ddlYear"), year = sel && sel.value, m;
        if (year && year !== "2021" && !G.IsByElection && /MapsJason\/2021\//.test(url)) {
            m = /^(.*MapsJason\/)2021\/(EEID\w*LiteMapsNational)\.js(.*)$/.exec(url);
            if (m && typeof G.formNationalName === "function") {
                /* the first-load request: same file name rule as a year switch (formNationalName uses the
                   year's own EEID from Web.config), and the scripts' current year follows the dropdown so
                   that every later request (provinces, municipalities, wards, map) uses the same year */
                G.SelectedYear = year;
                return m[1] + year + "/" + G.formNationalName(year) + ".js" + m[3];
            }
            return url.replace("MapsJason/2021/", "MapsJason/" + year + "/");
        }
        return url;
    }
    /* Results files for the newest election year are rewritten throughout the count, so every request into that
       folder carries a timestamp and the browser can never reuse a copy fetched earlier. The shared script only
       does this on some paths (ward level for 2016 only, for example), which is how stale ward figures could
       survive a refresh in the past. Older years never change and stay cacheable, as do the history files. */
    function liveYearUrl(url) {
        var sel = document.getElementById("ddlYear"), newest = 0, m, i;
        if (!sel) { return url; }
        for (i = 0; i < sel.options.length; i++) { newest = Math.max(newest, parseInt(sel.options[i].value, 10) || 0); }
        m = /MapsJason\/(\d{4})\//.exec(url);
        if (!m || parseInt(m[1], 10) !== newest || /[?&](rnd|t)=/.test(url)) { return url; }
        return url + (url.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
    }
    /* 2c. A results file that fails to load, for any reason, leaves the page as it is (results team, 27 Oct 2026):
       nothing is redrawn or emptied, so the map never shows empty and the figures on screen stay. The shared script
       chains .fail(...) handlers on its data requests that redraw the map with no data (the white "No Result" map)
       or jump back to the province; the request it is handed back ignores them, which leaves the shared script
       untouched (About.aspx, which has no boot script, keeps its own behaviour). Three things do happen on a failure:
       a year switch whose file fails puts the picker back on the year that is on screen (with the header badge the
       shared script rewrote at once, "2016 RESULTS"), so nothing names a year the figures do not belong to; the
       results grid, which the shared script empties before it requests a
       level's file, is put back as it was last drawn (watchGrid); and a first load with nothing on screen yet shows
       "Awaiting Results Capture" through the render script's no-data state (no map is drawn). The history files are
       left out: the ward and VD levels request HistoryYears files that often do not exist, and nothing acts on a
       failed one (a file that does arrive is handed to the render script below, for the sparklines). */
    var shownYear = null;   // the election year of the last results file that loaded, i.e. the year on screen
    function yearOf(url) {   // the year folder of a results request, when it is one of the picker's years
        var m = /MapsJason\/(\d{4})\//.exec(url), sel = document.getElementById("ddlYear"), i;
        if (!m || /PartyList\.js/i.test(url) || G.IsByElection) { return null; }
        if (sel) { for (i = 0; i < sel.options.length; i++) { if (sel.options[i].value === m[1]) { return m[1]; } } }
        return null;
    }
    function loaded(url, data) {
        var year = yearOf(url);
        if (year && data) { shownYear = year; }
    }
    var badgeText = null;   // the header badge (#lblliveresult) as it read before the year switch
    document.addEventListener("change", function (e) {   // capture phase: before the shared script's ChangeYears rewrites it
        var label = document.getElementById("lblliveresult");
        if (e.target && e.target.id === "ddlYear" && label) { badgeText = label.textContent; }
    }, true);
    function restoreYear(year) {
        var sel = document.getElementById("ddlYear"), label = document.getElementById("lblliveresult");
        if (sel && sel.value !== year) { sel.value = year; }   // no change event: nothing is requested again
        if (label && badgeText !== null) { label.textContent = badgeText; }   // the render script's badge colour follows the text
        G.SelectedYear = year;
        $("#MainContent_HiddenYear").val(year);
        if (typeof G.lgerdYearRestored === "function") { G.lgerdYearRestored(year); }
    }
    /* The grid's markup as last drawn, for a failure after the shared script emptied it. Putting the markup back loses
       nothing: the rows' clicks are inline (shared script) or delegated (render script), the sparklines are inline SVG. */
    var gridMarkup = "";
    function watchGrid() {
        var grid = document.getElementById("NewGrid");
        if (!grid || typeof MutationObserver !== "function") { return; }
        new MutationObserver(function () { if (grid.querySelector("tr")) { gridMarkup = grid.innerHTML; } }).observe(grid, { childList: true, subtree: true });
    }
    if (document.getElementById("NewGrid")) { watchGrid(); } else { document.addEventListener("DOMContentLoaded", watchGrid); }
    function failed(url, status) {
        var year = yearOf(url), national = /\/[^/?]*LiteMapsNational\.js/.test(url), grid = document.getElementById("NewGrid");
        if (G.console && G.console.warn) { G.console.warn("LGEResultsDashboard: results file not loaded (" + status + "); the page keeps what it shows: " + url); }
        if (shownYear === null) {   // nothing on screen yet
            if (national && typeof G.lgerdRenderNoData === "function") { G.lgerdRenderNoData(url, status); }
            return;
        }
        if (year && year !== shownYear) { restoreYear(shownYear); }
        if (grid && gridMarkup && !grid.querySelector("tr")) { grid.innerHTML = gridMarkup; }   // emptied by the shared script for the request
    }
    function inert() {   // a request that never answers: the shared script chains .fail (and .done) on what it is handed
        var p = $.Deferred().promise();
        p.abort = function () { return p; }; p.readyState = 0; p.status = 0; p.statusText = "awaiting";
        return p;
    }
    /* 2e. In the awaiting-results state (2d) nothing below national is drawn. A province, municipality, ward,
       voting-district or party file of a picker year can then only be wanted for a level or a pinned party that a year
       switch carried over from another year's view (the drawer is disabled, the engine ignores clicks on provinces
       without results, the party links are gone). The shared script asks for that level's file at once on the switch,
       before the year's national file has answered, so the check is made twice: a request made while the state is on is
       not sent at all (the municipality files run to 17 MB; the shared script is handed a request that never answers,
       which it treats as it does a failed one, 2c), and an answer that arrives once the state is on is not drawn. Either
       way the render script puts the page back on the national view (lgerdAwaitingReset, which runs once the shared
       script's current flow has finished with the page). The history files live outside the year folders. */
    function belowNational(url) { return !!yearOf(url) && !/MapsNational\.js/.test(url); }
    $.getJSON = function (url, data, callback) {
        if ($.isFunction(data)) { callback = data; data = undefined; }
        url = liveYearUrl(selectedYearUrl(url));
        if (G.__lgerdAwaiting && belowNational(url) && typeof G.lgerdAwaitingReset === "function") {
            if (G.console && G.console.info) { G.console.info("LGEResultsDashboard: awaiting results, not requested: " + url); }
            G.lgerdAwaitingReset();
            return inert();
        }
        if (/HistoryYears\//.test(url) && $.isFunction(callback)) {
            /* The history files hold the sparklines' values. The national one (1.4 MB) is requested first but can arrive
               after the much smaller results file; the municipality, ward and voting-district ones (M, WD, WDVDs, VD)
               are requested beside a municipality results file the browser often has cached, which then answers first
               (seen on dev, 3 Nov 2026). Either way the grid has already been drawn with every sparkline at zero. Tell
               the render script once the file's own callback has stored it, so it can draw that grid again. */
            var storeHistory = callback;
            callback = function () {
                var result = storeHistory.apply(this, arguments);
                if (typeof G.lgerdHistoryLoaded === "function") { G.lgerdHistoryLoaded(); }
                return result;
            };
        }
        /* 2d. The national file of a picker year is handed to the render script before the shared script's callback draws
           from it (lgerdNationalLoaded): a file whose ProvinceResults are null or empty, as the results system publishes
           it until the first province has anything to report, puts the page in its awaiting-results state (results team,
           31 Oct 2026), and a file that has them ends it. Done here, in the callback's own order, so the grid and cards
           the callback then draws already follow the state, on a first load as on a year switch. The Big national file
           (the engine's Detail view) has the same shape and is treated the same. */
        var nationalYear = /\/[^/?]*(Lite|Big)MapsNational\.js/.test(url) ? yearOf(url) : null;
        var held = function () {
            var self = this, args = arguments;
            var run = function () {
                if (nationalYear && typeof G.lgerdNationalLoaded === "function") {
                    try { G.lgerdNationalLoaded(args[0], url); } catch (e) { if (G.console && G.console.error) { G.console.error(e); } }
                }
                if (!nationalYear && G.__lgerdAwaiting && belowNational(url) && typeof G.lgerdAwaitingReset === "function") {   // 2e: answered after the state came on
                    if (G.console && G.console.info) { G.console.info("LGEResultsDashboard: awaiting results, not drawn: " + url); }
                    G.lgerdAwaitingReset();
                    return;
                }
                return callback.apply(self, args);
            };
            if (ready) { return run(); }
            queue.push(run);
        };
        var request = originalGetJSON.call($, url, data, $.isFunction(callback) ? held : callback);
        if (/MapsJason\//.test(url) && !/HistoryYears\//.test(url) && request && request.fail) {
            request.done(function (d) { loaded(url, d); });
            request.fail(function (jq) { failed(url, jq && jq.status); });
            request.fail = function () { return request; };   // the shared script's own failure handlers are never attached (2c)
        }
        return request;
    };
    G.lgerdRenderReady = function () {
        var pending = queue; ready = true; queue = [];
        for (var i = 0; i < pending.length; i++) { pending[i](); }
    };

    /* 3. Map engine start-up race guard (see header). */
    if (!G.electionMap || typeof G.electionMap.ShowNational !== "function" || G.electionMap.__lgerdGuarded) { return; }
    var original = G.electionMap.ShowNational, waited = 0;
    /* The engine draws each year on its own boundary files, MapData/<year>/nationalProvince.js beside its scripts on
       the results site. A year it has no files for yet - 2026 until the new boundaries are published there: the
       request 404s and the map stays empty - is drawn on the newest boundaries it has, 2021, with the year's own
       figures (the drill-down requests carry the year themselves). Whether a year's file exists is asked once per page
       (a plain GET, which the site allows cross-origin) and remembered, so the substitution ends by itself once the
       2026 files appear. */
    var NEWEST_BOUNDARIES = 2021, boundaries = {}, waiting = {};   // year -> true (the engine has the files), false (not yet), "asking"; the draws waiting for the answer
    function engineBase() {   // where the engine's own script came from, without the /Scripts/... part
        var src = (Array.prototype.filter.call(document.scripts, function (s) { return /election\.map/i.test(s.src); })[0] || {}).src || "";
        return src.replace(/\/Scripts\/.*$/i, "");
    }
    function boundaryYear(year, whenKnown) {
        var y = parseInt(year, 10), base, url;
        if (!(y > NEWEST_BOUNDARIES) || boundaries[y] === true) { return year; }
        if (boundaries[y] === false) { return NEWEST_BOUNDARIES; }
        (waiting[y] = waiting[y] || []).push(whenKnown);   // every draw asked for meanwhile is made once the answer is in, in order
        if (boundaries[y] !== "asking") {
            boundaries[y] = "asking";
            base = engineBase();
            url = base + "/MapData/" + y + "/nationalProvince.js";
            (base && typeof G.fetch === "function" ? G.fetch(url).then(function (r) { boundaries[y] = r.ok; }, function () { boundaries[y] = false; })
                                                    : Promise.resolve().then(function () { boundaries[y] = false; }))
                .then(function () { var draws = waiting[y] || []; waiting[y] = []; draws.forEach(function (draw) { draw(); }); });
        }
        return null;   // not known yet: the caller is called again once it is
    }
    /* The engine fetches its boundary files from the server named in its own settings.js (settings.server.url), which the map
       team may point at a host this browser cannot reach - the dev engine names iecnt4054, whose certificate does not carry that
       name, so every boundary request is refused and the map stays empty while the figures draw. When that server does not
       answer, the engine's own host (where the check above already found the files) is used instead, by changing the url in the
       engine's settings object in place: setSettings() would empty the map. Asked once per page, after the engine has loaded its
       settings; a server that answers is left alone, so this does nothing where the engine and its data share a host. */
    var dataServer = null, dataServerKnown = false;   // the promise, and whether it has settled
    function ensureDataServer() {
        if (dataServer) { return dataServer; }
        dataServer = new Promise(function (resolve) {
            (function wait(n) {
                var s = typeof G.electionMap.getSettings === "function" ? G.electionMap.getSettings() : null, url, base;
                if (!(s && s.server && s.server.url) && n < 200) { setTimeout(function () { wait(n + 1); }, 100); return; }   // up to 20 s for settings.js
                url = s && s.server && s.server.url ? String(s.server.url).replace(/\/+$/, "") : "";
                base = engineBase();
                if (!url || !base || url.toLowerCase() === base.toLowerCase() || typeof G.fetch !== "function") { resolve(); return; }
                /* no-cors: the answer itself is opaque; only a connection the browser refuses (certificate, DNS, down) rejects */
                G.fetch(url + "/MapData/" + NEWEST_BOUNDARIES + "/nationalProvince.js", { method: "HEAD", mode: "no-cors" })
                    .then(function () {}, function () { s.server.url = base + "/"; })
                    .then(resolve, resolve);
            })(0);
        }).then(function () { dataServerKnown = true; });
        return dataServer;
    }
    G.electionMap.ShowNational = function () {
        var self = this, args = arguments, year;
        if ((!G.electionMap.votes || !G.Highcharts) && waited < 200) {   // up to 20 s
            waited++;
            setTimeout(function () { G.electionMap.ShowNational.apply(self, args); }, 100);
            return;
        }
        waited = 0;
        if (!dataServerKnown) { ensureDataServer().then(function () { G.electionMap.ShowNational.apply(self, args); }); return; }
        /* main_functions.js draws the first load with the literal year 2021. When the first-load data was
           redirected to the dropdown year (see selectedYearUrl) the map must use that year as well, exactly
           as a year switch does, so boundaries and figures belong to the same election. */
        if (String(args[0]) === "2021" && G.SelectedYear && String(G.SelectedYear) !== "2021" && !G.IsByElection) {
            args = Array.prototype.slice.call(args); args[0] = G.SelectedYear;
        }
        /* No-data state (nothing has loaded yet): a redraw the scripts ask for with the empty national object, e.g.
           after a View-map-by change, is not made, so the map never shows empty (2c). */
        if (G.__lgerdNoData && !G.IsByElection && (!args[1] || !args[1].PartyBallotResults)) { return; }
        /* A year the engine has no boundaries for is drawn on the newest ones it has (see boundaryYear). */
        if (!G.IsByElection) {
            year = boundaryYear(args[0], function () { G.electionMap.ShowNational.apply(self, args); });
            if (year === null) { return; }
            if (String(year) !== String(args[0])) { args = Array.prototype.slice.call(args); args[0] = year; }
        }
        return original.apply(self, args);
    };
    G.electionMap.__lgerdShowNational = original;
    G.electionMap.__lgerdGuarded = true;
    /* The province, municipality, ward and voting-district draws take the year first as well, and fetch their own
       boundary files under MapData/<year>/ (provinceMunic<id>.js and so on), so they get the same substitution. */
    function guardYear(name) {
        var draw = G.electionMap[name];
        if (typeof draw !== "function") { return; }
        G.electionMap[name] = function () {
            var self = this, args = Array.prototype.slice.call(arguments), year;
            if (!dataServerKnown) { ensureDataServer().then(function () { G.electionMap[name].apply(self, args); }); return; }
            if (!G.IsByElection) {
                year = boundaryYear(args[0], function () { G.electionMap[name].apply(self, args); });
                if (year === null) { return; }
                if (String(year) !== String(args[0])) { args[0] = year; }
            }
            return draw.apply(self, args);
        };
    }
    ["ShowProvince", "showMunic", "showWard", "showVD"].forEach(guardYear);

    /* 4. One engine initialisation per page. After the ID number search posts back, main_functions.js's
       ServerLoad() calls electionMap.init(...) again on the already running engine. That empties the map
       container and the engine's reload then fails inside its renderer, leaving no map (About.aspx shows the
       same). The first init is let through; later ones are ignored, and the search code redraws the current
       level itself (not found) or lets ServerLoad drive the engine to the voter's voting district (found). */
    if (typeof G.electionMap.init === "function") {
        var originalInit = G.electionMap.init, initialised = false;
        G.electionMap.init = function () {
            var args = Array.prototype.slice.call(arguments), callback = args[1];
            if (initialised) { return; }
            initialised = true;
            /* The engine hands its click callback (main_functions.js returnFunction) the party it was last drawn with,
               and the callback takes that as the pinned party. The page pins and clears parties without always
               redrawing the map with the party (a pin made at province level, ClearParty), so the engine's copy goes
               stale: a province click then drops a pinned party's municipality grid back to the party grid, or brings
               a cleared party back. The page's own state (partyIdshowing) is what the callback gets instead. */
            if (typeof callback === "function") {
                args[1] = function () {
                    var a = Array.prototype.slice.call(arguments);
                    if (G.partyIdshowing != null && String(G.partyIdshowing) !== "") { a[3] = G.partyIdshowing; }
                    return callback.apply(this, a);
                };
            }
            return originalInit.apply(this, args);
        };
    }
})(window, jQuery);
