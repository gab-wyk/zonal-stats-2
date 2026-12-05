"""Compare v2 site data with v1's stations.json and print a short report.

Usage: python scripts/compare_v1.py <v1 stations.json> <site/public/data>
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

V1_TO_KEY = {
    "Murder": "murder",
    "Robbery With Aggravating Circumstances": "robbery-aggravating",
    "Burglary at Residential Premises": "burglary-residential",
    "Carjacking": "carjacking",
}


def main(v1_path: str, site: str) -> None:
    v1 = json.loads(Path(v1_path).read_text())
    years = v1["meta"]["trend_full_years"]
    meta = json.loads((Path(site) / "meta.json").read_text())
    index = {r["id"]: r for r in json.loads((Path(site) / "index.json").read_text())}
    alias = {a: r["id"] for r in index.values() for a in r["aliases"]}
    v2years = meta["years"]

    exact = total = 0
    diffs: dict[str, list[float]] = {}
    for st in v1["stations"]:
        sid = alias.get(st["id"], st["id"])
        if sid not in index:
            continue
        doc = json.loads((Path(site) / "stations" / f"{sid}.json").read_text())
        for y, v in zip(years, st["trend_full"], strict=True):
            if v is None or y not in v2years or y == "2025/26":
                continue
            w = doc["series"][v2years.index(y)]
            if w is None:
                continue
            total += 1
            exact += v == w
            diffs.setdefault(y, []).append(abs(v - w) / max(v, 1))
    print(f"station-year totals compared: {total}; identical: {exact} ({exact / total:.1%})")
    for y, d in sorted(diffs.items()):
        same = sum(1 for x in d if x == 0) / len(d)
        print(f"  {y}: identical {same:.1%}, mean abs diff {sum(d) / len(d):.2%}")
    matched = {alias.get(s["id"], s["id"]) for s in v1["stations"]} & set(index)
    print(f"v1 stations: {len(v1['stations'])}; present in v2: {len(matched)}; v2 stations: {len(index)}")
    print("v2 stations not in v1:", sorted(set(index) - matched))


if __name__ == "__main__":
    main(*sys.argv[1:3])
