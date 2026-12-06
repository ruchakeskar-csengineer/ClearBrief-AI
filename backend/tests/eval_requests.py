"""Runs the test set in test_requests.json through the rules pipeline and reports results.

Run from the backend folder:  python -m tests.eval_requests
Expected values were written by hand. A mismatch means either the code or the expected value needs review.
"""
import json
from pathlib import Path

from app.checker import find_missing_decisions, find_vague_terms, verify_items
from app.extractor import extract_with_rules

CASES = json.loads((Path(__file__).parent / "test_requests.json").read_text(encoding="utf-8"))


def run():
    quote_total = quote_pass = 0
    vague_ok = missing_ok = 0
    rows = []
    for case in CASES:
        text = case["text"]
        items = extract_with_rules(text)
        kept, _ = verify_items(items, text)
        quote_total += len(items)
        quote_pass += len(kept)

        got_vague = sorted(v.term for v in find_vague_terms(text))
        got_missing = sorted(find_missing_decisions(text))
        want_vague = sorted(case["vague"])
        want_missing = sorted(case["missing"])
        v_ok = got_vague == want_vague
        m_ok = got_missing == want_missing
        vague_ok += v_ok
        missing_ok += m_ok
        rows.append((case["id"], v_ok, m_ok, want_vague, got_vague, want_missing, got_missing))

    n = len(CASES)
    print(f"Quote check: {quote_pass}/{quote_total} extracted items passed (target 100%)")
    print(f"Vague-word detection: {vague_ok}/{n} requests exactly right")
    print(f"Missing-decision detection: {missing_ok}/{n} requests exactly right\n")
    for cid, v_ok, m_ok, wv, gv, wm, gm in rows:
        if not (v_ok and m_ok):
            print(f"Case {cid}:")
            if not v_ok:
                print(f"  vague   expected {wv}  got {gv}")
            if not m_ok:
                print(f"  missing expected {wm}  got {gm}")
    return quote_pass == quote_total


if __name__ == "__main__":
    run()
