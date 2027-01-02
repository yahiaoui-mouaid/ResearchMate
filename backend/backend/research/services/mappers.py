from __future__ import annotations

import re
from typing import Any

from ai.schemas import (
    NOT_AVAILABLE_TEXT,
    Paper,
    PaperAnalysis,
    PaperComparison,
    ResearchReport,
)


def _strip_doi_prefix(doi: str | None) -> str | None:
    if not doi:
        return None
    cleaned = doi.strip()
    cleaned = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", cleaned, flags=re.IGNORECASE)
    return cleaned or None


def _summarize_abstract(abstract: str | None, max_chars: int = 260) -> str:
    if not abstract or not abstract.strip():
        return "Abstract not available in OpenAlex metadata."
    text = re.sub(r"\s+", " ", abstract.strip())
    if len(text) <= max_chars:
        return text
    cutoff = text.rfind(". ", 0, max_chars)
    if cutoff >= 80:
        return text[: cutoff + 1]
    return text[: max_chars - 1].rstrip() + "…"


def _split_lead_and_text(item: str) -> dict[str, str]:
    cleaned = (item or "").strip()
    if not cleaned:
        return {"lead": "Finding", "text": ""}
    if ":" in cleaned:
        lead, rest = cleaned.split(":", 1)
        if 2 <= len(lead.strip()) <= 85 and rest.strip():
            return {"lead": lead.strip(), "text": rest.strip()}
    if " — " in cleaned:
        lead, rest = cleaned.split(" — ", 1)
        if 2 <= len(lead.strip()) <= 85 and rest.strip():
            return {"lead": lead.strip(), "text": rest.strip()}
    words = cleaned.split()
    if len(words) > 6:
        return {"lead": " ".join(words[:4]), "text": cleaned}
    return {"lead": "Key point", "text": cleaned}


def frontend_paper_to_ai_paper(data: dict[str, Any]) -> Paper:
    """Convert a frontend paper object into the AI module's Pydantic `Paper`."""
    raw_authors = data.get("authors")
    if isinstance(raw_authors, str):
        authors = [part.strip() for part in raw_authors.split(",") if part.strip()]
    elif isinstance(raw_authors, list):
        authors = [str(a).strip() for a in raw_authors if str(a).strip()]
    else:
        authors = []

    raw_year = data.get("publication_year", data.get("year"))
    year: int | None = None
    if raw_year is not None and str(raw_year).strip():
        try:
            parsed_year = int(raw_year)
            if 1500 <= parsed_year <= 2100:
                year = parsed_year
        except (TypeError, ValueError):
            year = None

    raw_citations = data.get("cited_by_count", data.get("citations"))
    citations: int | None = None
    if raw_citations is not None:
        try:
            citations = max(0, int(raw_citations))
        except (TypeError, ValueError):
            citations = None

    abstract = (data.get("abstract") or "").strip() or None
    if not abstract:
        summary = (data.get("summary") or "").strip()
        if summary and summary != "Abstract not available in OpenAlex metadata.":
            abstract = summary

    doi = (data.get("doi") or "").strip() or None
    if doi and not doi.lower().startswith("http"):
        doi = f"https://doi.org/{doi}"

    paper_url = (data.get("paper_url") or data.get("url") or "").strip() or None
    open_access_url = (data.get("open_access_url") or data.get("openAccessUrl") or "").strip() or None

    return Paper(
        id=str(data.get("id") or "").strip() or f"paper-{abs(hash(data.get('title', '')))}",
        title=str(data.get("title") or "").strip() or "Untitled Paper",
        authors=authors,
        publication_year=year,
        doi=doi,
        abstract=abstract,
        paper_url=paper_url,
        open_access_url=open_access_url,
        cited_by_count=citations,
    )


def ai_paper_to_frontend_paper(
    paper: Paper,
    *,
    relevance_score: float | None = None,
    extra_meta: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Convert an AI `Paper` + OpenAlex metadata into the frontend paper contract."""
    meta = extra_meta or {}
    is_oa = bool(meta.get("is_open_access") or paper.open_access_url)
    authors_str = ", ".join(paper.authors) if paper.authors else "Unknown authors"
    match_score = int(round(max(0.0, min(1.0, relevance_score)) * 100)) if relevance_score is not None else None

    return {
        "id": paper.id,
        "title": paper.title,
        "authors": authors_str,
        "affiliations": meta.get("affiliations") or "",
        "year": paper.publication_year or 0,
        "venue": meta.get("venue") or "Academic Publication",
        "citations": paper.cited_by_count or 0,
        "accessLabel": "Open Access" if is_oa else "Peer-Reviewed",
        "doi": _strip_doi_prefix(paper.doi) or "",
        "matchScore": match_score,
        "summary": _summarize_abstract(paper.abstract),
        "abstract": paper.abstract or "",
        "url": paper.preferred_url() or "",
        "openAccessUrl": paper.open_access_url or "",
    }


def _field_value(extracted) -> str:
    if extracted is None:
        return NOT_AVAILABLE_TEXT
    return (extracted.value or "").strip() or NOT_AVAILABLE_TEXT


def ai_analysis_to_frontend_analysis(analysis: PaperAnalysis) -> dict[str, Any]:
    """Convert an AI `PaperAnalysis` into the JSON shape expected by `AnalysisPage.jsx`."""
    if analysis.status == "missing_abstract":
        return {
            "researchQuestion": NOT_AVAILABLE_TEXT,
            "methodology": NOT_AVAILABLE_TEXT,
            "keyFindings": [analysis.caveat],
            "strengths": [],
            "limitations": [
                "No abstract was available in the retrieved metadata, so detailed extraction could not be performed."
            ],
            "followUpQuestions": [
                "Inspect the full PDF or publisher landing page to review the research question, methodology, and results."
            ],
            "status": analysis.status,
            "rawAnalysis": analysis.model_dump(),
        }

    research_question = _field_value(analysis.research_problem)
    methodology = _field_value(analysis.methodology)
    dataset = _field_value(analysis.dataset)
    if dataset != NOT_AVAILABLE_TEXT and dataset.lower() not in methodology.lower():
        methodology = f"{methodology} Dataset: {dataset}"

    key_findings: list[str] = []
    if analysis.summary:
        key_findings.append(analysis.summary)
    main_results = _field_value(analysis.main_results)
    if main_results != NOT_AVAILABLE_TEXT and main_results not in key_findings:
        key_findings.append(main_results)

    strengths: list[str] = []
    contributions = _field_value(analysis.key_contributions)
    if contributions != NOT_AVAILABLE_TEXT:
        strengths.append(contributions)

    limitations: list[str] = []
    lim_val = _field_value(analysis.limitations)
    if lim_val != NOT_AVAILABLE_TEXT:
        limitations.append(lim_val)
    if analysis.caveat:
        limitations.append(analysis.caveat)

    follow_ups = list(analysis.missing_information or [])
    if not follow_ups:
        follow_ups = ["Verify full experimental details and ablations in the complete manuscript."]

    return {
        "researchQuestion": research_question,
        "methodology": methodology,
        "keyFindings": key_findings,
        "strengths": strengths,
        "limitations": limitations,
        "followUpQuestions": follow_ups,
        "status": analysis.status,
        "rawAnalysis": analysis.model_dump(),
    }


def ai_comparison_to_frontend_comparison(
    papers: list[Paper],
    analyses_by_id: dict[str, PaperAnalysis],
    comparison: PaperComparison,
) -> dict[str, Any]:
    """Convert AI `PaperComparison` + per-paper analyses into `ComparePage.jsx`'s matrix contract."""
    similarities = " ".join(comparison.similarities).strip()
    if not similarities:
        similarities = " ".join(comparison.cross_paper_observations).strip() or NOT_AVAILABLE_TEXT

    diff_parts = [
        *comparison.methodological_differences,
        *comparison.dataset_differences,
        *comparison.findings_differences,
    ]
    differences = " ".join(diff_parts).strip() or comparison.comparability_warning

    ordered_analyses = [analyses_by_id.get(p.id) for p in papers]

    def _row(label: str, attr: str) -> dict[str, Any]:
        values: list[str] = []
        for analysis in ordered_analyses:
            if analysis is None or analysis.status != "success":
                values.append(NOT_AVAILABLE_TEXT)
            else:
                values.append(_field_value(getattr(analysis, attr, None)))
        return {"dimension": label, "values": values}

    rows = [
        _row("Objectives", "research_problem"),
        _row("Methodology", "methodology"),
        _row("Datasets", "dataset"),
        _row("Results", "main_results"),
        _row("Limitations", "limitations"),
    ]

    return {
        "keySimilarities": similarities,
        "keyDifferences": differences,
        "rows": rows,
        "comparabilityWarning": comparison.comparability_warning,
        "rawComparison": comparison.model_dump(),
    }


def ai_report_to_frontend_report(
    report: ResearchReport,
    papers: list[Paper],
) -> dict[str, Any]:
    """Convert an AI `ResearchReport` into the JSON shape expected by `App.jsx` & `ReportsPage.jsx`."""
    paper_overviews: list[dict[str, Any]] = []
    for item in report.overview_of_selected_papers:
        first_author = item.authors[0] if item.authors else "Unknown"
        has_more = len(item.authors) > 1
        year_part = f" ({item.publication_year})" if item.publication_year else ""
        citation = f"{first_author}{' et al.' if has_more else ''}{year_part}"
        short_title = item.title.split(":")[0].strip()[:48]
        blurb_parts = [
            p
            for p in (item.main_research_objective, item.main_methodology)
            if p and p != NOT_AVAILABLE_TEXT
        ]
        blurb = " ".join(blurb_parts) if blurb_parts else NOT_AVAILABLE_TEXT
        paper_overviews.append(
            {
                "paperId": item.paper_id,
                "citation": citation,
                "shortTitle": short_title,
                "blurb": blurb,
            }
        )

    methodology_comparison = report.methodological_comparison
    if report.dataset_comparison and report.dataset_comparison.strip():
        methodology_comparison = f"{methodology_comparison}\n\n{report.dataset_comparison}".strip()

    key_findings = [_split_lead_and_text(f) for f in (report.key_findings or [])]
    future_directions = [
        _split_lead_and_text(d) for d in (report.potential_research_directions or [])
    ]
    challenges = " ".join(report.research_challenges_and_limitations or []).strip()
    if report.caveats:
        caveat_text = " ".join(report.caveats).strip()
        challenges = f"{challenges} {caveat_text}".strip() if challenges else caveat_text

    return {
        "title": report.title,
        "introduction": report.introduction,
        "paperOverviews": paper_overviews,
        "methodologyComparison": methodology_comparison,
        "keyFindings": key_findings,
        "challenges": challenges,
        "futureDirections": future_directions,
        "markdown": report.markdown,
        "references": [ref.model_dump() for ref in report.references],
        "paperIds": [p.id for p in papers],
    }
