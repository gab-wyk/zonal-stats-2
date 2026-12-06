# Design decisions

Short notes on the choices behind v2, and what changed from v1.

## Static site, generated at build time

Every number is computed once, in Python, and every station page is plain HTML. The site needs no server or API keys and costs nothing to host. It is fast on slow mobile connections, and search engines can index all 1,174 stations.

The client only loads data when it needs to:

- the 220 kB station index, for search and compare;
- one ~12 kB file per station, when comparing.

v1 shipped a single 5 MB JSON file to every visitor.

**Framework: Astro.** Pages are HTML by default, with scripts only where there is interaction, which suits a mostly-static, content-heavy site. TypeScript runs in strictest mode.

## One source of truth for the model

Risk weights, tier thresholds and category names live in `pipeline/zastats/config.py` and are exported into `meta.json`. The site and the methodology page read them from there.

v1 had four different sets of tier cut-offs (data labels, search page, report page, About page). Its documented risk formula was not the one it computed: v1's score was the percentile of total crime volume.

## Risk score

Score = percentile (0 to 100) of a severity-weighted count **per resident**, smoothed with empirical Bayes:

- murder ×5;
- attempted murder and rape ×3;
- aggravated robbery ×2;
- assault GBH and residential and non-residential burglary ×1.

Tiers are quintiles of that score, so each tier holds about a fifth of areas. Until December 2026 the score measured raw volume, which ranked big busy precincts as "critical" simply for being big. Residents now come from Census 2022 by police precinct, so the score is a rate. City centres with few residents and many visitors still rate high; the "actual against expected" model accounts for that with night-time light and amenities.

## Analysis, not just reporting

`pipeline/zastats/analysis.py` tests every area against the whole country: rates per resident with exact Poisson intervals and empirical Bayes smoothing; a negative binomial model per crime type giving each area an expected count and a predictive tail probability; ten nearest peer areas on standardised characteristics; Theil–Sen trends with Mann–Kendall tests; last-12-months momentum scaled by how much areas typically move; local and global Moran's I with permutation tests; location quotients for the crime mix; and national findings (concentration among residents, correlations, model effects, seasonality). Stations that record nothing, or opened recently, are left out because they would read as extreme outliers. Findings are written in plain language by the pipeline, so every page says the same thing the numbers do.

Dependencies: numpy, scipy and statsmodels. The analysis adds about 25 seconds to a build.

## Years: audited vs preliminary

SAPS publishes quarterly (preliminary) figures and, later, an audited annual release that revises them. The rules:

- An annual figure beats the sum of months for the same year.
- The newest year, if only quarterly figures exist, is compared with the previous year's quarterly figures, so both years are counted the same way.
- A year with fewer than 12 months is the "partial" year. It is only compared with the same months of the year before.

v1 plotted a 9-month year as if it were complete, so every trend ended in a false drop.

## Station renames

SAPS renamed about 25 stations in the period covered, mostly in the Eastern Cape, for example Grahamstown → Makhanda and East London → Kugompo.

When a station is missing from a new release, the pipeline looks for a station in the same district with identical overlapping counts. If it finds one, it treats this as a rename: the history moves to the new name and the old name becomes an alias. Old names still work in search, and v1 `report.html?id=` links redirect.

One SAPS misspelling ("Ekhephinit") is fixed by `pipeline/manual_aliases.csv`.

## Security

v1 placed URL parameters and geocoder results into `innerHTML`, which allowed script injection through a crafted link.

v2 builds all client-side DOM with `textContent` and `createElement`. Inline JSON is escaped. An end-to-end test tries injection payloads on the search and compare pages.

## Respecting free services

OpenStreetMap Nominatim forbids autocomplete. v2 only geocodes on submit, rate-limits to one request per second and caches answers. Station names autocomplete offline instead.

## Data that could not be verified here

`zastats/nightlights.py` was written against SUPR-NTL's published layout but could not be run during development, because the host was unreachable. Its first run is the `nightlights.yml` workflow, which opens a pull request for review.

## Area profiles (December 2026)

The site moved from a crime-statistics lookup to an area profile. The page unit stays the police precinct: it is the smallest area with crime figures, every other dataset can be summarised to it, and all existing URLs keep working.

- **Outlines.** Stats SA's police district boundaries, the official SAPS precincts used for Census 2022 (file `PoliceDistrict.zip`, August 2025), as cleaned into a gap-free coverage by Adrian Frith. Polygons are matched to stations by name, accepted only if the station lies inside or within 5 km, then by location. All 1,167 polygons match; 7 newer stations have none. The first version of the redesign used nearest-station (Voronoi) areas because the CSIR map service needs a token; those are kept only as an offline fallback.
- **People.** Census 2022 population per police district (Stats SA SuperWeb), from the same file. Household-services questions were withheld below municipal level.
- **Amenities.** Read from Geofabrik's South Africa OpenStreetMap extract (Overpass timed out on country-wide queries); each place is assigned to the precinct containing it and counted again if within 1 km of the station.
- **Municipality.** From the precinct file's local municipality code; for stations without a boundary, from the IEC ward id (whose first five digits encode the municipality).
- **Maps.** One `areas.geojson` (polygons plus the figures maps colour by) serves both the national explore map and each profile map. Choropleths use one-hue ramps in fixed fifths; safety keeps the tier colours.
- Every new source is optional: the pipeline and site build without it, and the page says when a figure arrives with the next refresh.
