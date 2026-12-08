import os

import json
from datetime import datetime, timezone
from pathlib import Path

import httpx
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .checker import (build_checklist, build_questions, find_missing_decisions,
                      find_vague_terms, verify_items, DECISION_QUESTIONS)
from .extractor import extract_with_llm, extract_with_rules
from .files import MAX_FILE_BYTES, FileError, extract_text
from .models import FeedbackIn, ReplyIn, ReviewRequest, ReviewResponse

app = FastAPI(title="BriefReady API", version="0.2.0")

origins = os.environ.get("CLEARBRIEF_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])


FEEDBACK_FILE = Path(os.environ.get("CLEARBRIEF_FEEDBACK_FILE", "data/feedback.jsonl"))


@app.get("/")
def root():
    """A friendly front page for the API, so the address does not show "Not Found"."""
    return {
        "service": "BriefReady API",
        "status": "ok",
        "frontend": os.environ.get("CLEARBRIEF_FRONTEND_URL", "https://clear-brief-ai.vercel.app/"),
        "health": "/health",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "ok", "llm_enabled": bool(os.environ.get("ANTHROPIC_API_KEY"))}


@app.post("/extract-file")
async def extract_file(file: UploadFile = File(...)):
    """Reads the text out of an uploaded file, so it can be reviewed like pasted text."""
    # Read at most one byte over the limit, so a huge upload never fills the server's memory.
    data = await file.read(MAX_FILE_BYTES + 1)
    try:
        text = extract_text(file.filename or "", data)
    except FileError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return {"text": text, "filename": file.filename}


@app.post("/feedback", status_code=201)
def submit_feedback(fb: FeedbackIn):
    """Saves one tester's review. Free hosting may reset files, so check the file regularly."""
    record = fb.model_dump()
    record["name"] = record["name"].strip()
    record["role"] = record["role"].strip()
    record["received_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    # The sheet is the permanent copy. Only save the review once the sheet has confirmed it,
    # so a review is never lost without the reviewer being told.
    if not copy_to_sheet(record):
        raise HTTPException(status_code=503, detail="Your review could not be saved right now. Please try again in a minute.")
    FEEDBACK_FILE.parent.mkdir(parents=True, exist_ok=True)
    with FEEDBACK_FILE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")
    return {"status": "saved"}


def copy_to_sheet(record: dict) -> bool:
    """Sends the review to the Google Sheet, which keeps it when the server resets.
    Returns True only when the sheet confirms it saved the row.
    Set REVIEW_SHEET_URL to the web-app address from the setup guide in docs/REVIEW_SHEET.md.
    With no REVIEW_SHEET_URL (local testing only) it returns True so local saving still works."""
    url = os.environ.get("REVIEW_SHEET_URL")
    if not url:
        return True
    try:
        res = httpx.post(url, json=record, timeout=15, follow_redirects=True)
        return res.status_code == 200 and res.json().get("status") == "saved"
    except Exception:
        return False


_public_cache = {"at": 0.0, "reviews": None}
PUBLIC_CACHE_SECONDS = 60


def _local_reviews() -> list:
    if not FEEDBACK_FILE.exists():
        return []
    return [json.loads(line) for line in FEEDBACK_FILE.read_text(encoding="utf-8").splitlines() if line.strip()]


def _sheet_reviews() -> list:
    """Reads every review from the Google Sheet (REVIEW_SHEET_URL). Returns None if it cannot be reached."""
    url = os.environ.get("REVIEW_SHEET_URL")
    if not url:
        return None
    try:
        # Google Apps Script can be slow to wake up, so allow up to 20 seconds.
        res = httpx.get(url, timeout=20, follow_redirects=True)
        res.raise_for_status()
        rows = res.json().get("reviews", [])
        return [r for r in rows if isinstance(r, dict)]
    except Exception:
        return None


@app.get("/public-reviews")
def public_reviews():
    """Reviews shown on the website for everyone. Newest first, at most 100."""
    import time
    now = time.time()
    if _public_cache["reviews"] is None or now - _public_cache["at"] > PUBLIC_CACHE_SECONDS:
        rows = _sheet_reviews()
        if rows is None:
            # The sheet was slow or unreachable: keep the last list that worked, never show empty by mistake.
            rows = _public_cache["reviews"] if _public_cache["reviews"] is not None else _local_reviews()
        _public_cache["reviews"] = rows
        _public_cache["at"] = now
    rows = list(reversed(_public_cache["reviews"]))[:100]
    keys = ["received_at", "name", "role", "rating", "worked", "confused", "other", "team_reply"]
    return {"count": len(rows), "reviews": [{k: r.get(k, "") for k in keys} for r in rows]}


@app.post("/reviews/reply", status_code=201)
def reply_to_review(body: ReplyIn, x_feedback_token: str = Header(default="")):
    """Team-only: adds a reply under a review. Replies are written to the Google Sheet, so they are kept."""
    expected = os.environ.get("FEEDBACK_TOKEN", "")
    if not expected or x_feedback_token != expected:
        raise HTTPException(status_code=404, detail="Not found")
    url = os.environ.get("REVIEW_SHEET_URL")
    if not url:
        raise HTTPException(status_code=503, detail="Replies need the Google Sheet to be set up.")
    try:
        res = httpx.post(url, json={"action": "reply", "received_at": body.received_at, "reply": body.reply.strip()},
                         timeout=20, follow_redirects=True)
        result = res.json()
    except Exception:
        raise HTTPException(status_code=502, detail="The reply could not be saved. Please try again.")
    if result.get("status") != "replied":
        raise HTTPException(status_code=404, detail="That review was not found in the sheet.")
    _public_cache.update({"at": 0.0, "reviews": None})
    return {"status": "saved"}


@app.get("/feedback")
def list_feedback(x_feedback_token: str = Header(default="")):
    """Lets the team read the reviews. Needs the secret set in FEEDBACK_TOKEN on the server."""
    expected = os.environ.get("FEEDBACK_TOKEN", "")
    if not expected or x_feedback_token != expected:
        raise HTTPException(status_code=404, detail="Not found")
    if not FEEDBACK_FILE.exists():
        return {"count": 0, "reviews": []}
    rows = [json.loads(line) for line in FEEDBACK_FILE.read_text(encoding="utf-8").splitlines() if line.strip()]
    return {"count": len(rows), "reviews": rows}


@app.post("/review", response_model=ReviewResponse)
async def review(req: ReviewRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Please paste a project request.")

    source = "rules"
    items = None
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if api_key:
        items = await extract_with_llm(text, api_key)
        if items is not None:
            source = "llm"
    if items is None:
        items = extract_with_rules(text)

    kept, dropped = verify_items(items, text)
    vague = find_vague_terms(text)
    missing = find_missing_decisions(text)
    open_decisions = [DECISION_QUESTIONS[k] for k in missing]

    return ReviewResponse(
        original=text,
        items=kept,
        vague_terms=vague,
        open_decisions=open_decisions,
        checklist=build_checklist(kept),
        questions=build_questions(kept, missing, vague),
        extraction_source=source,
        dropped_items=dropped,
    )
