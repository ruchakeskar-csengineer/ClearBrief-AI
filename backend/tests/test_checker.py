from app.checker import (build_checklist, build_questions, find_missing_decisions,
                         find_vague_terms, quote_is_verbatim, verify_items)
from app.extractor import extract_with_rules
from app.models import Item

REQUEST = "Make me a modern website, ASAP, with all features. We need 5 pages. Content is provided by us."


def test_exact_quote_passes():
    assert quote_is_verbatim("5 pages", REQUEST)


def test_quote_ignores_case_and_spacing():
    assert quote_is_verbatim("  WE   NEED 5 pages ", REQUEST)


def test_invented_quote_fails():
    assert not quote_is_verbatim("needs a payment gateway", REQUEST)


def test_empty_quote_fails():
    assert not quote_is_verbatim("", REQUEST)
    assert not quote_is_verbatim(None or "", REQUEST)


def test_verify_drops_items_without_matching_quote():
    items = [
        Item(category="deliverable", status="confirmed", text="5 pages", quote="5 pages"),
        Item(category="feature", status="confirmed", text="payment", quote="payment gateway"),
    ]
    kept, dropped = verify_items(items, REQUEST)
    assert [i.text for i in kept] == ["5 pages"]
    assert dropped == 1


def test_vague_terms_found():
    terms = [v.term for v in find_vague_terms(REQUEST)]
    assert "modern" in terms and "asap" in terms


def test_missing_deadline_and_done_detected():
    missing = find_missing_decisions("Build a website with 5 pages.")
    assert "deadline" in missing
    assert "definition_of_done" in missing


def test_no_deadline_missing_when_date_given():
    missing = find_missing_decisions("Deliver by Friday. Five pages. Client provides content. Done when approved.")
    assert "deadline" not in missing
    assert "scope" not in missing
    assert "content_owner" not in missing
    assert "definition_of_done" not in missing


def test_rules_extractor_quotes_are_verbatim():
    items = extract_with_rules(REQUEST)
    assert items, "should produce items"
    for item in items:
        assert quote_is_verbatim(item.quote, REQUEST)


def test_checklist_uses_confirmed_only():
    items = [
        Item(category="deliverable", status="confirmed", text="5 pages", quote="5 pages"),
        Item(category="deliverable", status="unclear", text="modern look", quote="modern"),
    ]
    assert build_checklist(items) == ["[ ] 5 pages"]


def test_questions_ranked_deadline_first():
    items = []
    missing = ["content_owner", "deadline"]
    qs = build_questions(items, missing, [])
    assert qs[0].startswith("What is the exact deadline")


def test_greeting_is_not_turned_into_an_item():
    from app.extractor import extract_with_rules as rules
    items = rules("Hi! Hope you're well. We need 5 pages.")
    texts = [i.text for i in items]
    assert not any(t.lower().startswith(("hi", "hope")) for t in texts)
    assert "We need 5 pages." in texts
