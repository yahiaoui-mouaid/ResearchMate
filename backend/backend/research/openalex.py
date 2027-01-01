"""OpenAlex Works API client returning records compatible with the Python AI Agent."""

from __future__ import annotations

import os
from typing import Any

import requests

OPENALEX_WORKS_URL = "https://api.openalex.org/works"
REQUEST_TIMEOUT_SECONDS = 20

FIELD_TO_CONCEPT: dict[str, str] = {
    "Machine Learning": "machine learning",
    "Natural Language Processing": "natural language processing",
    "Computer Vision": "computer vision",
    "Healthcare": "medicine",
    "Climate": "climate change",
    "Education": "education",
    "Cybersecurity": "computer security",
    "Robotics": "robotics",
}


class OpenAlexError(RuntimeError):
    """Raised when the OpenAlex API rejects or fails a search request."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


def reconstruct_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    """Rebuild plain-text abstract from OpenAlex abstract_inverted_index."""
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    positions: list[tuple[int, str]] = []
    for word, indices in inverted_index.items():
        if isinstance(indices, list):
            for idx in indices:
                if isinstance(idx, int):
                    positions.append((idx, str(word)))
    if not positions:
        return ""
    positions.sort(key=lambda item: item[0])
    return " ".join(word for _, word in positions)


def _format_paper_type(work_type: str | None) -> str:
    if work_type == "article":
        return "Journal Article"
    if work_type in ("proceedings-article", "conference-paper"):
        return "Conference Paper"
    return "Preprint"


def _extract_venue(work: dict[str, Any]) -> str:
    primary = work.get("primary_location") or {}
    source = primary.get("source") or {}
    display_name = source.get("display_name")
    if isinstance(display_name, str) and display_name.strip():
        return display_name.strip()
    return "OpenAlex Indexed"


def _extract_field(work: dict[str, Any], fallback: str = "") -> str:
    primary_topic = work.get("primary_topic") or {}
    topic_name = primary_topic.get("display_name")
    if isinstance(topic_name, str) and topic_name.strip():
        return topic_name.strip()
    concepts = work.get("concepts") or []
    if isinstance(concepts, list) and concepts:
        top = concepts[0] or {}
        name = top.get("display_name")
        if isinstance(name, str) and name.strip():
            return name.strip()
    return fallback or "Interdisciplinary Research"


def map_work_to_frontend_paper(work: dict[str, Any], field_fallback: str = "") -> dict[str, Any]:
    """Map an OpenAlex work record to the React frontend Paper payload."""
    authorships = work.get("authorships") or []
    author_names = [
        str((a.get("author") or {}).get("display_name", "")).strip()
        for a in authorships
        if isinstance(a, dict)
    ]
    author_names = [name for name in author_names if name]

    abstract = reconstruct_abstract(work.get("abstract_inverted_index"))
    short_summary = (
        f"{abstract[:240].rstrip()}..."
        if len(abstract) > 240
        else (abstract or "No abstract provided in OpenAlex metadata.")
    )

    doi_raw = work.get("doi")
    doi = str(doi_raw).replace("https://doi.org/", "").strip() if doi_raw else ""

    open_access = work.get("open_access") or {}
    primary_location = work.get("primary_location") or {}
    open_access_url = (
        open_access.get("oa_url")
        or primary_location.get("pdf_url")
        or primary_location.get("landing_page_url")
        or None
    )

    return {
        "openAlexId": work.get("id") or "",
        "title": (work.get("display_name") or work.get("title") or "Untitled Paper").strip(),
        "authors": ", ".join(author_names) if author_names else "Unknown Authors",
        "year": int(work.get("publication_year") or 2025),
        "venue": _extract_venue(work),
        "doi": doi,
        "field": _extract_field(work, fallback=field_fallback),
        "paperType": _format_paper_type(work.get("type")),
        "citedByCount": int(work.get("cited_by_count") or 0),
        "referencesCount": int(work.get("referenced_works_count") or len(work.get("referenced_works") or [])),
        "shortSummary": short_summary,
        "abstract": abstract,
        "openAccessUrl": open_access_url,
        "sourceProvider": "openalex",
    }


def map_work_to_agent_paper(work: dict[str, Any]) -> dict[str, Any]:
    """Map an OpenAlex work record to the exact schema expected by backend/agent/ai/schemas.py."""
    authorships = work.get("authorships") or []
    authors = [
        str((a.get("author") or {}).get("display_name", "")).strip()
        for a in authorships
        if isinstance(a, dict)
    ]
    authors = [a for a in authors if a]

    abstract = reconstruct_abstract(work.get("abstract_inverted_index"))
    open_access = work.get("open_access") or {}
    primary_location = work.get("primary_location") or {}

    return {
        "id": str(work.get("id") or ""),
        "title": str(work.get("display_name") or work.get("title") or "").strip(),
        "authors": authors,
        "publication_year": work.get("publication_year"),
        "doi": work.get("doi"),
        "abstract": abstract or None,
        "paper_url": work.get("id") or primary_location.get("landing_page_url"),
        "open_access_url": open_access.get("oa_url") or primary_location.get("pdf_url"),
        "cited_by_count": work.get("cited_by_count"),
    }


def _fetch_openalex_works(
    query: str,
    *,
    year_from: int | None = None,
    year_to: int | None = None,
    field: str | None = None,
    paper_type: str | None = None,
    limit: int = 10,
) -> list[dict[str, Any]]:
    search_terms = query.strip()
    if field and field in FIELD_TO_CONCEPT:
        concept = FIELD_TO_CONCEPT[field]
        if concept.lower() not in search_terms.lower():
            search_terms = f"{search_terms} {concept}".strip()

    filters: list[str] = []
    if year_from and year_to:
        filters.append(f"publication_year:{int(year_from)}-{int(year_to)}")
    elif year_from:
        filters.append(f"from_publication_date:{int(year_from)}-01-01")
    elif year_to:
        filters.append(f"to_publication_date:{int(year_to)}-12-31")

    if paper_type == "Journal Article":
        filters.append("type:article")
    elif paper_type == "Conference Paper":
        filters.append("type:proceedings-article")
    elif paper_type == "Preprint":
        filters.append("type:preprint")

    params: dict[str, str | int] = {
        "search": search_terms,
        "per-page": max(1, min(int(limit), 25)),
        "sort": "relevance_score:desc",
    }
    if filters:
        params["filter"] = ",".join(filters)

    api_key = os.getenv("OPENALEX_API_KEY", "").strip()
    if api_key:
        params["api_key"] = api_key

    mailto = os.getenv("OPENALEX_MAILTO", "").strip()
    if mailto:
        params["mailto"] = mailto

    headers = {
        "User-Agent": f"ResearchMate/1.0 ({mailto or 'local-dev'})",
        "Accept": "application/json",
    }

    try:
        response = requests.get(
            OPENALEX_WORKS_URL,
            params=params,
            headers=headers,
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except requests.RequestException as exc:
        raise OpenAlexError(f"Could not reach OpenAlex API: {exc}", status_code=502) from exc

    if response.status_code == 429:
        raise OpenAlexError(
            "OpenAlex rate limit reached (HTTP 429). Set a valid OPENALEX_API_KEY in .env or try again shortly.",
            status_code=429,
        )
    if response.status_code in (401, 403):
        raise OpenAlexError(
            f"OpenAlex rejected the request (HTTP {response.status_code}). Check OPENALEX_API_KEY in .env.",
            status_code=response.status_code,
        )
    if not response.ok:
        raise OpenAlexError(
            f"OpenAlex returned HTTP {response.status_code}.",
            status_code=502,
        )

    payload = response.json()
    results = payload.get("results") or []
    return [work for work in results if isinstance(work, dict) and work.get("id")]


def search_openalex_frontend(
    topic: str,
    *,
    keywords: list[str] | None = None,
    year_from: int | None = None,
    year_to: int | None = None,
    field: str | None = None,
    paper_type: str | None = None,
    count: int = 8,
) -> list[dict[str, Any]]:
    query = topic.strip()
    if keywords:
        extra = [kw.strip() for kw in keywords if isinstance(kw, str) and kw.strip()][:3]
        if extra and extra[0].lower() not in query.lower():
            query = f"{query} {' '.join(extra)}".strip()
    works = _fetch_openalex_works(
        query,
        year_from=year_from,
        year_to=year_to,
        field=field,
        paper_type=paper_type,
        limit=count,
    )
    return [map_work_to_frontend_paper(w, field_fallback=field or "") for w in works]


def search_openalex_for_plan(
    plan: Any,
    *,
    year_from: int | None = None,
    year_to: int | None = None,
    field: str | None = None,
    per_query: int = 8,
) -> list[dict[str, Any]]:
    """Provider callback passed directly to backend/agent/ai.run_research_workflow."""
    queries = list(getattr(plan, "suggested_search_queries", []) or [])[:3]
    if not queries:
        queries = [str(getattr(plan, "original_topic", "")).strip()]

    seen_ids: set[str] = set()
    collected: list[dict[str, Any]] = []
    for query in queries:
        if not query or not query.strip():
            continue
        works = _fetch_openalex_works(
            query,
            year_from=year_from,
            year_to=year_to,
            field=field,
            limit=per_query,
        )
        for work in works:
            wid = str(work.get("id") or "")
            if wid and wid not in seen_ids:
                seen_ids.add(wid)
                collected.append(map_work_to_agent_paper(work))
    return collected
