"""Tests for Step 7 — Research Report Generation and Deterministic References."""

from __future__ import annotations

from ai.report_generator import build_references, generate_report
from ai.schemas import (
    Paper,
    PaperAnalysis,
    PaperComparison,
    ReportNarrativeDraft,
)
from tests.conftest import MockLLMClient, make_default_comparison, make_default_report_draft


def test_generate_report_uses_deterministic_references_only(
    sample_papers: list[Paper],
    sample_analyses: list[PaperAnalysis],
) -> None:
    selected = sample_papers[:2]
    ids = [p.id for p in selected]
    comparison = make_default_comparison(ids)
    draft = make_default_report_draft(ids)
    client = MockLLMClient(responses={ReportNarrativeDraft: draft})

    report = generate_report(
        "Fall Detection Using Deep Learning",
        selected,
        sample_analyses,
        comparison,
        llm_client=client,
    )
    assert len(report.references) == 2
    assert {r.paper_id for r in report.references} == set(ids)
    assert "## 8. References" in report.markdown
    assert "## Important Caveats" in report.markdown
    assert "not a systematic literature review" in report.markdown.lower()


def test_build_references_handles_missing_doi_and_year() -> None:
    paper = Paper(
        id="https://openalex.org/W777",
        title="No DOI or Year Paper",
        authors=["Jane Doe"],
        publication_year=None,
        doi=None,
        paper_url="https://openalex.org/W777",
    )
    refs = build_references([paper])
    assert len(refs) == 1
    assert refs[0].doi is None
    assert "(n.d.)" in refs[0].formatted_citation
    assert "https://openalex.org/W777" in refs[0].formatted_citation


def test_generate_report_fallback_when_no_successful_analyses(sample_papers: list[Paper]) -> None:
    client = MockLLMClient(responses={ReportNarrativeDraft: make_default_report_draft([])})
    failed_analysis = PaperAnalysis(
        paper_id=sample_papers[2].id,
        title=sample_papers[2].title,
        status="missing_abstract",
    )
    comparison = PaperComparison(status="insufficient_papers")
    report = generate_report(
        "Fall Detection Using Deep Learning",
        [sample_papers[2]],
        [failed_analysis],
        comparison,
        llm_client=client,
    )
    assert len(client.calls) == 0
    assert len(report.references) == 1
    assert report.references[0].paper_id == sample_papers[2].id
    assert "no papers" in report.introduction.lower()
