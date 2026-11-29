# AI Interview Platform: Backend

NestJS API for the [AI Interview Platform](https://github.com/ShubhamSingh7777/Interview_AI). It handles auth, jobs, applications and interview sessions, and coordinates with the [Python AI service](https://github.com/ShubhamSingh7777/Interview_AI_platform_ai_python) for resume screening and the AI interviewer.

## Stack

NestJS 10 · TypeScript · TypeORM · PostgreSQL · Passport JWT · Swagger · Multer · Axios

## Modules

| Module | What it does |
| --- | --- |
| `auth` | Register / login, JWT issuing (Passport local + JWT strategies) |
| `users` | Candidate profiles and admin user management |
| `jobs` | Job postings (create, update, list, close) |
| `applications` | Apply with resume upload, status tracking, AI screening trigger and callback |
| `interview` | Interview sessions: start, submit answer, transcript, final report |
| `Notification` | In-app notifications for status changes |
| `admin` | Dashboard data: applications, AI scores, interview reports |

## How it talks to the AI service

```mermaid
sequenceDiagram
    participant BE as NestJS
    participant AI as Python AI
    Note over BE: Candidate applies
    BE->>AI: POST /api/screen-application (async)
    AI-->>BE: PUT /api/applications/ai-callback/:id<br/>{ status, aiScore, aiEvaluationSummary }
    Note over BE: Candidate starts interview
    BE->>BE: Create session in Postgres (STARTED)
    BE->>AI: POST /api/interview/start
    AI-->>BE: sessionId, first question
    BE->>BE: Session → IN_PROGRESS
    loop answers
        BE->>AI: POST /api/interview/answer
        AI-->>BE: next question + score/feedback
    end
    BE->>BE: Save final score, report, category scores → COMPLETED
```

A few things worth noting:

- **The session is created before the AI call.** If the Python service is unreachable, the session is marked `FAILED` instead of leaving nothing behind.
- **Two session IDs.** The frontend only ever sees the NestJS session ID; the Python session ID is stored internally and used for forwarding answers.
- **Admin-only fields.** Per-answer `score`, `feedback`, `strengths`, `gaps` and `decision` are saved in the transcript but not returned to the candidate.
- **One attempt per application.** Starting an interview checks that the application is in `INTERVIEW_SCHEDULED` and hasn't been attempted.
- **Callbacks are protected** with a shared secret (`PYTHON_CALLBACK_SECRET`).

## Interview session lifecycle

```
STARTED → IN_PROGRESS → COMPLETED
    └──────────→ FAILED   (AI service unavailable)
```

## Getting started

```bash
npm install
cp .env.example .env   # fill in DB credentials, JWT secret, AI service URL
npm run start:dev
```

- API: `http://localhost:4000`
- Swagger docs: `http://localhost:4000/api/docs`

### Environment

| Variable | Description |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` | PostgreSQL connection |
| `JWT_SECRET` | Secret for signing access tokens |
| `PORT` | API port (default `4000`) |
| `FRONTEND_URL` | Allowed CORS origin |
| `PYTHON_AI_URL` | Python AI service base URL |
| `PYTHON_CALLBACK_SECRET` | Shared secret for AI callbacks |

In development TypeORM auto-syncs the schema; in production use the migration scripts:

```bash
npm run migration:generate
npm run migration:run
```

## Related repos

- [Frontend (Next.js)](https://github.com/ShubhamSingh7777/Interview_AI_platform_frontend)
- [AI service (FastAPI + LangGraph)](https://github.com/ShubhamSingh7777/Interview_AI_platform_ai_python)
