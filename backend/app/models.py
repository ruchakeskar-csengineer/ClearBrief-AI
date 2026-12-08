from typing import List, Literal, Optional
from pydantic import BaseModel, Field

Status = Literal["confirmed", "unclear", "missing"]
Category = Literal["deliverable", "feature", "constraint", "date", "responsibility", "other"]


class Item(BaseModel):
    category: Category
    status: Status
    text: str
    quote: Optional[str] = None  # exact words copied from the original request


class VagueTerm(BaseModel):
    term: str
    note: str


class ReviewRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=30000)


class ReviewResponse(BaseModel):
    original: str
    items: List[Item]
    vague_terms: List[VagueTerm]
    open_decisions: List[str]
    checklist: List[str]
    questions: List[str]
    extraction_source: Literal["llm", "rules"]
    dropped_items: int = 0  # items removed because their quote was not found


class FeedbackIn(BaseModel):
    name: str = Field("", max_length=80)
    role: str = Field("", max_length=80)
    rating: int = Field(..., ge=1, le=5)
    worked: str = Field("", max_length=1000)
    confused: str = Field("", max_length=1000)
    other: str = Field("", max_length=1000)


class ReplyIn(BaseModel):
    received_at: str = Field(..., min_length=1, max_length=40)
    reply: str = Field(..., min_length=1, max_length=1000)
