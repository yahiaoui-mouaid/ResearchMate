from django.contrib import admin

from research.models import PaperAnalysisCache, ResearchReportRecord, SavedPaper


@admin.register(PaperAnalysisCache)
class PaperAnalysisCacheAdmin(admin.ModelAdmin):
    list_display = ("paper_id", "title", "updated_at")
    search_fields = ("paper_id", "title")
    ordering = ("-updated_at",)


@admin.register(SavedPaper)
class SavedPaperAdmin(admin.ModelAdmin):
    list_display = ("user", "paper_id", "collection", "created_at")
    list_filter = ("collection",)
    search_fields = ("user__email", "paper_id")
    ordering = ("-created_at",)


@admin.register(ResearchReportRecord)
class ResearchReportRecordAdmin(admin.ModelAdmin):
    list_display = ("user", "title", "topic", "saved", "updated_at")
    list_filter = ("saved",)
    search_fields = ("user__email", "title", "topic")
    ordering = ("-updated_at",)
