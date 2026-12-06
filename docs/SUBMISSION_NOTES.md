# Round 2 submission checklist (team purnashishhacks1608)

Round 2 closes **Tuesday 8 Dec 2026, 10:00 AM IST**. Late submissions are not evaluated.

## Required items (only the team leader submits the project; each member also files their own entry)
- [x] Working project link: https://clear-brief-ai.vercel.app/ (no sign-in needed)
- [x] Source-code repository link: https://github.com/ruchakeskar-csengineer/ClearBrief-AI (public)
- [ ] Updated project PDF (uploaded to Drive, "Anyone with the link: Viewer")
- [ ] List of completed features (see "Completed features" below)
- [ ] Technology and implementation details (see README and "Project layout")
- [ ] Explanation of changes made to the Round 1 plan (see below)
- [ ] Three major Round 3 improvements (see below)

## Test before submitting
- [ ] Open the frontend link in an incognito window. Click "Try a sample", then "Review".
- [ ] Open the backend /health link. It should say "ok".
- [ ] Check that every link works without signing in.
- [ ] Run `python -m pytest -q` and `python -m tests.eval_requests` in `backend/`. Paste the output into the PDF.

## Completed features
- Paste a client request and click Review
- Server extracts items and checks every quote word for word against the original; failing items are removed
- Three columns: Confirmed, Unclear, Missing, with the original text and vague words highlighted
- Quote shown under every Confirmed and Unclear item
- Vague-word detection (modern, ASAP, simple, quick, user-friendly and others) with a note for each
- Missing-decision detection: deadline, scope, content owner, definition of done
- Editable brief; unknown items stay "To be confirmed"
- Checklist built from Confirmed items only
- Ranked client questions
- Copy buttons for the full brief, checklist and questions
- Works on phone and laptop widths (checked in a headless browser at 390px wide: no horizontal scrolling, no console errors)
- Optional AI extraction (Claude API, JSON-only, quote check, one retry), used only when ANTHROPIC_API_KEY is set

## Test results (16-request test set)
Run `python -m tests.eval_requests` from `backend/`. Current results:
- Quote check: 48/48 extracted items passed (target 100%)
- Vague-word detection: 16/16 requests exactly right
- Missing-decision detection: 16/16 requests exactly right

**Honest caveat:** the rules were tuned on these same 15 requests, so these numbers measure the test set, not real-world accuracy. Add the requests collected in Sneha's interviews to the set and report the new results. Two of the expected values were corrected during testing, and the reasons are recorded in the test file's history.

## Changes from the Round 1 plan (fill in with the real changes)
- Round 1 planned a 3-screen app (input, results, editable brief). Round 2 built a single review screen with the same three columns and the editable brief below them. The product workflow is the same.
- Round 1 planned the AI extraction as the main path. Round 2 uses a rule-based extractor as the default, so the product works without an AI key. The AI path is built and switches on when a key is set. It has not yet been tested against a live key.
- Round 1 planned 15 to 20 test requests. Round 2 has a 16-request test set with an evaluation script and unit tests (12 tests).
- Round 1 planned a Drive-based team workflow and deployment. [team to confirm the live URLs and the GitHub repository]
- [team to add any other real changes]

## Three Round 3 improvements (must be meaningful, not cosmetic)
1. Verify the AI path end to end with a live key and measure quote-check accuracy on a larger test set (at least 50 requests, including interview data).
2. Save and reopen briefs, with the user's consent and a delete option.
3. Export the brief as a PDF or Word file, and add a shareable client link where the client answers the questions.
