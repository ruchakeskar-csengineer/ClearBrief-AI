"""Checks the public API endpoints end to end, without a browser."""
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

SAMPLE = "Build a modern e-commerce website with product listings and complete it within 30 days."


def test_health_is_ok():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_root_points_to_health_and_docs():
    body = client.get("/").json()
    assert body["health"] == "/health"
    assert body["docs"] == "/docs"


def test_review_returns_checked_result():
    res = client.post("/review", json={"text": SAMPLE})
    assert res.status_code == 200
    body = res.json()
    assert body["extraction_source"] == "rules"
    assert any(i["status"] == "unclear" and i["quote"] == "modern" for i in body["items"])
    assert any(m["term"] == "modern" for m in body["vague_terms"])


def test_empty_review_is_rejected():
    res = client.post("/review", json={"text": "   "})
    assert res.status_code == 422


def test_oversize_upload_is_rejected_without_reading_it_all():
    big = b"a" * (5 * 1024 * 1024 + 10)
    res = client.post("/extract-file", files={"file": ("big.txt", big, "text/plain")})
    assert res.status_code == 422
    assert "5 MB" in res.json()["detail"]


def test_text_upload_returns_text():
    res = client.post("/extract-file", files={"file": ("brief.txt", SAMPLE.encode(), "text/plain")})
    assert res.status_code == 200
    assert res.json()["text"] == SAMPLE
