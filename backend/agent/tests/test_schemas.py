"""Tests for Pydantic v2 schemas and data normalization."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from ai.schemas import Paper, WorkflowOptions


def test_paper_normalizes_empty_strings_and_authors() -> None:
    paper = Paper(
        id="  https://openalex.org/W999  ",
        title="  Sample Paper  ",
        authors=["  Alice  ", "", "Bob"],
        doi="   ",
        abstract="",
        paper_url="https://openalex.org/W999",
    )
    assert paper.id == "https://openalex.org/W999"
    assert paper.title == "Sample Paper"
    assert paper.authors == ["Alice", "Bob"]
    assert paper.doi is None
    assert paper.abstract is None
    assert paper.has_abstract() is False
    assert paper.preferred_url() == "https://openalex.org/W999"


def test_paper_requires_id_and_title() -> None:
    with pytest.raises(ValidationError):
        Paper(id="", title="Missing ID")
    with pytest.raises(ValidationError):
        Paper(id="W1", title="")


def test_paper_ignores_extra_openalex_fields() -> None:
    paper = Paper.model_validate(
        {
            "id": "W1",
            "title": "Extra Fields Paper",
            "unknown_backend_field": 123,
        }
    )
    assert paper.id == "W1"
    assert paper.authors == []


def test_workflow_options_bounds() -> None:
    opts = WorkflowOptions(max_papers_to_select=8, min_papers_to_select=5, year_from=2020, year_to=2026)
    assert opts.max_papers_to_select == 8
    with pytest.raises(ValidationError):
        WorkflowOptions(max_papers_to_select=0)
