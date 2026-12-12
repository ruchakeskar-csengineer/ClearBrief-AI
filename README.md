# BriefReady

**Paste a vague project request. Get a checked, editable brief.**

Freelancers, students and small teams often get requests like *"Make me a modern website, ASAP, with all features."* Nobody knows what "modern" means, what features are needed, or when it is due, so work starts on a guess.

BriefReady sorts every point in a request into three groups:

- **Confirmed:** the request clearly says it. Each point shows the exact words it came from.
- **Unclear:** the wording is vague, such as *modern*, *ASAP* or *user-friendly*.
- **Missing:** an important decision is not in the request, such as a deadline or a definition of "done".

It then gives you an editable brief, a checklist built only from confirmed points, and a ranked list of questions for the client. You can copy them, download them, or email them in one click.

**Rule:** the product never presents a guess as a fact. If a quote cannot be found word for word in the original request, the point is removed.

---

## Try it

| What | Link |
|---|---|
| Live app | https://clear-brief-ai.vercel.app/ |
| Source code | https://github.com/ruchakeskar-csengineer/ClearBrief-AI |
| Backend status page | https://clearbrief-api.onrender.com/ |
| Backend health check | https://clearbrief-api.onrender.com/health |

No sign-in is needed.

## What you can do

- **Paste one request, or several inputs.** Add as many inputs as you like: a client email, a WhatsApp chat, call notes or your team's notes. Each input has a type label, and BriefReady checks them together.
- **Upload a file** into any input. Supported types: `.txt`, `.md`, `.csv`, `.eml`, `.json`, `.pdf` and `.docx`, up to 5 MB.
- **Paste a whole document**, up to 30,000 characters.
- **See where each point came from.** Each Confirmed and Unclear point shows its source, such as "Source: Email", and its exact quote.
- **Try an example.** A button loads an example request, so new users can see the result straight away. Three named samples are also available.
- **Edit and copy the brief.** Copy the full brief, the checklist or the questions, or download the brief as a `.txt` file.
- **Save a brief on this device.** You are asked for consent first. Saved briefs are kept only in this browser, can be reopened, and can be deleted at any time. Nothing is sent to the server.
- **Export the brief.** Download it as a Word-readable `.doc` file, or open a print view and choose *Save as PDF*.
- **Share a client link.** Copy a link for the client. The client opens it, types an answer to each question, and copies the answers back to your team. Nothing is stored on the server, so the questions are carried inside the link: do not put private details in them.
- **Download the checklist** as a `.txt` file, or copy it.
- **Email the client questions** with one click. The email opens with the ranked questions already written in.
- **Pick a look.** Three themes: Neon retro (the default), Dreamy pastel and Cottagecore. The choice is remembered on your device.
- **Leave a review.** A short form at the bottom of the page: a 1–5 rating, your role, and what worked, what confused you, and ideas.
- **Read the team's replies.** The team replies to reviews, and each reply appears under the review in "What people say".
- **Learn how it works.** A separate **How it works** page (`/#how`) explains the product step by step, for beginners and for technical readers, and says where to start and where to test.

## How to use it

1. Paste the client's message into the first box, or upload a file.
2. Add more inputs if you have them (email, chat, call notes).
3. Click **Review request**.
4. Read the three columns: Confirmed, Unclear, Missing. Click an item to see its quote highlighted in the original text.
5. Edit the brief. Anything unknown stays marked **To be confirmed**.
6. Copy the brief, the checklist or the questions, or email the questions to the client.

## Run it on your computer

You need **Python 3.11+** and **Node 18+**. No API key is needed.

**Backend (the server)**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m pytest -q                # runs the 52 tests
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs to try the API. For the local website to be allowed to call it, start the backend with `CLEARBRIEF_ORIGINS=http://localhost:5173`.

**Frontend (the website)**

```bash
cd frontend
npm install
npm run dev                        # opens on http://localhost:5173
```

## How the review works

1. **Extract:** the server splits the request into sentences, then into requirement pieces at commas, "and", "with", "then", "but" and "plus". Each piece becomes a Confirmed item. Each vague word becomes its own Unclear item, so the rest of the piece stays Confirmed. The rule-based extractor is used by default. If `ANTHROPIC_API_KEY` is set, an AI model is used instead, and its items go through the same quote check.
2. **Verify:** every item's quote is checked word for word against the original. Items that fail are removed and counted.
3. **Check:** vague words are flagged, and four key decisions (deadline, scope, content owner, definition of done) are looked for. Payment, hosting and admin questions are added only when the request mentions that topic and does not already settle it.
4. **Build:** the checklist, the client questions and the brief are generated from the confirmed and missing items. Each vague word is asked about once.

Example: "Build a modern e-commerce website with product listings and complete it within 30 days." gives 3 Confirmed items (the e-commerce website, product listings, the 30-day timeline), 1 Unclear item (*modern*), and 2 Missing decisions (scope and content owner).

## Roadmap

- **Next:** run the AI extraction path with a live key on at least 50 requests, and report quote-check accuracy.
- **Next:** test with real client requests and add them to the test set.
- **Next:** check that each quote matches the meaning of its point, not only its words.
- **Future:** semantic AI, to match requirements that are worded differently by meaning, with each match still checked against the original text.
- **Future:** RAG (retrieval-augmented generation), to ask questions about an uploaded document, searching its text first so answers quote the right passage.
- **Future:** accounts and synced saved briefs across devices.
- **Future:** a formal accessibility audit.

## Architecture

```
Browser (React + TypeScript, Vite)
   │  POST /review         text (up to 30,000 characters)
   │  POST /extract-file   one uploaded file (up to 5 MB)
   │  POST /feedback       one review from the review form
   │  GET  /public-reviews reviews and team replies for the website
   │  POST /reviews/reply  a team reply to one review (team token needed)
   │  GET  /health         wakes and checks the server
   ▼
Server (FastAPI, Python)
   ├─ files.py       reads text from .txt, .md, .csv, .eml, .json, .pdf and .docx
   ├─ extractor.py   splits the text into items (rules by default; optional AI model)
   ├─ checker.py     quote check, vague words, missing decisions, checklist, questions
   ├─ models.py      the data shapes the API returns
   └─ main.py        the routes, and saving and reading reviews
```

The review and the brief are not stored on the server. Each review runs, returns its result, and is forgotten. The browser keeps the editable brief while the page is open. A brief is kept in the browser only if you choose to save it (see "Save a brief on this device"). The only data stored on the server is the reviews from the review form, and the team's replies to them. Reviews are kept in a Google Sheet, which keeps them permanently (see Privacy below).

## Main technical decisions

- **Rules first, AI optional.** The default extractor is rule-based, so the product works for anyone without an API key and its results are repeatable. An AI model can be switched on with an environment variable.
- **Quote check on every item.** Any AI or rule output must match words in the original text, or the item is removed. This keeps the "never a guess presented as fact" rule true whichever extractor runs.
- **Missing decisions are checked, not guessed.** The product looks for four things every project needs, and adds payment, hosting and admin questions when the request raises those topics. If none is found, it lists the decision as missing.
- **Several inputs are joined into one text.** The same checks run on all of them, so a point from an email and a point from a chat are treated the same way.
- **One page, no sign-in.** Everything runs on one screen, so anyone can try it without creating an account.
- **Speed.** The hero picture is a 65 KB WebP. The page warms up the free backend as soon as it opens, and uploads are read only up to the 5 MB limit.

## Libraries, services and tools

| Part | What we used | Version |
|---|---|---|
| Backend framework | FastAPI | 0.115.6 |
| Data checks | Pydantic | 2.10.3 |
| Server | Uvicorn | 0.32.1 |
| HTTP client (AI path) | httpx | 0.28.1 |
| File uploads | python-multipart | 0.0.20 |
| PDF reading | pypdf | 5.1.0 |
| Word reading | python-docx | 1.1.2 |
| Tests | pytest | 8.3.4 |
| Frontend UI | React | 18.3.1 |
| Language (frontend) | TypeScript | 5.6.3 |
| Frontend build | Vite | 5.4.11 |
| Fonts | Orbitron, Inter, Cormorant Garamond, Lora and Quicksand (Google Fonts, loaded by the browser) | — |
| Browser testing | Playwright (team checks, not shipped in the app) | — |
| Hosting | Vercel (frontend), Render (backend), GitHub (code) | — |
| Optional AI model | Anthropic Claude API (only when `ANTHROPIC_API_KEY` is set) | — |

**Datasets:** none. The 25 test requests in `backend/tests/test_requests.json` were written by the team, with AI help, for testing. They are not real client data.

**AI tools used in building this project:** Claude (Anthropic) helped write and review code and documents. The hero picture was made with an AI image tool, and the team chose and placed it. Every change was reviewed and tested by the team before it was committed.

## Configuration

**Backend (Render)**

| Variable | Purpose | Needed? |
|---|---|---|
| `CLEARBRIEF_ORIGINS` | The frontend address allowed to call the API, such as `https://clear-brief-ai.vercel.app` | Yes, in production |
| `FEEDBACK_TOKEN` | A secret word that lets you read the reviews with `GET /feedback` | Yes, to read reviews |
| `REVIEW_SHEET_URL` | Web-app address of the Google Sheet that keeps every review and reply (see `docs/REVIEW_SHEET.md`) | Yes, to keep reviews permanently |
| `CLEARBRIEF_FEEDBACK_FILE` | Where reviews are saved (default `data/feedback.jsonl`) | No |
| `CLEARBRIEF_FRONTEND_URL` | Shown on the status page at `/` | No |
| `ANTHROPIC_API_KEY` | Turns on the AI extractor | No (rules are the default) |
| `CLEARBRIEF_MODEL` | The AI model name (default `claude-haiku-5-5`) | No |

**Frontend (Vercel)**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | The backend address, such as `https://clearbrief-api.onrender.com` |

## Project layout

```
backend/
  app/
    main.py         the routes: /, /health, /review, /extract-file, /feedback, /public-reviews, /reviews/reply
    extractor.py    AI extraction (optional) and the rule-based extractor
    checker.py      quote check, vague words, missing decisions, checklist, questions
    files.py        reads text from uploaded files
    models.py       the data shapes the API returns
  tests/
    test_checker.py     unit tests for the checks
    test_files.py       tests for file reading
    test_api.py         tests for the API routes
    test_feedback.py    tests for saving and reading reviews
    test_requests.json  25 sample client requests with expected results
    eval_requests.py    runs the sample set and prints the results
frontend/
  src/App.tsx           the input, results, editable brief, themes and review form
  src/Character.tsx     the hero picture
  src/api.ts            calls the backend
  src/download.ts       saves the brief as a text file
  src/savedBriefs.ts    saves and reopens briefs in this browser, with consent
  src/exportBrief.ts    Word file, print view, and the client-link encoding
  src/ClientPage.tsx    the page a client opens from a link to answer the questions
  src/styles.css        the three themes and the layout
  public/hero-character.webp   the hero picture
docs/
  SUBMISSION_NOTES.md   Round 2 checklist, results and team contributions
  REVIEW_SHEET.md       one-time setup to keep reviews in a Google Sheet
```

## Test results

Run from `backend/`:

- `python -m pytest -q`: **52 tests pass**. They cover the checks (including payment, hosting and admin), file reading, the review and upload routes, saving reviews, and team replies.
- `python -m tests.eval_requests`: results on the 25-request set:
  - Quote check: 121 of 121 extracted items passed
  - Vague-word detection: 25 of 25 requests correct
  - Missing-decision detection: 25 of 25 requests correct

The rules were tuned on these same 25 requests, so the numbers show the rules work on this set. They do not measure accuracy on new requests. Testing with real client requests is the next step.

Browser checks (headless Chromium, run by the team): the main flows were checked at 390 px and 1280 px wide. The sample review, file upload and review form all worked, with no horizontal scrolling and no console errors.

## Privacy, security and accessibility

- **Privacy:** client requests and uploaded files are not stored. They are processed in memory and returned to the browser. A brief is stored only in the browser of the person who chooses to save it, and can be deleted there. A client link carries its questions inside the link itself, so anyone with the link can read them. **Reviews from the review form are stored** in a Google Sheet, with the name, role, rating and comments you type, and any team reply is stored in the same row. Do not paste private or confidential information into the review form. If you turn on the AI model, the text you review is sent to that third-party model; do not paste data you are not allowed to share.
- **Security:** only the frontend's address can call the API (set by `CLEARBRIEF_ORIGINS`). Uploads are limited to 5 MB and to the file types above. Reading the reviews needs the `FEEDBACK_TOKEN` secret. The API key, if used, is kept on the server and never sent to the browser.
- **Human oversight:** the product never sends anything to a client. A person reads and approves every brief.
- **Accessibility:** buttons and fields have labels, and every control can be used from the keyboard. Motion is turned off for people who prefer reduced motion. Buttons are at least 44 px tall for touch screens. A formal accessibility audit has not been done yet.

## Deploy

- **Backend (Render):** start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check path `/health`. Set `CLEARBRIEF_ORIGINS` and `FEEDBACK_TOKEN` (see Configuration). `render.yaml` holds the blueprint.
- **Frontend (Vercel):** build command `npm run build`, output folder `dist`. Set `VITE_API_URL` to the backend address.

Free backends sleep when idle. The page now wakes the server on load, but the first review after a quiet period can still take up to about a minute. Open the `/health` link a few minutes before judging.

**Reading and replying to reviews:** open https://clear-brief-ai.vercel.app/#reviews, enter the `FEEDBACK_TOKEN`, and the table shows every review. Under each review, type a reply and click **Save reply**. The reply appears under that review on the main site, under "What people say". You can download the reviews as a CSV file, and the CSV includes the replies. The token is not saved in the browser.

Or use the command line:

```bash
curl -H "x-feedback-token: YOUR_FEEDBACK_TOKEN" https://clearbrief-api.onrender.com/feedback
```

Reviews live in the Google Sheet, so a server restart does not remove them. A review is saved only once the sheet confirms it; if the sheet cannot be reached, the reviewer is asked to try again. Saving a team reply never deletes or changes a review. Keep a copy of the sheet (File → Make a copy) as a backup.

## Known limits

- The rule-based extractor works sentence by sentence. It can miss unusual wording.
- Scanned PDFs have no readable text, so the app asks the user to paste the text instead.
- The AI path needs a key and has not yet been tested with a live key.
- Saved briefs live only in the browser that saved them. They are not synced between devices, and clearing site data removes them. Reviews are kept in the Google Sheet. The server keeps only a temporary copy, which can reset.
- The test results come from requests the team wrote, not from real client requests yet.
- The hero picture is neon, so it contrasts with the pastel and cottagecore themes.

## Team

| Name | Role |
|---|---|
| Purnashish Atroliya | Team Leader and Project Coordinator |
| Rucha Keskar | Backend and AI Developer |
| Minakshee Yadav | Frontend Developer |

Individual contributions are listed in `docs/SUBMISSION_NOTES.md`.
