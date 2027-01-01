"""Step 6 — Comparative Analysis.

Compares two or more successfully analyzed papers across 8 structured academic
dimensions while guarding against unsupported comparisons, incomparable metrics,
and fabricated gaps.
"""

from __future__ import annotations

from collections.abc import Sequence

from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.prompts import PAPER_COMPARATOR_SYSTEM_INSTRUCTION, build_paper_comparison_prompt
from ai.schemas import ComparisonDimension, PaperAnalysis, PaperComparison


def _split_analyses(analyses: Sequence[PaperAnalysis]) -> tuple[list[PaperAnalysis], list[str]]:
    valid: list[PaperAnalysis] = []
    excluded_ids: list[str] = []
    for item in analyses:
        if item.status == "success":
            valid.append(item)
        else:
            excluded_ids.append(item.paper_id)
    return valid, excluded_ids


def _build_insufficient_comparison(
    valid: list[PaperAnalysis],
    excluded_ids: list[str],
) -> PaperComparison:
    if len(valid) == 1:
        only = valid[0]
        return PaperComparison(
            compared_paper_ids=[only.paper_id],
            excluded_from_comparison_ids=excluded_ids,
            dimensions=[
                ComparisonDimension(
                    dimension="research_objectives",
                    comparison_status="insufficient_data",
                    summary=(
                        f"Only one paper ({only.paper_id}) was successfully analyzed; "
                        "cross-paper comparison requires at least two analyzed papers."
                    ),
                    cited_paper_ids=[only.paper_id],
                    unavailable_paper_ids=excluded_ids,
                    comparability_note="Add or analyze at least one more paper with an available abstract.",
                )
            ],
            cross_paper_observations=[
                f"Only one paper ({only.paper_id}) had sufficient data for analysis, so no cross-paper comparison could be performed."
            ],
            potential_research_directions=[],
            status="single_paper",
        )

    return PaperComparison(
        compared_paper_ids=[],
        excluded_from_comparison_ids=excluded_ids,
        dimensions=[],
        cross_paper_observations=[
            "No papers were successfully analyzed, so no comparative analysis could be generated."
        ],
        potential_research_directions=[],
        status="insufficient_papers",
    )


def _finalize_comparison(
    raw: PaperComparison,
    valid: list[PaperAnalysis],
    excluded_ids: list[str],
) -> PaperComparison:
    """Attach deterministic paper ID tracking regardless of model output."""
    return raw.model_copy(
        update={
            "compared_paper_ids": [a.paper_id for a in valid],
            "excluded_from_comparison_ids": excluded_ids,
            "status": "completed",
        }
    )


def compare_papers(
    analyses: Sequence[PaperAnalysis],
    *,
    llm_client: StructuredLLMClient | None = None,
) -> PaperComparison:
    """Compare successfully analyzed papers synchronously."""
    valid, excluded_ids = _split_analyses(analyses)
    if len(valid) < 2:
        return _build_insufficient_comparison(valid, excluded_ids)

    service = llm_client or GeminiService()
    prompt = build_paper_comparison_prompt(valid)
    comparison = service.generate_structured(
        prompt=prompt,
        system_instruction=PAPER_COMPARATOR_SYSTEM_INSTRUCTION,
        response_schema=PaperComparison,
    )
    return _finalize_comparison(comparison, valid, excluded_ids)


async def compare_papers_async(
    analyses: Sequence[PaperAnalysis],
    *,
    llm_client: StructuredLLMClient | None = None,
) -> PaperComparison:
    """Compare successfully analyzed papers asynchronously."""
    valid, excluded_ids = _split_analyses(analyses)
    if len(valid) < 2:
        return _build_insufficient_comparison(valid, excluded_ids)

    service = llm_client or GeminiService()
    prompt = build_paper_comparison_prompt(valid)
    comparison = await service.generate_structured_async(
        prompt=prompt,
        system_instruction=PAPER_COMPARATOR_SYSTEM_INSTRUCTION,
        response_schema=PaperComparison,
    )
    return _finalize_comparison(comparison, valid, excluded_ids)
