#!/bin/bash
# Temporary: sample IEC data files to learn their structure.
B=https://results.elections.org.za
mkdir -p probe-out/s
g(){ curl -sS -m 120 "$1" -o "probe-out/s/$2" -w "%{http_code} %{size_download} $1\n"; }
g $B/dashboards/lge/MapsJason/2026/EEID1887Munic1001.js m2026_1001.json
g $B/dashboards/lge/MapsJason/2021/EEID1091Munic1001.js m2021_1001.json
g $B/dashboards/lge/MapsJason/2021/EEID1091LiteMapsNational.js n2021.json
g $B/dashboards/lge/MapsJason/HistoryYears/M1001.js hist_m1001.json
g $B/ElectionMap/MapData/2026/nationalWard.js ward2026.json
g $B/ElectionMap/MapData/2021/nationalWard.js ward2021.json
g $B/ElectionMap/MapData/2026/municward1001.js municward1001.json
for f in ward2026.json ward2021.json; do head -c 3000 probe-out/s/$f > probe-out/s/$f.head; rm probe-out/s/$f; done
