"""Step 4 — Individual Paper Analysis.

Analyzes a single normalized `Paper` strictly from its supplied abstract (or
optional full text). When the abstract is missing, returns an explicit
`missing_abstract` status instead of fabricating content.
"""

from __future__ import annotations

from ai.exceptions import InvalidInputError, ResearchMateAIError
from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.prompts import PAPER_ANALYZER_SYSTEM_INSTRUCTION, build_paper_analysis_prompt
from ai.schemas import (
    NOT_AVAILABLE_TEXT,
    AnalysisBasis,
    ExtractedField,
    Paper,
    PaperAnalysis,
    PaperAnalysisExtraction,
)


def _normalize_paper_input(paper: Paper | dict) -> Paper:
    if isinstance(paper, Paper):
        return paper
    try:
        return Paper.model_validate(paper)
    except Exception as exc:
        raise InvalidInputError(f"Invalid paper record passed to analyze_paper: {exc}") from exc


def _resolve_source_text(paper: Paper) -> tuple[str | None, AnalysisBasis]:
    if paper.has_full_text():
        return paper.full_text.strip(), "full_text"  # type: ignore[union-attr]
    if paper.has_abstract():
        return paper.abstract.strip(), "abstract"  # type: ignore[union-attr]
    return None, "abstract"


def _sanitize_field(field: ExtractedField) -> ExtractedField:
    """Ensure `not_reported` fields consistently display the standard message."""
    if field.status == "not_reported":
        return ExtractedField(
            value=NOT_AVAILABLE_TEXT,
            status="not_reported",
            evidence=None,
        )
    if not field.value.strip():
        return ExtractedField(
            value=NOT_AVAILABLE_TEXT,
            status="not_reported",
            evidence=None,
        )
    return field


def _build_missing_abstract_analysis(paper: Paper) -> PaperAnalysis:
    missing = ExtractedField(
        value=NOT_AVAILABLE_TEXT,
        status="not_reported",
        evidence=None,
    )
    return PaperAnalysis(
        paper_id=paper.id,
        title=paper.title,
        authors=paper.authors,
        publication_year=paper.publication_year,
        doi=paper.doi,
        paper_url=paper.paper_url,
        open_access_url=paper.open_access_url,
        analysis_basis="abstract",
        status="missing_abstract",
        summary=None,
        research_problem=missing,
        methodology=missing,
        dataset=missing,
        main_results=missing,
        limitations=missing,
        key_contributions=missing,
        missing_information=[
            "Abstract is missing from the retrieved OpenAlex record; paper cannot be analyzed from an abstract."
        ],
        caveat="No abstract was available in the retrieved source. No analysis was fabricated.",
        error_message="Missing abstract in retrieved paper metadata.",
    )


def _build_analysis_from_extraction(
    paper: Paper,
    extraction: PaperAnalysisExtraction,
    basis: AnalysisBasis,
) -> PaperAnalysis:
    caveat = (
        "Analysis is based only on the retrieved abstract and metadata, not the full paper text."
        if basis == "abstract"
        else "Analysis is based on the supplied full text."
    )
    return PaperAnalysis(
        paper_id=paper.id,
        title=paper.title,
        authors=paper.authors,
        publication_year=paper.publication_year,
        doi=paper.doi,
        paper_url=paper.paper_url,
        open_access_url=paper.open_access_url,
        analysis_basis=basis,
        status="success",
        summary=extraction.summary.strip(),
        research_problem=_sanitize_field(extraction.research_problem),
        methodology=_sanitize_field(extraction.methodology),
        dataset=_sanitize_field(extraction.dataset),
        main_results=_sanitize_field(extraction.main_results),
        limitations=_sanitize_field(extraction.limitations),
        key_contributions=_sanitize_field(extraction.key_contributions),
        missing_information=[m.strip() for m in extraction.missing_information if m.strip()],
        caveat=caveat,
    )


def analyze_paper(
    paper: Paper | dict,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> PaperAnalysis:
    """Analyze a single paper synchronously.

    Returns an explicit `missing_abstract` result when no abstract/full_text is
    present, and raises `ResearchMateAIError` on Gemini API or validation errors.
    """
    normalized = _normalize_paper_input(paper)
    source_text, basis = _resolve_source_text(normalized)
    if not source_text:
        return _build_missing_abstract_analysis(normalized)

    service = llm_client or GeminiService()
    prompt = build_paper_analysis_prompt(normalized, source_text=source_text, basis=basis)
    extraction = service.generate_structured(
        prompt=prompt,
        system_instruction=PAPER_ANALYZER_SYSTEM_INSTRUCTION,
        response_schema=PaperAnalysisExtraction,
    )
    return _build_analysis_from_extraction(normalized, extraction, basis)


async def analyze_paper_async(
    paper: Paper | dict,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> PaperAnalysis:
    """Analyze a single paper asynchronously (for FastAPI / concurrent batching)."""
    normalized = _normalize_paper_input(paper)
    source_text, basis = _resolve_source_text(normalized)
    if not source_text:
        return _build_missing_abstract_analysis(normalized)

    service = llm_client or GeminiService()
    prompt = build_paper_analysis_prompt(normalized, source_text=source_text, basis=basis)
    extraction = await service.generate_structured_async(
        prompt=prompt,
        system_instruction=PAPER_ANALYZER_SYSTEM_INSTRUCTION,
        response_schema=PaperAnalysisExtraction,
    )
    return _build_analysis_from_extraction(normalized, extraction, basis)


def build_failed_analysis(paper: Paper, error: Exception) -> PaperAnalysis:
    """Build a structured failure record so batch analysis never crashes completely."""
    detail = str(error) if isinstance(error, ResearchMateAIError) else f"Unexpected analysis error: {error.__class__.__name__}"
    return PaperAnalysis(
        paper_id=paper.id,
        title=paper.title,
        authors=paper.authors,
        publication_year=paper.publication_year,
        doi=paper.doi,
        paper_url=paper.paper_url,
        open_access_url=paper.open_access_url,
        analysis_basis="full_text" if paper.has_full_text() else "abstract",
        status="failed",
        summary=None,
        missing_information=["Paper analysis failed due to an API or validation error."],
        caveat="Analysis could not be completed; no content was fabricated.",
        error_message=detail,
    )
