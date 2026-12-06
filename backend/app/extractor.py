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


def split_clauses(text: str) -> List[str]:
    """Split into sentences/lines. Each piece is an exact substring of the original."""
    pieces = re.split(r"(?<=[.!?])\s+|\n+", text)
    return [p.strip() for p in pieces if p and p.strip()]


def _classify(clause: str) -> Tuple[str, str]:
    lower = clause.lower()
    if re.search(DATE_WORDS, lower):
        category = "date"
    elif re.search(r"\b(must|only|budget|limit|maximum|max|mobile|browser|language|within)\b", lower):
        category = "constraint"
    elif re.search(r"\b(login|signup|sign up|payment|search|dashboard|feature|features|include|with|form|gallery|contact)\b", lower):
        category = "feature"
    elif re.search(r"\b(website|app|page|pages|screens?|logo|design|landing|build|make|create|site)\b", lower):
        category = "deliverable"
    else:
        category = "other"
    has_vague = any(re.search(r"\b" + re.escape(t) + r"\b", lower) for t in VAGUE_TERMS)
    status = "unclear" if has_vague else "confirmed"
    return category, status


# Greetings and pleasantries are not requirements, so they are not turned into items.
FILLER = re.compile(r"^(hi|hello|hey|dear\b|thanks|thank you|regards|best regards|hope (you|all)|good (morning|afternoon|evening))", re.I)


def extract_with_rules(text: str) -> List[Item]:
    items = []
    for clause in split_clauses(text):
        if FILLER.match(clause):
            continue
        category, status = _classify(clause)
        items.append(Item(category=category, status=status, text=clause, quote=clause))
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
