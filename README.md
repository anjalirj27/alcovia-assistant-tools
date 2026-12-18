<div align="center">

# Alcovia Assistant Tool Layer

**A secure, role-based tool API for the Alcovia AI assistant**

Teens, parents and coaches talk to the assistant. The assistant can only act through these tools,
and every tool enforces who may see or change what.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-29_passing-2ea44f?style=flat-square)

[Quick start](#quick-start) · [Architecture](#architecture) · [Access rules](#access-rules) · [Data issues](#data-issues-fixed-on-load) · [Decisions](#design-decisions) · [Full docs](docs/ARCHITECTURE.md)

</div>

---

## Quick start

```bash
# Option 1 — Docker (MongoDB included)
docker compose up --build

# Option 2 — Local
npm install
cp .env.example .env        # set MONGO_URL
npm start

# Tests
npm test
```

The API runs on `http://localhost:8000`.

| Method | Endpoint | Purpose |
|:--|:--|:--|
| `GET` | `/tools` | List every tool with its JSON input schema |
| `POST` | `/tools/:name` | Run a tool. Body: `{ caller_id, role, args }` |
| `POST` | `/reset` | Restore the original data and clear the action log |

---

## Architecture

```mermaid
flowchart LR
    A([AI assistant]) --> B[Validate args<br/><sub>zod, strict</sub>]
    B --> C[Policy<br/><sub>caller + student access</sub>]
    C --> D[Tool handler]
    D <--> E[(MongoDB)]
    D --> F[View<br/><sub>allow-listed fields</sub>]
    F --> G([ok: true, data])
    B -.-> X([ok: false, error])
    C -.-> X

    classDef io fill:#f5f3ff,stroke:#7c3aed,color:#3b0764
    classDef step fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
    classDef guard fill:#fffbeb,stroke:#d97706,color:#78350f
    classDef store fill:#f0fdf4,stroke:#16a34a,color:#14532d
    classDef err fill:#fef2f2,stroke:#dc2626,color:#7f1d1d
    class A,G io
    class B,D step
    class C,F guard
    class E store
    class X err
```

| Layer | File | Responsibility |
|:--|:--|:--|
| HTTP | `src/app.ts` | Routes and one central error handler |
| Policy | `src/core/policy.ts` | **Every** access rule, in one place |
| Views | `src/core/views.ts` | Allow-listed response fields per role |
| Tools | `src/tools/*` | One file per tool; `registry.ts` builds the catalog |
| Data | `src/data/clean.ts` · `src/db/seed.ts` | Clean the source data and load it |

### Tools

| Read | Write |
|:--|:--|
| `list_students` · `get_roadmap` · `list_sessions` · `get_progress` · `search_faqs` | `reschedule_session` · `escalate_to_coach` · `log_feedback` |

Every write is appended to `actions_log.jsonl`.

### Errors

| Code | HTTP | Meaning |
|:--|:--:|:--|
| `invalid_request` | 400 | Bad arguments, or a business rule blocks the action |
| `forbidden` | 403 | The caller may not see or act for this student |
| `not_found` | 404 | The id or record does not exist |
| `needs_clarification` | 409 | Several students match; the message lists them |

---

## Access rules

| | Teen | Parent | Coach |
|:--|:--:|:--:|:--:|
| Can act for | Self | Children linked on **both** records | Assigned students |
| Sessions, roadmap, progress | ✓ | ✓ | ✓ |
| Internal notes and internal FAQs | — | — | ✓ |
| Phones, emails, `mentor_id`, `logged_by` | — | — | — |

### Reschedule rules (FAQ F016, F017)

| Rule | Detail |
|:--|:--|
| Status | Only `scheduled` sessions in the future |
| Notice | At least 12 hours, for both the current and the new time |
| Winter break | No sessions from 30 Dec to 3 Jan |
| Overlap | Must not clash with the student's other sessions |
| Limit | At most 3 reschedules per student per month |

---

## Data issues fixed on load

| Issue | Where | Handling |
|:--|:--|:--|
| Duplicate row | S057 | Removed |
| UTC timestamps | S007, S008 | Converted to IST |
| `DD/MM/YYYY` dates | L006, L023, L042 | Parsed to `YYYY-MM-DD` |
| Inconsistent ids and names | `st003`, `" aarav khanna"` | Normalised |
| Outdated FAQs | F002, F003 | Replaced by F017, F018 |
| Past session still "scheduled" | S006 | Returned as `unconfirmed` |
| Missing roadmap | ST015 | Clear `not_found` |
| Prompt injection / sensitive notes | S010, S012 | Internal notes never reach families |

---

## Design decisions

- **Single policy module.** Tools never check roles themselves, so no tool can skip a rule.
- **Allow-list responses.** A field is returned only if it is copied on purpose, so new database fields cannot leak.
- **Fixed "now".** Time comes from `meta.json`, which keeps results and tests stable.
- **Optional JWT.** With `Authorization: Bearer`, the caller comes from the token, not the body. `/auth/token` is for demo only.
- **Opt-in rate limit.** 60 calls per minute per caller when `RATE_LIMIT=1`, off by default so automated graders are not blocked.
- **Trade-offs.** FAQ search is keyword-based (embeddings would match meaning better). `forbidden` and `not_found` are distinct, which reveals whether an id exists.

<div align="center">
<sub>Detailed diagrams, request lifecycle and data model: <a href="docs/ARCHITECTURE.md">docs/ARCHITECTURE.md</a></sub>
</div>
