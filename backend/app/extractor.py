"""Turns a raw request into candidate items.

Two paths:
1. LLM path (used when ANTHROPIC_API_KEY is set): the model extracts items as JSON.
   Every item is then checked by checker.verify_items. Invalid JSON gets one retry.
2. Rules path (fallback, works with no API key): splits the request into clauses and
   labels them. Each clause is copied exactly from the original, so it passes the quote check.
"""
import json
import os
import re
from typing import List, Optional, Tuple

import httpx
from pydantic import ValidationError

from .checker import DATE_WORDS, VAGUE_TERMS
from .models import Item

ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"
MODEL = os.environ.get("CLEARBRIEF_MODEL", "claude-haiku-5-5")

PROMPT = """You extract project requirements from a client request.
Rules:
- Extract ONLY what the text states. Never invent or assume details.
- For every item, copy the exact words from the request into "quote".
- status = "confirmed" if the request states it clearly; "unclear" if the wording is vague (e.g. "modern", "ASAP").
- category is one of: deliverable, feature, constraint, date, responsibility, other.
Reply with JSON only, in this shape:
{"items": [{"category": "...", "status": "...", "text": "...", "quote": "..."}]}

Request:
"""


# Greetings and pleasantries are not requirements, so they are not turned into items.
FILLER = re.compile(r"^(hi|hello|hey|dear\b|thanks|thank you|regards|best regards|hope (you|all)|good (morning|afternoon|evening))", re.I)


def split_clauses(text: str) -> List[str]:
    """Split into sentences/lines. Each piece is an exact substring of the original."""
    pieces = re.split(r"(?<=[.!?])\s+|\n+", text)
    return [p.strip() for p in pieces if p and p.strip()]


# Joins that separate two requirements in one sentence, e.g. "modern website, with product listings and 30 days".
# \b keeps "within" from being split at "with".
SPLIT_RE = re.compile(r",|;|\band\b|\bwith\b|\bthen\b|\bbut\b|\bplus\b", re.I)

# Filler at the start of a piece, removed before the text is shown: "we need", "please build", ...
LEAD_RE = re.compile(
    r"^(?:(?:we|i|you|please|also|kindly)\s+)*(?:(?:need|needs|want|wants|require|requires|would like|will need)\s+(?:to\s+)?)?"
    r"(?:(?:build|make|create|develop|design|set up|deliver)\s+)?(?:me\s+|us\s+)?(?:(?:a|an|the)\s+)?",
    re.I,
)


def split_requirements(sentence: str) -> List[str]:
    """Split one sentence into smaller requirement pieces. Every piece is an exact substring of the sentence."""
    pieces = []
    last = 0
    for m in SPLIT_RE.finditer(sentence):
        pieces.append(sentence[last:m.start()])
        last = m.end()
    pieces.append(sentence[last:])
    return [p.strip(" .!?") for p in pieces if len(re.findall(r"[A-Za-z0-9]", p)) >= 2]


RESPONSIBILITY_RE = re.compile(
    r"(^|\b\w+\s+)will\s+(send|provide|share|review|approve|supply|write|confirm|decide|sign off|pay)\b"
    r"|\bresponsible\b|\bowner\b|\bprovided by\b|\bsigns? off\b|\bapproves?\b",
    re.I,
)


def _category(text: str) -> str:
    lower = text.lower()
    # Who does what comes first, so "We will send the photos by 1 Feb" is a responsibility.
    if RESPONSIBILITY_RE.search(text):
        return "responsibility"
    if re.search(DATE_WORDS, lower):
        return "date"
    if re.search(r"\b(must|only|budget|limit|maximum|max|mobile|browser|language)\b", lower):
        return "constraint"
    if re.search(r"\b(login|signup|sign up|payment|search|dashboard|feature|features|include|form|gallery|contact|listings?|products?|cart|checkout|blog|portfolio|catalogue|catalog|booking)\b", lower):
        return "feature"
    if re.search(r"\b(website|app|page|pages|screens?|logo|design|landing|site|store|shop)\b", lower):
        return "deliverable"
    return "other"


def _clean(core: str) -> str:
    """The requirement as it should read in the brief, without filler words or the vague word."""
    text = core
    for term in VAGUE_TERMS:
        text = re.sub(r"\b" + re.escape(term) + r"\b", " ", text, flags=re.I)
    text = LEAD_RE.sub("", text.strip())
    text = re.sub(r"\s+", " ", text).strip(" ,.-")
    return text[:1].upper() + text[1:] if text else ""


def _vague_in(piece: str) -> List[str]:
    """The vague words in a piece, as they are written in the piece (so they match the original)."""
    found = []
    for term in VAGUE_TERMS:
        m = re.search(r"\b" + re.escape(term) + r"\b", piece, re.I)
        if m:
            found.append(m.group(0))
    return found


def extract_with_rules(text: str) -> List[Item]:
    """Each piece of a sentence is its own item. Vague words become separate Unclear items,
    so the rest of the piece is still Confirmed. Each quote is copied exactly from the original."""
    items: List[Item] = []
    for sentence in split_clauses(text):
        if FILLER.match(sentence):
            continue
        for piece in split_requirements(sentence):
            if FILLER.match(piece):
                continue
            vague = _vague_in(piece)
            # The clear part of the piece, without the vague words
            core = _clean(piece)
            if len(re.findall(r"[A-Za-z0-9]", core)) >= 2:
                items.append(Item(category=_category(core), status="confirmed", text=core, quote=piece))
            for word in vague:
                items.append(Item(
                    category="other",
                    status="unclear",
                    text=f"'{word.lower()}' needs a clear meaning",
                    quote=word,
                ))
    return items


async def extract_with_llm(text: str, api_key: str) -> Optional[List[Item]]:
    """Ask the model for items. Retry once if the reply is not valid. Return None if both attempts fail."""
    headers = {"x-api-key": api_key, "anthropic-version": "2023-06-01", "content-type": "application/json"}
    body = {"model": MODEL, "max_tokens": 1500, "messages": [{"role": "user", "content": PROMPT + text}]}
    async with httpx.AsyncClient(timeout=30) as client:
        for _ in range(2):
            try:
                resp = await client.post(ANTHROPIC_URL, headers=headers, json=body)
                resp.raise_for_status()
                raw = resp.json()["content"][0]["text"]
                match = re.search(r"\{.*\}", raw, re.S)
                data = json.loads(match.group(0))
                return [Item(**i) for i in data["items"]]
            except (httpx.HTTPError, KeyError, IndexError, ValueError, ValidationError, TypeError):
                continue
    return None
