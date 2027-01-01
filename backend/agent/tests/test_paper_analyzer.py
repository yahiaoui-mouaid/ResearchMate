"""Tests for Step 4 — Individual Paper Analysis and GeminiService error handling."""

from __future__ import annotations

from types import SimpleNamespace

import pytest

from ai.config import AISettings
from ai.exceptions import (
    GeminiAPIError,
    GeminiRateLimitError,
    GeminiResponseValidationError,
)
from ai.gemini_service import GeminiService
from ai.paper_analyzer import analyze_paper, analyze_paper_async
from ai.schemas import NOT_AVAILABLE_TEXT, Paper, PaperAnalysisExtraction, ResearchPlan
from tests.conftest import MockLLMClient, make_default_extraction, make_default_plan


def test_analyze_paper_complete_abstract(sample_papers: list[Paper]) -> None:
    extraction = make_default_extraction()
    client = MockLLMClient(responses={PaperAnalysisExtraction: extraction})
    analysis = analyze_paper(sample_papers[0], llm_client=client)

    assert analysis.status == "success"
    assert analysis.analysis_basis == "abstract"
    assert analysis.paper_id == sample_papers[0].id
    assert analysis.doi == sample_papers[0].doi
    assert analysis.research_problem is not None
    assert analysis.research_problem.status == "reported"
    assert analysis.dataset is not None
    assert "SisFall" in analysis.dataset.value


def test_analyze_paper_missing_abstract_does_not_call_llm(sample_papers: list[Paper]) -> None:
    client = MockLLMClient(responses={PaperAnalysisExtraction: make_default_extraction()})
    analysis = analyze_paper(sample_papers[2], llm_client=client)

    assert analysis.status == "missing_abstract"
    assert analysis.summary is None
    assert analysis.dataset is not None
    assert analysis.dataset.status == "not_reported"
    assert analysis.dataset.value == NOT_AVAILABLE_TEXT
    assert len(client.calls) == 0


def test_analyze_paper_without_methodology_dataset_or_results() -> None:
    paper = Paper(
        id="https://openalex.org/W2001",
        title="Overview of Fall Detection Challenges",
        abstract="Fall detection for older adults remains an important healthcare problem.",
    )
    extraction = make_default_extraction(
        methodology=NOT_AVAILABLE_TEXT,
        dataset=NOT_AVAILABLE_TEXT,
        results=NOT_AVAILABLE_TEXT,
        limitations=NOT_AVAILABLE_TEXT,
        missing=["Methodology", "Dataset", "Numerical results", "Limitations"],
    )
    client = MockLLMClient(responses={PaperAnalysisExtraction: extraction})
    analysis = analyze_paper(paper, llm_client=client)

    assert analysis.status == "success"
    assert analysis.methodology is not None and analysis.methodology.status == "not_reported"
    assert analysis.dataset is not None and analysis.dataset.status == "not_reported"
    assert analysis.main_results is not None and analysis.main_results.status == "not_reported"
    assert analysis.dataset.evidence is None
    assert len(analysis.missing_information) == 4


def test_analyze_paper_propagates_invalid_response_and_api_errors(sample_papers: list[Paper]) -> None:
    bad_client = MockLLMClient(
        responses={PaperAnalysisExtraction: GeminiResponseValidationError("Malformed JSON")}
    )
    with pytest.raises(GeminiResponseValidationError):
        analyze_paper(sample_papers[0], llm_client=bad_client)

    api_client = MockLLMClient(
        responses={PaperAnalysisExtraction: GeminiAPIError("Service failed", status_code=503)}
    )
    with pytest.raises(GeminiAPIError):
        analyze_paper(sample_papers[0], llm_client=api_client)


@pytest.mark.asyncio
async def test_analyze_paper_async(sample_papers: list[Paper]) -> None:
    client = MockLLMClient(responses={PaperAnalysisExtraction: make_default_extraction()})
    analysis = await analyze_paper_async(sample_papers[0], llm_client=client)
    assert analysis.status == "success"


def test_gemini_service_validates_malformed_json_and_retries_429() -> None:
    class FakeInteractions:
        def __init__(self, outcomes: list[object]) -> None:
            self._outcomes = list(outcomes)
            self.calls = 0

        def create(self, **kwargs):  # noqa: ANN003
            self.calls += 1
            item = self._outcomes.pop(0)
            if isinstance(item, Exception):
                raise item
            return SimpleNamespace(output_text=item)

    class FakeRateLimit(Exception):
        status_code = 429

    valid_json = make_default_plan().model_dump_json()
    fake_api = FakeInteractions([FakeRateLimit("quota hit"), valid_json])
    raw_client = SimpleNamespace(interactions=fake_api)
    settings = AISettings(
        gemini_api_key="test-key-not-real",
        gemini_model="gemini-helium",
        max_retries=2,
        retry_base_delay_seconds=0.0,
    )
    service = GeminiService(settings, client=raw_client)
    result = service.generate_structured(
        prompt="test",
        system_instruction="sys",
        response_schema=ResearchPlan,
    )
    assert result.original_topic == "Fall Detection Using Deep Learning"
    assert fake_api.calls == 2

    # Malformed JSON raises GeminiResponseValidationError.
    bad_api = FakeInteractions(["{not valid json"])
    bad_service = GeminiService(settings, client=SimpleNamespace(interactions=bad_api))
    with pytest.raises(GeminiResponseValidationError):
        bad_service.generate_structured(
            prompt="test",
            system_instruction="sys",
            response_schema=ResearchPlan,
        )

    # Persistent 429 raises GeminiRateLimitError.
    limit_api = FakeInteractions([FakeRateLimit("limit"), FakeRateLimit("limit"), FakeRateLimit("limit")])
    limit_service = GeminiService(settings, client=SimpleNamespace(interactions=limit_api))
    with pytest.raises(GeminiRateLimitError):
        limit_service.generate_structured(
            prompt="test",
            system_instruction="sys",
            response_schema=ResearchPlan,
        )
