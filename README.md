# ClearBrief AI

Paste a vague project request. Get a checked, editable brief.

Every item marked **Confirmed** shows the exact words from the original request that support it.
Anything unclear or missing is shown openly, and the app builds a checklist and ranked client questions.

## What it does (the core workflow)

1. Paste a client request.
2. The server extracts items and checks every quote word-for-word against the original. Items that fail are removed.
3. The screen shows three columns: Confirmed, Unclear, Missing. Vague words are highlighted.
4. Edit the brief. Unknowns stay marked "To be confirmed".
5. Copy the brief, checklist or client questions.

## Run it locally

You need Python 3.11+ and Node 18+.

### Backend (API)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m pytest -q                # run the tests (should show all passing)
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs to try the API.

Optional AI mode: set your key before starting the server.

```bash
export ANTHROPIC_API_KEY=your-key-here      # never commit this
export CLEARBRIEF_MODEL=claude-haiku-5-5    # optional; change if your team picks another model
```

Without a key, the app still works. It uses the rule-based extractor, and the screen says so.

### Frontend (website)

```bash
cd frontend
npm install
npm run dev          # opens on http://localhost:5173
```

If the API is not on port 8000, set `VITE_API_URL` in a `.env.local` file in `frontend/`.

## Deploy

- **Backend (Render or Railway):** start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
  Set `ANTHROPIC_API_KEY` and `CLEARBRIEF_ORIGINS` (your frontend URL, e.g. `https://clearbrief.vercel.app`) as environment variables.
- **Frontend (Vercel or Netlify):** build command `npm run build`, output folder `dist`.
  Set `VITE_API_URL` to your backend URL.

Free backends can sleep. Open the backend `/health` link a few minutes before judging starts.

## Project layout

```
backend/app/checker.py     quote check, vague words, missing decisions, checklist, questions
backend/app/extractor.py   AI extraction (with retry) or rule-based fallback
backend/app/main.py        POST /review, GET /health
backend/tests/             unit tests for the quote check and rules
frontend/src/App.tsx       the paste, review, results and editable brief screens
```

## Known limits

- The rule-based extractor works clause by clause. It is less accurate than the AI path.
- The AI path needs an API key and has not been tested against a live key in this build. Test it before submitting.
- Vague-word and missing-decision checks use keyword rules, so they can miss unusual wording.
- Nothing is saved. Each review lasts only for that session.
