<div align="center">

# ResearchMate

### *From Research Papers to Research Insights.*

An autonomous AI scholarly research workspace that plans inquiries, discovers real peer-reviewed literature, extracts evidence-grounded paper analyses, synthesizes comparative matrices, and authors citation-verified research reports.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Django](https://img.shields.io/badge/Django-6.1-092E20?style=flat-square&logo=django&logoColor=white)](https://www.djangoproject.com)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-Gen_AI_SDK-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel_%2B_Render-000000?style=flat-square&logo=vercel&logoColor=white)](#deployment-render--vercel)

</div>

---

## Overview

**ResearchMate** streamlines academic literature review into a single guided studio. Instead of juggling search engines, spreadsheets, and ungrounded chat prompts, researchers enter a topic and scope once—then run an explainable multi-step AI agent that retrieves verified papers, tracks live progress across views, caches structured analyses, compares methodologies across studies, and builds deterministic bibliographic references from real metadata so citations are never hallucinated.

---

## Key Features

- **7-Step Autonomous Research Agent** — Plans structured search strategies, retrieves real papers, deduplicates and scores candidates, analyzes papers concurrently with SQLite caching (`PaperAnalysisCache`), synthesizes cross-paper comparisons, and compiles ready-to-export Markdown reports.
- **Non-Blocking Background Execution** — Long-running workflows execute asynchronously via `AgentJob` with live step-by-step progress polling and a persistent cross-page status banner so navigating between views never loses progress.
- **Verified Literature Retrieval (OpenAlex + Crossref Fallback)** — Queries real peer-reviewed literature from OpenAlex with `abstract_inverted_index` reconstruction and automatically falls back to Crossref (`api.crossref.org`) if OpenAlex rate-limits (`429`), keeping searches reliable on free cloud tiers.
- **Zero Fabricated Citations** — Individual paper extractions attach verbatim evidence and explicit `reported` / `not_reported` / `unclear` statuses; final report bibliographies are generated deterministically in Python from real DOIs and venue metadata.
- **Multi-Project Workspace & Full Dossiers** — Overview dashboard stores full historical snapshots of every inquiry (plan, queries, retrieved papers, comparison matrix, and generated reports) with one-click jump-back navigation and clean-slate `New Inquiry` creation.
- **Role-Based JWT Authentication** — Email-based auth powered by Django REST Framework, Djoser, and SimpleJWT supporting `Normal`, `Manager`, and single enforced `Admin` accounts, plus a live minimal backend health indicator in the header and sign-in screen.

---

## Architecture

```mermaid
flowchart LR
    subgraph Frontend ["Frontend · Vercel (React 19 + TypeScript + Vite 8)"]
        UI["Scholarly Workspace UI\n(Overview · Formulate · Discovery · Compare · Reports · Library)"]
        Health["Live Server Status Icon\n(GET /api/health)"]
    end

    subgraph Backend ["Backend · Render (Django 6.1 + DRF + Gunicorn)"]
        API["REST & Djoser JWT API\n(/api/auth · /api/users · /api/agent · /api/research)"]
        Runner["Background AgentJob Runner\n(Threaded + Async Concurrency)"]
        DB[("SQLite\nUsers · AgentJobs · Cache · Library · Reports")]
    end

    subgraph AI ["AI Module (backend/agent/ai)"]
        Pipeline["Planner → Selector → Analyzer → Comparator → Report Generator"]
    end

    subgraph External ["External Services"]
        Gemini["Google Gemini API\n(google-genai SDK)"]
        OpenAlex["OpenAlex API\n(Primary)"]
        Crossref["Crossref API\n(Auto Fallback on 429)"]
    end

    UI -->|VITE_API_BASE_URL| API
    Health --> API
    API --> Runner
    API --> DB
    Runner --> DB
    Runner --> Pipeline
    Pipeline --> Gemini
    Runner --> OpenAlex
    OpenAlex -.->|429 Fallback| Crossref
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons |
| **Backend** | Python 3.13, Django 6.1, Django REST Framework, Gunicorn |
| **Authentication** | Djoser, SimpleJWT (`Bearer` tokens), Role-based permissions (`normal`, `manager`, `admin`) |
| **AI & Schemas** | Google Gen AI SDK (`google-genai` Interactions API), Pydantic v2, `asyncio` bounded concurrency |
| **Scholarly Data** | OpenAlex API (primary, `Bearer` auth), Crossref API (automatic keyless fallback) |
| **Persistence** | SQLite (`PaperAnalysisCache`, `AgentJob`, `SavedPaper`, `ResearchReportRecord`, `User`) + browser workspace snapshots |
| **Hosting** | Vercel (Frontend SPA) + Render (Django Web Service) |

---

## Repository Structure

```text
.
├── frontend/                      # React + TypeScript + Vite application
│   ├── index.html
│   ├── vite.config.ts             # Vite build & local /api dev proxy
│   ├── public/assets/             # Vector brand emblem & static assets
│   └── src/
│       ├── App.tsx                # Workspace state, snapshots, job polling
│       ├── config/api.ts          # VITE_API_BASE_URL / local proxy resolver
│       ├── components/            # Masthead, WorkflowBar, AgentJobBanner, ServerStatusIcon
│       ├── services/              # Auth & research API clients
│       ├── views/                 # Auth, Overview, NewResearch, Discovery, Analysis, Compare, Reports, Library, Settings
│       └── utils/citations.ts     # APA / Chicago / MLA / IEEE formatting
├── backend/
│   ├── .python-version            # Python 3.13 pin for Render
│   ├── agent/                     # Modular Gemini AI agent package (see backend/agent/README_AI.md)
│   │   ├── ai/                    # Planner, selector, analyzer, batch analyzer, comparator, report generator
│   │   ├── scripts/               # Live Gemini smoke test
│   │   └── tests/                 # Offline pytest suite
│   └── backend/                   # Django project
│       ├── manage.py
│       ├── requirements.txt
│       ├── config/                # Settings, URLs, WSGI
│       ├── users/                 # Custom email User model, Djoser serializers, RBAC, create_admin command
│       └── research/              # OpenAlex + Crossref service, AgentJob runner, cache & REST endpoints
├── render.yaml                    # Render Blueprint (Free Python Web Service)
├── vercel.json                    # Vercel Vite build & SPA rewrite config
├── package.json                   # Root frontend scripts & Node 22 engine pin
└── .env.example                   # Environment variable template
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `22.x` (or `>=20.19`)
- **Python** `3.12+` (tested on `3.13` / `3.14`)
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com)

### 1. Clone & Configure Environment
```bash
git clone https://github.com/yahiaoui-mouaid/ResearchMate.git
cd ResearchMate
cp .env.example .env
```
Edit `.env` and set your `GEMINI_API_KEY` (and optionally `OPENALEX_API_KEY`).

### 2. Start the Django Backend
```bash
cd backend/backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py create_admin      # Creates default admin (admin@researchmate.local / AdminPass123!)
python manage.py runserver 8000
```
Verify the backend is running at `http://localhost:8000/api/health`.

### 3. Start the Vite Frontend
In a second terminal from the repository root:
```bash
npm install
npm run dev
```
Open `http://localhost:5173`. Vite automatically proxies `/api/*` requests to `http://localhost:8000`.

---

## API Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` / `HEAD` | `/api/health` | Backend health check, Gemini & OpenAlex configuration status |
| `POST` | `/api/auth/users/` | Register a new `normal` user account (Djoser) |
| `POST` | `/api/auth/jwt/create/` | Obtain JWT access & refresh tokens |
| `GET` / `PATCH` | `/api/auth/users/me/` | Fetch or update current authenticated profile |
| `GET` / `POST` / `PATCH` | `/api/users/`, `/api/users/managers/`, `/api/users/<id>/role/` | Admin & Manager role management |
| `POST` | `/api/agent/plan` | Generate a structured Gemini `ResearchPlan` |
| `POST` | `/api/agent/run` | Launch an async full-workflow `AgentJob` (returns HTTP `202`) |
| `GET` | `/api/agent/jobs/<job_id>/` | Poll live step progress, trace, and final output |
| `POST` | `/api/discover-papers` | Search OpenAlex (with automatic Crossref fallback) |
| `POST` | `/api/analyze-paper` | Extract structured evidence-grounded paper analysis (cached) |
| `POST` | `/api/compare-papers` | Synthesize multi-paper comparison matrix |
| `POST` | `/api/generate-report` | Compile structured Markdown report with deterministic references |
| `GET` / `POST` / `DELETE` | `/api/research/library/`, `/api/research/reports/` | Persist user library papers and report records |

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key used by `backend/agent/ai` |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model identifier |
| `OPENALEX_API_KEY` | Recommended | — | Free key from [openalex.org](https://openalex.org) (avoids shared cloud IP `429`; Crossref auto-fallback activates if unset) |
| `VITE_API_BASE_URL` | Prod (Vercel) | *(empty)* | Live backend URL, e.g. `https://researchmate-backend.onrender.com` |
| `DJANGO_SECRET_KEY` | Prod (Render) | dev fallback | Cryptographic secret key (auto-generated by `render.yaml`) |
| `DJANGO_DEBUG` | No | `true` | Set to `false` in production |
| `DJANGO_ALLOWED_HOSTS` | No | `localhost,127.0.0.1` | Comma-separated hosts (`RENDER_EXTERNAL_HOSTNAME` is auto-added) |
| `CORS_ALLOWED_ORIGINS` | No | local Vite origins | Comma-separated allowed frontend origins |
| `CORS_ALLOWED_ORIGIN_REGEXES` | No | — | Regex origins (e.g. `^https://.*\.vercel\.app$`) |
| `DJANGO_ADMIN_EMAIL` / `PASSWORD` | No | demo defaults | Credentials seeded by `python manage.py create_admin` |

---

## Deployment (Render + Vercel)

This repository includes ready-to-use free-tier deployment manifests ([render.yaml](render.yaml) and [vercel.json](vercel.json)):

1. **Backend on Render:** Create a **New Blueprint** from this repository. Render reads `render.yaml` (`rootDir: backend`, Python 3.13, `gunicorn --workers 1 --threads 4 --timeout 120`, auto-migration + admin seeding on boot). Provide `GEMINI_API_KEY` (and optionally `OPENALEX_API_KEY`).
2. **Frontend on Vercel:** Import this repository with **Root Directory** left empty (repo root). Add `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` under **Settings → Environment Variables** for **Production**, then deploy.

---

## Testing & Verification

```bash
# Frontend TypeScript check & production build
npm run lint
npm run build

# Django backend tests (users RBAC + research endpoints & agent jobs)
cd backend/backend && .venv/bin/python manage.py test users research

# Offline AI agent module test suite
cd backend/agent && ../backend/.venv/bin/pytest
```

For full documentation of the AI pipeline schemas, prompt grounding rules, and Python SDK contracts, see [backend/agent/README_AI.md](backend/agent/README_AI.md).
