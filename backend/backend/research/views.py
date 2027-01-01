"""Django REST endpoints bridging the React frontend to the user's Python AI Agent (backend/agent/ai/)."""

from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any

from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from research.openalex import OpenAlexError, search_openalex_for_plan, search_openalex_frontend

# Mount the user's untouched Python AI Agent package (`backend/agent/ai/`) on sys.path once.
_AGENT_ROOT = str(Path(settings.BASE_DIR).parent / "agent")
if _AGENT_ROOT not in sys.path:
    sys.path.insert(0, _AGENT_ROOT)

from ai import (  # noqa: E402
    ConfigurationError,
    GeminiAPIError,
    GeminiRateLimitError,
    GeminiResponseValidationError,
    InvalidInputError,
    Paper,
    ResearchMateAIError,
    SearchProviderError,
    WorkflowOptions,
    analyze_paper,
    analyze_papers,
    compare_papers,
    create_research_plan,
    generate_report,
    run_research_workflow,
)


def _check_gemini_key() -> Response | None:
    """Validate GEMINI_API_KEY before invoking the Python AI Agent."""
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key:
        return Response(
            {
                "error": (
                    "GEMINI_API_KEY is not configured in .env. "
                    "Add a Google Gemini key (starts with AIza...) from Google AI Studio."
                )
            },
            status=503,
        )
    if key.startswith("gsk_"):
        return Response(
            {
                "error": (
                    "The configured GEMINI_API_KEY looks like a Groq key (gsk_...). "
                    "Replace it in .env with a real Google Gemini API key (starts with AIza...)."
                )
            },
            status=400,
        )
    return None


def _handle_agent_error(exc: Exception) -> Response:
    if isinstance(exc, InvalidInputError):
        return Response({"error": str(exc)}, status=400)
    if isinstance(exc, ConfigurationError):
        return Response({"error": str(exc)}, status=503)
    if isinstance(exc, GeminiRateLimitError):
        return Response({"error": str(exc)}, status=429)
    if isinstance(exc, GeminiResponseValidationError):
        return Response({"error": str(exc)}, status=502)
    if isinstance(exc, GeminiAPIError):
        code = getattr(exc, "status_code", None)
        status = code if isinstance(code, int) and 400 <= code < 600 else 502
        return Response({"error": str(exc)}, status=status)
    if isinstance(exc, SearchProviderError):
        return Response({"error": str(exc)}, status=502)
    if isinstance(exc, OpenAlexError):
        return Response({"error": str(exc)}, status=exc.status_code)
    if isinstance(exc, ResearchMateAIError):
        return Response({"error": str(exc)}, status=500)
    return Response({"error": str(exc)}, status=500)


def _to_int_or_none(value: Any) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _normalize_paper_dict(raw: dict[str, Any], index: int) -> dict[str, Any]:
    """Normalize a paper object sent by React into backend/agent/ai/schemas.py `Paper` format."""
    authors_raw = raw.get("authors")
    if isinstance(authors_raw, str):
        authors = [a.strip() for a in authors_raw.split(",") if a.strip()]
    elif isinstance(authors_raw, list):
        authors = [str(a).strip() for a in authors_raw if str(a).strip()]
    else:
        authors = []

    doi = str(raw.get("doi") or "").strip() or None
    paper_id = (
        str(raw.get("id") or raw.get("openAlexId") or "").strip()
        or (f"https://doi.org/{doi}" if doi else f"paper-{index + 1}")
    )
    year = _to_int_or_none(raw.get("publication_year") or raw.get("year"))

    return {
        "id": paper_id,
        "title": str(raw.get("title") or f"Untitled Paper {index + 1}").strip(),
        "authors": authors,
        "publication_year": year if year and 1500 <= year <= 2100 else None,
        "doi": doi,
        "abstract": (str(raw.get("abstract") or "").strip() or None),
        "paper_url": raw.get("paper_url") or raw.get("openAccessUrl") or None,
        "open_access_url": raw.get("open_access_url") or raw.get("openAccessUrl") or None,
        "cited_by_count": _to_int_or_none(raw.get("cited_by_count") or raw.get("citedByCount")),
    }


def _extract_value_text(field_obj: dict[str, Any] | None) -> str:
    if not isinstance(field_obj, dict):
        return "Not available in retrieved source."
    val = field_obj.get("value")
    return str(val).strip() if val else "Not available in retrieved source."


def _split_contributions(text: str) -> list[str]:
    if not text or text == "Not available in retrieved source.":
        return []
    parts = [p.strip(" -•*\t") for p in text.replace("\n", ";").split(";")]
    return [p for p in parts if p] or [text]


@api_view(["GET"])
@permission_classes([AllowAny])
def health_view(_request):
    return Response(
        {
            "status": "ok",
            "backend": "django",
            "agent": "backend/agent/ai",
            "geminiConfigured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
            "openalexConfigured": bool(os.getenv("OPENALEX_API_KEY", "").strip()),
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def discover_papers_view(request):
    data = request.data if isinstance(request.data, dict) else {}
    topic = str(data.get("topic") or "").strip()
    if len(topic) < 2:
        return Response({"error": "Enter a research topic of at least 2 characters."}, status=400)

    keywords = data.get("keywords") if isinstance(data.get("keywords"), list) else None
    year_from = _to_int_or_none(data.get("yearFrom"))
    year_to = _to_int_or_none(data.get("yearTo"))
    field = str(data.get("field") or "").strip() or None
    paper_type = str(data.get("paperType") or "").strip() or None
    count = _to_int_or_none(data.get("count")) or 8

    try:
        papers = search_openalex_frontend(
            topic,
            keywords=keywords,
            year_from=year_from,
            year_to=year_to,
            field=field,
            paper_type=paper_type,
            count=count,
        )
        return Response({"papers": papers, "source": "openalex"})
    except OpenAlexError as exc:
        return Response({"error": str(exc)}, status=exc.status_code)


@api_view(["POST"])
@permission_classes([AllowAny])
def agent_plan_view(request):
    key_error = _check_gemini_key()
    if key_error is not None:
        return key_error

    data = request.data if isinstance(request.data, dict) else {}
    topic = str(data.get("topic") or "").strip()
    if len(topic) < 3:
        return Response({"error": "Enter a research topic of at least 3 characters."}, status=400)

    options = WorkflowOptions(
        year_from=_to_int_or_none(data.get("yearFrom")),
        year_to=_to_int_or_none(data.get("yearTo")),
    )

    try:
        plan = create_research_plan(topic, options)
        return Response({"plan": plan.model_dump()})
    except Exception as exc:
        return _handle_agent_error(exc)


@api_view(["POST"])
@permission_classes([AllowAny])
def agent_run_view(request):
    key_error = _check_gemini_key()
    if key_error is not None:
        return key_error

    data = request.data if isinstance(request.data, dict) else {}
    topic = str(data.get("topic") or "").strip()
    if len(topic) < 3:
        return Response({"error": "Enter a research topic of at least 3 characters."}, status=400)

    year_from = _to_int_or_none(data.get("yearFrom"))
    year_to = _to_int_or_none(data.get("yearTo"))
    max_papers = max(1, min(_to_int_or_none(data.get("maxPapers")) or 5, 25))
    min_papers = max(1, min(_to_int_or_none(data.get("minPapers")) or 2, max_papers))
    field = str(data.get("field") or "").strip() or None

    options = WorkflowOptions(
        max_papers_to_select=max_papers,
        min_papers_to_select=min_papers,
        year_from=year_from,
        year_to=year_to,
    )

    def _provider(plan):
        return search_openalex_for_plan(
            plan,
            year_from=year_from,
            year_to=year_to,
            field=field,
            per_query=max(6, max_papers * 2),
        )

    try:
        result = run_research_workflow(topic, _provider, options)
        return Response(result.model_dump())
    except Exception as exc:
        return _handle_agent_error(exc)


@api_view(["POST"])
@permission_classes([AllowAny])
def analyze_paper_view(request):
    key_error = _check_gemini_key()
    if key_error is not None:
        return key_error

    data = request.data if isinstance(request.data, dict) else {}
    if not str(data.get("title") or "").strip():
        return Response({"error": "Paper title is required."}, status=400)

    try:
        normalized = _normalize_paper_dict(data, 0)
        analysis = analyze_paper(normalized)
        dumped = analysis.model_dump()

        rp = dumped.get("research_problem")
        meth = dumped.get("methodology")
        ds = dumped.get("dataset")
        mr = dumped.get("main_results")
        lim = dumped.get("limitations")
        kc = dumped.get("key_contributions")

        return Response(
            {
                "status": dumped.get("status"),
                "analysis_basis": dumped.get("analysis_basis"),
                "caveat": dumped.get("caveat"),
                "missing_information": dumped.get("missing_information") or [],
                "summary": dumped.get("summary") or dumped.get("caveat") or "No abstract available.",
                "problem": _extract_value_text(rp),
                "methodology": _extract_value_text(meth),
                "dataset": _extract_value_text(ds),
                "mainResults": _extract_value_text(mr),
                "limitations": _extract_value_text(lim),
                "contributions": _split_contributions(_extract_value_text(kc)),
                "fields": {
                    "research_problem": rp,
                    "methodology": meth,
                    "dataset": ds,
                    "main_results": mr,
                    "limitations": lim,
                    "key_contributions": kc,
                },
            }
        )
    except Exception as exc:
        return _handle_agent_error(exc)


@api_view(["POST"])
@permission_classes([AllowAny])
def compare_papers_view(request):
    key_error = _check_gemini_key()
    if key_error is not None:
        return key_error

    data = request.data if isinstance(request.data, dict) else {}
    raw_papers = data.get("papers")
    if not isinstance(raw_papers, list) or len(raw_papers) < 2:
        return Response({"error": "Provide at least 2 papers to compare."}, status=400)

    try:
        papers = [
            Paper.model_validate(_normalize_paper_dict(item, i))
            for i, item in enumerate(raw_papers[:6])
            if isinstance(item, dict)
        ]
        batch = analyze_papers(papers, max_papers=len(papers))
        comparison = compare_papers(batch.analyses)
        comp = comparison.model_dump()

        # Map agent comparison dimensions into UI comparison rows cleanly.
        dimension_rows: list[dict[str, Any]] = []
        label_map = {
            "research_objectives": "Research Objective",
            "methodologies": "Methodology",
            "models_and_algorithms": "Models & Algorithms",
            "datasets": "Dataset Used",
            "evaluation_metrics": "Evaluation Metrics",
            "main_results": "Main Results",
            "limitations": "Limitations",
            "key_contributions": "Key Contributions",
        }
        for dim in comp.get("dimensions") or []:
            values = [
                f"{dim.get('summary', '')}"
                for _ in papers
            ]
            dimension_rows.append(
                {
                    "label": label_map.get(dim.get("dimension", ""), dim.get("dimension", "")),
                    "values": values,
                }
            )

        similarities = " ".join(comp.get("similarities") or []) or (
            "Papers were compared across the available abstract metadata."
        )
        diff_parts = [
            *(comp.get("methodological_differences") or []),
            *(comp.get("dataset_differences") or []),
            *(comp.get("findings_differences") or []),
        ]
        differences = " ".join(diff_parts) or (
            "Direct differences depend on reported details in each paper's abstract."
        )
        synthesis_summary = " ".join(comp.get("cross_paper_observations") or []) or comp.get(
            "comparability_warning", ""
        )

        return Response(
            {
                "similarities": similarities,
                "differences": differences,
                "synthesisSummary": synthesis_summary,
                "dimensions": dimension_rows,
                "agentComparison": comp,
                "analyses": [a.model_dump() for a in batch.analyses],
            }
        )
    except Exception as exc:
        return _handle_agent_error(exc)


@api_view(["POST"])
@permission_classes([AllowAny])
def generate_report_view(request):
    key_error = _check_gemini_key()
    if key_error is not None:
        return key_error

    data = request.data if isinstance(request.data, dict) else {}
    topic = str(data.get("topic") or "").strip()
    raw_papers = data.get("papers")
    if len(topic) < 2:
        return Response({"error": "Research topic is required."}, status=400)
    if not isinstance(raw_papers, list) or len(raw_papers) < 1:
        return Response({"error": "Provide at least 1 paper to generate a report."}, status=400)

    try:
        papers = [
            Paper.model_validate(_normalize_paper_dict(item, i))
            for i, item in enumerate(raw_papers[:8])
            if isinstance(item, dict)
        ]
        batch = analyze_papers(papers, max_papers=len(papers))
        comparison = compare_papers(batch.analyses)
        report = generate_report(topic, papers, batch.analyses, comparison)
        rep = report.model_dump()

        overview_items = rep.get("overview_of_selected_papers") or []
        overview_text = "\n\n".join(
            f"{item.get('title')}: {item.get('main_research_objective')} "
            f"Methodology: {item.get('main_methodology')}"
            for item in overview_items
        )

        return Response(
            {
                "title": rep.get("title") or f"Research Overview: {topic}",
                "introduction": rep.get("introduction") or "",
                "overview": overview_text,
                "methodologyComparison": "\n\n".join(
                    p for p in [rep.get("methodological_comparison"), rep.get("dataset_comparison")] if p
                ),
                "keyFindings": "\n".join(f"• {item}" for item in (rep.get("key_findings") or [])),
                "challenges": "\n".join(
                    f"• {item}" for item in (rep.get("research_challenges_and_limitations") or [])
                ),
                "futureDirections": "\n".join(
                    f"• {item}" for item in (rep.get("potential_research_directions") or [])
                ),
                "overviewItems": overview_items,
                "referencesList": rep.get("references") or [],
                "caveats": rep.get("caveats") or [],
                "markdown": rep.get("markdown") or "",
            }
        )
    except Exception as exc:
        return _handle_agent_error(exc)
