from zastats import fetch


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


def _cert(subject, issuer, key, signer, aia=None):
    import datetime as dt

    from cryptography import x509
    from cryptography.hazmat.primitives import hashes
    from cryptography.x509.oid import AuthorityInformationAccessOID, NameOID

    now = dt.datetime.now(dt.UTC)
    b = (
        x509.CertificateBuilder()
        .subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, subject)]))
        .issuer_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, issuer)]))
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now)
        .not_valid_after(now + dt.timedelta(days=1))
    )
    if aia:
        b = b.add_extension(
            x509.AuthorityInformationAccess(
                [x509.AccessDescription(AuthorityInformationAccessOID.CA_ISSUERS, x509.UniformResourceIdentifier(aia))]
            ),
            critical=False,
        )
    return b.sign(signer, hashes.SHA256())


def test_missing_intermediate_is_fetched_but_root_is_not(monkeypatch):
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.serialization import Encoding

    root_k, mid_k, leaf_k = (ec.generate_private_key(ec.SECP256R1()) for _ in range(3))
    root = _cert("Root", "Root", root_k, root_k)
    mid = _cert("Mid", "Root", mid_k, root_k, aia="http://ca.example/root.der")
    leaf = _cert("www.saps.gov.za", "Mid", leaf_k, mid_k, aia="http://ca.example/mid.der")
    served = {"http://ca.example/mid.der": mid, "http://ca.example/root.der": root}

    class Resp:
        def __init__(self, url):
            self.content = served[url].public_bytes(Encoding.DER)

        def raise_for_status(self):
            pass

    monkeypatch.setattr(fetch.requests, "get", lambda url, **kw: Resp(url))
    assert fetch.missing_intermediates(leaf) == [mid]


def test_issuer_link_serving_a_pkcs7_bundle(monkeypatch):
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.serialization import pkcs7

    root_k, mid_k, leaf_k = (ec.generate_private_key(ec.SECP256R1()) for _ in range(3))
    root = _cert("Root", "Root", root_k, root_k)
    mid = _cert("Mid", "Root", mid_k, root_k)
    leaf = _cert("www.saps.gov.za", "Mid", leaf_k, mid_k, aia="http://ca.example/mid.p7c")

    class Resp:
        content = pkcs7.serialize_certificates([mid, root], pkcs7.serialization.Encoding.DER)

        def raise_for_status(self):
            pass

    monkeypatch.setattr(fetch.requests, "get", lambda url, **kw: Resp())
    assert fetch.missing_intermediates(leaf) == [mid]
