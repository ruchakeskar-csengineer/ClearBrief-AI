# ClearBrief AI

**Paste a vague project request. Get a checked, editable brief.**

Freelancers, students and small teams often get requests like *"Make me a modern website, ASAP, with all features."* Nobody knows what "modern" means, what features are needed, or when it's due, so work starts on a guess.

ClearBrief AI sorts every point in a request into three groups:

- **Confirmed**: the request clearly says it. Each one shows the exact words it came from.
- **Unclear**: the wording is vague, such as *modern*, *ASAP* or *user-friendly*.
- **Missing**: an important decision is not in the request, such as a deadline or a definition of "done".

It then gives you an editable brief, a checklist built only from confirmed points, and a ranked list of questions to send the client, which you can copy or email in one click.

**Rule:** the product never presents a guess as a fact. If a quote can't be found word for word in the original request, the point is removed.

---

## Try it

| What | Link |
|---|---|
| Live app | https://clear-brief-ai.vercel.app/ |
| Backend health check | https://clearbrief-api.onrender.com/health |
| Source code | this repository |

No sign-in is needed.

## What you can do

- **Paste one request, or several inputs.** Add as many inputs as you like: a client email, a WhatsApp chat, call notes or your team's own notes. Each input has a type label, and ClearBrief checks them together.
- **Upload a file** into any input. Supported types: `.txt`, `.md`, `.csv`, `.eml`, `.json`, `.pdf` and `.docx`, up to 5 MB.
- **Paste a whole document**, up to 30,000 characters.
- **See where each point came from.** Each Confirmed and Unclear point shows its source, such as "From: Email", and its exact quote.
- **Try a sample.** Three named samples show a vague request, a clear request and a friendly request.
- **Edit and copy the brief.** Copy the full brief, the checklist or the questions, or download the brief as a `.txt` file.
- **Email the client questions** with one click. The email opens with the ranked questions already written in.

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
python -m pytest -q                # runs the tests
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs to try the API.

**Frontend (the website)**

```bash
cd frontend
npm install
npm run dev                        # opens on http://localhost:5173
```

## How the review works

1. **Extract**: the server splits the request into sentences, then into smaller requirement pieces at commas, "and", "with" and "then". Each piece becomes a Confirmed item. Each vague word in a piece becomes a separate Unclear item, so the rest of the piece stays Confirmed. The rule-based extractor is used by default. If an `ANTHROPIC_API_KEY` is set, an AI model is used instead, and its items go through the same quote check.
2. **Verify**: every item's quote is checked word for word against the original. Items that fail are removed.
3. **Check**: vague words are flagged, and key decisions (deadline, scope, content owner, definition of done) are checked for.
4. **Build**: the checklist, the client questions and the brief are generated from the confirmed and missing items. Each vague word is asked about once.

Example: "Build a modern e-commerce website with product listings and complete it within 30 days." gives 3 Confirmed items (the e-commerce website, product listings, the 30-day timeline), 1 Unclear item (*modern*), and 2 Missing decisions (scope and content owner).

## Architecture

```
Browser (React + TypeScript, Vite)
   │  POST /review         text (up to 30,000 characters)
   │  POST /extract-file   one uploaded file
   ▼
Server (FastAPI, Python)
   ├─ files.py       reads text from .txt, .md, .csv, .eml, .json, .pdf and .docx
   ├─ extractor.py   splits the text into items (rules by default; optional AI model)
   ├─ checker.py     quote check, vague words, missing decisions, checklist, questions
   └─ models.py      the data shapes the API returns
```

The server does not keep a database. Each review runs, returns its result, and is forgotten. The browser keeps the editable brief only while the page is open.

## Main technical decisions

- **Rules first, AI optional.** The default extractor is rule-based, so the product works for anyone without an API key and its results are repeatable. An AI model can be switched on with an environment variable.
- **Quote check on every item.** Any AI or rule output must match words in the original text, or the item is removed. This keeps the "never a guess presented as fact" rule true whichever extractor runs.
- **Missing decisions are checked, not guessed.** The product looks for four things every project needs (deadline, scope, content owner, definition of done). If none is found, it lists the decision as missing.
- **Several inputs are joined into one text.** The same checks run on all of them, so a point from an email and a point from a chat are treated the same way.
- **One page, no sign-in.** Everything runs on one screen, so judges and users can try it without creating an account.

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
| Font | Inter and Orbitron (Google Fonts, loaded by the browser) | — |
| Browser testing | Playwright (team's own checks, not shipped in the app) | — |
| Hosting | Vercel (frontend), Render (backend), GitHub (code) | — |
| Optional AI model | Anthropic Claude API (only when `ANTHROPIC_API_KEY` is set) | — |

**Datasets:** none. The 25 test requests in `backend/tests/test_requests.json` were written by the team, with AI help, for testing. They are not real client data.

**AI tools used in building this project:** Claude (Anthropic) helped write and review code and documents. The hero picture was made with Google's Gemini image tool, and the team chose and placed it. Every change was reviewed and tested by the team before it was committed.

## Project layout

```
backend/
  app/
    main.py         the API: POST /review, POST /extract-file, GET /health
    extractor.py    AI extraction (optional) and the rule-based extractor
    checker.py      quote check, vague words, missing decisions, checklist, questions
    files.py        reads text from uploaded files
    models.py       the data shapes the API returns
  tests/
    test_checker.py     unit tests for the checks
    test_files.py       tests for file reading
    test_requests.json  25 sample client requests with expected results
    eval_requests.py    runs the sample set and prints the results
frontend/
  src/App.tsx         the input, review, results and editable brief screens
  src/Character.tsx   the hero picture
  src/api.ts          calls the backend
  src/download.ts     saves the brief as a text file
  src/styles.css      the neon retro design
  public/hero-character.png   the hero picture
docs/
  SUBMISSION_NOTES.md  Round 2 checklist and results
```

## Test results

Run from `backend/`:

- `python -m pytest -q`: 20 tests pass (unit tests for the checks and file reading).
- `python -m tests.eval_requests`: current results on the 25-request set:
  - Quote check: 121 of 121 extracted items passed
  - Vague-word detection: 25 of 25 requests correct
  - Missing-decision detection: 25 of 25 requests correct

These rules were tuned on the same 25 requests, so these numbers show the rules work on this set, not how accurate they will be on new requests. Testing on real client requests is the next step (see the submission notes).

## Privacy, security and accessibility

- **Privacy:** the app does not store the requests, the uploaded files or the briefs. Text is processed in memory and returned to the browser. Do not paste private data you are not allowed to share with a third-party AI model if you turn that model on.
- **Security:** only the frontend's own address can call the backend (set by `CLEARBRIEF_ORIGINS`). Uploads are limited to 5 MB and to the file types listed above. The API key, if used, is kept on the server and never sent to the browser.
- **Human oversight:** the product never sends anything to a client. A person reads and approves every brief.
- **Accessibility:** buttons and fields have labels, and every control can be used from the keyboard. Motion is turned off for people who prefer reduced motion. Buttons are at least 44 px tall for touch screens. A formal accessibility audit has not been done yet.

## Deploy

- **Backend** (Render): start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `CLEARBRIEF_ORIGINS` to the frontend address.
- **Frontend** (Vercel): build command `npm run build`, output folder `dist`. Set `VITE_API_URL` to the backend address.

Free backends can sleep. The first review after a quiet period can take up to about a minute. Open the `/health` link a few minutes before judging.

## Known limits

- The rule-based extractor works sentence by sentence. It can miss unusual wording.
- Scanned PDFs have no readable text, so the app asks the user to paste the text instead.
- The AI path needs a key and has not yet been tested with a live key.
- Nothing is saved. Each review lasts only for that session.
- The test results come from requests the team wrote, not from real client requests yet.

## Team

| Name | Role |
|---|---|
| Purnashish Atroliya | Team Leader and Project Coordinator |
| Rucha Keskar | Backend and AI Developer |
| Minakshee Yadav | Frontend Developer |
| Sneha Chaturvedi | Testing, Research and Deployment |

Individual contributions are listed in `docs/SUBMISSION_NOTES.md`.
