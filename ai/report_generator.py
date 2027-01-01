"""Step 7 — Research Report Generation.

Combines selected papers, individual analyses, and comparative analysis into a
structured `ResearchReport` and ready-to-render Markdown document.

IMPORTANT: References and paper overview metadata are built deterministically
from real OpenAlex records in Python so Gemini can never fabricate citations.
"""

from __future__ import annotations

from collections.abc import Sequence

from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.prompts import REPORT_GENERATOR_SYSTEM_INSTRUCTION, build_report_narrative_prompt
from ai.schemas import (
    NOT_AVAILABLE_TEXT,
    OverviewPaperItem,
    Paper,
    PaperAnalysis,
    PaperComparison,
    ReferenceEntry,
    ReportNarrativeDraft,
    ResearchReport,
)


DEFAULT_CAVEATS = [
    "This report is based on retrieved paper abstracts and OpenAlex metadata, not full paper texts (unless full text was explicitly supplied).",
    "This overview is an exploratory starting point for academic research, not a systematic literature review.",
    "AI-generated summaries and comparisons can contain mistakes. Always verify key claims against the linked original sources.",
    "Potential research directions are inferred only from the selected papers, not proven gaps across the entire literature.",
]


def _format_authors(authors: list[str]) -> str:
    if not authors:
        return "Unknown authors"
    if len(authors) <= 4:
        return ", ".join(authors)
    return f"{', '.join(authors[:4])}, et al."


def build_references(
    papers: Sequence[Paper],
    analyses: Sequence[PaperAnalysis] = (),
) -> list[ReferenceEntry]:
    """Deterministically construct bibliographic references strictly from real metadata."""
    by_id: dict[str, Paper] = {}
    ordered_ids: list[str] = []

    for paper in papers:
        if paper.id not in by_id:
            by_id[paper.id] = paper
            ordered_ids.append(paper.id)

    # Include metadata from analyses only if that paper ID wasn't already supplied.
    analysis_map = {a.paper_id: a for a in analyses}
    for analysis in analyses:
        if analysis.paper_id not in by_id:
            ordered_ids.append(analysis.paper_id)

    references: list[ReferenceEntry] = []
    for index, pid in enumerate(ordered_ids, start=1):
        paper = by_id.get(pid)
        if paper is not None:
            title = paper.title
            authors = paper.authors
            year = paper.publication_year
            doi = paper.doi
            paper_url = paper.paper_url
            oa_url = paper.open_access_url
        else:
            analysis = analysis_map[pid]
            title = analysis.title
            authors = analysis.authors
            year = analysis.publication_year
            doi = analysis.doi
            paper_url = analysis.paper_url
            oa_url = analysis.open_access_url

        year_text = str(year) if year is not None else "n.d."
        parts = [f"{_format_authors(authors)} ({year_text}). {title}."]
        if doi:
            parts.append(f"DOI: {doi}.")
        source_link = paper_url or oa_url
        if source_link and source_link != doi:
            parts.append(f"Source: {source_link}.")
        parts.append(f"[ID: {pid}]")

        references.append(
            ReferenceEntry(
                reference_number=index,
                paper_id=pid,
                title=title,
                authors=authors,
                publication_year=year,
                doi=doi,
                paper_url=paper_url,
                open_access_url=oa_url,
                formatted_citation=" ".join(parts),
            )
        )

    return references


def build_overview_items(
    papers: Sequence[Paper],
    analyses: Sequence[PaperAnalysis],
) -> list[OverviewPaperItem]:
    """Build deterministic overview entries pairing each selected paper with its analysis."""
    analysis_by_id = {a.paper_id: a for a in analyses}
    items: list[OverviewPaperItem] = []

    for paper in papers:
        analysis = analysis_by_id.get(paper.id)
        if analysis is None:
            items.append(
                OverviewPaperItem(
                    paper_id=paper.id,
                    title=paper.title,
                    authors=paper.authors,
                    publication_year=paper.publication_year,
                    main_research_objective=NOT_AVAILABLE_TEXT,
                    main_methodology=NOT_AVAILABLE_TEXT,
                    analysis_status="skipped",
                    source_url=paper.preferred_url(),
                )
            )
            continue

        objective = (
            analysis.research_problem.value
            if analysis.research_problem and analysis.research_problem.value
            else NOT_AVAILABLE_TEXT
        )
        methodology = (
            analysis.methodology.value
            if analysis.methodology and analysis.methodology.value
            else NOT_AVAILABLE_TEXT
        )
        items.append(
            OverviewPaperItem(
                paper_id=paper.id,
                title=paper.title,
                authors=paper.authors,
                publication_year=paper.publication_year,
                main_research_objective=objective,
                main_methodology=methodology,
                analysis_status=analysis.status,
                source_url=paper.preferred_url(),
            )
        )

    return items


def render_report_markdown(report: ResearchReport) -> str:
    """Render a `ResearchReport` into clean, frontend-ready Markdown."""
    lines: list[str] = [
        f"# {report.title}",
        "",
        "## 1. Introduction",
        report.introduction,
        "",
        "## 2. Overview of Selected Papers",
    ]

    if not report.overview_of_selected_papers:
        lines.append("No papers were available for this report.")
    else:
        for idx, item in enumerate(report.overview_of_selected_papers, start=1):
            year_text = str(item.publication_year) if item.publication_year else "n.d."
            authors_text = _format_authors(item.authors)
            source_part = f" ([source]({item.source_url}))" if item.source_url else ""
            lines.extend(
                [
                    f"### {idx}. {item.title}{source_part}",
                    f"- **Paper ID:** `{item.paper_id}`",
                    f"- **Authors:** {authors_text} ({year_text})",
                    f"- **Analysis status:** `{item.analysis_status}`",
                    f"- **Main research objective:** {item.main_research_objective}",
                    f"- **Main methodology:** {item.main_methodology}",
                    "",
                ]
            )

    lines.extend(
        [
            "## 3. Methodological Comparison",
            report.methodological_comparison,
            "",
            "## 4. Dataset Comparison",
            report.dataset_comparison,
            "",
            "## 5. Key Findings",
        ]
    )
    if report.key_findings:
        lines.extend(f"- {item}" for item in report.key_findings)
    else:
        lines.append(f"- {NOT_AVAILABLE_TEXT}")

    lines.extend(["", "## 6. Research Challenges and Limitations"])
    if report.research_challenges_and_limitations:
        lines.extend(f"- {item}" for item in report.research_challenges_and_limitations)
    else:
        lines.append(f"- {NOT_AVAILABLE_TEXT}")

    lines.extend(["", "## 7. Potential Research Directions"])
    if report.potential_research_directions:
        lines.extend(f"- {item}" for item in report.potential_research_directions)
    else:
        lines.append("- Not enough analyzed evidence to suggest further directions.")

    lines.extend(["", "## 8. References"])
    if report.references:
        for ref in report.references:
            lines.append(f"{ref.reference_number}. {ref.formatted_citation}")
    else:
        lines.append("No references available.")

    lines.extend(["", "## Important Caveats"])
    lines.extend(f"- {caveat}" for caveat in report.caveats)

    return "\n".join(lines).strip() + "\n"


def _build_fallback_report(
    topic: str,
    papers: Sequence[Paper],
    analyses: Sequence[PaperAnalysis],
) -> ResearchReport:
    """Deterministic fallback report when zero papers were successfully analyzed."""
    overview = build_overview_items(papers, analyses)
    references = build_references(papers, analyses)
    report = ResearchReport(
        title=f"Research Overview: {topic}",
        topic=topic,
        introduction=(
            f"This report summarizes the retrieved literature search for '{topic}'. "
            "No papers had sufficient analyzable abstract content to generate an AI synthesis."
        ),
        overview_of_selected_papers=overview,
        methodological_comparison="Not available because no papers could be successfully analyzed.",
        dataset_comparison="Not available because no papers could be successfully analyzed.",
        key_findings=[],
        research_challenges_and_limitations=[
            "Retrieved papers lacked usable abstracts or failed during analysis."
        ],
        potential_research_directions=[],
        references=references,
        caveats=list(DEFAULT_CAVEATS),
    )
    return report.model_copy(update={"markdown": render_report_markdown(report)})


def _assemble_report(
    topic: str,
    papers: Sequence[Paper],
    analyses: Sequence[PaperAnalysis],
    draft: ReportNarrativeDraft,
) -> ResearchReport:
    overview = build_overview_items(papers, analyses)
    references = build_references(papers, analyses)
    caveats = list(DEFAULT_CAVEATS)
    if any(a.status == "missing_abstract" for a in analyses):
        caveats.append("One or more selected papers lacked an abstract and were not analyzed from text.")
    if any(a.status == "failed" for a in analyses):
        caveats.append("One or more selected papers failed during API analysis and were excluded from synthesis.")

    report = ResearchReport(
        title=f"Research Overview: {topic}",
        topic=topic,
        introduction=draft.introduction.strip(),
        overview_of_selected_papers=overview,
        methodological_comparison=draft.methodological_comparison.strip(),
        dataset_comparison=draft.dataset_comparison.strip(),
        key_findings=[item.strip() for item in draft.key_findings if item.strip()],
        research_challenges_and_limitations=[
            item.strip() for item in draft.research_challenges_and_limitations if item.strip()
        ],
        potential_research_directions=[
            item.strip() for item in draft.potential_research_directions if item.strip()
        ],
        references=references,
        caveats=caveats,
    )
    return report.model_copy(update={"markdown": render_report_markdown(report)})


def generate_report(
    topic: str,
    papers: Sequence[Paper],
    analyses: Sequence[PaperAnalysis],
    comparison: PaperComparison,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> ResearchReport:
    """Generate a structured `ResearchReport` with deterministic references synchronously."""
    succeeded = [a for a in analyses if a.status == "success"]
    if not succeeded:
        return _build_fallback_report(topic, papers, analyses)

    service = llm_client or GeminiService()
    prompt = build_report_narrative_prompt(topic, succeeded, comparison)
    draft = service.generate_structured(
        prompt=prompt,
        system_instruction=REPORT_GENERATOR_SYSTEM_INSTRUCTION,
        response_schema=ReportNarrativeDraft,
    )
    return _assemble_report(topic, papers, analyses, draft)


async def generate_report_async(
    topic: str,
    papers: Sequence[Paper],
    analyses: Sequence[PaperAnalysis],
    comparison: PaperComparison,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> ResearchReport:
    """Generate a structured `ResearchReport` with deterministic references asynchronously."""
    succeeded = [a for a in analyses if a.status == "success"]
    if not succeeded:
        return _build_fallback_report(topic, papers, analyses)

    service = llm_client or GeminiService()
    prompt = build_report_narrative_prompt(topic, succeeded, comparison)
    draft = await service.generate_structured_async(
        prompt=prompt,
        system_instruction=REPORT_GENERATOR_SYSTEM_INSTRUCTION,
        response_schema=ReportNarrativeDraft,
    )
    return _assemble_report(topic, papers, analyses, draft)
