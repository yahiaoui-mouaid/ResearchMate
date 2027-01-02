from rest_framework import serializers

from research.models import ResearchReportRecord, SavedPaper


class SavedPaperSerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = SavedPaper
        fields = ("id", "paper_id", "collection", "paper_data", "owner_email", "created_at")
        read_only_fields = ("id", "owner_email", "created_at")


class ResearchReportRecordSerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = ResearchReportRecord
        fields = (
            "id",
            "topic",
            "title",
            "report_data",
            "markdown",
            "saved",
            "owner_email",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "owner_email", "created_at", "updated_at")
