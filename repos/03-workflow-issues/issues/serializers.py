from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Issue, Label, Team

User = get_user_model()


class IssueCreateSerializer(serializers.Serializer):
    """Validates the body of POST /api/issues/."""

    title = serializers.CharField(max_length=200, required=False, allow_blank=True)
    team = serializers.PrimaryKeyRelatedField(queryset=Team.objects.all())
    description = serializers.CharField(required=False, allow_blank=True, default="")
    status = serializers.ChoiceField(choices=Issue.Status.choices, required=False)
    priority = serializers.ChoiceField(choices=Issue.Priority.choices, required=False)
    assignee = serializers.PrimaryKeyRelatedField(queryset=User.objects.all(), required=False, allow_null=True)
    parent = serializers.PrimaryKeyRelatedField(queryset=Issue.objects.all(), required=False, allow_null=True)
    labels = serializers.PrimaryKeyRelatedField(queryset=Label.objects.all(), many=True, required=False)

    def validate(self, attrs):
        return attrs


class IssueSerializer(serializers.ModelSerializer):
    """Shape of an issue in every response."""

    identifier = serializers.CharField(read_only=True)
    team = serializers.CharField(source="team.key", read_only=True)
    assignee = serializers.CharField(source="assignee.username", read_only=True, default=None)
    parent = serializers.SerializerMethodField()
    labels = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    sub_issues = serializers.SerializerMethodField()

    class Meta:
        model = Issue
        fields = [
            "id", "identifier", "number", "title", "description", "status", "priority",
            "team", "assignee", "parent", "labels", "sub_issues", "created_at",
        ]

    def get_parent(self, issue):
        return issue.parent.identifier if issue.parent_id else None

    def get_sub_issues(self, issue):
        return [child.identifier for child in issue.sub_issues.select_related("team").order_by("number")]
