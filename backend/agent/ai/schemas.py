"""Pydantic v2 schemas defining all data contracts across the ResearchMate AI module.

These schemas also serve as the integration contract between:
- Mouaid's FastAPI backend (provides normalized `Paper` records from OpenAlex)
- This AI module (plans, selects, analyzes, compares, and generates reports)
- Sara's frontend (renders structured JSON and Markdown report outputs)
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


NOT_AVAILABLE_TEXT = "Not available in retrieved source."

FieldStatus = Literal["reported", "not_reported", "unclear"]
AnalysisBasis = Literal["abstract", "full_text"]
AnalysisStatus = Literal["success", "missing_abstract", "failed", "skipped"]


# ---------------------------------------------------------------------------
# Step 2: Normalized Academic Paper Record (from OpenAlex via Backend)
# ---------------------------------------------------------------------------


class Paper(BaseModel):
    """Normalized representation of an academic paper received from the backend."""

    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    id: str = Field(..., min_length=1, description="Unique paper identifier (e.g. OpenAlex ID URL).")
    title: str = Field(..., min_length=1, description="Title of the paper.")
    authors: list[str] = Field(
        default_factory=list, description="Ordered list of author display names."
    )
    publication_year: int | None = Field(
        default=None, ge=1500, le=2100, description="Four-digit publication year if known."
    )
    doi: str | None = Field(default=None, description="DOI URL or identifier if available.")
    abstract: str | None = Field(
        default=None, description="Reconstructed plain-text abstract when available."
    )
    paper_url: str | None = Field(
        default=None, description="Primary landing page URL for the paper (e.g. OpenAlex URL)."
    )
    open_access_url: str | None = Field(
        default=None, description="Direct open-access PDF or landing page URL if available."
    )
    cited_by_count: int | None = Field(
        default=None, ge=0, description="Citation count metadata (not a proof of quality)."
    )
    full_text: str | None = Field(
        default=None,
        description="Optional full text when supplied in a future extension; MVP uses abstract.",
    )

    @field_validator("authors", mode="before")
    @classmethod
    def _clean_authors(cls, value: object) -> list[str]:
        if value is None:
            return []
        if isinstance(value, str):
            return [value.strip()] if value.strip() else []
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        return []

    @field_validator("doi", "abstract", "paper_url", "open_access_url", "full_text", mode="before")
    @classmethod
    def _empty_string_to_none(cls, value: object) -> object:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped if stripped else None
        return value

    def has_abstract(self) -> bool:
        """Return True if a non-empty plain-text abstract is present."""
        return bool(self.abstract and self.abstract.strip())

    def has_full_text(self) -> bool:
        """Return True if optional full text is present."""
        return bool(self.full_text and self.full_text.strip())

    def preferred_url(self) -> str | None:
        """Return the best available source link for displaying citations."""
        return self.paper_url or self.doi or self.open_access_url


# ---------------------------------------------------------------------------
# Step 1: Research Planning
# ---------------------------------------------------------------------------


class ResearchPlan(BaseModel):
    """Structured search strategy and analysis plan generated from a user topic."""

    original_topic: str = Field(..., min_length=1, description="Original topic entered by the user.")
    interpreted_research_question: str = Field(
        ..., description="Clear academic phrasing of the research goal."
    )
    main_keywords: list[str] = Field(
        default_factory=list, description="Core concepts and keywords extracted from the topic."
    )
    alternative_terms: list[str] = Field(
        default_factory=list, description="Relevant synonyms, acronyms, and alternative phrasings."
    )
    suggested_search_queries: list[str] = Field(
        default_factory=list,
        description="Search queries Mouaid's backend can pass to OpenAlex.",
    )
    inclusion_criteria: list[str] = Field(
        default_factory=list, description="Criteria indicating a paper is relevant."
    )
    exclusion_criteria: list[str] = Field(
        default_factory=list, description="Criteria indicating a paper should be excluded."
    )
    aspects_to_investigate: list[str] = Field(
        default_factory=list, description="Key academic aspects to examine across papers."
    )
    suggested_analysis_focus: str = Field(
        ..., description="Short guidance on what the analysis and comparison should emphasize."
    )


# ---------------------------------------------------------------------------
# Step 3: Paper Selection and Relevance
# ---------------------------------------------------------------------------


class PaperSelectionDecision(BaseModel):
    """Explainable decision record for a single candidate paper."""

    paper_id: str | None = Field(default=None, description="Paper ID if available.")
    title: str = Field(default="", description="Paper title if available.")
    selected: bool = Field(..., description="Whether the paper was selected for analysis.")
    relevance_score: float = Field(
        default=0.0,
        ge=0.0,
        le=1.0,
        description="Deterministic normalized relevance score (0.0 to 1.0).",
    )
    matched_terms: list[str] = Field(
        default_factory=list, description="Keywords or synonyms matched in title/abstract."
    )
    reason: str = Field(..., description="Human-readable explanation for selection or exclusion.")
    has_abstract: bool = Field(
        default=False, description="Whether the paper contains a plain-text abstract."
    )


class PaperSelectionResult(BaseModel):
    """Output of the deterministic (and optionally AI-assisted) paper selection stage."""

    selected_papers: list[Paper] = Field(default_factory=list)
    excluded_papers: list[Paper] = Field(default_factory=list)
    decisions: list[PaperSelectionDecision] = Field(default_factory=list)
    duplicates_removed: int = Field(default=0, ge=0)
    invalid_records_skipped: int = Field(default=0, ge=0)
    selection_mode: Literal["automatic", "manual_ids"] = "automatic"
    scope_note: str = Field(
        default=(
            "This selection is an exploratory starting set of relevant papers retrieved from "
            "OpenAlex metadata, not a systematic literature review."
        )
    )


# ---------------------------------------------------------------------------
# Step 4: Individual Paper Analysis
# ---------------------------------------------------------------------------


class ExtractedField(BaseModel):
    """A single structured extraction field with grounding status and short evidence."""

    value: str = Field(
        ...,
        description=(
            "Extracted fact from the provided text, or 'Not available in retrieved source.' "
            "when missing."
        ),
    )
    status: FieldStatus = Field(
        ...,
        description="reported = explicitly stated, not_reported = missing, unclear = ambiguous.",
    )
    evidence: str | None = Field(
        default=None,
        description="Short verbatim or near-verbatim excerpt from the supplied paper text.",
    )


class PaperAnalysisExtraction(BaseModel):
    """Structured fields extracted by Gemini from a single paper's text."""

    summary: str = Field(
        ...,
        description="Concise 2-4 sentence summary strictly grounded in the supplied text.",
    )
    research_problem: ExtractedField
    methodology: ExtractedField
    dataset: ExtractedField
    main_results: ExtractedField
    limitations: ExtractedField
    key_contributions: ExtractedField
    missing_information: list[str] = Field(
        default_factory=list,
        description="Important academic details absent from the supplied source text.",
    )


class PaperAnalysis(BaseModel):
    """Complete analysis record for one academic paper, linked to its original metadata."""

    paper_id: str
    title: str
    authors: list[str] = Field(default_factory=list)
    publication_year: int | None = None
    doi: str | None = None
    paper_url: str | None = None
    open_access_url: str | None = None
    analysis_basis: AnalysisBasis = "abstract"
    status: AnalysisStatus
    summary: str | None = None
    research_problem: ExtractedField | None = None
    methodology: ExtractedField | None = None
    dataset: ExtractedField | None = None
    main_results: ExtractedField | None = None
    limitations: ExtractedField | None = None
    key_contributions: ExtractedField | None = None
    missing_information: list[str] = Field(default_factory=list)
    caveat: str = Field(
        default="Analysis is based only on the retrieved abstract/metadata, not the full paper text."
    )
    error_message: str | None = None


# ---------------------------------------------------------------------------
# Step 5: Multiple Paper Analysis (Batch)
# ---------------------------------------------------------------------------


class BatchAnalysisResult(BaseModel):
    """Result container for analyzing multiple selected papers safely."""

    analyses: list[PaperAnalysis] = Field(default_factory=list)
    total_papers: int = Field(default=0, ge=0)
    succeeded_count: int = Field(default=0, ge=0)
    missing_abstract_count: int = Field(default=0, ge=0)
    failed_count: int = Field(default=0, ge=0)
    succeeded_paper_ids: list[str] = Field(default_factory=list)
    missing_abstract_paper_ids: list[str] = Field(default_factory=list)
    failed_paper_ids: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Step 6: Comparative Analysis
# ---------------------------------------------------------------------------


class ComparisonDimension(BaseModel):
    """Comparison of analyzed papers along a single academic dimension."""

    dimension: str = Field(
        ...,
        description=(
            "One of: research_objectives, methodologies, models_and_algorithms, datasets, "
            "evaluation_metrics, main_results, limitations, key_contributions."
        ),
    )
    comparison_status: Literal["comparable", "partially_comparable", "not_comparable", "insufficient_data"] = Field(
        ..., description="Whether the available evidence supports a meaningful comparison."
    )
    summary: str = Field(..., description="Objective comparison grounded in the analyzed papers.")
    cited_paper_ids: list[str] = Field(
        default_factory=list, description="Paper IDs supporting statements in this dimension."
    )
    unavailable_paper_ids: list[str] = Field(
        default_factory=list,
        description="Paper IDs where information for this dimension was not reported.",
    )
    comparability_note: str | None = Field(
        default=None,
        description="Caveat explaining differences in datasets/metrics or missing details.",
    )


class PaperComparison(BaseModel):
    """Structured comparison across multiple successfully analyzed papers."""

    compared_paper_ids: list[str] = Field(default_factory=list)
    excluded_from_comparison_ids: list[str] = Field(default_factory=list)
    dimensions: list[ComparisonDimension] = Field(default_factory=list)
    similarities: list[str] = Field(default_factory=list)
    methodological_differences: list[str] = Field(default_factory=list)
    dataset_differences: list[str] = Field(default_factory=list)
    findings_differences: list[str] = Field(default_factory=list)
    strengths_and_limitations: list[str] = Field(default_factory=list)
    cross_paper_observations: list[str] = Field(default_factory=list)
    potential_research_directions: list[str] = Field(
        default_factory=list,
        description=(
            "Possible research directions inferred from the selected papers only "
            "(not proven gaps across the entire literature)."
        ),
    )
    comparability_warning: str = Field(
        default=(
            "Numerical results are not directly comparable when papers use different datasets, "
            "tasks, or evaluation metrics. No single paper is ranked as universally superior."
        )
    )
    status: Literal["completed", "single_paper", "insufficient_papers"] = "completed"


# ---------------------------------------------------------------------------
# Step 7: Research Report Generation
# ---------------------------------------------------------------------------


class ReportNarrativeDraft(BaseModel):
    """Prose sections generated by Gemini strictly from analyzed papers and comparison."""

    introduction: str
    methodological_comparison: str
    dataset_comparison: str
    key_findings: list[str] = Field(default_factory=list)
    research_challenges_and_limitations: list[str] = Field(default_factory=list)
    potential_research_directions: list[str] = Field(default_factory=list)


class OverviewPaperItem(BaseModel):
    """Deterministic overview card for one selected paper in the final report."""

    paper_id: str
    title: str
    authors: list[str] = Field(default_factory=list)
    publication_year: int | None = None
    main_research_objective: str
    main_methodology: str
    analysis_status: AnalysisStatus
    source_url: str | None = None


class ReferenceEntry(BaseModel):
    """Deterministic bibliographic reference built solely from OpenAlex metadata."""

    reference_number: int = Field(..., ge=1)
    paper_id: str
    title: str
    authors: list[str] = Field(default_factory=list)
    publication_year: int | None = None
    doi: str | None = None
    paper_url: str | None = None
    open_access_url: str | None = None
    formatted_citation: str


class ResearchReport(BaseModel):
    """Final structured research overview report plus ready-to-render Markdown."""

    title: str
    topic: str
    introduction: str
    overview_of_selected_papers: list[OverviewPaperItem] = Field(default_factory=list)
    methodological_comparison: str
    dataset_comparison: str
    key_findings: list[str] = Field(default_factory=list)
    research_challenges_and_limitations: list[str] = Field(default_factory=list)
    potential_research_directions: list[str] = Field(default_factory=list)
    references: list[ReferenceEntry] = Field(default_factory=list)
    caveats: list[str] = Field(default_factory=list)
    markdown: str = ""


# ---------------------------------------------------------------------------
# Main Agent Orchestrator
# ---------------------------------------------------------------------------


class WorkflowOptions(BaseModel):
    """Optional runtime controls for running the ResearchMate agent workflow."""

    max_papers_to_select: int = Field(default=10, ge=1, le=25)
    min_papers_to_select: int = Field(default=5, ge=1, le=25)
    selected_paper_ids: list[str] | None = Field(
        default=None,
        description="Optional explicit paper IDs chosen manually by the user in the frontend.",
    )
    year_from: int | None = Field(
        default=None, ge=1900, le=2100, description="Optional lower bound on publication year."
    )
    year_to: int | None = Field(
        default=None, ge=1900, le=2100, description="Optional upper bound on publication year."
    )
    max_concurrent_analyses: int | None = Field(default=None, ge=1, le=10)
    use_ai_relevance_refinement: bool = Field(
        default=False,
        description="Optional flag to enable Gemini-assisted relevance notes during selection.",
    )


class WorkflowStepRecord(BaseModel):
    """Simple execution trace entry for debugging and UI progress display."""

    step: str
    status: Literal["completed", "skipped", "warning", "failed"]
    detail: str


class CompleteResearchResult(BaseModel):
    """End-to-end result returned by `run_research_workflow`."""

    topic: str
    status: Literal["completed", "completed_with_warnings", "no_papers_found"]
    research_plan: ResearchPlan
    retrieved_paper_count: int = Field(default=0, ge=0)
    selection: PaperSelectionResult
    batch_analysis: BatchAnalysisResult
    comparison: PaperComparison
    report: ResearchReport
    trace: list[WorkflowStepRecord] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
