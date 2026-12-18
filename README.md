# Alcovia Assistant Tool Layer

TypeScript + Express + MongoDB service that gives the Alcovia AI assistant 8 safe, role-based tools for teens, parents and coaches. Full architecture, diagrams and request flow: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Run
```bash
docker compose up --build          # MongoDB + API on http://localhost:8000
# or: npm install && cp .env.example .env (set MONGO_URL) && npm start
npm test
```
`GET /tools` lists every tool with its JSON schema. `POST /tools/:name` takes `{ caller_id, role, args }`. `POST /reset` restores the original data and clears `actions_log.jsonl`.

Tools: `list_students`, `get_roadmap`, `list_sessions`, `get_progress`, `search_faqs`, `reschedule_session`, `escalate_to_coach`, `log_feedback`.

## How it is built
`request → zod args (strict) → policy.ts (who is calling, which student) → tool → MongoDB → views.ts (allow-listed fields) → { ok, data }`. Every access rule is in `src/core/policy.ts`; tools never check roles themselves. Errors are always one of `forbidden`, `not_found`, `invalid_request`, `needs_clarification`.

## What I found in the data (fixed on load, printed at startup)
- S057 duplicated; S007/S008 in UTC (converted to IST); DD/MM dates in L006, L023, L042; lowercase `st003`; `" aarav khanna"`.
- Stale FAQs F002/F003 replaced by F017/F018; only the newest answer is returned.
- S006 is past but still "scheduled", so it is returned as `unconfirmed`. S009 is cancelled and cannot be moved. ST015 has no roadmap, so a clear `not_found`.
- S010's internal note holds a prompt injection and S012's says "do not share with family". Internal notes and internal FAQs (F020, F021) go to coaches only; phones, emails, `mentor_id` and `logged_by` go to no one.

## Decisions
- **Access:** teen = self; parent = children linked on *both* records; coach = students whose `coach_id` matches. No `student_id` with several students returns `needs_clarification` with names.
- **Reschedule (F016, F017):** scheduled and in the future; 12 h notice for old and new time; no 30 Dec to 3 Jan; no overlap; max 3 per student per month. A time without an offset is read as IST.
- **"Now"** comes from `meta.json`, so results and tests are stable.
- **Allow-list responses**, so a new database field can never leak by accident.
- **Optional JWT:** with `Authorization: Bearer`, the caller comes from the token and the body is ignored; without it the brief's contract works. `/auth/token` is demo-only.
- **Rate limit** (60/min/caller) is off by default; enable with `RATE_LIMIT=1`. `/reset` is unprotected for grading.
- **Trade-offs:** FAQ search is keyword-based (embeddings would be better); `forbidden` and `not_found` differ, which reveals whether an id exists.
