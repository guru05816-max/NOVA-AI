# NOVA AI

**THINK SMARTER. CREATE FASTER.**

NOVA AI is a premium AI workspace: conversational chat with streaming
responses, document summarization, resume analysis, a writing studio,
a prompt library, usage analytics, and a dark/light themed dashboard —
built with React + Vite on the front and Django REST Framework + SQLite
on the back.

## Features

- **AI Chat** — streaming responses, markdown rendering, conversation
  history, rename/delete/clear, regenerate, server-side search
- **Document Summarizer** — PDF/TXT upload (type + size + magic-byte
  validated), text extraction, AI summaries, processing status
- **Resume Analyzer** — structured AI review: explainable strength
  score, skills breakdown, strengths/weaknesses/suggestions
- **Writing Assistant** — email, content, caption, and message modes
- **Prompt Library** — 24 curated prompts, search, copy, favorites
- **Dashboard** — stats, 30-day activity chart, recent conversations,
  AI usage (requests today vs daily limit)
- **Accounts** — register, login/logout, profile with bio
- **Settings** — dark/light theme, provider status, preferences
- **Admin** — user, document, and AI-usage monitoring at `/admin/`

## Technology stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, React Router, Recharts, Lucide icons |
| Backend | Python 3.11+, Django 5.2, Django REST Framework |
| Database | SQLite (`db.sqlite3`) |
| AI | Google Gen AI SDK (`google-genai`) or Anthropic SDK (server-side only) |
| Auth | HTTP Basic auth (dev) / Django session auth |

## Folder structure

```
NOVA-AI/
├── nova-frontend/               # React + Vite app (port 5173)
│   ├── src/
│   │   ├── api/client.js        # ALL backend calls live here
│   │   ├── components/          # AppShell, Toast, Markdown, FileUpload,
│   │   │                        # ScoreRing, SkillBar, ui primitives
│   │   ├── pages/               # 13 pages (see below)
│   │   ├── data/prompts.js      # Prompt library content
│   │   ├── styles/              # tokens + per-area CSS (no framework)
│   │   └── utils/theme.js       # Dark/light theme
│   └── package.json
│
└── nova-backend/                # Django project (port 8000)
    ├── config/                  # settings.py, urls.py
    ├── manage.py
    ├── accounts/                # User profiles, favorites, register/logout
    ├── conversations/           # Chat threads + messages (search, privacy)
    ├── documents/               # Uploads, validation, summarize/analyze
    ├── ai_services/             # Provider adapter, streaming, rate limits,
    │                            #   usage logging (AIRequestLog)
    └── dashboard/               # Aggregated stats + activity feed
```

**Pages:** Landing, Login, Register, Dashboard, AI Chat, Doc Summarizer,
Documents, Resume Analyzer, Writing Assistant, Prompt Library,
Chat History, Profile, Settings.

## Installation

### Prerequisites

- Node.js 18+ and npm
- Python 3.11+

### Backend

```bash
cd nova-backend
python -m venv .venv          # optional but recommended
.venv\Scripts\activate        # Windows (source .venv/bin/activate on Mac/Linux)
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # for /admin/ and initial login
python manage.py runserver          # http://localhost:8000
```

### Frontend

```bash
cd nova-frontend
npm install
npm run dev                   # http://localhost:5173
```

Open http://localhost:5173 → Register to create your own account.
(The `demo / demo123` user only exists in a local dev database —
`db.sqlite3` is gitignored and not part of the repo.)

## Environment variables

Backend (`nova-backend/.env.example` → copy to `.env` or export):

| Variable | Purpose | Default |
|---|---|---|
| `DJANGO_SECRET_KEY` | Django secret | dev fallback (change for prod) |
| `DJANGO_DEBUG` | Debug mode | `True` |
| `GEMINI_API_KEY` | Google Gemini provider key | — |
| `ANTHROPIC_API_KEY` | Anthropic provider key | — |
| `AI_DAILY_REQUEST_LIMIT` | Per-user daily AI cap | `200` |

Frontend (`nova-frontend/.env.example` → `.env`):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base (default `http://localhost:8000/api`) |

**Never commit `.env` files or expose keys to the frontend.**

## AI API configuration

All provider calls live in `nova-backend/ai_services/services.py`
(Google Gemini via `google-genai` — auto-selects an available Flash model —
with Anthropic `claude-3-5-haiku` as fallback).

**Windows PowerShell:**
```powershell
$env:GEMINI_API_KEY="your-key"
cd nova-backend
python manage.py runserver
```

With no key set, AI endpoints return `503` with a clear message and the
UI shows honest "provider not configured" states — nothing is faked.

## API overview

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health/` | Health check (public) |
| POST | `/api/accounts/register/` | Sign up (public) |
| POST | `/api/accounts/logout/` | Sign out |
| GET/PATCH | `/api/accounts/profiles/me/` | Profile |
| GET/POST/DELETE | `/api/accounts/favorites/` | Prompt favorites |
| GET/POST/DELETE | `/api/conversations/` | Threads (`?search=`) |
| PATCH | `/api/conversations/{id}/` | Rename |
| POST | `/api/conversations/{id}/messages/` | Append message |
| GET/POST/DELETE | `/api/documents/` | Files (PDF/TXT ≤10 MB) |
| POST | `/api/documents/{id}/summarize/` | AI summary |
| POST | `/api/documents/{id}/analyze/` | Resume analysis |
| POST | `/api/ai/chat/` | Chat reply w/ history |
| POST | `/api/ai/chat/stream/` | Streaming reply |
| POST | `/api/ai/regenerate/` | New reply for last message |
| POST | `/api/ai/write/` | Structured writing |
| GET | `/api/ai/provider/` | Provider status |
| GET | `/api/dashboard/stats/` | Totals, usage, activity |

All object endpoints are scoped to the authenticated user.

## Rate limits & usage

- 30 AI requests/minute per user (burst) + `AI_DAILY_REQUEST_LIMIT`/day
- Every AI call logged to `AIRequestLog` → dashboard stats + admin
- Prompts capped at 8000 chars; documents at 10 MB / 12K extracted chars

## Testing

```bash
cd nova-backend
python manage.py test          # 48 API tests
python manage.py check         # Django system check

cd nova-frontend
npm run build                  # production build
npm run lint                   # oxlint
npm run dev                    # dev server
```

Test coverage includes: auth (register/login/profile/logout),
conversation CRUD + search + cross-user privacy, document
upload/validation/summarize/analyze, AI chat/stream/write/regenerate,
favorites, dashboard stats isolation, and rate-limit logging.

## Security notes

- API keys exist only in Django settings (env vars) — never in React
- Passwords hashed by Django auth; all data endpoints require auth
- Uploads validated by extension, content-type, size, and magic bytes
- Users can only access their own conversations/documents/favorites
- CORS restricted to the Vite dev origin; DEBUG off via env in prod
- **Dev auth is HTTP Basic** — fine locally; use HTTPS + token auth
  before any real deployment.

## Deployment

The project ships with configs for the two easiest free hosts:
**Render** (Django API + static frontend) and **Vercel** (frontend only,
API stays on Render or any host).

### Backend → Render (Django + Gunicorn + WhiteNoise + PostgreSQL)

1. Push the repo to GitHub.
2. Render Dashboard → **New → Blueprint** → select the repo.
   `render.yaml` creates three services: `nova-api` (web), `nova-db`
   (Postgres), `nova-web` (static frontend).
3. Fill in the `sync: false` env vars in the dashboard:
   - `DJANGO_SECRET_KEY` — generate a long random string
   - `GEMINI_API_KEY` — your Google AI Studio key
   - `DJANGO_ALLOWED_HOSTS` — e.g. `nova-api.onrender.com`
   - `CORS_ALLOWED_ORIGINS` — your frontend URL, e.g. `https://nova-web.onrender.com`
   - `CSRF_TRUSTED_ORIGINS` — same as the CORS origin
   - `VITE_API_BASE_URL` (on the static site) — `https://nova-api.onrender.com/api`
4. Render runs `collectstatic`, serves statics via WhiteNoise, and
   health-checks `/api/health/`. `DATABASE_URL` is injected automatically
   from the Postgres service.

Manual equivalent (any Linux host / Railway / Fly.io):

```bash
cd nova-backend
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2
```

### Frontend → Vercel (or Render static site)

- **Vercel:** New Project → import repo → set **Root Directory** to
  `nova-frontend` → add env var `VITE_API_BASE_URL=https://<your-api>/api`
  → Deploy. `nova-frontend/vercel.json` handles the SPA rewrite.
- **Render:** covered by `render.yaml` (`nova-web` static service).

### Production env checklist

| Variable | Where | Notes |
|---|---|---|
| `DJANGO_SECRET_KEY` | backend | required, random |
| `DJANGO_DEBUG` | backend | `False` |
| `DJANGO_ALLOWED_HOSTS` | backend | your API hostname(s) |
| `CORS_ALLOWED_ORIGINS` | backend | your frontend URL(s) |
| `CSRF_TRUSTED_ORIGINS` | backend | frontend origin (admin/forms) |
| `DATABASE_URL` | backend | Postgres connection string |
| `GEMINI_API_KEY` | backend | server-side only |
| `VITE_API_BASE_URL` | frontend build | e.g. `https://nova-api.onrender.com/api` |

With `DEBUG=False`, the backend enforces HTTPS redirects, secure
cookies, HSTS, and nosniff headers automatically.

## Status

Feature-complete. Production path: Render blueprint (`render.yaml`) or
manual Gunicorn + WhiteNoise + PostgreSQL; frontend via Vercel or the
Render static service. Remaining hardening for a public launch: move
auth from HTTP Basic to token/JWT auth.
