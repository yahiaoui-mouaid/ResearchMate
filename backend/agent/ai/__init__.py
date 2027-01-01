"""Public API for the ResearchMate AI module.

Import the workflow orchestrator, individual step functions, and Pydantic
schemas directly from `ai` to integrate with Mouaid's FastAPI backend.
"""

from ai.agent_workflow import (
    PaperSearchProvider,
    run_research_workflow,
    run_research_workflow_async,
)
from ai.batch_analyzer import analyze_papers, analyze_papers_async
from ai.config import AISettings, DEFAULT_GEMINI_MODEL
from ai.exceptions import (
    ConfigurationError,
    GeminiAPIError,
    GeminiRateLimitError,
    GeminiResponseValidationError,
    InvalidInputError,
    ResearchMateAIError,
    SearchProviderError,
)
from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.paper_analyzer import analyze_paper, analyze_paper_async
from ai.paper_comparator import compare_papers, compare_papers_async
from ai.paper_selector import select_relevant_papers
from ai.report_generator import (
    build_references,
    generate_report,
    generate_report_async,
    render_report_markdown,
)
from ai.research_planner import create_research_plan, create_research_plan_async
from ai.schemas import (
    BatchAnalysisResult,
    CompleteResearchResult,
    ComparisonDimension,
    ExtractedField,
    NOT_AVAILABLE_TEXT,
    OverviewPaperItem,
    Paper,
    PaperAnalysis,
    PaperAnalysisExtraction,
    PaperComparison,
    PaperSelectionDecision,
    PaperSelectionResult,
    ReferenceEntry,
    ReportNarrativeDraft,
    ResearchPlan,
    ResearchReport,
    WorkflowOptions,
    WorkflowStepRecord,
)

__all__ = [
    "AISettings",
    "BatchAnalysisResult",
    "ComparisonDimension",
    "CompleteResearchResult",
    "ConfigurationError",
    "DEFAULT_GEMINI_MODEL",
    "ExtractedField",
    "GeminiAPIError",
    "GeminiRateLimitError",
    "GeminiResponseValidationError",
    "GeminiService",
    "InvalidInputError",
    "NOT_AVAILABLE_TEXT",
    "OverviewPaperItem",
    "Paper",
    "PaperAnalysis",
    "PaperAnalysisExtraction",
    "PaperComparison",
    "PaperSearchProvider",
    "PaperSelectionDecision",
    "PaperSelectionResult",
    "ReferenceEntry",
    "ReportNarrativeDraft",
    "ResearchMateAIError",
    "ResearchPlan",
    "ResearchReport",
    "SearchProviderError",
    "StructuredLLMClient",
    "WorkflowOptions",
    "WorkflowStepRecord",
    "analyze_paper",
    "analyze_paper_async",
    "analyze_papers",
    "analyze_papers_async",
    "build_references",
    "compare_papers",
    "compare_papers_async",
    "create_research_plan",
    "create_research_plan_async",
    "generate_report",
    "generate_report_async",
    "render_report_markdown",
    "run_research_workflow",
    "run_research_workflow_async",
    "select_relevant_papers",
]
