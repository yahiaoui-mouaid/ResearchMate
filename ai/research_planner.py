"""Step 1 — Research Planner.

Converts a user's research topic into a structured `ResearchPlan` that Mouaid's
backend can pass directly to OpenAlex. Does not make HTTP requests itself.
"""

from __future__ import annotations

from ai.exceptions import InvalidInputError
from ai.gemini_service import GeminiService, StructuredLLMClient
from ai.prompts import RESEARCH_PLANNER_SYSTEM_INSTRUCTION, build_research_plan_prompt
from ai.schemas import ResearchPlan, WorkflowOptions


def _validate_topic(topic: str) -> str:
    if not isinstance(topic, str) or not topic.strip():
        raise InvalidInputError("Research topic must be a non-empty string.")
    cleaned = topic.strip()
    if len(cleaned) < 3:
        raise InvalidInputError("Research topic is too short. Please provide a descriptive topic.")
    return cleaned


def _normalize_plan(plan: ResearchPlan, topic: str) -> ResearchPlan:
    """Guarantee original_topic matches user input and queries are deduplicated."""
    deduped_queries: list[str] = []
    seen: set[str] = set()
    for query in plan.suggested_search_queries:
        cleaned = query.strip()
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            deduped_queries.append(cleaned)
    if not deduped_queries:
        deduped_queries = [topic]

    return plan.model_copy(
        update={
            "original_topic": topic,
            "suggested_search_queries": deduped_queries,
        }
    )


def create_research_plan(
    topic: str,
    options: WorkflowOptions | None = None,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> ResearchPlan:
    """Generate a structured research plan synchronously."""
    cleaned_topic = _validate_topic(topic)
    service = llm_client or GeminiService()
    prompt = build_research_plan_prompt(
        cleaned_topic,
        year_from=options.year_from if options else None,
        year_to=options.year_to if options else None,
    )
    plan = service.generate_structured(
        prompt=prompt,
        system_instruction=RESEARCH_PLANNER_SYSTEM_INSTRUCTION,
        response_schema=ResearchPlan,
    )
    return _normalize_plan(plan, cleaned_topic)


async def create_research_plan_async(
    topic: str,
    options: WorkflowOptions | None = None,
    *,
    llm_client: StructuredLLMClient | None = None,
) -> ResearchPlan:
    """Generate a structured research plan asynchronously (for FastAPI routes)."""
    cleaned_topic = _validate_topic(topic)
    service = llm_client or GeminiService()
    prompt = build_research_plan_prompt(
        cleaned_topic,
        year_from=options.year_from if options else None,
        year_to=options.year_to if options else None,
    )
    plan = await service.generate_structured_async(
        prompt=prompt,
        system_instruction=RESEARCH_PLANNER_SYSTEM_INSTRUCTION,
        response_schema=ResearchPlan,
    )
    return _normalize_plan(plan, cleaned_topic)
