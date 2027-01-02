import uuid

from django.conf import settings
from django.db import models


class PaperAnalysisCache(models.Model):
    """Caches Gemini PaperAnalysis outputs by paper_id so compare/report avoid duplicate LLM calls."""

    paper_id = models.CharField(max_length=512, unique=True, db_index=True)
    title = models.CharField(max_length=1000)
    paper_data = models.JSONField(default=dict)
    analysis_data = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"Analysis: {self.title[:80]}"


class SavedPaper(models.Model):
    """Per-user saved paper in My Library."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_papers",
    )
    paper_id = models.CharField(max_length=512, db_index=True)
    collection = models.CharField(max_length=255, default="General Reading List")
    paper_data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "paper_id"],
                name="unique_user_saved_paper",
            )
        ]

    def __str__(self) -> str:
        title = (self.paper_data or {}).get("title", self.paper_id)
        return f"{self.user.email} — {str(title)[:60]}"


class ResearchReportRecord(models.Model):
    """Per-user generated & saved research synthesis report."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="research_reports",
    )
    topic = models.CharField(max_length=500, blank=True)
    title = models.CharField(max_length=500)
    report_data = models.JSONField(default=dict)
    markdown = models.TextField(blank=True)
    saved = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"{self.user.email} — {self.title[:60]}"


class AgentJob(models.Model):
    """Persistent background job tracking a multi-step AI research workflow."""

    class Status(models.TextChoices):
        QUEUED = "queued", "Queued"
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="agent_jobs",
    )
    topic = models.CharField(max_length=500)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.QUEUED,
        db_index=True,
    )
    current_step = models.PositiveSmallIntegerField(default=0)
    total_steps = models.PositiveSmallIntegerField(default=6)
    step_label = models.CharField(max_length=255, default="Queued...")
    progress = models.PositiveSmallIntegerField(default=0)
    trace = models.JSONField(default=list)
    result_data = models.JSONField(null=True, blank=True)
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Job {str(self.id)[:8]} ({self.status}) — {self.topic[:50]}"
