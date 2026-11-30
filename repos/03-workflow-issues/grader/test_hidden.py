"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from issues.models import Activity, Issue, Label, Team

User = get_user_model()


class HiddenTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.eng = Team.objects.create(name="Engineering", key="ENG")
        cls.ops = Team.objects.create(name="Operations", key="OPS")
        cls.bug = Label.objects.create(name="bug")
        cls.ui = Label.objects.create(name="ui")

    def setUp(self):
        self.client.force_authenticate(self.alice)

    def create(self, **body):
        return self.client.post("/api/issues/", body, format="json")

    def test_optional_fields_are_saved(self):
        response = self.create(
            title="  Dark mode flicker  ", team=self.eng.id, description="Repro on Safari",
            status="in_progress", priority="high", assignee=self.bob.id, labels=[self.bug.id, self.ui.id],
        )
        self.assertEqual(response.status_code, 201, response.content)
        body = response.json()
        self.assertEqual(body["title"], "Dark mode flicker")
        self.assertEqual(body["assignee"], "bob")
        self.assertEqual(sorted(body["labels"]), ["bug", "ui"])
        self.assertEqual((body["status"], body["priority"]), ("in_progress", "high"))

    def test_team_is_required_and_must_exist(self):
        self.assertEqual(self.create(title="x").status_code, 400)
        self.assertEqual(self.create(title="x", team=999).status_code, 400)

    def test_unknown_parent_or_label_creates_nothing(self):
        self.assertEqual(self.create(title="x", team=self.eng.id, parent=999).status_code, 400)
        self.assertEqual(self.create(title="x", team=self.eng.id, labels=[999]).status_code, 400)
        self.assertEqual(Issue.objects.count(), 0)
        self.assertEqual(Activity.objects.count(), 0)

    def test_numbering_continues_after_gaps(self):
        Issue.objects.create(team=self.ops, number=7, title="legacy")
        self.assertEqual(self.create(title="next", team=self.ops.id).json()["identifier"], "OPS-8")

    def test_sub_issue_gets_its_own_number(self):
        parent = self.create(title="Epic", team=self.ops.id).json()
        a = self.create(title="Part A", team=self.ops.id, parent=parent["id"]).json()
        b = self.create(title="Part B", team=self.ops.id, parent=parent["id"]).json()
        self.assertEqual([a["identifier"], b["identifier"]], ["OPS-2", "OPS-3"])
        detail = self.client.get("/api/issues/OPS-1/").json()
        self.assertEqual(detail["sub_issues"], ["OPS-2", "OPS-3"])

    def test_list_can_filter_by_team(self):
        self.create(title="e1", team=self.eng.id)
        self.create(title="o1", team=self.ops.id)
        body = self.client.get("/api/issues/", {"team": "OPS"}).json()
        self.assertEqual([i["identifier"] for i in body], ["OPS-1"])

    def test_unknown_identifier_is_404(self):
        self.assertEqual(self.client.get("/api/issues/ENG-42/").status_code, 404)
