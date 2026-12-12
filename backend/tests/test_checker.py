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
    assert "5 pages" in texts


def test_vague_word_is_its_own_item_and_rest_stays_confirmed():
    from app.extractor import extract_with_rules as rules
    items = rules("Build a modern e-commerce website with product listings and complete it within 30 days.")
    unclear = [i for i in items if i.status == "unclear"]
    confirmed = [i.text for i in items if i.status == "confirmed"]
    assert [i.quote for i in unclear] == ["modern"]
    assert "E-commerce website" in confirmed
    assert "Product listings" in confirmed
    assert any("30 days" in t for t in confirmed)


def test_each_piece_quote_is_verbatim():
    from app.extractor import extract_with_rules as rules
    text = "Build a modern e-commerce website with product listings and complete it within 30 days."
    kept, dropped = verify_items(rules(text), text)
    assert dropped == 0
    assert all(quote_is_verbatim(i.quote, text) for i in kept)


def test_vague_word_question_is_asked_once():
    text = "Make it modern, and we need 5 pages."
    items = [i for i in __import__("app.extractor", fromlist=["x"]).extract_with_rules(text)]
    qs = build_questions(items, find_missing_decisions(text), find_vague_terms(text))
    assert sum("modern" in q for q in qs) == 1


def test_responsibility_is_labelled_as_responsibility():
    from app.extractor import extract_with_rules
    items = extract_with_rules("Priya will review the drafts. We will send the photos by 1 Feb 2027.")
    labels = {i.text: i.category for i in items}
    assert labels["Priya will review the drafts"] == "responsibility"
    assert labels["Will send the photos by 1 Feb 2027"] == "responsibility"


def test_payment_asked_when_checkout_mentioned_without_a_decision():
    assert "payment" in find_missing_decisions("Our online shop needs a checkout. We provide photos.")


def test_payment_not_asked_when_gateway_named():
    assert "payment" not in find_missing_decisions("Customers pay through Razorpay at checkout.")


def test_payment_not_asked_when_no_payments_needed():
    assert "payment" not in find_missing_decisions("A brochure site. No payments needed.")


def test_payment_not_asked_without_any_payment_topic():
    assert "payment" not in find_missing_decisions("Make a brochure website with 5 pages.")


def test_hosting_asked_for_a_website_without_hosting_decision():
    assert "hosting" in find_missing_decisions("Build a website with 5 pages.")


def test_hosting_not_asked_when_host_is_named():
    assert "hosting" not in find_missing_decisions("Build a website with 5 pages. We will host it on Vercel.")


def test_hosting_not_asked_when_domain_is_named():
    assert "hosting" not in find_missing_decisions("A website on our own domain, five pages.")


def test_admin_asked_when_dashboard_or_login_mentioned():
    assert "admin" in find_missing_decisions("Build a dashboard with login and charts.")


def test_admin_not_asked_when_client_manages_content():
    assert "admin" not in find_missing_decisions("A dashboard. The client can edit content themselves.")


def test_admin_not_asked_when_no_admin_needed():
    assert "admin" not in find_missing_decisions("A brochure website. No admin needed.")


def test_new_questions_are_in_the_ranked_list():
    text = "Online shop with checkout and an admin dashboard."
    qs = build_questions([], find_missing_decisions(text), [])
    assert any("pay on the site" in q for q in qs)
    assert any("hosted" in q for q in qs)
    assert any("manage it after launch" in q for q in qs)


def test_pricing_table_alone_does_not_ask_about_payments():
    assert "payment" not in find_missing_decisions("A landing page with a pricing table and a form.")


def test_user_friendly_does_not_ask_about_admin():
    assert "admin" not in find_missing_decisions("Build a user-friendly app with five screens.")
