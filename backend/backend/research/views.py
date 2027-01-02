from __future__ import annotations

from datetime import timedelta
import logging
import os
from typing import Any

from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ai import (
    ConfigurationError,
    GeminiAPIError,
    GeminiRateLimitError,
    GeminiResponseValidationError,
    InvalidInputError,
    Paper,
    PaperAnalysis,
    PaperComparison,
    ResearchPlan,
    SearchProviderError,
    WorkflowOptions,
    analyze_paper,
    analyze_papers,
    compare_papers,
    create_research_plan,
    generate_report,
    run_research_workflow,
    select_relevant_papers,
)

from research.models import AgentJob, PaperAnalysisCache, ResearchReportRecord, SavedPaper
from research.serializers import ResearchReportRecordSerializer, SavedPaperSerializer
from research.services.agent_runner import start_agent_job
from research.services.mappers import (
    ai_analysis_to_frontend_analysis,
    ai_comparison_to_frontend_comparison,
    ai_paper_to_frontend_paper,
    ai_report_to_frontend_report,
    frontend_paper_to_ai_paper,
)
from research.services.openalex import search_openalex

logger = logging.getLogger(__name__)


def _error_response(exc: Exception) -> Response:
    if isinstance(exc, InvalidInputError):
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    if isinstance(exc, ConfigurationError):
        return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    if isinstance(exc, GeminiRateLimitError):
        return Response({"error": str(exc)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
    if isinstance(
        exc,
        (GeminiAPIError, GeminiResponseValidationError, SearchProviderError),
    ):
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
    logger.exception("Unexpected research API error")
    return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)


def _parse_int(value: Any, default: int | None = None) -> int | None:
    if value is None or str(value).strip() == "":
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _analyze_papers_with_cache(
    ai_papers: list[Paper],
) -> tuple[list[PaperAnalysis], dict[str, PaperAnalysis]]:
    """Return PaperAnalysis records in input order, reusing cached Gemini analyses when available."""
    paper_ids = [p.id for p in ai_papers]
    cached_rows = PaperAnalysisCache.objects.filter(paper_id__in=paper_ids)
    analyses_by_id: dict[str, PaperAnalysis] = {}

    for row in cached_rows:
        try:
            parsed = PaperAnalysis.model_validate(row.analysis_data)
            if parsed.status == "success":
                analyses_by_id[row.paper_id] = parsed
        except Exception:
            continue

    uncached = [p for p in ai_papers if p.id not in analyses_by_id]
    if uncached:
        if len(uncached) == 1:
            single = analyze_paper(uncached[0])
            fresh_list = [single]
        else:
            batch = analyze_papers(uncached)
            fresh_list = batch.analyses

        paper_lookup = {p.id: p for p in uncached}
        for analysis in fresh_list:
            analyses_by_id[analysis.paper_id] = analysis
            if analysis.status == "success":
                source_paper = paper_lookup.get(analysis.paper_id)
                PaperAnalysisCache.objects.update_or_create(
                    paper_id=analysis.paper_id,
                    defaults={
                        "title": analysis.title[:1000],
                        "paper_data": source_paper.model_dump() if source_paper else {},
                        "analysis_data": analysis.model_dump(),
                    },
                )

    ordered = [analyses_by_id[p.id] for p in ai_papers if p.id in analyses_by_id]
    return ordered, analyses_by_id


class ResearchSearchView(APIView):
    """POST /api/research/search — Plan queries with Gemini, fetch from OpenAlex, rank & select."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        topic = (body.get("topic") or "").strip()
        if not topic:
            return Response(
                {"error": "Please provide a research topic before searching."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        questions = (body.get("questions") or "").strip()
        keywords = [
            str(k).strip()
            for k in (body.get("keywords") or [])
            if str(k).strip()
        ]
        disciplines = [
            str(d).strip()
            for d in (body.get("disciplines") or [])
            if str(d).strip()
        ]
        year_from = _parse_int(body.get("yearFrom"), 2020)
        year_to = _parse_int(body.get("yearTo"), 2026)
        access_filter = (body.get("accessFilter") or "Peer-reviewed & Preprints").strip()
        max_papers = max(1, min(15, _parse_int(body.get("maxPapers"), 8) or 8))

        planning_prompt = topic
        extra_context: list[str] = []
        if questions:
            extra_context.append(f"Research questions: {questions}")
        if keywords:
            extra_context.append(f"Keywords: {', '.join(keywords)}")
        if disciplines:
            extra_context.append(f"Disciplines: {', '.join(disciplines)}")
        if extra_context:
            planning_prompt = f"{topic}. " + " ".join(extra_context)

        plan_options = WorkflowOptions(
            max_papers_to_select=max_papers,
            min_papers_to_select=min(5, max_papers),
            year_from=year_from,
            year_to=year_to,
        )

        # Step 1: Research planning with Gemini (fallback cleanly to user topic/keywords if unavailable)
        plan: ResearchPlan
        try:
            plan = create_research_plan(planning_prompt, options=plan_options)
        except Exception as exc:
            logger.warning("Research planning fell back to deterministic queries: %s", exc)
            fallback_queries = [topic]
            if keywords:
                fallback_queries.append(f"{topic} {' '.join(keywords[:3])}")
            plan = ResearchPlan(
                original_topic=topic,
                interpreted_research_question=f"What are the key academic findings on {topic}?",
                main_keywords=keywords or [w for w in topic.split() if len(w) > 2][:6],
                alternative_terms=disciplines,
                suggested_search_queries=fallback_queries,
                suggested_analysis_focus=f"Analyze methods, datasets, results, and limitations related to {topic}.",
            )

        # Combine AI queries + user's exact topic so OpenAlex always has strong recall
        queries = [topic, *plan.suggested_search_queries]
        if keywords:
            queries.append(f"{topic} {' '.join(keywords[:3])}")

        # Step 2: Fetch real academic works from OpenAlex
        try:
            candidates, total_estimated = search_openalex(
                queries,
                year_from=year_from,
                year_to=year_to,
                access_filter=access_filter,
                per_query=12,
                max_candidates=30,
            )
        except Exception as exc:
            return _error_response(SearchProviderError(str(exc), cause=exc))

        if not candidates:
            return Response(
                {
                    "papers": [],
                    "totalEstimated": 0,
                    "sources": [{"title": "OpenAlex", "url": "https://openalex.org"}],
                    "researchPlan": plan.model_dump(),
                },
                status=status.HTTP_200_OK,
            )

        # Step 3: Deduplicate, filter, and rank with deterministic paper selector
        selection = select_relevant_papers(
            candidates,
            plan,
            max_papers=max_papers,
            year_from=year_from,
            year_to=year_to,
        )

        meta_by_id = {c["id"]: c for c in candidates}
        score_by_id = {
            d.paper_id: d.relevance_score
            for d in selection.decisions
            if d.paper_id is not None
        }

        frontend_papers = [
            ai_paper_to_frontend_paper(
                paper,
                relevance_score=score_by_id.get(paper.id),
                extra_meta=meta_by_id.get(paper.id),
            )
            for paper in selection.selected_papers
        ]

        sources = [{"title": "OpenAlex Scholarly Graph", "url": "https://openalex.org"}]
        for p in frontend_papers[:5]:
            if p.get("url"):
                sources.append({"title": p["title"], "url": p["url"]})

        return Response(
            {
                "papers": frontend_papers,
                "totalEstimated": total_estimated,
                "sources": sources,
                "researchPlan": plan.model_dump(),
                "scopeNote": selection.scope_note,
            },
            status=status.HTTP_200_OK,
        )


class PaperAnalyzeView(APIView):
    """POST /api/research/analyze — Analyze a single paper via Gemini (cached in SQLite)."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        paper_payload = body.get("paper") if isinstance(body.get("paper"), dict) else body
        if not paper_payload or not (paper_payload.get("title") or "").strip():
            return Response(
                {"error": "Please provide a paper with a title to analyze."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            ai_paper = frontend_paper_to_ai_paper(paper_payload)
            ordered, _ = _analyze_papers_with_cache([ai_paper])
            if not ordered:
                return Response(
                    {"error": "Paper analysis returned no result."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            analysis = ordered[0]
            if analysis.status == "failed":
                return Response(
                    {"error": analysis.error_message or "Failed to analyze paper."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            return Response(ai_analysis_to_frontend_analysis(analysis), status=status.HTTP_200_OK)
        except Exception as exc:
            return _error_response(exc)


class PaperCompareView(APIView):
    """POST /api/research/compare — Analyze (cached) and compare 2+ papers via Gemini."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        raw_papers = body.get("papers")
        if not isinstance(raw_papers, list) or len(raw_papers) < 2:
            return Response(
                {"error": "Please select at least two papers to compare."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        topic = (body.get("topic") or "Academic research comparison").strip()

        try:
            ai_papers = [frontend_paper_to_ai_paper(p) for p in raw_papers if isinstance(p, dict)]
            if len(ai_papers) < 2:
                return Response(
                    {"error": "Please provide at least two valid paper objects."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            analyses, analyses_by_id = _analyze_papers_with_cache(ai_papers)
            comparison = compare_papers(analyses)
            payload = ai_comparison_to_frontend_comparison(ai_papers, analyses_by_id, comparison)
            return Response(payload, status=status.HTTP_200_OK)
        except Exception as exc:
            return _error_response(exc)


class ResearchReportGenerateView(APIView):
    """POST /api/research/report — Generate structured scholarly report + deterministic references."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        raw_papers = body.get("papers")
        if not isinstance(raw_papers, list) or len(raw_papers) == 0:
            return Response(
                {"error": "Please select at least one paper before generating a report."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        topic = (body.get("topic") or "Research Literature Overview").strip()

        try:
            ai_papers = [frontend_paper_to_ai_paper(p) for p in raw_papers if isinstance(p, dict)]
            analyses, _ = _analyze_papers_with_cache(ai_papers)

            # Reuse comparison if frontend sent rawComparison matching the current papers
            ai_comparison: PaperComparison | None = None
            raw_comp_payload = (body.get("comparison") or {}).get("rawComparison")
            if isinstance(raw_comp_payload, dict):
                try:
                    ai_comparison = PaperComparison.model_validate(raw_comp_payload)
                except Exception:
                    ai_comparison = None

            if ai_comparison is None:
                ai_comparison = compare_papers(analyses)

            report = generate_report(
                topic=topic,
                papers=ai_papers,
                analyses=analyses,
                comparison=ai_comparison,
            )
            payload = ai_report_to_frontend_report(report, ai_papers)

            # Auto-persist for authenticated users
            if request.user and request.user.is_authenticated:
                record = ResearchReportRecord.objects.create(
                    user=request.user,
                    topic=topic[:500],
                    title=(payload.get("title") or topic)[:500],
                    report_data=payload,
                    markdown=report.markdown,
                    saved=True,
                )
                payload["recordId"] = record.id

            return Response(payload, status=status.HTTP_200_OK)
        except Exception as exc:
            return _error_response(exc)


class FullWorkflowView(APIView):
    """POST /api/research/workflow — Run the complete 7-step AI agent end-to-end."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        topic = (body.get("topic") or "").strip()
        if not topic:
            return Response(
                {"error": "Please provide a research topic."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        max_papers = max(1, min(10, _parse_int(body.get("maxPapers"), 5) or 5))
        year_from = _parse_int(body.get("yearFrom"))
        year_to = _parse_int(body.get("yearTo"))
        access_filter = (body.get("accessFilter") or "").strip()

        options = WorkflowOptions(
            max_papers_to_select=max_papers,
            min_papers_to_select=min(3, max_papers),
            year_from=year_from,
            year_to=year_to,
        )

        def openalex_provider(plan: ResearchPlan):
            candidates, _ = search_openalex(
                [topic, *plan.suggested_search_queries],
                year_from=year_from,
                year_to=year_to,
                access_filter=access_filter,
                per_query=10,
                max_candidates=25,
            )
            return candidates

        try:
            result = run_research_workflow(
                topic=topic,
                paper_search_provider=openalex_provider,
                options=options,
            )
            return Response(result.model_dump(), status=status.HTTP_200_OK)
        except Exception as exc:
            return _error_response(exc)


class SavedPaperListCreateView(APIView):
    """GET/POST /api/research/library/ — Per-user persistent paper library."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        scope = (request.query_params.get("scope") or "").strip().lower()
        if scope == "all" and (request.user.is_admin or request.user.is_manager):
            qs = SavedPaper.objects.select_related("user").all()
        else:
            qs = SavedPaper.objects.select_related("user").filter(user=request.user)
        return Response(SavedPaperSerializer(qs, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        paper_data = body.get("paper") if isinstance(body.get("paper"), dict) else body.get("paper_data")
        paper_id = (body.get("paper_id") or (paper_data or {}).get("id") or "").strip()
        if not paper_id or not isinstance(paper_data, dict):
            return Response(
                {"error": "Both paper_id and paper metadata are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        collection = (
            body.get("collection") or paper_data.get("collection") or "General Reading List"
        ).strip()
        merged_paper = {**paper_data, "collection": collection}

        saved_obj, created = SavedPaper.objects.update_or_create(
            user=request.user,
            paper_id=paper_id,
            defaults={"collection": collection, "paper_data": merged_paper},
        )
        return Response(
            SavedPaperSerializer(saved_obj).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class SavedPaperRemoveView(APIView):
    """DELETE /api/research/library/remove/?paper_id=... — Remove a paper from user's library."""

    permission_classes = [IsAuthenticated]

    def delete(self, request):
        paper_id = (
            request.query_params.get("paper_id")
            or (request.data.get("paper_id") if isinstance(request.data, dict) else "")
            or ""
        ).strip()
        if not paper_id:
            return Response(
                {"error": "paper_id query parameter is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        deleted_count, _ = SavedPaper.objects.filter(
            user=request.user, paper_id=paper_id
        ).delete()
        return Response({"deleted": deleted_count > 0}, status=status.HTTP_200_OK)


class ResearchReportListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/research/reports/ — List or save research reports for the signed-in user."""

    serializer_class = ResearchReportRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        scope = (self.request.query_params.get("scope") or "").strip().lower()
        if scope == "all" and (self.request.user.is_admin or self.request.user.is_manager):
            return ResearchReportRecord.objects.select_related("user").all()
        return ResearchReportRecord.objects.select_related("user").filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ResearchReportDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/research/reports/<id>/ — Manage a saved report."""

    serializer_class = ResearchReportRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_admin:
            return ResearchReportRecord.objects.all()
        return ResearchReportRecord.objects.filter(user=self.request.user)


# ---------------------------------------------------------------------------
# Version 2 Frontend API Views (/api/health, /api/discover-papers, /api/agent/*,
# /api/analyze-paper, /api/compare-papers, /api/generate-report)
# ---------------------------------------------------------------------------


def _extract_field_text(field_obj: dict[str, Any] | None) -> str:
    if not isinstance(field_obj, dict):
        return "Not available in retrieved source."
    val = field_obj.get("value")
    return str(val).strip() if val else "Not available in retrieved source."


def _split_contribution_items(text: str) -> list[str]:
    if not text or text == "Not available in retrieved source.":
        return []
    parts = [p.strip(" -•*\t") for p in text.replace("\n", ";").split(";")]
    return [p for p in parts if p] or [text]


class HealthView(APIView):
    """GET /api/health — Backend & AI module status check."""

    permission_classes = [AllowAny]

    def get(self, _request):
        return Response(
            {
                "status": "ok",
                "backend": "django",
                "agent": "backend/agent/ai",
                "geminiConfigured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
                "openalexConfigured": bool(os.getenv("OPENALEX_API_KEY", "").strip()),
            },
            status=status.HTTP_200_OK,
        )


class DiscoverPapersView(APIView):
    """POST /api/discover-papers — OpenAlex discovery for version2 ResearchDiscoveryView."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        topic = str(body.get("topic") or "").strip()
        if len(topic) < 2:
            return Response(
                {"error": "Enter a research topic of at least 2 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        keywords = [
            str(k).strip()
            for k in (body.get("keywords") or [])
            if isinstance(k, str) and k.strip()
        ]
        year_from = _parse_int(body.get("yearFrom"))
        year_to = _parse_int(body.get("yearTo"))
        field = str(body.get("field") or "").strip()
        paper_type = str(body.get("paperType") or "").strip()
        count = max(1, min(20, _parse_int(body.get("count"), 8) or 8))

        query_parts = [topic]
        if field:
            query_parts.append(field)
        queries = [" ".join(query_parts)]
        if keywords:
            queries.append(f"{topic} {' '.join(keywords[:3])}")

        access_filter = "Journals Only" if paper_type == "Journal Article" else ""

        try:
            candidates, _ = search_openalex(
                queries,
                year_from=year_from,
                year_to=year_to,
                access_filter=access_filter,
                per_query=max(count, 10),
                max_candidates=max(count * 2, 16),
            )
        except Exception as exc:
            return _error_response(SearchProviderError(str(exc), cause=exc))

        if paper_type in ("Journal Article", "Conference Paper", "Preprint"):
            filtered = [c for c in candidates if c.get("paperType") == paper_type]
            if filtered:
                candidates = filtered

        papers_out = []
        for c in candidates[:count]:
            abstract = c.get("abstract") or ""
            short_summary = (
                f"{abstract[:240].rstrip()}..."
                if len(abstract) > 240
                else (abstract or "No abstract provided in OpenAlex metadata.")
            )
            doi_raw = c.get("doi") or ""
            doi = doi_raw.replace("https://doi.org/", "").replace("http://doi.org/", "").strip()
            authors_list = c.get("authors") or []
            papers_out.append(
                {
                    "openAlexId": c.get("id") or "",
                    "title": c.get("title") or "Untitled Paper",
                    "authors": ", ".join(authors_list) if authors_list else "Unknown Authors",
                    "year": int(c.get("publication_year") or 2025),
                    "venue": c.get("venue") or "OpenAlex Indexed",
                    "doi": doi,
                    "field": c.get("field") or field or "Interdisciplinary Research",
                    "paperType": c.get("paperType") or "Journal Article",
                    "citedByCount": int(c.get("cited_by_count") or 0),
                    "referencesCount": int(c.get("referenced_works_count") or 0),
                    "shortSummary": short_summary,
                    "abstract": abstract,
                    "openAccessUrl": c.get("open_access_url"),
                }
            )

        return Response({"papers": papers_out, "source": "openalex"}, status=status.HTTP_200_OK)


class AgentPlanView(APIView):
    """POST /api/agent/plan — Generate a structured ResearchPlan with Gemini."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        topic = str(body.get("topic") or "").strip()
        if len(topic) < 3:
            return Response(
                {"error": "Enter a research topic of at least 3 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        options = WorkflowOptions(
            year_from=_parse_int(body.get("yearFrom")),
            year_to=_parse_int(body.get("yearTo")),
        )
        try:
            plan = create_research_plan(topic, options)
            return Response({"plan": plan.model_dump()}, status=status.HTTP_200_OK)
        except Exception as exc:
            return _error_response(exc)


def _serialize_agent_job(job: AgentJob) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "jobId": str(job.id),
        "topic": job.topic,
        "status": job.status,
        "currentStep": job.current_step,
        "totalSteps": job.total_steps,
        "stepLabel": job.step_label,
        "progress": job.progress,
        "trace": job.trace or [],
        "error": job.error_message or None,
    }
    if job.status == AgentJob.Status.COMPLETED and job.result_data is not None:
        payload["result"] = job.result_data
    return payload


class AgentRunView(APIView):
    """POST /api/agent/run — Launch the 6-stage AI workflow in the background and return jobId."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        topic = str(body.get("topic") or "").strip()
        if len(topic) < 3:
            return Response(
                {"error": "Enter a research topic of at least 3 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not os.getenv("GEMINI_API_KEY", "").strip():
            return Response(
                {"error": "GEMINI_API_KEY is not configured in .env."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        year_from = _parse_int(body.get("yearFrom"))
        year_to = _parse_int(body.get("yearTo"))
        max_papers = max(1, min(_parse_int(body.get("maxPapers"), 5) or 5, 15))
        min_papers = max(1, min(_parse_int(body.get("minPapers"), 2) or 2, max_papers))
        field = str(body.get("field") or "").strip()

        user = request.user if (request.user and request.user.is_authenticated) else None
        job = AgentJob.objects.create(
            user=user,
            topic=topic[:500],
            status=AgentJob.Status.RUNNING,
            current_step=1,
            total_steps=6,
            step_label="Starting AI research agent...",
            progress=6,
        )

        start_agent_job(
            job,
            {
                "topic": topic,
                "year_from": year_from,
                "year_to": year_to,
                "max_papers": max_papers,
                "min_papers": min_papers,
                "field": field,
                "user_id": user.id if user else None,
            },
        )

        return Response(_serialize_agent_job(job), status=status.HTTP_202_ACCEPTED)


class AgentJobStatusView(APIView):
    """GET /api/agent/jobs/<job_id>/ — Poll live progress and fetch finished result."""

    permission_classes = [AllowAny]

    def get(self, _request, job_id):
        try:
            job = AgentJob.objects.get(pk=job_id)
        except AgentJob.DoesNotExist:
            return Response({"error": "Agent job not found."}, status=status.HTTP_404_NOT_FOUND)

        # Auto-fail orphaned jobs if the dev server restarted or a worker stalled > 4 minutes
        if (
            job.status in (AgentJob.Status.QUEUED, AgentJob.Status.RUNNING)
            and timezone.now() - job.updated_at > timedelta(minutes=4)
        ):
            job.status = AgentJob.Status.FAILED
            job.step_label = "Failed"
            job.error_message = (
                "Agent job stalled or was interrupted by a server restart. Please retry."
            )
            job.save(update_fields=["status", "step_label", "error_message", "updated_at"])

        return Response(_serialize_agent_job(job), status=status.HTTP_200_OK)


class AnalyzePaperV2View(APIView):
    """POST /api/analyze-paper — Grounded single-paper analysis (cached in SQLite)."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        paper_payload = body.get("paper") if isinstance(body.get("paper"), dict) else body
        if not str(paper_payload.get("title") or "").strip():
            return Response({"error": "Paper title is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            ai_paper = frontend_paper_to_ai_paper(paper_payload)
            ordered, _ = _analyze_papers_with_cache([ai_paper])
            if not ordered:
                return Response(
                    {"error": "Paper analysis returned no result."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            dumped = ordered[0].model_dump()
            rp = dumped.get("research_problem")
            meth = dumped.get("methodology")
            ds = dumped.get("dataset")
            mr = dumped.get("main_results")
            lim = dumped.get("limitations")
            kc = dumped.get("key_contributions")

            return Response(
                {
                    "status": dumped.get("status"),
                    "analysis_basis": dumped.get("analysis_basis"),
                    "caveat": dumped.get("caveat"),
                    "missing_information": dumped.get("missing_information") or [],
                    "summary": dumped.get("summary") or dumped.get("caveat") or "No abstract available.",
                    "problem": _extract_field_text(rp),
                    "methodology": _extract_field_text(meth),
                    "dataset": _extract_field_text(ds),
                    "mainResults": _extract_field_text(mr),
                    "limitations": _extract_field_text(lim),
                    "contributions": _split_contribution_items(_extract_field_text(kc)),
                    "fields": {
                        "research_problem": rp,
                        "methodology": meth,
                        "dataset": ds,
                        "main_results": mr,
                        "limitations": lim,
                        "key_contributions": kc,
                    },
                },
                status=status.HTTP_200_OK,
            )
        except Exception as exc:
            return _error_response(exc)


class ComparePapersV2View(APIView):
    """POST /api/compare-papers — Cross-paper synthesis + grounded per-paper matrix."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        raw_papers = body.get("papers")
        if not isinstance(raw_papers, list) or len(raw_papers) < 2:
            return Response(
                {"error": "Provide at least 2 papers to compare."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            ai_papers = [
                frontend_paper_to_ai_paper(item)
                for item in raw_papers[:6]
                if isinstance(item, dict)
            ]
            analyses, analyses_by_id = _analyze_papers_with_cache(ai_papers)
            comparison = compare_papers(analyses)
            comp = comparison.model_dump()
            mapped = ai_comparison_to_frontend_comparison(ai_papers, analyses_by_id, comparison)

            dimension_rows = [
                {"label": row["dimension"], "values": row["values"]}
                for row in mapped["rows"]
            ]
            synthesis_summary = " ".join(comp.get("cross_paper_observations") or []) or comp.get(
                "comparability_warning", ""
            )

            return Response(
                {
                    "similarities": mapped["keySimilarities"],
                    "differences": mapped["keyDifferences"],
                    "synthesisSummary": synthesis_summary,
                    "dimensions": dimension_rows,
                    "agentComparison": comp,
                    "analyses": [a.model_dump() for a in analyses],
                },
                status=status.HTTP_200_OK,
            )
        except Exception as exc:
            return _error_response(exc)


class GenerateReportV2View(APIView):
    """POST /api/generate-report — Structured 7-section report + deterministic references."""

    permission_classes = [AllowAny]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        topic = str(body.get("topic") or "").strip()
        raw_papers = body.get("papers")
        if len(topic) < 2:
            return Response({"error": "Research topic is required."}, status=status.HTTP_400_BAD_REQUEST)
        if not isinstance(raw_papers, list) or len(raw_papers) < 1:
            return Response(
                {"error": "Provide at least 1 paper to generate a report."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            ai_papers = [
                frontend_paper_to_ai_paper(item)
                for item in raw_papers[:8]
                if isinstance(item, dict)
            ]
            analyses, _ = _analyze_papers_with_cache(ai_papers)
            comparison = compare_papers(analyses)
            report = generate_report(topic, ai_papers, analyses, comparison)
            rep = report.model_dump()

            overview_items = rep.get("overview_of_selected_papers") or []
            overview_text = "\n\n".join(
                f"{item.get('title')}: {item.get('main_research_objective')} "
                f"Methodology: {item.get('main_methodology')}"
                for item in overview_items
            )

            payload = {
                "title": rep.get("title") or f"Research Overview: {topic}",
                "introduction": rep.get("introduction") or "",
                "overview": overview_text,
                "methodologyComparison": "\n\n".join(
                    p
                    for p in [rep.get("methodological_comparison"), rep.get("dataset_comparison")]
                    if p
                ),
                "keyFindings": "\n".join(f"• {item}" for item in (rep.get("key_findings") or [])),
                "challenges": "\n".join(
                    f"• {item}" for item in (rep.get("research_challenges_and_limitations") or [])
                ),
                "futureDirections": "\n".join(
                    f"• {item}" for item in (rep.get("potential_research_directions") or [])
                ),
                "overviewItems": overview_items,
                "referencesList": rep.get("references") or [],
                "caveats": rep.get("caveats") or [],
                "markdown": rep.get("markdown") or "",
            }

            if request.user and request.user.is_authenticated:
                record = ResearchReportRecord.objects.create(
                    user=request.user,
                    topic=topic[:500],
                    title=payload["title"][:500],
                    report_data=payload,
                    markdown=payload["markdown"],
                    saved=True,
                )
                payload["recordId"] = record.id

            return Response(payload, status=status.HTTP_200_OK)
        except Exception as exc:
            return _error_response(exc)
