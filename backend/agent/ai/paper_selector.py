"""Step 3 — Paper Selection and Relevance Scoring.

Deterministically validates incoming paper records, removes duplicates, scores
relevance against the `ResearchPlan` (without treating citation counts as proof
of quality), supports manual paper ID selection from the frontend, and returns
an explainable `PaperSelectionResult`.
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from typing import Any

from pydantic import ValidationError

from ai.schemas import Paper, PaperSelectionDecision, PaperSelectionResult, ResearchPlan


_WORD_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> set[str]:
    return {tok for tok in _WORD_RE.findall(text.lower()) if len(tok) >= 2}


def _normalize_title_key(title: str) -> str:
    return " ".join(_WORD_RE.findall(title.lower()))


def _dedupe_terms(terms: Sequence[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for term in terms:
        cleaned = term.strip()
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            result.append(cleaned)
    return result


def _validate_papers(
    papers: Sequence[Paper | dict[str, Any]],
) -> tuple[list[Paper], int, list[PaperSelectionDecision]]:
    valid: list[Paper] = []
    invalid_count = 0
    invalid_decisions: list[PaperSelectionDecision] = []

    for item in papers:
        if isinstance(item, Paper):
            valid.append(item)
            continue
        try:
            valid.append(Paper.model_validate(item))
        except ValidationError as exc:
            invalid_count += 1
            raw_id = item.get("id") if isinstance(item, dict) else None
            raw_title = item.get("title") if isinstance(item, dict) else ""
            invalid_decisions.append(
                PaperSelectionDecision(
                    paper_id=str(raw_id) if raw_id else None,
                    title=str(raw_title or ""),
                    selected=False,
                    relevance_score=0.0,
                    matched_terms=[],
                    reason=f"Skipped invalid paper record ({exc.error_count()} validation error(s)).",
                    has_abstract=False,
                )
            )
    return valid, invalid_count, invalid_decisions


def _deduplicate_papers(
    papers: list[Paper],
) -> tuple[list[Paper], int, list[PaperSelectionDecision]]:
    unique: list[Paper] = []
    seen_ids: set[str] = set()
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()
    dup_decisions: list[PaperSelectionDecision] = []
    duplicates_removed = 0

    for paper in papers:
        id_key = paper.id.strip().lower()
        doi_key = paper.doi.strip().lower() if paper.doi else None
        title_key = _normalize_title_key(paper.title)

        is_dup = (
            id_key in seen_ids
            or (doi_key is not None and doi_key in seen_dois)
            or (bool(title_key) and title_key in seen_titles)
        )
        if is_dup:
            duplicates_removed += 1
            dup_decisions.append(
                PaperSelectionDecision(
                    paper_id=paper.id,
                    title=paper.title,
                    selected=False,
                    relevance_score=0.0,
                    matched_terms=[],
                    reason="Excluded as a duplicate paper (matching ID, DOI, or normalized title).",
                    has_abstract=paper.has_abstract(),
                )
            )
            continue

        seen_ids.add(id_key)
        if doi_key:
            seen_dois.add(doi_key)
        if title_key:
            seen_titles.add(title_key)
        unique.append(paper)

    return unique, duplicates_removed, dup_decisions


def _score_paper_relevance(
    paper: Paper,
    plan: ResearchPlan,
    *,
    year_from: int | None,
    year_to: int | None,
) -> tuple[float, list[str], bool]:
    """Compute an explainable relevance score in [0.0, 1.0].

    Weights:
    - Main keywords match (title weighted higher than abstract): up to 0.60
    - Alternative terms / synonyms match: up to 0.25
    - Abstract availability bonus (needed for MVP analysis): 0.10
    - Publication year within optional requested range: 0.05
    """
    title_lower = paper.title.lower()
    abstract_lower = (paper.abstract or "").lower()
    combined_lower = f"{title_lower} {abstract_lower}"
    combined_tokens = _tokenize(combined_lower)

    main_terms = _dedupe_terms(plan.main_keywords or [plan.original_topic])
    alt_terms = _dedupe_terms(plan.alternative_terms)

    matched_terms: list[str] = []
    main_hits = 0.0
    for term in main_terms:
        t_low = term.lower()
        t_tokens = _tokenize(term)
        if t_low in title_lower:
            main_hits += 1.0
            matched_terms.append(term)
        elif t_low in abstract_lower:
            main_hits += 0.75
            matched_terms.append(term)
        elif t_tokens and t_tokens.issubset(combined_tokens):
            main_hits += 0.6
            matched_terms.append(term)

    alt_hits = 0.0
    for term in alt_terms:
        t_low = term.lower()
        if t_low in title_lower or t_low in abstract_lower:
            alt_hits += 1.0
            if term not in matched_terms:
                matched_terms.append(term)

    main_score = 0.60 * min(1.0, main_hits / max(len(main_terms), 1))
    alt_score = 0.25 * min(1.0, alt_hits / max(min(len(alt_terms), 4), 1)) if alt_terms else 0.0
    abstract_score = 0.10 if paper.has_abstract() else 0.0

    in_year_range = True
    if year_from is not None and (paper.publication_year is None or paper.publication_year < year_from):
        in_year_range = False
    if year_to is not None and (paper.publication_year is None or paper.publication_year > year_to):
        in_year_range = False

    year_score = 0.05 if (year_from is not None or year_to is not None) and in_year_range else 0.0
    if not in_year_range:
        # Keep the score transparent rather than silently dropping unless strictly zero-match.
        pass

    total = round(min(1.0, main_score + alt_score + abstract_score + year_score), 3)
    return total, matched_terms, in_year_range


def select_relevant_papers(
    papers: Sequence[Paper | dict[str, Any]],
    plan: ResearchPlan,
    *,
    max_papers: int = 10,
    selected_paper_ids: Sequence[str] | None = None,
    year_from: int | None = None,
    year_to: int | None = None,
    min_relevance_score: float = 0.15,
) -> PaperSelectionResult:
    """Validate, deduplicate, rank, and select a manageable set of papers (5-10)."""
    valid_papers, invalid_count, decisions = _validate_papers(papers)
    unique_papers, duplicates_removed, dup_decisions = _deduplicate_papers(valid_papers)
    decisions.extend(dup_decisions)

    if not unique_papers:
        return PaperSelectionResult(
            selected_papers=[],
            excluded_papers=[],
            decisions=decisions,
            duplicates_removed=duplicates_removed,
            invalid_records_skipped=invalid_count,
            selection_mode="manual_ids" if selected_paper_ids is not None else "automatic",
        )

    # Manual selection mode (user checked specific papers in Sara's UI).
    if selected_paper_ids is not None:
        wanted = {pid.strip() for pid in selected_paper_ids if pid and pid.strip()}
        selected: list[Paper] = []
        excluded: list[Paper] = []
        for paper in unique_papers:
            score, matched, _ = _score_paper_relevance(
                paper, plan, year_from=year_from, year_to=year_to
            )
            if paper.id in wanted:
                selected.append(paper)
                reason = "Manually selected by the user."
                if not paper.has_abstract():
                    reason += " Warning: abstract is missing."
                decisions.append(
                    PaperSelectionDecision(
                        paper_id=paper.id,
                        title=paper.title,
                        selected=True,
                        relevance_score=score,
                        matched_terms=matched,
                        reason=reason,
                        has_abstract=paper.has_abstract(),
                    )
                )
            else:
                excluded.append(paper)
                decisions.append(
                    PaperSelectionDecision(
                        paper_id=paper.id,
                        title=paper.title,
                        selected=False,
                        relevance_score=score,
                        matched_terms=matched,
                        reason="Not included in the user's manually selected paper IDs.",
                        has_abstract=paper.has_abstract(),
                    )
                )
        return PaperSelectionResult(
            selected_papers=selected[:max_papers],
            excluded_papers=excluded + selected[max_papers:],
            decisions=decisions,
            duplicates_removed=duplicates_removed,
            invalid_records_skipped=invalid_count,
            selection_mode="manual_ids",
        )

    # Automatic explainable ranking mode.
    scored_candidates: list[tuple[Paper, float, list[str], bool]] = []
    for paper in unique_papers:
        score, matched, in_year_range = _score_paper_relevance(
            paper, plan, year_from=year_from, year_to=year_to
        )
        scored_candidates.append((paper, score, matched, in_year_range))

    # Sort by: in requested year range, relevance score, has abstract, recency (year).
    scored_candidates.sort(
        key=lambda item: (
            item[3],
            item[1],
            item[0].has_abstract(),
            item[0].publication_year or 0,
        ),
        reverse=True,
    )

    selected = []
    excluded = []
    for paper, score, matched, in_year_range in scored_candidates:
        passes_threshold = score >= min_relevance_score and bool(matched)
        if not in_year_range:
            excluded.append(paper)
            decisions.append(
                PaperSelectionDecision(
                    paper_id=paper.id,
                    title=paper.title,
                    selected=False,
                    relevance_score=score,
                    matched_terms=matched,
                    reason=(
                        f"Excluded: publication year ({paper.publication_year or 'unknown'}) "
                        f"is outside requested range ({year_from or 'any'}-{year_to or 'present'})."
                    ),
                    has_abstract=paper.has_abstract(),
                )
            )
        elif not passes_threshold:
            excluded.append(paper)
            decisions.append(
                PaperSelectionDecision(
                    paper_id=paper.id,
                    title=paper.title,
                    selected=False,
                    relevance_score=score,
                    matched_terms=matched,
                    reason=(
                        f"Excluded due to low relevance score ({score:.2f} < {min_relevance_score:.2f}) "
                        "or no matching topic keywords."
                    ),
                    has_abstract=paper.has_abstract(),
                )
            )
        elif len(selected) >= max_papers:
            excluded.append(paper)
            decisions.append(
                PaperSelectionDecision(
                    paper_id=paper.id,
                    title=paper.title,
                    selected=False,
                    relevance_score=score,
                    matched_terms=matched,
                    reason=f"Excluded because the selection limit ({max_papers} papers) was reached.",
                    has_abstract=paper.has_abstract(),
                )
            )
        else:
            selected.append(paper)
            terms_preview = ", ".join(matched[:4])
            reason = f"Selected (relevance score {score:.2f}; matched: {terms_preview})."
            if not paper.has_abstract():
                reason += " Note: abstract is missing and cannot be analyzed from an abstract."
            decisions.append(
                PaperSelectionDecision(
                    paper_id=paper.id,
                    title=paper.title,
                    selected=True,
                    relevance_score=score,
                    matched_terms=matched,
                    reason=reason,
                    has_abstract=paper.has_abstract(),
                )
            )

    return PaperSelectionResult(
        selected_papers=selected,
        excluded_papers=excluded,
        decisions=decisions,
        duplicates_removed=duplicates_removed,
        invalid_records_skipped=invalid_count,
        selection_mode="automatic",
    )
