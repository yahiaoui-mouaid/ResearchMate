# ResearchMate — AI Module (`ai/`)

> **"From Research Papers to Research Insights."**

This package implements the complete **AI module** for **ResearchMate** (AI Research Assistant Agent), covering research planning, paper selection, individual and batch paper analysis, comparative analysis, deterministic reference building, report generation, and end-to-end workflow orchestration.

---

## 1. What the AI Module Does

Given a research topic (e.g., `"Fall Detection Using Deep Learning"`), the AI module executes a controlled, explainable agent workflow:

1. **Research Planning** (`research_planner.py`) — Uses Gemini to produce a structured `ResearchPlan` (research question, keywords, synonyms, OpenAlex search queries, inclusion/exclusion criteria, and analysis focus).
2. **Paper Retrieval Contract** (`agent_workflow.py`) — Passes the `ResearchPlan` to an injected `paper_search_provider` implemented by **Mouaid's FastAPI backend** (OpenAlex API). The AI module does **not** make OpenAlex HTTP calls directly.
3. **Paper Selection** (`paper_selector.py`) — Deterministically validates incoming papers, removes duplicates (ID, DOI, normalized title), scores relevance (without treating citation counts as proof of quality), supports manual `selected_paper_ids`, and keeps a manageable set (typically 5–10 papers).
4. **Individual Paper Analysis** (`paper_analyzer.py`) — Uses Gemini with Pydantic structured outputs to extract a concise summary plus `research_problem`, `methodology`, `dataset`, `main_results`, `limitations`, `key_contributions`, and `missing_information`. Every field carries `value`, `status` (`reported` | `not_reported` | `unclear`), and short `evidence`. Missing abstracts explicitly return `status="missing_abstract"`.
5. **Batch Paper Analysis** (`batch_analyzer.py`) — Analyzes multiple papers safely with bounded concurrency (`asyncio.Semaphore`), isolating failures so one bad paper never crashes the batch.
6. **Comparative Analysis** (`paper_comparator.py`) — Compares 2+ successfully analyzed papers across 8 dimensions, distinguishing missing data from genuine differences and avoiding invalid metric comparisons or blanket rankings.
7. **Research Report Generation** (`report_generator.py`) — Combines analyses and comparisons into structured JSON **and** ready-to-render Markdown. **All bibliographic references are built deterministically in Python from real OpenAlex metadata** so Gemini can never fabricate citations.

---

## 2. Folder Structure

```text
ResearchMate/
├── ai/
│   ├── __init__.py            # Public API exports
│   ├── config.py              # AISettings loaded from environment variables
│   ├── exceptions.py          # Custom exception hierarchy
│   ├── schemas.py             # Pydantic v2 data contracts
│   ├── gemini_service.py      # Centralized google-genai Interactions API wrapper
│   ├── prompts.py             # Grounded, injection-resistant prompt templates
│   ├── research_planner.py    # Step 1: topic -> ResearchPlan
│   ├── paper_selector.py      # Step 3: validate, dedupe, score, select
│   ├── paper_analyzer.py      # Step 4: single paper extraction
│   ├── batch_analyzer.py      # Step 5: concurrent multi-paper analysis
│   ├── paper_comparator.py    # Step 6: multi-paper comparison
│   ├── report_generator.py    # Step 7: structured report + Markdown + references
│   └── agent_workflow.py      # Main orchestrator (sync & async)
├── scripts/
│   └── smoke_test_gemini.py   # Optional live Gemini API smoke test
├── tests/
│   ├── conftest.py            # Offline fixtures & MockLLMClient
│   ├── test_schemas.py
│   ├── test_research_planner.py
│   ├── test_paper_selector.py
│   ├── test_paper_analyzer.py
│   ├── test_batch_analyzer.py
│   ├── test_paper_comparator.py
│   ├── test_report_generator.py
│   └── test_agent_workflow.py
├── .env.example
├── .gitignore
├── requirements.txt
└── README_AI.md
```

---

## 3. Dependencies

- `google-genai>=2.8.0` (official Google Gen AI SDK; uses the **Interactions API**, **not** deprecated `google-generativeai`)
- `pydantic>=2.7.0` (Pydantic v2 schemas & JSON validation)
- `python-dotenv>=1.0.0` (loads `.env` configuration)
- `pytest>=8.0.0` and `pytest-asyncio>=0.23.0` (offline test suite)

---

## 4. Installation

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

---

## 5. Environment Configuration

Copy `.env.example` to `.env` and fill in your real key (never commit `.env`):

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-helium
MAX_PAPERS_TO_ANALYZE=10
MIN_PAPERS_TO_SELECT=5
MAX_CONCURRENT_REQUESTS=3
GEMINI_TEMPERATURE=0.2
GEMINI_TIMEOUT_SECONDS=60.0
GEMINI_MAX_RETRIES=3
GEMINI_RETRY_BASE_DELAY_SECONDS=1.0
GEMINI_MAX_INPUT_CHARS=12000
GEMINI_STORE_INTERACTIONS=false
```

> **Note:** Check in Google AI Studio that your configured `GEMINI_MODEL` is available to your API key. `gemini-helium` is the current recommended default model for fast, token-efficient agentic workflows.

---

## 6. Running Individual Components

Every stage exposes both synchronous and asynchronous functions:

```python
from ai import (
    create_research_plan,
    select_relevant_papers,
    analyze_paper,
    analyze_papers,
    compare_papers,
    generate_report,
)

# 1. Plan
plan = create_research_plan("Fall Detection Using Deep Learning")

# 2. Backend fetches papers from OpenAlex using plan.suggested_search_queries
# papers = openalex_client.search(plan)

# 3. Select
selection = select_relevant_papers(papers, plan, max_papers=8)

# 4. Analyze one or many
batch = analyze_papers(selection.selected_papers)

# 5. Compare
comparison = compare_papers(batch.analyses)

# 6. Generate report (JSON + Markdown + deterministic references)
report = generate_report(
    "Fall Detection Using Deep Learning",
    selection.selected_papers,
    batch.analyses,
    comparison,
)
print(report.markdown)
```

---

## 7. Running the Complete Workflow

```python
from ai import WorkflowOptions, run_research_workflow_async

async def openalex_search_provider(plan):
    # Mouaid's backend queries OpenAlex and returns normalized paper dicts or Paper objects.
    return await backend_openalex_search(plan.suggested_search_queries)

result = await run_research_workflow_async(
    topic="Fall Detection Using Deep Learning",
    paper_search_provider=openalex_search_provider,
    options=WorkflowOptions(max_papers_to_select=8, year_from=2020),
)

# Ready to return to Sara's frontend:
payload = result.model_dump()
```

---

## 8. Running Automated Offline Tests

No API key or internet connection is required:

```bash
python -m pytest -v
```

---

## 9. Optional Live Gemini Smoke Test

Once a valid `GEMINI_API_KEY` is configured in `.env` or your environment:

```bash
python scripts/smoke_test_gemini.py
```

---

## 10. Backend Integration Contract (for Mouaid & Sara)

### What Mouaid's backend provides to the AI module
- A callable `paper_search_provider(plan: ResearchPlan) -> list[Paper | dict]` (sync or async).
- Each paper dict should contain plain-text `abstract` (already reconstructed from OpenAlex's `abstract_inverted_index`):

```json
{
  "id": "https://openalex.org/W123456",
  "title": "Fall Detection Using Deep Learning",
  "authors": ["Author One", "Author Two"],
  "publication_year": 2024,
  "doi": "https://doi.org/10.xxxx/example",
  "abstract": "Reconstructed plain-text abstract...",
  "paper_url": "https://openalex.org/W123456",
  "open_access_url": null,
  "cited_by_count": 25
}
```

Missing optional fields (`doi`, `abstract`, `publication_year`, `open_access_url`, `cited_by_count`) are handled safely.

### Error mapping recommendations for FastAPI
- `InvalidInputError` → HTTP `400 Bad Request`
- `ConfigurationError` → HTTP `500 Internal Server Error`
- `GeminiRateLimitError` → HTTP `429 Too Many Requests`
- `GeminiAPIError` / `GeminiResponseValidationError` / `SearchProviderError` → HTTP `502 Bad Gateway` or `503 Service Unavailable`

### What Sara's frontend receives
`CompleteResearchResult.model_dump()` provides:
- `status`: `"completed"`, `"completed_with_warnings"`, or `"no_papers_found"`
- `research_plan`: keywords, queries, criteria
- `selection`: selected/excluded papers with explainable relevance scores & reasons
- `batch_analysis`: per-paper structured extractions (`summary`, `value`/`status`/`evidence`, `missing_information`, `caveat`)
- `comparison`: 8-dimension matrix, similarities, differences, `comparability_warning`, `potential_research_directions`
- `report`: structured sections, deterministic `references` (with real OpenAlex links/DOIs), `caveats`, and `markdown`
- `trace` & `warnings`: step-by-step status for UI progress/alert display

---

## 11. Notes on Proposal Alignment

- **Abstract-only MVP**: The proposal's UI mockup screenshot (p. 8) shows the badge `"Synthesized from full text"`, whereas the proposal text (p. 5) explicitly scopes v1 to **abstracts and metadata**. The AI module follows the proposal text (`analysis_basis="abstract"` by default, while supporting optional `full_text` if provided later).
- **Exploratory overview vs. systematic review**: The proposal's report mockup (p. 10) uses the header `"STRUCTURED LITERATURE REVIEW"`, whereas the proposal text (p. 5) warns not to claim completeness or a systematic review. The AI module explicitly labels outputs as exploratory overviews with caveats and frames research directions as *possible directions inferred from the selected papers*.
- **Optional features**: Full PDF extraction (`PyMuPDF`) and persistent storage (`SQLite`) are optional post-MVP enhancements and intentionally excluded from the core AI module.
