# ClearBrief AI

**Paste a vague project request. Get a checked, editable brief.**

Freelancers, students and small teams often get requests like *"Make me a modern website, ASAP, with all features."* Nobody knows what "modern" means, what features are needed, or when it's due, so work starts on a guess.

ClearBrief AI sorts every point in a request into three groups:

- **Confirmed**: the request clearly says it. Each one shows the exact words it came from.
- **Unclear**: the wording is vague, such as *modern*, *ASAP* or *user-friendly*.
- **Missing**: an important decision is not in the request, such as a deadline or a definition of "done".

It then gives you an editable brief, a checklist built only from confirmed points, and a ranked list of questions to send the client.

**Rule:** the product never presents a guess as a fact. If a quote can't be found word for word in the original request, the point is removed.

---

## Try it

| What | Link |
|---|---|
| Live app | https://clear-brief-ai.vercel.app/ |
| Backend health check | https://clearbrief-api.onrender.com/health |
| Source code | this repository |

## How to use it

1. Paste a client request into the box.
2. Click **Review**.
3. Read the three columns: Confirmed, Unclear, Missing.
4. Edit the brief. Anything unknown stays marked **To be confirmed**.
5. Copy the brief, the checklist or the client questions.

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

1. **Extract**: the server splits the request into items. The rule-based extractor is used by default. If an `ANTHROPIC_API_KEY` is set, an AI model is used instead.
2. **Verify**: every item's quote is checked word for word against the original. Items that fail are removed.
3. **Check**: vague words are flagged, and key decisions (deadline, scope, content owner, definition of done) are checked for.
4. **Build**: the checklist, the client questions and the brief are generated from the confirmed and missing items.

Optional AI mode:

```bash
export ANTHROPIC_API_KEY=your-key        # never commit this
export CLEARBRIEF_MODEL=claude-haiku-5-5  # optional
```

## Project layout

```
backend/
  app/
    main.py         the API: POST /review and GET /health
    extractor.py    AI extraction (optional) and the rule-based extractor
    checker.py      quote check, vague words, missing decisions, checklist, questions
    models.py       the data shapes the API returns
  tests/
    test_checker.py   unit tests
    test_requests.json  16 sample client requests with expected results
    eval_requests.py  runs the sample set and prints the results
frontend/
  src/App.tsx       the paste, review, results and editable brief screens
docs/
  SUBMISSION_NOTES.md  Round 2 checklist and results
```

## Test results

Run `python -m tests.eval_requests` from `backend/`. Current results on the 16-request set:

- Quote check: 48 of 48 extracted items passed
- Vague-word detection: 16 of 16 requests correct
- Missing-decision detection: 16 of 16 requests correct

These rules were tuned on the same 16 requests, so these numbers show the rules work on this set, not how accurate they will be on new requests.

## Deploy

- **Backend** (Render or Railway): start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `CLEARBRIEF_ORIGINS` to your frontend address.
- **Frontend** (Vercel or Netlify): build command `npm run build`, output folder `dist`. Set `VITE_API_URL` to your backend address.

Free backends can sleep. Open the `/health` link a few minutes before judging.

## Known limits

- The rule-based extractor works sentence by sentence. It can miss unusual wording.
- The AI path needs a key and is not yet tested with a live key.
- Nothing is saved. Each review lasts only for that session.

## Team

| Name | Role |
|---|---|
| Purnashish Atroliya | Team Leader and Project Coordinator |
| Rucha Keskar | Backend and AI Developer |
| Minakshee Yadav | Frontend Developer |
| Sneha Chaturvedi | Testing, Research and Deployment |
