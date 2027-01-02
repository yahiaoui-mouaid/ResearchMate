from __future__ import annotations

import asyncio
import logging
import threading
from typing import Any

from django.db import close_old_connections

from ai import (
    BatchAnalysisResult,
    CompleteResearchResult,
    Paper,
    PaperAnalysis,
    PaperComparison,
    ResearchPlan,
    WorkflowOptions,
    WorkflowStepRecord,
    analyze_papers_async,
    compare_papers,
    create_research_plan,
    generate_report,
    select_relevant_papers,
)
from research.models import AgentJob, PaperAnalysisCache, ResearchReportRecord
from research.services.openalex import search_openalex

logger = logging.getLogger(__name__)


def _update_job(job_id: str, **fields: Any) -> None:
    AgentJob.objects.filter(pk=job_id).update(**fields)


def _analyze_selected_concurrently(
    selected_papers: list[Paper],
    meta_by_id: dict[str, dict[str, Any]],
) -> BatchAnalysisResult:
    """Reuse SQLite PaperAnalysisCache and analyze uncached papers concurrently."""
    if not selected_papers:
        return BatchAnalysisResult()

    paper_ids = [p.id for p in selected_papers]
    cached_rows = PaperAnalysisCache.objects.filter(paper_id__in=paper_ids)
    analyses_by_id: dict[str, PaperAnalysis] = {}

    for row in cached_rows:
        try:
            parsed = PaperAnalysis.model_validate(row.analysis_data)
            if parsed.status == "success":
                analyses_by_id[row.paper_id] = parsed
        except Exception:
            continue

    uncached = [p for p in selected_papers if p.id not in analyses_by_id]
    if uncached:
        fresh_batch = asyncio.run(
            analyze_papers_async(uncached, max_concurrency=3, max_papers=len(uncached))
        )
        for analysis in fresh_batch.analyses:
            analyses_by_id[analysis.paper_id] = analysis
            if analysis.status == "success":
                PaperAnalysisCache.objects.update_or_create(
                    paper_id=analysis.paper_id,
                    defaults={
                        "title": analysis.title[:1000],
                        "paper_data": meta_by_id.get(analysis.paper_id, {}),
                        "analysis_data": analysis.model_dump(),
                    },
                )

    ordered = [analyses_by_id[p.id] for p in selected_papers if p.id in analyses_by_id]
    succeeded_ids = [a.paper_id for a in ordered if a.status == "success"]
    missing_ids = [a.paper_id for a in ordered if a.status == "missing_abstract"]
    failed_ids = [a.paper_id for a in ordered if a.status == "failed"]

    return BatchAnalysisResult(
        analyses=ordered,
        total_papers=len(ordered),
        succeeded_count=len(succeeded_ids),
        missing_abstract_count=len(missing_ids),
        failed_count=len(failed_ids),
        succeeded_paper_ids=succeeded_ids,
        missing_abstract_paper_ids=missing_ids,
        failed_paper_ids=failed_ids,
    )


def execute_agent_job(job_id: str, params: dict[str, Any]) -> None:
    """Execute the full ResearchMate workflow in a background thread with live DB progress."""
    close_old_connections()
    trace: list[WorkflowStepRecord] = []

    def _trace_dicts() -> list[dict[str, Any]]:
        return [t.model_dump() for t in trace]

    try:
        topic = str(params["topic"]).strip()
        year_from = params.get("year_from")
        year_to = params.get("year_to")
        max_papers = int(params.get("max_papers") or 5)
        min_papers = int(params.get("min_papers") or 2)
        field = str(params.get("field") or "").strip()
        user_id = params.get("user_id")

        options = WorkflowOptions(
            max_papers_to_select=max_papers,
            min_papers_to_select=min_papers,
            year_from=year_from,
            year_to=year_to,
        )

        # Step 1: Research planning
        _update_job(
            job_id,
            status=AgentJob.Status.RUNNING,
            current_step=1,
            step_label="Planning research strategy with Gemini...",
            progress=12,
        )
        plan: ResearchPlan = create_research_plan(topic, options)
        trace.append(
            WorkflowStepRecord(
                step="research_planning",
                status="completed",
                detail=f"Generated {len(plan.suggested_search_queries)} search query(ies).",
            )
        )

        # Step 2: OpenAlex paper retrieval
        _update_job(
            job_id,
            current_step=2,
            step_label="Searching OpenAlex scholarly database...",
            progress=28,
            trace=_trace_dicts(),
        )
        queries = [topic, *(plan.suggested_search_queries or [])]
        if field:
            queries = [f"{q} {field}" if field.lower() not in q.lower() else q for q in queries]
        candidates, _ = search_openalex(
            queries,
            year_from=year_from,
            year_to=year_to,
            per_query=max(8, max_papers * 2),
            max_candidates=25,
        )
        meta_by_id = {c["id"]: c for c in candidates if c.get("id")}
        trace.append(
            WorkflowStepRecord(
                step="paper_retrieval",
                status="completed" if candidates else "warning",
                detail=f"Retrieved {len(candidates)} candidate paper record(s) from OpenAlex.",
            )
        )

        # Step 3: Paper selection & relevance ranking
        _update_job(
            job_id,
            current_step=3,
            step_label=f"Selecting top papers from {len(candidates)} candidates...",
            progress=42,
            trace=_trace_dicts(),
        )
        selection = select_relevant_papers(
            candidates,
            plan,
            max_papers=max_papers,
            year_from=year_from,
            year_to=year_to,
        )
        trace.append(
            WorkflowStepRecord(
                step="paper_selection",
                status="completed" if selection.selected_papers else "warning",
                detail=(
                    f"Selected {len(selection.selected_papers)} paper(s); "
                    f"duplicates removed {selection.duplicates_removed}."
                ),
            )
        )

        warnings: list[str] = []
        if selection.duplicates_removed:
            warnings.append(f"Removed {selection.duplicates_removed} duplicate paper(s).")

        if not selection.selected_papers:
            empty_batch = BatchAnalysisResult()
            empty_comparison = PaperComparison(
                status="insufficient_papers",
                cross_paper_observations=[
                    "No relevant papers were available to analyze or compare."
                ],
            )
            fallback_report = generate_report(
                plan.original_topic, [], [], empty_comparison
            )
            trace.append(
                WorkflowStepRecord(
                    step="report_generation",
                    status="warning",
                    detail="Generated fallback report because no papers were selected.",
                )
            )
            warnings.append("No relevant papers were retrieved or selected for this topic.")
            result = CompleteResearchResult(
                topic=plan.original_topic,
                status="no_papers_found",
                research_plan=plan,
                retrieved_paper_count=len(candidates),
                selection=selection,
                batch_analysis=empty_batch,
                comparison=empty_comparison,
                report=fallback_report,
                trace=trace,
                warnings=warnings,
            )
            _update_job(
                job_id,
                status=AgentJob.Status.COMPLETED,
                current_step=6,
                step_label="Completed (no matching papers found)",
                progress=100,
                trace=_trace_dicts(),
                result_data=result.model_dump(),
            )
            return

        # Step 4: Concurrent cached paper analysis
        _update_job(
            job_id,
            current_step=4,
            step_label=f"Analyzing {len(selection.selected_papers)} papers concurrently with Gemini...",
            progress=62,
            trace=_trace_dicts(),
        )
        batch = _analyze_selected_concurrently(selection.selected_papers, meta_by_id)
        trace.append(
            WorkflowStepRecord(
                step="paper_analysis",
                status=(
                    "completed"
                    if batch.failed_count == 0 and batch.missing_abstract_count == 0
                    else "warning"
                ),
                detail=(
                    f"Analyzed {batch.succeeded_count}/{batch.total_papers} paper(s); "
                    f"missing abstracts: {batch.missing_abstract_count}; failed: {batch.failed_count}."
                ),
            )
        )
        if batch.missing_abstract_count:
            warnings.append(
                f"{batch.missing_abstract_count} selected paper(s) lacked abstracts."
            )
        if batch.failed_count:
            warnings.append(f"{batch.failed_count} paper(s) failed during Gemini analysis.")

        # Step 5: Comparative analysis
        _update_job(
            job_id,
            current_step=5,
            step_label="Comparing methodologies, datasets, and findings...",
            progress=80,
            trace=_trace_dicts(),
        )
        comparison = compare_papers(batch.analyses)
        trace.append(
            WorkflowStepRecord(
                step="paper_comparison",
                status="completed" if comparison.status == "completed" else "warning",
                detail=f"Comparison status: {comparison.status}.",
            )
        )

        # Step 6: Report generation
        _update_job(
            job_id,
            current_step=6,
            step_label="Compiling structured report & verified citations...",
            progress=92,
            trace=_trace_dicts(),
        )
        report = generate_report(
            plan.original_topic,
            selection.selected_papers,
            batch.analyses,
            comparison,
        )
        trace.append(
            WorkflowStepRecord(
                step="report_generation",
                status="completed",
                detail=f"Generated report with {len(report.references)} deterministic reference(s).",
            )
        )

        overall_status = "completed_with_warnings" if warnings else "completed"
        result = CompleteResearchResult(
            topic=plan.original_topic,
            status=overall_status,
            research_plan=plan,
            retrieved_paper_count=len(candidates),
            selection=selection,
            batch_analysis=batch,
            comparison=comparison,
            report=report,
            trace=trace,
            warnings=warnings,
        )
        dumped = result.model_dump()

        # Enrich selected papers with OpenAlex metadata
        for p in dumped.get("selection", {}).get("selected_papers", []):
            meta = meta_by_id.get(p.get("id", ""))
            if meta:
                p["venue"] = meta.get("venue")
                p["field"] = meta.get("field")
                p["paperType"] = meta.get("paperType")
                p["referenced_works_count"] = meta.get("referenced_works_count", 0)

        # Auto-persist report for signed-in user
        if user_id:
            try:
                ResearchReportRecord.objects.create(
                    user_id=user_id,
                    topic=topic[:500],
                    title=(report.title or topic)[:500],
                    report_data=dumped["report"],
                    markdown=report.markdown,
                    saved=True,
                )
            except Exception:
                logger.warning("Could not persist report record for job %s", job_id)

        _update_job(
            job_id,
            status=AgentJob.Status.COMPLETED,
            current_step=6,
            step_label="Completed",
            progress=100,
            trace=_trace_dicts(),
            result_data=dumped,
        )
    except Exception as exc:
        logger.exception("Background agent job %s failed", job_id)
        trace.append(
            WorkflowStepRecord(
                step="agent_error",
                status="failed",
                detail=str(exc),
            )
        )
        _update_job(
            job_id,
            status=AgentJob.Status.FAILED,
            step_label="Failed",
            error_message=str(exc),
            trace=_trace_dicts(),
        )
    finally:
        close_old_connections()


def start_agent_job(job: AgentJob, params: dict[str, Any]) -> None:
    """Spawn a daemon worker thread for the given AgentJob."""
    thread = threading.Thread(
        target=execute_agent_job,
        args=(str(job.id), params),
        daemon=True,
        name=f"agent-job-{str(job.id)[:8]}",
    )
    thread.start()
