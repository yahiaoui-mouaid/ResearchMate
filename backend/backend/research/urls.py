from django.urls import path

from research.views import (
    agent_plan_view,
    agent_run_view,
    analyze_paper_view,
    compare_papers_view,
    discover_papers_view,
    generate_report_view,
    health_view,
)

urlpatterns = [
    path("health", health_view, name="api-health"),
    path("discover-papers", discover_papers_view, name="api-discover-papers"),
    path("agent/plan", agent_plan_view, name="api-agent-plan"),
    path("agent/run", agent_run_view, name="api-agent-run"),
    path("analyze-paper", analyze_paper_view, name="api-analyze-paper"),
    path("compare-papers", compare_papers_view, name="api-compare-papers"),
    path("generate-report", generate_report_view, name="api-generate-report"),
]
