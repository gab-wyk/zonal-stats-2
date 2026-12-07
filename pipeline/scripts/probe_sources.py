"""Temporary: print the structure of new source files so parsers can be written."""
import json, re, sys
from pathlib import Path
import pdfplumber

d = Path(sys.argv[1])
print("=== CENSUS page heads")
with pdfplumber.open(d / "census_muni_factsheet.pdf") as pdf:
    for i, p in enumerate(pdf.pages):
        t = (p.extract_text() or "").splitlines()
        print(i, " || ".join(t[:9])[:700])
print("=== NSC")
with pdfplumber.open(d / "nsc_2024.pdf") as pdf:
    for i in (11, 12, 40):
        p = pdf.pages[i]
        print(f"--- page {i}\n{(p.extract_text() or '')[:3000]}")
        tb = p.extract_tables()
        print("tables", len(tb), tb[0][:8] if tb else None)
print("=== MM")
for f in ("mm_fp_cpt.json", "mm_incexp_cpt.json", "mm_uifw_cpt.json"):
    j = json.loads((d / f).read_text())
    print(f)
    for c in j.get("cells", []):
        if c.get("amount_type.code", "AUDA") in ("AUDA",):
            print(c.get("item.code"), "|", c.get("item.label"), "|", c.get("amount.sum"))
print("=== RPPI")
html = (d / "rppi_page.html").read_text(errors="ignore")
for m in re.finditer(r'href="([^"]*(?:P0160|[Pp]roperty)[^"]*)"', html):
    print(m.group(1))
