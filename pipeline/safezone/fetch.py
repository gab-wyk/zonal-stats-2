"""Find and download new SAPS crime-statistics workbooks.

SAPS lists its releases on its crime-stats page. File names follow a stable
pattern, for example ``2025-2026_-_4th_Quarter_WEB.xlsx`` and
``2024-2025 _Annual_Financial year_WEB.xlsx``. We download every workbook
linked there that we have not ingested yet; ``safezone update`` then decides
what is new by content hash, so a re-published file is picked up too.
"""

from __future__ import annotations

import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin

import requests

PAGES = [
    "https://www.saps.gov.za/services/crimestats.php",
    "https://www.saps.gov.za/services/b_crimestats.php",
]
WORKBOOK = re.compile(r"(quarter|annual).*\.(xlsx|xlsm)$", re.IGNORECASE)
HEADERS = {"User-Agent": "safezone-data-refresh (+https://github.com/gab-wyk/zonal-stats-2)"}
TIMEOUT = 120


class _Links(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.hrefs: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "a":
            for k, v in attrs:
                if k == "href" and v:
                    self.hrefs.append(v)


def workbook_links(html: str, base: str) -> list[str]:
    parser = _Links()
    parser.feed(html)
    urls = {urljoin(base, h.strip()) for h in parser.hrefs}
    return sorted(u for u in urls if WORKBOOK.search(unquote(u.split("?")[0])))


def download_new(dest: Path, known: set[str | None]) -> list[Path]:
    dest.mkdir(parents=True, exist_ok=True)
    links: list[str] = []
    for page in PAGES:
        try:
            r = requests.get(page, headers=HEADERS, timeout=TIMEOUT)
            r.raise_for_status()
        except requests.RequestException as exc:
            print(f"warning: could not read {page}: {exc}")
            continue
        links += workbook_links(r.text, page)
    if not links:
        raise RuntimeError("No SAPS workbook links found: the SAPS page layout may have changed.")

    saved: list[Path] = []
    for url in sorted(set(links)):
        name = Path(unquote(url.split("?")[0])).name
        if name in known or (dest / name).exists():
            continue
        r = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
        r.raise_for_status()
        (dest / name).write_bytes(r.content)
        saved.append(dest / name)
    return saved
