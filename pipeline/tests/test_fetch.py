from safezone import fetch


def test_workbook_links_are_found_and_resolved():
    html = """
    <a href="downloads/2025/2025-2026_-_4th_Quarter_WEB.xlsx">Q4</a>
    <a href="/services/downloads/2024-2025%20_Annual_Financial%20year_WEB.xlsx">Annual</a>
    <a href="downloads/2025/2025-2026_-_4th_Quarter_WEB.pdf">PDF</a>
    <a href="https://example.org/other.xlsx">other</a>
    """
    links = fetch.workbook_links(html, "https://www.saps.gov.za/services/crimestats.php")
    assert links == [
        "https://www.saps.gov.za/services/downloads/2024-2025%20_Annual_Financial%20year_WEB.xlsx",
        "https://www.saps.gov.za/services/downloads/2025/2025-2026_-_4th_Quarter_WEB.xlsx",
    ]
