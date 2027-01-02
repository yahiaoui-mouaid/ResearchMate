from django.urls import path

from research.views import (
    FullWorkflowView,
    PaperAnalyzeView,
    PaperCompareView,
    ResearchReportDetailView,
    ResearchReportGenerateView,
    ResearchReportListCreateView,
    ResearchSearchView,
    SavedPaperListCreateView,
    SavedPaperRemoveView,
)

app_name = "research"

urlpatterns = [
    path("search", ResearchSearchView.as_view(), name="research-search"),
    path("search/", ResearchSearchView.as_view(), name="research-search-slash"),
    path("analyze", PaperAnalyzeView.as_view(), name="research-analyze"),
    path("analyze/", PaperAnalyzeView.as_view(), name="research-analyze-slash"),
    path("compare", PaperCompareView.as_view(), name="research-compare"),
    path("compare/", PaperCompareView.as_view(), name="research-compare-slash"),
    path("report", ResearchReportGenerateView.as_view(), name="research-report"),
    path("report/", ResearchReportGenerateView.as_view(), name="research-report-slash"),
    path("workflow", FullWorkflowView.as_view(), name="research-workflow"),
    path("workflow/", FullWorkflowView.as_view(), name="research-workflow-slash"),
    path("library/", SavedPaperListCreateView.as_view(), name="library-list-create"),
    path("library/remove/", SavedPaperRemoveView.as_view(), name="library-remove"),
    path("reports/", ResearchReportListCreateView.as_view(), name="report-record-list"),
    path("reports/<int:pk>/", ResearchReportDetailView.as_view(), name="report-record-detail"),
]
