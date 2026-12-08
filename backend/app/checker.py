"""Pure logic: quote verification, vague-word scan, missing-decision check,
and building the checklist and questions. No AI calls here, so it is easy to test."""
import re
from typing import List, Tuple

from .models import Item, VagueTerm

VAGUE_TERMS = {
    "modern": "What does 'modern' mean? Name example websites or a style.",
    "simple": "What does 'simple' mean? List the screens or features that must be included.",
    "quick": "What does 'quick' mean? Give a date or number of days.",
    "quickly": "What does 'quickly' mean? Give a date or number of days.",
    "asap": "When exactly is 'ASAP'? Give a date and time.",
    "user-friendly": "What makes it 'user-friendly'? Name the tasks a user must finish easily.",
    "nice": "What does 'nice' mean? Name the specific look or behaviour wanted.",
    "good": "What does 'good' mean? Name the measurable result wanted.",
    "all features": "Which features exactly? List them.",
    "premium": "What does 'premium' mean? Name the look, quality or features wanted.",
    "flexible": "What does 'flexible' mean? Name the changes the client expects to make themselves.",
}

DATE_WORDS = r"(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|weeks|day|days|month|deadline|due|by \d|\d{1,2}(st|nd|rd|th)?\s*(dec|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov)|\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}|\d{1,2}\s*(am|pm))"

def normalise(s: str) -> str:
    """Lowercase, unify quotes and dashes, collapse spaces, trim edge punctuation."""
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-")
    s = re.sub(r"\s+", " ", s).strip().lower()
    return s.strip(" .,;:!?\"'")


def quote_is_verbatim(quote: str, original: str) -> bool:
    """A quote passes only if it appears in the original text (ignoring case and extra spaces)."""
    if not quote or not quote.strip():
        return False
    return normalise(quote) in normalise(original)


def verify_items(items: List[Item], original: str) -> Tuple[List[Item], int]:
    """Keep only items whose quote is found in the original. Return kept items and the dropped count."""
    kept, dropped = [], 0
    for item in items:
        if quote_is_verbatim(item.quote or "", original):
            kept.append(item)
        else:
            dropped += 1
    return kept, dropped


def find_vague_terms(original: str) -> List[VagueTerm]:
    lower = original.lower()
    found = []
    for term, note in VAGUE_TERMS.items():
        if re.search(r"\b" + re.escape(term) + r"\b", lower):
            found.append(VagueTerm(term=term, note=note))
    return found


def find_missing_decisions(original: str) -> List[str]:
    """Key decisions a good brief needs. Each is a question the client must answer."""
    lower = original.lower()
    missing = []
    if not re.search(DATE_WORDS, lower):
        missing.append("deadline")
    NUMBER_WORDS = r"(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|many)"
    # "5 pages", "3-page", "10 product pages", "1 hero section" all count as a stated scope
    if not re.search(r"\b" + NUMBER_WORDS + r"[\s-]+(\w+[\s-]+){0,2}(pages?|screens?|sections?)\b", lower):
        missing.append("scope")
    if not re.search(r"\b(content|copy|text|images?|photos?|logo|descriptions?|data|profile)\b", lower) or \
       not re.search(r"\b(provide|provides|provided|supply|supplies|send|sends|give|gives|will send)\b|\bfrom (us|me|the client)\b|\bby (us|me|the client)\b", lower):
        missing.append("content_owner")
    if not re.search(r"\b(done|finished|finish|complete|completed|accept|accepted|acceptance|definition|approve|approved|approves|sign off|signs off|signed off)\b", lower):
        missing.append("definition_of_done")
    return missing


DECISION_QUESTIONS = {
    "deadline": "What is the exact deadline (date and time)?",
    "scope": "How many pages or screens are needed, and which ones?",
    "content_owner": "Who will provide the text, images and logo, and by when?",
    "definition_of_done": "What must be true for the work to count as finished?",
}
# Lower number = asked first.
PRIORITY = {"deadline": 1, "scope": 2, "definition_of_done": 3, "content_owner": 4}


def build_checklist(items: List[Item]) -> List[str]:
    """Checklist uses confirmed items only, so guesses never become tasks."""
    return [f"[ ] {i.text}" for i in items if i.status == "confirmed"]


def build_questions(items: List[Item], missing: List[str], vague: List[VagueTerm]) -> List[str]:
    """Ranked: missing decisions first (most important first), then unclear items, then vague words."""
    questions: List[str] = []
    for key in sorted(missing, key=lambda k: PRIORITY.get(k, 99)):
        questions.append(DECISION_QUESTIONS[key])
    for i in items:
        # Vague words already have their own question below, so they are not asked twice.
        if i.status == "unclear" and normalise(i.quote or "") not in VAGUE_TERMS:
            questions.append(f"Please clarify: \"{i.text}\"")
    for v in vague:
        questions.append(v.note)
    # remove duplicates while keeping order
    seen, out = set(), []
    for q in questions:
        if q not in seen:
            seen.add(q)
            out.append(q)
    return out
