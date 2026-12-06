#!/bin/bash
# Temporary: fetch the IEC dashboard scripts to learn the data file names.
B=https://results.elections.org.za
mkdir -p probe-out/js
for p in dashboards/lge/Content/Includes/js/lgeresultsdashboard_render.js dashboards/lge/Content/Includes/js/main_functions.js \
  dashboards/lge/Content/Includes/js/lgeresultsdashboard_boot.js dashboards/lge/Content/Includes/js/searches_implement.js \
  dashboards/lge/Content/Includes/js/common_implement.js electionMap/scripts/V4/election.map.votes.js \
  electionMap/scripts/V4/election.map.renderer.js electionMap/settings.js ElectionMap/Scripts/v4/election.map.highcharts.js \
  dashboards/lge/MapsJason/2026/EEID1887LiteMapsNational.js; do
  curl -sS -m 60 "$B/$p" -o "probe-out/js/$(basename $p)" -w "%{http_code} $p\n"
done
