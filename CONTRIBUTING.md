# How we work on this repo

## Before you start
1. Pull the latest code: `git pull`
2. Create your own branch. Never work directly on `main`:
   `git checkout -b your-name/short-task` (for example `minakshee/results-layout`)

## While you work
- Make small, focused commits with clear messages, such as `Add copy button to checklist`.
- Run the tests before you push:
  - Backend: `cd backend && python -m pytest -q`
  - Frontend: `cd frontend && npm run build`
- Never commit `.env` files or API keys. They are already ignored.

## Sharing your work
1. Push your branch: `git push -u origin your-name/short-task`
2. Open a **pull request** on GitHub into `main`.
3. Ask one teammate to review it. Merge only after review.

## Who owns what
- **Backend and AI**: `backend/`. Owner: Rucha
- **Frontend**: `frontend/`. Owner: Minakshee
- **Testing, research and deployment**: `backend/tests/test_requests.json`, `docs/`, the deploy settings. Owner: Sneha
- **Plan, coordination and submission**: `README.md`, `docs/`. Owner: Purnashish

## Round 2 deadline
Submissions close **Tuesday 8 December, 10:00 AM IST**. Merge all work by Monday evening.
