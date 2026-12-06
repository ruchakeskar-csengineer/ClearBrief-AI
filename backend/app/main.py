import os

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .checker import (build_checklist, build_questions, find_missing_decisions,
                      find_vague_terms, verify_items, DECISION_QUESTIONS)
from .extractor import extract_with_llm, extract_with_rules
from .files import FileError, extract_text
from .models import ReviewRequest, ReviewResponse

app = FastAPI(title="ClearBrief AI API", version="0.2.0")

origins = os.environ.get("CLEARBRIEF_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"status": "ok", "llm_enabled": bool(os.environ.get("ANTHROPIC_API_KEY"))}


@app.post("/extract-file")
async def extract_file(file: UploadFile = File(...)):
    """Reads the text out of an uploaded file, so it can be reviewed like pasted text."""
    data = await file.read()
    try:
        text = extract_text(file.filename or "", data)
    except FileError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return {"text": text, "filename": file.filename}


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
