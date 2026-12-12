# Round 2 submission checklist

Round 2 closes **Wednesday 9 Dec 2026, 10:00 AM IST** (extended by 24 hours). Late submissions are not evaluated.

## Where to submit (both are mandatory)
- [ ] Lufolio Round 2 event page: https://lufolio.in/e/codecrafters-india-2026-national-hackathon
- [ ] Round 2 Google Form: https://forms.gle/2hFyNPk3v1SWsS3w9

Only the team leader submits for the team. Lufolio also completes registration automatically, so enter exactly the same details used in Round 1. No separate Round 1 submission is needed.

Trust event information only from the official sources: support@wecodecoders.in, https://wecodecoders.in, the official WhatsApp channel, and the official Lufolio event page. Unstop, Devfolio and Luma are no longer official for this event.

## Required items (the team leader submits the project; each member also files their own entry)
- [x] Working project link: https://clear-brief-ai.vercel.app/ (no sign-in needed)
- [x] Source-code repository link: https://github.com/ruchakeskar-csengineer/ClearBrief-AI (public)
- [ ] Updated project PDF (uploaded to Drive, "Anyone with the link: Viewer")
- [x] List of completed features (see "Completed features")
- [x] Technology and implementation details (see the README: "Architecture", "Main technical decisions", "Libraries, services and tools")
- [x] Explanation of changes made to the Round 1 plan (see below)
- [x] Three major Round 3 improvements (see below)
- [x] AI, library, service and dataset disclosure (see the README: "Libraries, services and tools")
- [x] Evidence of user testing (see "User testing": 14 tester reviews)
- [ ] Each member's contribution (see "Team contributions"; each member confirms their own line)

## Test before submitting
- [ ] Open the frontend link in an incognito window. Click a sample, then "Review request".
- [ ] Upload a `.docx` or `.pdf` file into an input and check that its text appears.
- [ ] Open the backend `/health` link. It should say "ok". Open it a few minutes before judging.
- [ ] Leave a review on the site, then check it reached the server (see the README, "Reading the reviews").
- [ ] Check that every link works without signing in.
- [ ] Run `python -m pytest -q` and `python -m tests.eval_requests` in `backend/`. Paste the output into the PDF.

## Completed features
- Paste one request, or add several inputs (client email, WhatsApp chat, call notes, team notes)
- Upload a file into any input: `.txt`, `.md`, `.csv`, `.eml`, `.json`, `.pdf`, `.docx` (up to 5 MB)
- Paste a whole document, up to 30,000 characters, with a live counter
- The server extracts items and checks every quote word for word against the original; failing items are removed
- Three columns: Confirmed, Unclear, Missing, with the original text and vague words highlighted
- Each sentence is split into requirement pieces, so a vague word makes only its own item Unclear and the rest of the sentence stays Confirmed
- Readable labels on each point (Deliverable, Feature, Deadline or date, Vague word) and a clear "Source:" label
- Quote shown under every Confirmed and Unclear item; click an item to highlight its quote in the original
- Each Confirmed and Unclear item shows which input it came from ("Source: Email", etc.)
- Vague-word detection (modern, ASAP, simple, quick, user-friendly and others), with a note for each
- Missing-decision detection: deadline, scope, content owner, definition of done
- Editable brief; unknown items stay "To be confirmed"
- Checklist built from Confirmed items only
- Ranked client questions, with each vague word asked about once
- Copy buttons for the full brief, checklist and questions
- Download the brief as a `.txt` file
- "Email questions to client": opens an email with the ranked questions written in
- Three named samples to try
- Three themes: Neon retro (default), Dreamy pastel and Cottagecore, chosen from a bar at the top and remembered on the device
- Review form at the bottom of the page: a 1–5 rating, role, and comments. Reviews are kept in a Google Sheet, and the team can reply to each one; replies show under the review on the site
- Try an example button, checklist download (.txt), and a separate How it works page at `/#how`
- Works on phone and laptop widths (checked in a headless browser at 390 px and 1280 px: no horizontal scrolling, no app console errors)
- Optional AI extraction (Claude API, JSON only, quote check, one retry), used only when `ANTHROPIC_API_KEY` is set

## Test results
Run from `backend/`:
- `python -m pytest -q`: **39 tests pass** (unit tests for the checks, file reading, API routes, saving reviews and team replies)
- `python -m tests.eval_requests` on the 25-request set:
  - Quote check: 121 of 121 extracted items passed (target 100%)
  - Vague-word detection: 25 of 25 requests correct
  - Missing-decision detection: 25 of 25 requests correct

**Honest caveat:** the rules were tuned on these same 25 requests, so these numbers measure the test set, not real-world accuracy. Nine of the 25 requests were added after the first 16, to cover short, long, vague, incomplete, bullet-point and multi-input requests. Their expected results were written before the checks were run. Two of the first expected values were corrected during testing; the reasons are recorded in the test file's history. Real client requests from user testing are the real test (see below).

## User testing
- **Testers:** 14 people rated the app (10 students, 2 developers, 1 freelancer and student, 1 with no role given).
- **Rating:** average 4.6 out of 5.
- **What testers liked:** the vague-word highlighting, the quote-checked brief, and the clear layout.
- **What testers asked for, and what we did:**
  - A separate How it works page, and clearer guidance on where to start and test: **done** (`/#how`).
  - An example button for new users: **done** (Try an example).
  - A checklist download: **done** (Download checklist, .txt).
  - More vague words, such as "nice", "premium" and "flexible": **done** ("premium" and "flexible" are now flagged).
  - Team replies to reviews: **done** (replies show under each review on the site).
  - More interactive features, customisation and faster loading: **noted for Round 3**.
  - More accurate results with an AI model: **noted for Round 3**. The AI path is built and has not yet been tested with a live key.
- **Evidence:** the reviews are kept in the Google Sheet and can be read on the team page (see the README, "Reading and replying to reviews").
- **Still to do:** test with real client requests, add them to `backend/tests/test_requests.json`, and run `python -m tests.eval_requests`.

Target: at least 5 people (met: 14), and at least 10 real requests added to the test set (not yet met).

## Changes from the Round 1 plan
- **Screens:** Round 1 planned three screens (input, results, editable brief). Round 2 uses one page, with the same three columns and the editable brief below them. The workflow is the same, and the page needs no navigation.
- **Input:** Round 1 planned one pasted request. Round 2 accepts several inputs (email, chat, call notes, team notes), file uploads, and whole documents up to 30,000 characters. Each point shows its source.
- **Extraction:** Round 1 planned AI extraction as the main path. Round 2 uses a rule-based extractor by default, so the product works without an API key and its results are repeatable. The AI path is built and switches on when a key is set. It has not yet been tested with a live key.
- **Outputs:** Round 1 planned a checklist and questions. Round 2 adds a downloadable brief, and an email link for the client questions.
- **Testing:** Round 1 planned 15 to 20 test requests. Round 2 has a 25-request test set, an evaluation script and 39 automated tests.
- **Hosting:** Round 1 planned a Drive-based team workflow. Round 2 is deployed on Vercel (frontend) and Render (backend), with the code on GitHub.
- **Design:** the interface has a neon retro look by default, with two alternative themes, a hero picture and motion effects. Motion is turned off for users who prefer reduced motion.

## Three Round 3 improvements
1. **Verify the AI path end to end and measure accuracy on a larger set.** Run the AI extractor with a live key on at least 50 requests, including the user-testing requests, and report quote-check accuracy against the rule-based extractor.
2. **Save and reopen briefs, with consent and a delete option.** Users can keep a brief and come back to it, and remove it at any time. The app will ask before saving anything.
3. **Export the brief as PDF or Word, and add a shareable client link.** The client can open a link, answer the questions, and send the answers back to the team.

## Team contributions
Each member must confirm their own line before submitting. Judges may ask any member to explain or demonstrate their part.

- **Rucha Keskar, Backend and AI Developer:** the review API (`POST /review`, `GET /health`, `GET /`), the rule-based extractor, the quote check, vague-word and missing-decision checks, the checklist and questions, the AI extraction path, the file-reading endpoint (`POST /extract-file`), the review form and its saving endpoints (`POST /feedback`, `GET /feedback`), the theme picker, the speed changes, the test set and automated tests, the evaluation script, and the GitHub repository set-up. [To be confirmed by Rucha.]
- **Purnashish Atroliya, Team Leader and Project Coordinator:** Reviewed the BriefReady page and its sample output against the problem statement. Gave feedback on the concept, UI structure, multiple inputs, quote checking, vague-word detection and the editable brief; on requirement classification and atomic extraction (the priority); vague-word explanations; missing decisions; evidence of quotes versus meaning; UI and output wording; testing; and documentation. Most of this feedback has been built in (see "Completed features"). Still open: payment, hosting and admin questions, and checking the meaning of quotes, not just their wording. [Purnashish to confirm this line before submission.]
- **Minakshee Yadav, Frontend Developer (in her own words):** Tested the deployed website on mobile and laptop devices; tested all three sample requests and an additional custom request; verified file upload for TXT, MD, DOCX and PDF; tested the Download Brief and Email Questions to Client features; reviewed the frontend UI/UX, readability and overall user experience; checked mobile responsiveness and keyboard accessibility; identified bugs and usability issues and documented suggestions for the frontend design and functionality; captured screenshots and documented testing observations for the project documentation.

Do not submit a contribution line that a member has not confirmed.


---

## Round 3 status (added 12 Dec 2026)

This section records Round 3 progress. The Round 2 record above is unchanged.

- **Improvement 1, save and reopen briefs with consent and delete:** built and pushed (b806cbc). Stored only in the browser on the user's device.
- **Improvement 2, export as Word or PDF, and a shareable client link:** built and pushed (1e02143). The Word file is a `.doc` that Word opens; the PDF is made with the browser's print view.
- **Improvement 3, missing-decision questions for payment, hosting and admin:** built and pushed (830c060). Tests: 52 pass. Offline eval: quote check 121 of 121, vague words 25 of 25, missing decisions 25 of 25. The eval expectations for 14 cases were updated after each changed case was reviewed by hand.
- **Improvement 3, live AI-path check on at least 50 requests:** **not done.** It needs a live Anthropic key from the team. Until it runs, the AI path must not be described as tested.
- **Documents:** the README was updated for Round 3. Round 3 PDF and form answers are in `docs/round3/`. The roadmap now includes semantic AI and RAG as future work, not built in this round.
- **Team contribution lines:** not changed. Purnashish's line still lists payment, hosting and admin questions as open, which is now done. Only Purnashish can change that line.
