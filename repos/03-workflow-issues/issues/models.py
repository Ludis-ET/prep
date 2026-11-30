from django.conf import settings
from django.db import models


class Team(models.Model):
    name = models.CharField(max_length=100)
    key = models.CharField(max_length=10, unique=True, help_text="Short prefix, e.g. ENG")

    def __str__(self):
        return self.key


class Label(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name


class Issue(models.Model):
    class Status(models.TextChoices):
        BACKLOG = "backlog"
        TODO = "todo"
        IN_PROGRESS = "in_progress"
        DONE = "done"

    class Priority(models.TextChoices):
        NONE = "none"
        LOW = "low"
        MEDIUM = "medium"
        HIGH = "high"
        URGENT = "urgent"

    team = models.ForeignKey(Team, on_delete=models.PROTECT, related_name="issues")
    number = models.PositiveIntegerField()
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.TODO)
    priority = models.CharField(max_length=20, choices=Priority.choices, default=Priority.NONE)
    assignee = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="assigned_issues"
    )
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.CASCADE, related_name="sub_issues")
    labels = models.ManyToManyField(Label, blank=True, related_name="issues")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="created_issues"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["team__key", "number"]
        constraints = [models.UniqueConstraint(fields=["team", "number"], name="unique_issue_number_per_team")]

    @property
    def identifier(self):
        return f"{self.team.key}-{self.number}"

    def __str__(self):
        return self.identifier


class Activity(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="activity")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    verb = models.CharField(max_length=30)
    message = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
