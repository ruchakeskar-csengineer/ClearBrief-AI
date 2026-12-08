import os

from fastapi.testclient import TestClient

from app import main


def client(tmp_path, monkeypatch, token="secret-token"):
    monkeypatch.setattr(main, "FEEDBACK_FILE", tmp_path / "feedback.jsonl")
    if token:
        monkeypatch.setenv("FEEDBACK_TOKEN", token)
    else:
        monkeypatch.delenv("FEEDBACK_TOKEN", raising=False)
    return TestClient(main.app)


def test_root_page_is_not_not_found(tmp_path, monkeypatch):
    res = client(tmp_path, monkeypatch).get("/")
    assert res.status_code == 200
    assert res.json()["health"] == "/health"


def test_feedback_is_saved_and_listed(tmp_path, monkeypatch):
    c = client(tmp_path, monkeypatch)
    body = {"name": " Asha ", "role": "Student", "rating": 4, "worked": "Quotes are clear", "confused": "", "other": ""}
    assert c.post("/feedback", json=body).status_code == 201
    res = c.get("/feedback", headers={"x-feedback-token": "secret-token"})
    assert res.json()["count"] == 1
    assert res.json()["reviews"][0]["name"] == "Asha"


def test_feedback_list_needs_the_token(tmp_path, monkeypatch):
    c = client(tmp_path, monkeypatch)
    assert c.get("/feedback").status_code == 404
    assert c.get("/feedback", headers={"x-feedback-token": "wrong"}).status_code == 404


def test_feedback_list_is_off_when_no_token_is_set(tmp_path, monkeypatch):
    c = client(tmp_path, monkeypatch, token=None)
    assert c.get("/feedback", headers={"x-feedback-token": ""}).status_code == 404


def test_rating_must_be_between_1_and_5(tmp_path, monkeypatch):
    c = client(tmp_path, monkeypatch)
    assert c.post("/feedback", json={"rating": 9}).status_code == 422


def test_review_is_copied_to_the_sheet_when_set(tmp_path, monkeypatch):
    sent = {}

    class Confirmed:
        status_code = 200

        def json(self):
            return {"status": "saved"}

    def fake_post(url, json=None, timeout=None, follow_redirects=None):
        sent["url"], sent["json"] = url, json
        return Confirmed()

    monkeypatch.setattr(main.httpx, "post", fake_post)
    monkeypatch.setenv("REVIEW_SHEET_URL", "https://example.test/sheet")
    c = client(tmp_path, monkeypatch)
    assert c.post("/feedback", json={"rating": 4, "worked": "Nice"}).status_code == 201
    assert sent["url"] == "https://example.test/sheet"
    assert sent["json"]["worked"] == "Nice"


def test_review_is_not_saved_when_the_sheet_fails(tmp_path, monkeypatch):
    def broken_post(*args, **kwargs):
        raise RuntimeError("sheet is down")

    monkeypatch.setattr(main.httpx, "post", broken_post)
    monkeypatch.setenv("REVIEW_SHEET_URL", "https://example.test/sheet")
    c = client(tmp_path, monkeypatch)
    # The reviewer is told to try again, and nothing is saved that could be lost on a reset.
    assert c.post("/feedback", json={"rating": 3}).status_code == 503
    assert c.get("/feedback", headers={"x-feedback-token": "secret-token"}).json()["count"] == 0


def test_public_reviews_show_saved_reviews_without_a_token(tmp_path, monkeypatch):
    main._public_cache.update({"at": 0.0, "reviews": None})
    monkeypatch.delenv("REVIEW_SHEET_URL", raising=False)
    c = client(tmp_path, monkeypatch)
    c.post("/feedback", json={"rating": 5, "worked": "First"})
    c.post("/feedback", json={"rating": 2, "worked": "Second"})
    body = c.get("/public-reviews").json()
    assert body["count"] == 2
    assert body["reviews"][0]["worked"] == "Second"  # newest first


def test_public_reviews_read_from_the_sheet_when_set(tmp_path, monkeypatch):
    main._public_cache.update({"at": 0.0, "reviews": None})

    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {"reviews": [{"received_at": "2026-12-08T10:00:00Z", "name": "Asha", "rating": 4, "worked": "Good"}]}

    monkeypatch.setattr(main.httpx, "get", lambda *a, **k: FakeResponse())
    monkeypatch.setenv("REVIEW_SHEET_URL", "https://example.test/sheet")
    c = client(tmp_path, monkeypatch)
    body = c.get("/public-reviews").json()
    assert body["reviews"][0]["name"] == "Asha"
    assert body["reviews"][0]["role"] == ""  # missing fields are filled in


def test_reply_needs_the_token(tmp_path, monkeypatch):
    monkeypatch.setenv("REVIEW_SHEET_URL", "https://example.test/sheet")
    c = client(tmp_path, monkeypatch)
    res = c.post("/reviews/reply", json={"received_at": "2026-12-08T10:00:00Z", "reply": "Thanks!"})
    assert res.status_code == 404


def test_reply_is_sent_to_the_sheet(tmp_path, monkeypatch):
    sent = {}

    class FakeResponse:
        def json(self):
            return {"status": "replied"}

    def fake_post(url, json=None, timeout=None, follow_redirects=None):
        sent.update(json)
        return FakeResponse()

    monkeypatch.setattr(main.httpx, "post", fake_post)
    monkeypatch.setenv("REVIEW_SHEET_URL", "https://example.test/sheet")
    c = client(tmp_path, monkeypatch)
    res = c.post("/reviews/reply", json={"received_at": "2026-12-08T10:00:00Z", "reply": "Thanks!"},
                 headers={"x-feedback-token": "secret-token"})
    assert res.status_code == 201
    assert sent["action"] == "reply" and sent["reply"] == "Thanks!"


def test_reply_needs_the_sheet(tmp_path, monkeypatch):
    monkeypatch.delenv("REVIEW_SHEET_URL", raising=False)
    c = client(tmp_path, monkeypatch)
    res = c.post("/reviews/reply", json={"received_at": "x", "reply": "y"}, headers={"x-feedback-token": "secret-token"})
    assert res.status_code == 503
