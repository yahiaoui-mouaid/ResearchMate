from __future__ import annotations

import logging
import os
import time
from typing import Any

import requests

logger = logging.getLogger(__name__)

OPENALEX_WORKS_URL = "https://api.openalex.org/works"
DEFAULT_TIMEOUT_SECONDS = 20


def reconstruct_abstract(inverted_index: dict[str, list[int]] | None) -> str | None:
    """Reconstruct a plain-text abstract from OpenAlex's abstract_inverted_index."""
    if not inverted_index or not isinstance(inverted_index, dict):
        return None

    positions: list[tuple[int, str]] = []
    for word, indices in inverted_index.items():
        if not isinstance(indices, list):
            continue
        for pos in indices:
            if isinstance(pos, int):
                positions.append((pos, str(word)))

    if not positions:
        return None

    positions.sort(key=lambda pair: pair[0])
    text = " ".join(word for _, word in positions).strip()
    return text or None


def normalize_openalex_work(work: dict[str, Any]) -> dict[str, Any] | None:
    """Convert a raw OpenAlex work JSON record into a normalized paper dictionary."""
    work_id = (work.get("id") or "").strip()
    title = (work.get("display_name") or work.get("title") or "").strip()
    if not work_id or not title:
        return None

    authors: list[str] = []
    affiliations: list[str] = []
    seen_affiliations: set[str] = set()

    for authorship in work.get("authorships") or []:
        if not isinstance(authorship, dict):
            continue
        author = authorship.get("author") or {}
        display_name = (author.get("display_name") or "").strip()
        if display_name:
            authors.append(display_name)
        for inst in authorship.get("institutions") or []:
            if not isinstance(inst, dict):
                continue
            inst_name = (inst.get("display_name") or "").strip()
            if inst_name and inst_name not in seen_affiliations:
                seen_affiliations.add(inst_name)
                affiliations.append(inst_name)

    primary_location = work.get("primary_location") or {}
    source = primary_location.get("source") or {}
    venue = (source.get("display_name") or "").strip() or "Academic Publication"

    open_access = work.get("open_access") or {}
    is_oa = bool(open_access.get("is_oa"))
    open_access_url = (open_access.get("oa_url") or "").strip() or None

    doi = (work.get("doi") or "").strip() or None
    landing_url = (primary_location.get("landing_page_url") or "").strip() or None
    paper_url = landing_url or doi or work_id

    abstract = reconstruct_abstract(work.get("abstract_inverted_index"))

    work_type = (work.get("type") or "").strip().lower()
    if work_type == "article":
        paper_type = "Journal Article"
    elif work_type in ("proceedings-article", "conference-paper"):
        paper_type = "Conference Paper"
    else:
        paper_type = "Preprint"

    primary_topic = work.get("primary_topic") or {}
    field = (primary_topic.get("display_name") or "").strip() or "Interdisciplinary Research"
    referenced_works_count = int(
        work.get("referenced_works_count") or len(work.get("referenced_works") or []) or 0
    )

    return {
        "id": work_id,
        "title": title,
        "authors": authors,
        "affiliations": ", ".join(affiliations[:3]),
        "publication_year": work.get("publication_year"),
        "venue": venue,
        "field": field,
        "paperType": paper_type,
        "referenced_works_count": referenced_works_count,
        "doi": doi,
        "abstract": abstract,
        "paper_url": paper_url,
        "open_access_url": open_access_url,
        "is_open_access": is_oa,
        "cited_by_count": work.get("cited_by_count") or 0,
    }


def _build_filter_string(
    *,
    year_from: int | None = None,
    year_to: int | None = None,
    access_filter: str | None = None,
    require_abstract: bool = True,
) -> str:
    filters: list[str] = []
    if require_abstract:
        filters.append("has_abstract:true")

    if year_from and year_to:
        low, high = min(int(year_from), int(year_to)), max(int(year_from), int(year_to))
        filters.append(f"publication_year:{low}-{high}")
    elif year_from:
        filters.append(f"publication_year:>{int(year_from) - 1}")
    elif year_to:
        filters.append(f"publication_year:<{int(year_to) + 1}")

    access = (access_filter or "").strip().lower()
    if "open access" in access:
        filters.append("is_oa:true")
    elif "journals only" in access:
        filters.append("type:article")

    return ",".join(filters)


def _fetch_single_query(
    query: str,
    *,
    filter_str: str,
    per_page: int,
    timeout: int,
) -> tuple[list[dict[str, Any]], int]:
    mailto = os.getenv("OPENALEX_MAILTO", "").strip()
    api_key = os.getenv("OPENALEX_API_KEY", "").strip()
    params: dict[str, Any] = {
        "search": query,
        "per-page": per_page,
        "select": (
            "id,display_name,title,authorships,publication_year,primary_location,"
            "primary_topic,type,doi,abstract_inverted_index,open_access,"
            "cited_by_count,referenced_works_count"
        ),
    }
    if filter_str:
        params["filter"] = filter_str
    if mailto:
        params["mailto"] = mailto

    headers = {
        "User-Agent": f"ResearchMate/1.0 ({f'mailto:{mailto}' if mailto else 'hackathon-mvp'})",
        "Accept": "application/json",
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    response: requests.Response | None = None
    for attempt in range(2):
        response = requests.get(
            OPENALEX_WORKS_URL,
            params=params,
            headers=headers,
            timeout=timeout,
        )
        if response.status_code == 429 and attempt == 0:
            raw_retry = response.headers.get("Retry-After", "").strip()
            try:
                delay = min(max(float(raw_retry), 0.5), 3.0)
            except ValueError:
                delay = 1.2
            logger.warning("OpenAlex returned 429 for '%s'; retrying in %.1fs", query, delay)
            time.sleep(delay)
            continue
        break

    assert response is not None
    response.raise_for_status()
    payload = response.json()

    meta = payload.get("meta") or {}
    total_count = int(meta.get("count") or 0)
    results = payload.get("results") or []
    return results, total_count


def search_openalex(
    queries: list[str],
    *,
    year_from: int | None = None,
    year_to: int | None = None,
    access_filter: str | None = None,
    per_query: int = 12,
    max_candidates: int = 30,
    timeout: int = DEFAULT_TIMEOUT_SECONDS,
) -> tuple[list[dict[str, Any]], int]:
    """Query OpenAlex across suggested queries and return deduplicated normalized papers."""
    clean_queries: list[str] = []
    seen_q: set[str] = set()
    for q in queries:
        stripped = (q or "").strip()
        key = stripped.lower()
        if stripped and key not in seen_q:
            seen_q.add(key)
            clean_queries.append(stripped)

    if not clean_queries:
        return [], 0

    candidates: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    total_estimated = 0
    last_error: Exception | None = None

    rate_limited = False

    for require_abstract in (True, False):
        filter_str = _build_filter_string(
            year_from=year_from,
            year_to=year_to,
            access_filter=access_filter,
            require_abstract=require_abstract,
        )
        for idx, query in enumerate(clean_queries[:3]):
            if idx > 0:
                time.sleep(0.2)
            try:
                raw_works, count = _fetch_single_query(
                    query,
                    filter_str=filter_str,
                    per_page=per_query,
                    timeout=timeout,
                )
            except requests.RequestException as exc:
                logger.warning("OpenAlex query '%s' failed: %s", query, exc)
                last_error = exc
                status_code = getattr(getattr(exc, "response", None), "status_code", None)
                if status_code == 429:
                    rate_limited = True
                    break
                continue

            total_estimated = max(total_estimated, count)
            for work in raw_works:
                normalized = normalize_openalex_work(work)
                if not normalized:
                    continue
                if normalized["id"] in seen_ids:
                    continue
                seen_ids.add(normalized["id"])
                candidates.append(normalized)
                if len(candidates) >= max_candidates:
                    return candidates, total_estimated

        if candidates or rate_limited:
            break

    if not candidates and last_error is not None:
        if rate_limited and not os.getenv("OPENALEX_API_KEY", "").strip():
            raise RuntimeError(
                "OpenAlex rate limit reached (429 Too Many Requests). "
                "Add a free OPENALEX_API_KEY from openalex.org to your backend environment variables."
            ) from last_error
        raise RuntimeError(f"OpenAlex request failed: {last_error}") from last_error

    return candidates, total_estimated or len(candidates)
