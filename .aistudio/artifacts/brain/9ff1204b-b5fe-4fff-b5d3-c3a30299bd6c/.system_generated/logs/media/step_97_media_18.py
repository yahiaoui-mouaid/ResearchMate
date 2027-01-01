"""End-to-end offline integration tests for the complete ResearchMate agent workflow."""

from __future__ import annotations

import pytest

from ai.agent_workflow import run_research_workflow, run_research_workflow_async
from ai.exceptions import GeminiAPIError, InvalidInputError, SearchProviderError
from ai.schemas import (
    Paper,
    PaperAnalysisExtraction,
    PaperComparison,
    ReportNarrativeDraft,
    ResearchPlan,
    WorkflowOptions,
)
from tests.conftest import (
    MockLLMClient,
    make_default_comparison,
    make_default_extraction,
    make_default_plan,
    make_default_report_draft,
)


def _make_full_mock_client() -> MockLLMClient:
    def handler(schema, prompt, sys_inst):  # noqa: ANN001
        if schema is ResearchPlan:
            return make_default_plan()
        if schema is PaperAnalysisExtraction:
            return make_default_extraction()
        if schema is PaperComparison:
            return make_default_comparison(["https://openalex.org/W1001", "https://openalex.org/W1002"])
        if schema is ReportNarrativeDraft:
            return make_default_report_draft(["https://openalex.org/W1001", "https://openalex.org/W1002"])
        raise AssertionError(f"Unexpected schema: {schema}")

    return MockLLMClient(handler=handler)


def test_complete_successful_workflow(sample_papers: list[Paper]) -> None:
    client = _make_full_mock_client()
    result = run_research_workflow(
        "Fall Detection Using Deep Learning",
        lambda plan: sample_papers,
        options=WorkflowOptions(max_papers_to_select=5),
        llm_client=client,
    )
    assert result.status == "completed_with_warnings"  # W1003 has missing abstract
    assert result.retrieved_paper_count == 4
    assert result.batch_analysis.succeeded_count >= 2
    assert result.batch_analysis.missing_abstract_count == 1
    assert result.comparison.status == "completed"
    assert len(result.report.references) == len(result.selection.selected_papers)
    assert [step.step for step in result.trace] == [
        "research_planning",
        "paper_retrieval",
        "paper_selection",
        "paper_analysis",
        "paper_comparison",
        "report_generation",
    ]


def test_workflow_empty_search_results() -> None:
    client = _make_full_mock_client()
    result = run_research_workflow(
        "Fall Detection Using Deep Learning",
        lambda plan: [],
        llm_client=client,
    )
    assert result.status == "no_papers_found"
    assert result.retrieved_paper_count == 0
    assert result.comparison.status == "insufficient_papers"
    assert len(result.report.references) == 0


def test_workflow_partial_analysis_failure(sample_papers: list[Paper]) -> None:
    def handler(schema, prompt, sys_inst):  # noqa: ANN001
        if schema is ResearchPlan:
            return make_default_plan()
        if schema is PaperAnalysisExtraction:
            if "W1002" in prompt:
                raise GeminiAPIError("API timeout", status_code=504)
            return make_default_extraction()
        if schema is PaperComparison:
            return make_default_comparison(["https://openalex.org/W1001"])
        if schema is ReportNarrativeDraft:
            return make_default_report_draft(["https://openalex.org/W1001"])
        raise AssertionError(f"Unexpected schema: {schema}")

    client = MockLLMClient(handler=handler)
    result = run_research_workflow(
        "Fall Detection Using Deep Learning",
        lambda plan: sample_papers[:2],
        llm_client=client,
    )
    assert result.status == "completed_with_warnings"
    assert result.batch_analysis.succeeded_count == 1
    assert result.batch_analysis.failed_count == 1
    assert result.comparison.status == "single_paper"


def test_workflow_search_provider_failure() -> None:
    def failing_provider(plan):  # noqa: ANN001
        raise RuntimeError("OpenAlex timeout")

    with pytest.raises(SearchProviderError):
        run_research_workflow(
            "Fall Detection Using Deep Learning",
            failing_provider,
            llm_client=_make_full_mock_client(),
        )


def test_workflow_invalid_topic_and_planner_gemini_failure() -> None:
    with pytest.raises(InvalidInputError):
        run_research_workflow("", lambda plan: [], llm_client=_make_full_mock_client())

    failing_llm = MockLLMClient(
        responses={ResearchPlan: GeminiAPIError("Auth failed", status_code=401)}
    )
    with pytest.raises(GeminiAPIError):
        run_research_workflow(
            "Fall Detection Using Deep Learning",
            lambda plan: [],
            llm_client=failing_llm,
        )


@pytest.mark.asyncio
async def test_workflow_async_with_async_provider(sample_papers: list[Paper]) -> None:
    async def async_provider(plan):  # noqa: ANN001
        return sample_papers[:2]

    result = await run_research_workflow_async(
        "Fall Detection Using Deep Learning",
        async_provider,
        llm_client=_make_full_mock_client(),
    )
    assert result.status == "completed"
    assert result.batch_analysis.succeeded_count == 2
    assert result.comparison.status == "completed"
    assert len(result.report.references) == 2
