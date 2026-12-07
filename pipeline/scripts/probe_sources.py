"""Temporary: print the structure of new source files so parsers can be written."""
import json, re, sys
from pathlib import Path
import pandas as pd

d = Path(sys.argv[1])
pd.set_option("display.width", 250); pd.set_option("display.max_columns", 60)
print("=== MASTERLIST")
xl = pd.ExcelFile(d / "masterlist_national")
print(xl.sheet_names)
for sh in xl.sheet_names[:3]:
    df = xl.parse(sh, nrows=5, header=None)
    print(sh); print(df.to_string()[:3000])
print("=== EMIS links")
html = (d / "emis_index.html").read_text(errors="ignore")
for m in re.finditer(r'href="([^"]*LinkClick[^"]*)"[^>]*>([^<]{0,120})', html):
    print(m.group(2).strip()[:100], "|", m.group(1)[:140])
import pdfplumber
for name, pages in [("nsc_2024.pdf", [0, 1, 2, 10]), ("census_muni_factsheet.pdf", [0, 8, 9, 10, 20]), ("gd_bd_nd_2026.pdf", [])]:
    print("=== PDF", name)
    with pdfplumber.open(d / name) as pdf:
        print("pages", len(pdf.pages))
        if name.startswith("gd"):
            for i, p in enumerate(pdf.pages):
                t = p.extract_text() or ""
                if re.search(r"(?i)annex|non-revenue|NRW|Green Drop score|Blue Drop", t):
                    print(f"--- page {i}: {t[:600]!r}")
            continue
        for i in pages:
            if i < len(pdf.pages):
                p = pdf.pages[i]
                print(f"--- page {i} text:\n{(p.extract_text() or '')[:2500]}")
                tb = p.extract_tables()
                if tb:
                    print(f"--- page {i} table rows: {tb[0][:6]}")
print("=== MM")
for f in sorted(d.glob("mm_*cpt.json")):
    j = json.loads(f.read_text())
    cells = j.get("cells", [])
    print(f.name, len(cells))
    for c in cells[:200]:
        print({k: v for k, v in c.items()})
print("=== RPPI links")
html = (d / "rppi_page.html").read_text(errors="ignore")
for m in re.finditer(r'href="([^"]*\.(?:xlsx?|zip))"', html, re.I):
    print(m.group(1))
