"""Tests for Step 3 — Paper Selection and Relevance Scoring."""

from __future__ import annotations

from ai.paper_selector import select_relevant_papers
from ai.schemas import Paper, ResearchPlan


def test_selects_relevant_and_excludes_irrelevant(
    sample_papers: list[Paper],
    sample_plan: ResearchPlan,
) -> None:
    result = select_relevant_papers(sample_papers, sample_plan, max_papers=10)
    selected_ids = {p.id for p in result.selected_papers}
    excluded_ids = {p.id for p in result.excluded_papers}

    assert "https://openalex.org/W1001" in selected_ids
    assert "https://openalex.org/W1002" in selected_ids
    assert "https://openalex.org/W1004" in excluded_ids
    assert "not a systematic literature review" in result.scope_note.lower()


def test_removes_duplicates_and_skips_invalid_records(sample_plan: ResearchPlan) -> None:
    raw = [
        {
            "id": "https://openalex.org/W1",
            "title": "Deep Learning Fall Detection Model",
            "doi": "https://doi.org/10.1000/dup",
            "abstract": "Fall detection using deep learning CNN model.",
        },
        {
            "id": "https://openalex.org/W1",
            "title": "Deep Learning Fall Detection Model",
            "doi": "https://doi.org/10.1000/dup",
            "abstract": "Duplicate ID.",
        },
        {
            "id": "https://openalex.org/W2",
            "title": "Another Title With Same DOI",
            "doi": "https://doi.org/10.1000/dup",
            "abstract": "Duplicate DOI.",
        },
        {
            "title": "Missing ID Record",
        },
    ]
    result = select_relevant_papers(raw, sample_plan)
    assert result.duplicates_removed == 2
    assert result.invalid_records_skipped == 1
    assert len(result.selected_papers) == 1
    assert result.selected_papers[0].id == "https://openalex.org/W1"


def test_empty_retrieval_returns_empty_result(sample_plan: ResearchPlan) -> None:
    result = select_relevant_papers([], sample_plan)
    assert result.selected_papers == []
    assert result.excluded_papers == []
    assert result.duplicates_removed == 0
    assert result.invalid_records_skipped == 0


def test_respects_selection_limit(sample_plan: ResearchPlan) -> None:
    many = [
        Paper(
            id=f"https://openalex.org/W{i}",
            title=f"Fall Detection Using Deep Learning Study {i}",
            publication_year=2020 + (i % 6),
            abstract="Fall detection using deep learning CNN and LSTM networks.",
        )
        for i in range(12)
    ]
    result = select_relevant_papers(many, sample_plan, max_papers=5)
    assert len(result.selected_papers) == 5
    assert len(result.excluded_papers) == 7
    assert any("limit" in d.reason.lower() for d in result.decisions if not d.selected)


def test_manual_selected_paper_ids_mode(
    sample_papers: list[Paper],
    sample_plan: ResearchPlan,
) -> None:
    result = select_relevant_papers(
        sample_papers,
        sample_plan,
        selected_paper_ids=["https://openalex.org/W1002", "https://openalex.org/W1003"],
    )
    assert result.selection_mode == "manual_ids"
    assert [p.id for p in result.selected_papers] == [
        "https://openalex.org/W1002",
        "https://openalex.org/W1003",
    ]
