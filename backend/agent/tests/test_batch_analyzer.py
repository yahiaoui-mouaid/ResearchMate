"""Tests for Step 5 — Multiple Paper Analysis (Batch Analyzer)."""

from __future__ import annotations

import pytest

from ai.batch_analyzer import analyze_papers, analyze_papers_async
from ai.exceptions import GeminiAPIError
from ai.schemas import Paper, PaperAnalysisExtraction
from tests.conftest import MockLLMClient, make_default_extraction


def test_batch_analyzer_isolates_failures_and_missing_abstracts(sample_papers: list[Paper]) -> None:
    def handler(schema, prompt, sys_inst):  # noqa: ANN001
        if "W1002" in prompt:
            raise GeminiAPIError("Transient failure on W1002", status_code=500)
        return make_default_extraction()

    client = MockLLMClient(handler=handler)
    batch = analyze_papers(sample_papers[:3], llm_client=client)

    assert batch.total_papers == 3
    assert batch.succeeded_paper_ids == ["https://openalex.org/W1001"]
    assert batch.failed_paper_ids == ["https://openalex.org/W1002"]
    assert batch.missing_abstract_paper_ids == ["https://openalex.org/W1003"]
    assert batch.succeeded_count == 1
    assert batch.failed_count == 1
    assert batch.missing_abstract_count == 1


@pytest.mark.asyncio
async def test_batch_analyzer_async_respects_empty_and_success(sample_papers: list[Paper]) -> None:
    client = MockLLMClient(responses={PaperAnalysisExtraction: make_default_extraction()})
    empty_batch = await analyze_papers_async([], llm_client=client)
    assert empty_batch.total_papers == 0

    batch = await analyze_papers_async(sample_papers[:2], llm_client=client, max_concurrency=2)
    assert batch.total_papers == 2
    assert batch.succeeded_count == 2
