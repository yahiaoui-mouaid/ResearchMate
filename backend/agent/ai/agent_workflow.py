"""Main Agent Orchestrator for ResearchMate.

Coordinates the complete research agent workflow:
1. Validate topic
2. Generate `ResearchPlan` using Gemini
3. Retrieve normalized papers via Mouaid's injected `paper_search_provider`
4. Validate, deduplicate, and select relevant papers
5. Analyze each selected paper safely
6. Compare successfully analyzed papers
7. Generate structured `ResearchReport` + Markdown + deterministic references
"""

from __future__ import annotations

import inspect
from collections.abc import Awaitable, Callable, Sequence
from typing import Any

from ai.batch_analyzer import analyze_papers, analyze_papers_async
from ai.config import AISettings
from ai.exceptions import InvalidInputError, SearchProviderError
from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.paper_comparator import compare_papers, compare_papers_async
from ai.paper_selector import select_relevant_papers
from ai.report_generator import generate_report, generate_report_async
from ai.research_planner import create_research_plan, create_research_plan_async
from ai.schemas import (
    BatchAnalysisResult,
    CompleteResearchResult,
    Paper,
    PaperComparison,
    PaperSelectionResult,
    ResearchPlan,
    WorkflowOptions,
    WorkflowStepRecord,
)


PaperSearchProvider = Callable[
    [ResearchPlan],
    Sequence[Paper | dict[str, Any]] | Awaitable[Sequence[Paper | dict[str, Any]]],
]


def _validate_provider(provider: PaperSearchProvider) -> None:
    if not callable(provider):
        raise InvalidInputError(
            "paper_search_provider must be a callable accepting a ResearchPlan and returning paper records."
        )


def _normalize_options(options: WorkflowOptions | None) -> WorkflowOptions:
    if options is not None:
        return options
    settings = AISettings.from_env(load_env_file=False)
    return WorkflowOptions(
        max_papers_to_select=settings.max_papers_to_analyze,
        min_papers_to_select=settings.min_papers_to_select,
        max_concurrent_analyses=settings.max_concurrent_requests,
    )


def _collect_warnings(
    selection: PaperSelectionResult,
    batch: BatchAnalysisResult,
    comparison: PaperComparison,
) -> list[str]:
    warnings: list[str] = []
    if selection.duplicates_removed:
        warnings.append(f"Removed {selection.duplicates_removed} duplicate paper(s).")
    if selection.invalid_records_skipped:
        warnings.append(f"Skipped {selection.invalid_records_skipped} invalid paper record(s).")
    if batch.missing_abstract_count:
        warnings.append(
            f"{batch.missing_abstract_count} selected paper(s) lacked abstracts and were not analyzed from text."
        )
    if batch.failed_count:
        warnings.append(f"{batch.failed_count} paper(s) failed during Gemini analysis.")
    if comparison.status == "single_paper":
        warnings.append("Only one paper was successfully analyzed; cross-paper comparison was skipped.")
    elif comparison.status == "insufficient_papers":
        warnings.append("No papers were successfully analyzed; comparison could not be performed.")
    return warnings


def run_research_workflow(
    topic: str,
    paper_search_provider: PaperSearchProvider,
    options: WorkflowOptions | None = None,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> CompleteResearchResult:
    """Execute the complete ResearchMate agent workflow synchronously."""
    _validate_provider(paper_search_provider)
    opts = _normalize_options(options)
    service = llm_client or GeminiService()
    trace: list[WorkflowStepRecord] = []

    # Step 1: Research planning
    plan = create_research_plan(topic, opts, llm_client=service)
    trace.append(
        WorkflowStepRecord(
            step="research_planning",
            status="completed",
            detail=f"Generated {len(plan.suggested_search_queries)} search query(ies).",
        )
    )

    # Step 2: Paper retrieval via injected backend provider
    try:
        raw_papers = paper_search_provider(plan)
        if inspect.isawaitable(raw_papers):
            raise SearchProviderError(
                "Async paper_search_provider passed to sync run_research_workflow. "
                "Use run_research_workflow_async instead."
            )
    except SearchProviderError:
        raise
    except Exception as exc:
        raise SearchProviderError(
            f"Backend paper search provider failed: {exc.__class__.__name__}: {exc}",
            cause=exc,
        ) from exc

    retrieved_list = list(raw_papers or [])
    trace.append(
        WorkflowStepRecord(
            step="paper_retrieval",
            status="completed" if retrieved_list else "warning",
            detail=f"Retrieved {len(retrieved_list)} candidate paper record(s).",
        )
    )

    # Step 3: Validate, deduplicate, and select relevant papers
    selection = select_relevant_papers(
        retrieved_list,
        plan,
        max_papers=opts.max_papers_to_select,
        selected_paper_ids=opts.selected_paper_ids,
        year_from=opts.year_from,
        year_to=opts.year_to,
    )
    trace.append(
        WorkflowStepRecord(
            step="paper_selection",
            status="completed" if selection.selected_papers else "warning",
            detail=(
                f"Selected {len(selection.selected_papers)} paper(s); "
                f"excluded {len(selection.excluded_papers)}; "
                f"duplicates removed {selection.duplicates_removed}."
            ),
        )
    )

    # Handle empty selection cleanly without wasting Gemini calls.
    if not selection.selected_papers:
        empty_batch = BatchAnalysisResult()
        empty_comparison = PaperComparison(
            status="insufficient_papers",
            cross_paper_observations=["No relevant papers were available to analyze or compare."],
        )
        fallback_report = generate_report(
            plan.original_topic, [], [], empty_comparison, llm_client=service
        )
        trace.append(
            WorkflowStepRecord(
                step="report_generation",
                status="warning",
                detail="Generated fallback report because no papers were selected.",
            )
        )
        return CompleteResearchResult(
            topic=plan.original_topic,
            status="no_papers_found",
            research_plan=plan,
            retrieved_paper_count=len(retrieved_list),
            selection=selection,
            batch_analysis=empty_batch,
            comparison=empty_comparison,
            report=fallback_report,
            trace=trace,
            warnings=["No relevant papers were retrieved or selected for this topic."],
        )

    # Step 4 & 5: Individual and batch paper analysis
    batch = analyze_papers(
        selection.selected_papers,
        llm_client=service,
        max_papers=opts.max_papers_to_select,
    )
    trace.append(
        WorkflowStepRecord(
            step="paper_analysis",
            status="completed" if batch.failed_count == 0 and batch.missing_abstract_count == 0 else "warning",
            detail=(
                f"Analyzed {batch.succeeded_count}/{batch.total_papers} paper(s); "
                f"missing abstracts: {batch.missing_abstract_count}; failed: {batch.failed_count}."
            ),
        )
    )

    # Step 6: Comparative analysis
    comparison = compare_papers(batch.analyses, llm_client=service)
    trace.append(
        WorkflowStepRecord(
            step="paper_comparison",
            status="completed" if comparison.status == "completed" else "warning",
            detail=f"Comparison status: {comparison.status}.",
        )
    )

    # Step 7: Report generation
    report = generate_report(
        plan.original_topic,
        selection.selected_papers,
        batch.analyses,
        comparison,
        llm_client=service,
    )
    trace.append(
        WorkflowStepRecord(
            step="report_generation",
            status="completed",
            detail=f"Generated report with {len(report.references)} deterministic reference(s).",
        )
    )

    warnings = _collect_warnings(selection, batch, comparison)
    overall_status = "completed_with_warnings" if warnings else "completed"

    return CompleteResearchResult(
        topic=plan.original_topic,
        status=overall_status,
        research_plan=plan,
        retrieved_paper_count=len(retrieved_list),
        selection=selection,
        batch_analysis=batch,
        comparison=comparison,
        report=report,
        trace=trace,
        warnings=warnings,
    )


async def run_research_workflow_async(
    topic: str,
    paper_search_provider: PaperSearchProvider,
    options: WorkflowOptions | None = None,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> CompleteResearchResult:
    """Execute the complete ResearchMate agent workflow asynchronously (ideal for FastAPI)."""
    _validate_provider(paper_search_provider)
    opts = _normalize_options(options)
    service = llm_client or GeminiService()
    trace: list[WorkflowStepRecord] = []

    # Step 1: Research planning
    plan = await create_research_plan_async(topic, opts, llm_client=service)
    trace.append(
        WorkflowStepRecord(
            step="research_planning",
            status="completed",
            detail=f"Generated {len(plan.suggested_search_queries)} search query(ies).",
        )
    )

    # Step 2: Paper retrieval via injected backend provider (supports sync or async providers)
    try:
        raw_result = paper_search_provider(plan)
        if inspect.isawaitable(raw_result):
            raw_papers = await raw_result
        else:
            raw_papers = raw_result
    except SearchProviderError:
        raise
    except Exception as exc:
        raise SearchProviderError(
            f"Backend paper search provider failed: {exc.__class__.__name__}: {exc}",
            cause=exc,
        ) from exc

    retrieved_list = list(raw_papers or [])
    trace.append(
        WorkflowStepRecord(
            step="paper_retrieval",
            status="completed" if retrieved_list else "warning",
            detail=f"Retrieved {len(retrieved_list)} candidate paper record(s).",
        )
    )

    # Step 3: Validate, deduplicate, and select relevant papers
    selection = select_relevant_papers(
        retrieved_list,
        plan,
        max_papers=opts.max_papers_to_select,
        selected_paper_ids=opts.selected_paper_ids,
        year_from=opts.year_from,
        year_to=opts.year_to,
    )
    trace.append(
        WorkflowStepRecord(
            step="paper_selection",
            status="completed" if selection.selected_papers else "warning",
            detail=(
                f"Selected {len(selection.selected_papers)} paper(s); "
                f"excluded {len(selection.excluded_papers)}; "
                f"duplicates removed {selection.duplicates_removed}."
            ),
        )
    )

    if not selection.selected_papers:
        empty_batch = BatchAnalysisResult()
        empty_comparison = PaperComparison(
            status="insufficient_papers",
            cross_paper_observations=["No relevant papers were available to analyze or compare."],
        )
        fallback_report = await generate_report_async(
            plan.original_topic, [], [], empty_comparison, llm_client=service
        )
        trace.append(
            WorkflowStepRecord(
                step="report_generation",
                status="warning",
                detail="Generated fallback report because no papers were selected.",
            )
        )
        return CompleteResearchResult(
            topic=plan.original_topic,
            status="no_papers_found",
            research_plan=plan,
            retrieved_paper_count=len(retrieved_list),
            selection=selection,
            batch_analysis=empty_batch,
            comparison=empty_comparison,
            report=fallback_report,
            trace=trace,
            warnings=["No relevant papers were retrieved or selected for this topic."],
        )

    # Step 4 & 5: Concurrent batch paper analysis
    batch = await analyze_papers_async(
        selection.selected_papers,
        llm_client=service,
        max_concurrency=opts.max_concurrent_analyses,
        max_papers=opts.max_papers_to_select,
    )
    trace.append(
        WorkflowStepRecord(
            step="paper_analysis",
            status="completed" if batch.failed_count == 0 and batch.missing_abstract_count == 0 else "warning",
            detail=(
                f"Analyzed {batch.succeeded_count}/{batch.total_papers} paper(s); "
                f"missing abstracts: {batch.missing_abstract_count}; failed: {batch.failed_count}."
            ),
        )
    )

    # Step 6: Comparative analysis
    comparison = await compare_papers_async(batch.analyses, llm_client=service)
    trace.append(
        WorkflowStepRecord(
            step="paper_comparison",
            status="completed" if comparison.status == "completed" else "warning",
            detail=f"Comparison status: {comparison.status}.",
        )
    )

    # Step 7: Report generation
    report = await generate_report_async(
        plan.original_topic,
        selection.selected_papers,
        batch.analyses,
        comparison,
        llm_client=service,
    )
    trace.append(
        WorkflowStepRecord(
            step="report_generation",
            status="completed",
            detail=f"Generated report with {len(report.references)} deterministic reference(s).",
        )
    )

    warnings = _collect_warnings(selection, batch, comparison)
    overall_status = "completed_with_warnings" if warnings else "completed"

    return CompleteResearchResult(
        topic=plan.original_topic,
        status=overall_status,
        research_plan=plan,
        retrieved_paper_count=len(retrieved_list),
        selection=selection,
        batch_analysis=batch,
        comparison=comparison,
        report=report,
        trace=trace,
        warnings=warnings,
    )
