"""Tests for Step 6 — Comparative Analysis."""

from __future__ import annotations

import pytest

from ai.paper_comparator import compare_papers, compare_papers_async
from ai.schemas import PaperAnalysis, PaperComparison
from tests.conftest import MockLLMClient, make_default_comparison


def test_compare_multiple_papers_attaches_deterministic_ids(
    sample_analyses: list[PaperAnalysis],
) -> None:
    ids = [a.paper_id for a in sample_analyses]
    mock_output = make_default_comparison(["wrong-id-from-llm"])
    client = MockLLMClient(responses={PaperComparison: mock_output})

    result = compare_papers(sample_analyses, llm_client=client)
    assert result.status == "completed"
    assert result.compared_paper_ids == ids
    assert result.excluded_from_comparison_ids == []
    assert "not directly comparable" in result.comparability_warning.lower()


def test_compare_single_paper_skips_llm(sample_analyses: list[PaperAnalysis]) -> None:
    client = MockLLMClient(responses={PaperComparison: make_default_comparison([])})
    failed = sample_analyses[1].model_copy(update={"status": "missing_abstract"})
    result = compare_papers([sample_analyses[0], failed], llm_client=client)

    assert result.status == "single_paper"
    assert result.compared_paper_ids == [sample_analyses[0].paper_id]
    assert result.excluded_from_comparison_ids == [failed.paper_id]
    assert len(client.calls) == 0


def test_compare_zero_papers_returns_insufficient() -> None:
    client = MockLLMClient(responses={PaperComparison: make_default_comparison([])})
    result = compare_papers([], llm_client=client)
    assert result.status == "insufficient_papers"
    assert result.compared_paper_ids == []
    assert len(client.calls) == 0


@pytest.mark.asyncio
async def test_compare_papers_async(sample_analyses: list[PaperAnalysis]) -> None:
    ids = [a.paper_id for a in sample_analyses]
    client = MockLLMClient(responses={PaperComparison: make_default_comparison(ids)})
    result = await compare_papers_async(sample_analyses, llm_client=client)
    assert result.status == "completed"
    assert result.compared_paper_ids == ids
