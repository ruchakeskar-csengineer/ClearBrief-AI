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
