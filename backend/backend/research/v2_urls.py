from django.urls import path

from research.views import (
    AgentJobStatusView,
    AgentPlanView,
    AgentRunView,
    AnalyzePaperV2View,
    ComparePapersV2View,
    DiscoverPapersView,
    GenerateReportV2View,
    HealthView,
)

urlpatterns = [
    path("health", HealthView.as_view(), name="api-health"),
    path("health/", HealthView.as_view(), name="api-health-slash"),
    path("discover-papers", DiscoverPapersView.as_view(), name="api-discover-papers"),
    path("agent/plan", AgentPlanView.as_view(), name="api-agent-plan"),
    path("agent/run", AgentRunView.as_view(), name="api-agent-run"),
    path("agent/jobs/<uuid:job_id>/", AgentJobStatusView.as_view(), name="api-agent-job-status"),
    path("agent/jobs/<uuid:job_id>", AgentJobStatusView.as_view(), name="api-agent-job-status-noslash"),
    path("analyze-paper", AnalyzePaperV2View.as_view(), name="api-analyze-paper"),
    path("compare-papers", ComparePapersV2View.as_view(), name="api-compare-papers"),
    path("generate-report", GenerateReportV2View.as_view(), name="api-generate-report"),
]
