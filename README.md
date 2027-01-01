# ResearchMate — Full-Stack Workspace (React + Django + Python AI Agent)

This project connects **one** clean architecture with zero duplication:

- `src/` — **React + TypeScript + Vite** frontend (proxies `/api/*` → Django on port `8000`)
- `backend/backend/` — **Django + DRF + Djoser + SimpleJWT** backend:
  - `users/` — Custom user model, RBAC roles (`normal`, `manager`, `admin`), JWT auth & `create_admin` command (kept untouched)
  - `research/` — REST endpoints that call OpenAlex and your Python AI Agent directly
  - `config/` — Django settings & URL routing
- `backend/agent/` — Your **Python AI Agent** (`ai/`) + scripts + tests (kept untouched)

---

## 1. Configure `.env`

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Set:
- `GEMINI_API_KEY` — a real **Google Gemini** key starting with `AIza...` (from Google AI Studio; **not** a Groq `gsk_...` key)
- `OPENALEX_API_KEY` — optional OpenAlex key (recommended to avoid HTTP 429 limits)
- `DJANGO_SECRET_KEY` — a random secret string for Django

---

## 2. Terminal 1 — Run Django + Python AI Agent (`:8000`)

```bash
cd backend/backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source .venv/bin/activate`

Install dependencies, run migrations, create the single Admin user, and start Django:

```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py create_admin
python manage.py runserver 8000
```

> Health check: `http://127.0.0.1:8000/api/health`

---

## 3. Terminal 2 — Run React Frontend (`:3000`)

From the project root:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. All `/api/*` requests are proxied directly to Django (`http://127.0.0.1:8000`).

---

## 4. Connected API Endpoints

| Route | Handler |
|---|---|
| `POST /api/auth/users/` | Django Djoser registration (`normal` role) |
| `POST /api/auth/jwt/create/` | Django SimpleJWT login |
| `POST /api/auth/jwt/refresh/` | Django SimpleJWT refresh |
| `GET/PATCH /api/auth/users/me/` | Current authenticated profile |
| `GET /api/users/` | RBAC team list (`admin`/`manager`) |
| `POST /api/users/managers/` | Create manager (`admin` only) |
| `PATCH /api/users/<id>/role/` | Update role (`admin` only) |
| `GET /api/health` | Backend + env status |
| `POST /api/discover-papers` | OpenAlex Works API search |
| `POST /api/agent/plan` | `backend/agent/ai.create_research_plan` |
| `POST /api/agent/run` | `backend/agent/ai.run_research_workflow` |
| `POST /api/analyze-paper` | `backend/agent/ai.analyze_paper` |
| `POST /api/compare-papers` | `backend/agent/ai.compare_papers` |
| `POST /api/generate-report` | `backend/agent/ai.generate_report` |

---

## 5. Run Python AI Agent Tests

```bash
cd backend/agent
pytest
```
