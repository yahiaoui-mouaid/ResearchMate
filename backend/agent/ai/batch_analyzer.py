"""Step 5 — Multiple Paper Analysis (Batch Analyzer).

Safely analyzes multiple selected papers with bounded concurrency, preserving
individual paper IDs and isolating failures so one bad paper never crashes the
entire batch.
"""

from __future__ import annotations

import asyncio
from collections.abc import Sequence

from ai.config import AISettings
from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.paper_analyzer import analyze_paper, analyze_paper_async, build_failed_analysis
from ai.schemas import BatchAnalysisResult, Paper, PaperAnalysis


def _summarize_batch(analyses: list[PaperAnalysis]) -> BatchAnalysisResult:
    succeeded_ids = [a.paper_id for a in analyses if a.status == "success"]
    missing_ids = [a.paper_id for a in analyses if a.status == "missing_abstract"]
    failed_ids = [a.paper_id for a in analyses if a.status == "failed"]

    return BatchAnalysisResult(
        analyses=analyses,
        total_papers=len(analyses),
        succeeded_count=len(succeeded_ids),
        missing_abstract_count=len(missing_ids),
        failed_count=len(failed_ids),
        succeeded_paper_ids=succeeded_ids,
        missing_abstract_paper_ids=missing_ids,
        failed_paper_ids=failed_ids,
    )


def analyze_papers(
    papers: Sequence[Paper | dict],
    *,
    llm_client: StructuredLLMClient | None = None,
    max_papers: int | None = None,
) -> BatchAnalysisResult:
    """Analyze multiple papers sequentially (convenient sync entrypoint)."""
    if not papers:
        return _summarize_batch([])

    limit = max_papers if max_papers is not None else AISettings.from_env(load_env_file=False).max_papers_to_analyze
    subset = list(papers)[:limit]
    service = llm_client or GeminiService()
    results: list[PaperAnalysis] = []

    for item in subset:
        try:
            paper = item if isinstance(item, Paper) else Paper.model_validate(item)
        except Exception as exc:
            raw_id = item.get("id", "unknown") if isinstance(item, dict) else "unknown"
            raw_title = item.get("title", "Invalid paper record") if isinstance(item, dict) else "Invalid paper record"
            results.append(
                PaperAnalysis(
                    paper_id=str(raw_id or "unknown"),
                    title=str(raw_title or "Invalid paper record"),
                    status="failed",
                    error_message=f"Invalid paper record: {exc}",
                    caveat="Paper record failed validation before analysis.",
                )
            )
            continue

        try:
            results.append(analyze_paper(paper, llm_client=service))
        except Exception as exc:
            results.append(build_failed_analysis(paper, exc))

    return _summarize_batch(results)


async def analyze_papers_async(
    papers: Sequence[Paper | dict],
    *,
    llm_client: StructuredLLMClient | None = None,
    max_concurrency: int | None = None,
    max_papers: int | None = None,
) -> BatchAnalysisResult:
    """Analyze multiple papers concurrently with a semaphore limit."""
    if not papers:
        return _summarize_batch([])

    settings = AISettings.from_env(load_env_file=False)
    concurrency = max(1, max_concurrency if max_concurrency is not None else settings.max_concurrent_requests)
    limit = max_papers if max_papers is not None else settings.max_papers_to_analyze
    subset = list(papers)[:limit]
    service = llm_client or GeminiService()
    semaphore = asyncio.Semaphore(concurrency)

    async def _process_one(item: Paper | dict) -> PaperAnalysis:
        try:
            paper = item if isinstance(item, Paper) else Paper.model_validate(item)
        except Exception as exc:
            raw_id = item.get("id", "unknown") if isinstance(item, dict) else "unknown"
            raw_title = item.get("title", "Invalid paper record") if isinstance(item, dict) else "Invalid paper record"
            return PaperAnalysis(
                paper_id=str(raw_id or "unknown"),
                title=str(raw_title or "Invalid paper record"),
                status="failed",
                error_message=f"Invalid paper record: {exc}",
                caveat="Paper record failed validation before analysis.",
            )

        async with semaphore:
            try:
                return await analyze_paper_async(paper, llm_client=service)
            except Exception as exc:
                return build_failed_analysis(paper, exc)

    results = await asyncio.gather(*(_process_one(item) for item in subset))
    return _summarize_batch(list(results))
