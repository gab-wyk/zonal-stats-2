# za-stats

**A profile of every area in South Africa**, one for each of the 1,174 police precincts, built from free public data and kept up to date automatically.

Search an address or explore the national map, and see an area's night-time activity, residents and density, everyday amenities, local government (ward results and audit outcomes) and safety: what stands out against the national average, the safety tier, an 18-year crime trend and every SAPS category.

v2 is a ground-up rebuild of [zonal_intel](https://github.com/gab-wyk/zonal_intel) (v1).

## What's in it

|                         |                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1,174 area profiles** | Static pages with a layered map (night lights, density, safety, turnout, amenity pins), people, amenities, local government and crime detail           |
| **Analysis**            | Per area and nationally: crime per resident, what a model expects for an area like it, similar areas, tested trends, hotspots, crime mix, correlations |
| **Explore map**         | Every precinct on one national map, coloured by the measure you pick                                                                                   |
| **Search**              | Station names (including former names like Grahamstown) match instantly offline; addresses are geocoded with OpenStreetMap only when submitted         |
| **Compare**             | Up to three stations side by side; the URL holds the selection so it can be shared                                                                     |
| **Provinces**           | Every station in a province, ranked and filterable                                                                                                     |
| **Methodology**         | Generated from the same model the pipeline uses, so the page can't drift from the numbers                                                              |

## Architecture

```
SAPS workbooks (.xlsx) ──► pipeline/ (Python) ──► data/canonical/ ──► site/public/data/*.json ──► site/ (Astro) ──► GitHub Pages
        ▲                    read · merge ·          committed,           one small file              static HTML,
        │                    detect renames ·        reviewable           per station                 ~0 JS on most pages
 weekly GitHub Action        check                   in pull requests
```

- **`pipeline/`**: a small Python package (`python -m zastats …`).
  - `saps.py` reads the `RAW Data` sheet that every SAPS release since 2023 carries.
  - `ingest.py` merges releases into canonical tables. The newest release wins where figures overlap, and SAPS station renames are detected from identical history.
  - `analysis.py` does the statistics: rates per resident, expected-vs-actual models, peer areas, trend tests, hotspots and crime mix.
  - `build.py` computes every figure the site shows. `checks.py` validates the data: aggregates must add up, no duplicates, no unknown categories.
- **`data/canonical/`**: the reviewed source of truth, about 3 MB: counts (Parquet), stations, aliases, population, electoral and source hashes.
- **`site/`**: Astro + TypeScript, built to static HTML.
  - Charts use tree-shaken Chart.js and are only loaded on pages that have them.
  - The map uses MapLibre, downloaded only when it scrolls into view.
  - No HTML strings are built from data on the client: everything uses `textContent`.

Design decisions and trade-offs are in [docs/DECISIONS.md](docs/DECISIONS.md).

## Keeping the data current

| Workflow           | When                | What                                                                                                                              |
| ------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `data-refresh.yml` | Mondays, or by hand | Downloads new SAPS workbooks, ingests and checks them, and opens a pull request with the changes                                  |
| `nightlights.yml`  | Yearly, or by hand  | Summarises MindEarth SUPR-NTL night-time light around each station and opens a pull request                                       |
| `area-data.yml`    | Yearly, or by hand  | Precinct outlines, WorldPop population, OpenStreetMap amenities and Municipal Money audit outcomes, as a pull request             |
| `ci.yml`           | Every PR            | Ruff, pytest, data checks, `astro check`, Vitest, build, and Playwright tests with axe accessibility checks on desktop and mobile |
| `deploy.yml`       | Push to `main`      | Builds the data and the site, and deploys to GitHub Pages                                                                         |

New data never goes live without a reviewed merge.

### Repository settings these workflows need

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**, for `deploy.yml`.
2. **Settings → Actions → General → Workflow permissions: tick “Allow GitHub Actions to create and approve pull requests”**, so `data-refresh.yml`, `nightlights.yml` and `area-data.yml` can open their pull requests.

## Run it locally

```bash
# 1. Pipeline (Python 3.12+)
cd pipeline
python -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest
python -m zastats build          # data/canonical -> site/public/data

# 2. Website (Node 22+)
cd ../site
npm ci
npm run dev                       # http://localhost:4321/zonal-stats-2/
npm test && npm run check         # unit tests, type check
npm run build && npm run test:e2e # end-to-end + accessibility
```

To add a SAPS release by hand, put the workbook in `data/raw/` and run `python -m zastats update`. To rebuild everything from scratch:

```bash
python -m zastats bootstrap --raw ../data/raw --v1 path/to/v1/data/stations.json
```

## Data sources

- **South African Police Service**: annual and quarterly crime statistics per police station (2015/16 onwards from SAPS workbooks; 2008/09–2014/15 carried over from v1).
- **Statistics South Africa**: Census 2022 population by district.
- **Electoral Commission (IEC)**: 2019 and 2024 ward results, matched to the ward each station is in.
- **MindEarth SUPR-NTL**: super-resolution night-time lights, CC BY 4.0.
- **Area outlines**: approximate nearest-station areas clipped to a Natural Earth outline. The pipeline also tries SAPS precinct boundaries from the CSIR's map service, which currently requires a token.
- **WorldPop**: 100 m population grid, summed per precinct, CC BY 4.0.
- **OpenStreetMap**: amenities (Geofabrik extract, ODbL), Nominatim geocoding, and map tiles via OpenFreeMap.
- **National Treasury Municipal Money**: Auditor-General audit outcomes per municipality.

The site is informational only and is not security, insurance or investment advice.
