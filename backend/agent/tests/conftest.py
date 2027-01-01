"""Shared fixtures and offline test doubles for ResearchMate AI tests."""

from __future__ import annotations

import sys
from collections.abc import Callable
from pathlib import Path
from typing import Any, TypeVar

import pytest
from pydantic import BaseModel

_AGENT_DIR = Path(__file__).resolve().parent.parent
if str(_AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(_AGENT_DIR))

from ai.schemas import (
    ComparisonDimension,
    ExtractedField,
    NOT_AVAILABLE_TEXT,
    Paper,
    PaperAnalysis,
    PaperAnalysisExtraction,
    PaperComparison,
    ReportNarrativeDraft,
    ResearchPlan,
)

T = TypeVar("T", bound=BaseModel)


class MockLLMClient:
    """Offline double implementing `StructuredLLMClient`."""

    def __init__(
        self,
        handler: Callable[[type[BaseModel], str, str], BaseModel] | None = None,
        *,
        responses: dict[type[BaseModel], BaseModel | Exception] | None = None,
    ) -> None:
        self.handler = handler
        self.responses = responses or {}
        self.calls: list[dict[str, Any]] = []

    def generate_structured(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        self.calls.append(
            {
                "prompt": prompt,
                "system_instruction": system_instruction,
                "response_schema": response_schema,
                "temperature": temperature,
            }
        )
        if self.handler is not None:
            return self.handler(response_schema, prompt, system_instruction)  # type: ignore[return-value]
        item = self.responses[response_schema]
        if isinstance(item, Exception):
            raise item
        return item  # type: ignore[return-value]

    async def generate_structured_async(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        return self.generate_structured(
            prompt=prompt,
            system_instruction=system_instruction,
            response_schema=response_schema,
            temperature=temperature,
        )


def make_default_plan(topic: str = "Fall Detection Using Deep Learning") -> ResearchPlan:
    return ResearchPlan(
        original_topic=topic,
        interpreted_research_question="What deep learning approaches and datasets are used for automated fall detection?",
        main_keywords=["fall detection", "deep learning", "CNN", "LSTM"],
        alternative_terms=["wearable sensors", "elderly monitoring", "vision-based fall"],
        suggested_search_queries=[
            "fall detection deep learning",
            "deep learning elderly fall recognition wearable",
            "CNN LSTM fall detection dataset",
        ],
        inclusion_criteria=["Focuses on automated fall detection using deep learning."],
        exclusion_criteria=["Purely medical fall-prevention advice without ML/DL."],
        aspects_to_investigate=["methodologies", "datasets", "evaluation metrics", "limitations"],
        suggested_analysis_focus="Compare model architectures, sensor/vision datasets, and reported limitations.",
    )


def make_default_extraction(
    *,
    methodology: str = "CNN-LSTM hybrid architecture",
    dataset: str = "SisFall dataset",
    results: str = "Reported 97.4% accuracy on SisFall test split.",
    limitations: str = "Evaluated only on simulated falls from young volunteers.",
    missing: list[str] | None = None,
) -> PaperAnalysisExtraction:
    return PaperAnalysisExtraction(
        summary="This paper investigates automated fall detection using deep learning and evaluates it on public benchmark data.",
        research_problem=ExtractedField(
            value="Detecting human falls accurately for elderly safety monitoring.",
            status="reported",
            evidence="accurately detect human falls in elderly monitoring",
        ),
        methodology=ExtractedField(
            value=methodology,
            status="reported" if methodology != NOT_AVAILABLE_TEXT else "not_reported",
            evidence=methodology[:40] if methodology != NOT_AVAILABLE_TEXT else None,
        ),
        dataset=ExtractedField(
            value=dataset,
            status="reported" if dataset != NOT_AVAILABLE_TEXT else "not_reported",
            evidence=dataset[:40] if dataset != NOT_AVAILABLE_TEXT else None,
        ),
        main_results=ExtractedField(
            value=results,
            status="reported" if results != NOT_AVAILABLE_TEXT else "not_reported",
            evidence=results[:40] if results != NOT_AVAILABLE_TEXT else None,
        ),
        limitations=ExtractedField(
            value=limitations,
            status="reported" if limitations != NOT_AVAILABLE_TEXT else "not_reported",
            evidence=limitations[:40] if limitations != NOT_AVAILABLE_TEXT else None,
        ),
        key_contributions=ExtractedField(
            value="Lightweight deep learning pipeline suitable for real-time monitoring.",
            status="reported",
            evidence="lightweight deep learning pipeline",
        ),
        missing_information=missing if missing is not None else ["Exact hyperparameter settings require full text."],
    )


def make_default_comparison(ids: list[str]) -> PaperComparison:
    return PaperComparison(
        compared_paper_ids=ids,
        dimensions=[
            ComparisonDimension(
                dimension="methodologies",
                comparison_status="comparable",
                summary=f"Papers ({', '.join(ids)}) apply sequence and convolutional deep learning models.",
                cited_paper_ids=ids,
                unavailable_paper_ids=[],
                comparability_note="Abstracts omit several training details.",
            ),
            ComparisonDimension(
                dimension="datasets",
                comparison_status="partially_comparable",
                summary=f"Some studies share SisFall while others use camera datasets ({', '.join(ids)}).",
                cited_paper_ids=ids,
                unavailable_paper_ids=[],
                comparability_note="Cross-dataset accuracy values are not directly comparable.",
            ),
        ],
        similarities=["All selected papers target automated elderly fall detection."],
        methodological_differences=["Some combine CNN and LSTM while others use transformer encoders."],
        dataset_differences=["Wearable accelerometer datasets versus RGB video datasets."],
        findings_differences=["Metrics are reported on different splits and tasks."],
        strengths_and_limitations=["Simulated volunteer falls are common across the abstracts."],
        cross_paper_observations=["Abstract-level reporting limits strict reproducibility."],
        potential_research_directions=[
            "Evaluating models on real-world elderly fall data could be explored based on these selected papers."
        ],
        status="completed",
    )


def make_default_report_draft(ids: list[str]) -> ReportNarrativeDraft:
    refs = ", ".join(ids)
    return ReportNarrativeDraft(
        introduction=f"This exploratory overview examines recent deep learning fall detection papers ({refs}).",
        methodological_comparison=f"The selected papers employ CNN, LSTM, and transformer pipelines ({refs}).",
        dataset_comparison=f"SisFall and vision-based benchmarks appear across the selected studies ({refs}).",
        key_findings=[f"High accuracy is reported on benchmark splits, though datasets differ ({refs})."],
        research_challenges_and_limitations=[
            f"Reliance on simulated falls and missing hyperparameters in abstracts ({refs})."
        ],
        potential_research_directions=[
            "Possible direction: testing generalization on real-world non-simulated elderly fall data."
        ],
    )


@pytest.fixture
def sample_plan() -> ResearchPlan:
    return make_default_plan()


@pytest.fixture
def sample_papers() -> list[Paper]:
    return [
        Paper(
            id="https://openalex.org/W1001",
            title="Fall Detection Using Deep Learning and CNN-LSTM Networks",
            authors=["Alice Smith", "Bob Jones"],
            publication_year=2024,
            doi="https://doi.org/10.1000/fall.2024.1",
            abstract=(
                "We propose a CNN-LSTM hybrid model to accurately detect human falls in elderly "
                "monitoring using wearable accelerometer signals from the SisFall dataset. "
                "Experiments report 97.4% accuracy, though data consists only of simulated falls."
            ),
            paper_url="https://openalex.org/W1001",
            open_access_url="https://example.org/w1001.pdf",
            cited_by_count=25,
        ),
        Paper(
            id="https://openalex.org/W1002",
            title="Vision-Based Elderly Fall Detection with Transformer Encoders",
            authors=["Carol Lee"],
            publication_year=2023,
            doi="https://doi.org/10.1000/fall.2023.2",
            abstract=(
                "This study investigates vision-based fall detection using deep learning transformer "
                "encoders on the UR Fall Detection dataset. The approach achieves 95.1% F1-score "
                "but notes sensitivity to poor lighting conditions."
            ),
            paper_url="https://openalex.org/W1002",
            cited_by_count=18,
        ),
        Paper(
            id="https://openalex.org/W1003",
            title="Wearable Sensor Fall Detection with Missing Abstract Example",
            authors=["David Kim"],
            publication_year=2022,
            doi=None,
            abstract=None,
            paper_url="https://openalex.org/W1003",
            cited_by_count=5,
        ),
        Paper(
            id="https://openalex.org/W1004",
            title="Agricultural Soil Nitrogen Estimation via Satellite Imagery",
            authors=["Eva Green"],
            publication_year=2024,
            doi="https://doi.org/10.1000/soil.2024.4",
            abstract="A remote sensing method for estimating soil nitrogen across wheat fields.",
            paper_url="https://openalex.org/W1004",
            cited_by_count=40,
        ),
    ]


@pytest.fixture
def sample_analyses(sample_papers: list[Paper]) -> list[PaperAnalysis]:
    ext1 = make_default_extraction()
    ext2 = make_default_extraction(
        methodology="Transformer encoder on video pose sequences",
        dataset="UR Fall Detection dataset",
        results="Reported 95.1% F1-score.",
        limitations="Sensitive to poor lighting conditions.",
    )
    return [
        PaperAnalysis(
            paper_id=sample_papers[0].id,
            title=sample_papers[0].title,
            authors=sample_papers[0].authors,
            publication_year=sample_papers[0].publication_year,
            doi=sample_papers[0].doi,
            paper_url=sample_papers[0].paper_url,
            open_access_url=sample_papers[0].open_access_url,
            analysis_basis="abstract",
            status="success",
            summary=ext1.summary,
            research_problem=ext1.research_problem,
            methodology=ext1.methodology,
            dataset=ext1.dataset,
            main_results=ext1.main_results,
            limitations=ext1.limitations,
            key_contributions=ext1.key_contributions,
            missing_information=ext1.missing_information,
        ),
        PaperAnalysis(
            paper_id=sample_papers[1].id,
            title=sample_papers[1].title,
            authors=sample_papers[1].authors,
            publication_year=sample_papers[1].publication_year,
            doi=sample_papers[1].doi,
            paper_url=sample_papers[1].paper_url,
            analysis_basis="abstract",
            status="success",
            summary=ext2.summary,
            research_problem=ext2.research_problem,
            methodology=ext2.methodology,
            dataset=ext2.dataset,
            main_results=ext2.main_results,
            limitations=ext2.limitations,
            key_contributions=ext2.key_contributions,
            missing_information=ext2.missing_information,
        ),
    ]
