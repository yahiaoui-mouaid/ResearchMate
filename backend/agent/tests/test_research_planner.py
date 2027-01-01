"""Tests for Step 1 — Research Planner."""

from __future__ import annotations

import pytest

from ai.exceptions import InvalidInputError
from ai.research_planner import create_research_plan, create_research_plan_async
from ai.schemas import ResearchPlan, WorkflowOptions
from tests.conftest import MockLLMClient, make_default_plan


def test_create_research_plan_preserves_topic_and_dedupes_queries() -> None:
    raw_plan = make_default_plan("Different casing").model_copy(
        update={
            "suggested_search_queries": [
                "fall detection deep learning",
                "Fall Detection Deep Learning",
                "CNN LSTM fall detection",
            ]
        }
    )
    client = MockLLMClient(responses={ResearchPlan: raw_plan})
    plan = create_research_plan(
        "  Fall Detection Using Deep Learning  ",
        options=WorkflowOptions(year_from=2021, year_to=2025),
        llm_client=client,
    )
    assert plan.original_topic == "Fall Detection Using Deep Learning"
    assert plan.suggested_search_queries == [
        "fall detection deep learning",
        "CNN LSTM fall detection",
    ]
    assert "2021" in client.calls[0]["prompt"]
    assert "2025" in client.calls[0]["prompt"]


@pytest.mark.parametrize("bad_topic", ["", "   ", "AI"])
def test_create_research_plan_rejects_invalid_topics(bad_topic: str) -> None:
    client = MockLLMClient(responses={ResearchPlan: make_default_plan()})
    with pytest.raises(InvalidInputError):
        create_research_plan(bad_topic, llm_client=client)


@pytest.mark.asyncio
async def test_create_research_plan_async() -> None:
    client = MockLLMClient(responses={ResearchPlan: make_default_plan()})
    plan = await create_research_plan_async("Fall Detection Using Deep Learning", llm_client=client)
    assert plan.original_topic == "Fall Detection Using Deep Learning"
    assert len(plan.suggested_search_queries) >= 1
