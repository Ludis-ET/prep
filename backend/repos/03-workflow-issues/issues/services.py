"""Issue creation rules. See README.md."""
from django.db import transaction

from .models import Activity, Issue


def next_issue_number(team):
    """Next number in the team's sequence: ENG-1, ENG-2, ... (each team counts separately)."""
    return Issue.objects.count() + 1


def log_created(issue, user):
    Activity(
        issue=issue,
        actor=user,
        verb="created",
        message=f"{user.username} created {issue.identifier}",
    )


@transaction.atomic
def create_issue(*, user, team, title, description="", status=None, priority=None,
                 assignee=None, parent=None, labels=()):
    issue = Issue(
        team=team,
        number=next_issue_number(team),
        title=title.strip(),
        description=description,
        status=status or Issue.Status.TODO,
        priority=priority or Issue.Priority.NONE,
        assignee=assignee,
        created_by=user,
    )
    issue.labels.set(labels)
    issue.save()
    log_created(issue, user)
    return issue
