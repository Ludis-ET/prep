"""Edge cases for issue creation. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from issues.models import Activity, Issue, Label, Team

User = get_user_model()


class EdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.eng = Team.objects.create(name="Engineering", key="ENG")
        cls.des = Team.objects.create(name="Design", key="DES")
        cls.ops = Team.objects.create(name="Operations", key="OPS")
        cls.bug = Label.objects.create(name="bug")

    def setUp(self):
        self.client.force_authenticate(self.alice)

    def create(self, **body):
        return self.client.post("/api/issues/", body, format="json")

    # --- validation ---
    def test_title_length_limit(self):
        self.assertEqual(self.create(title="x" * 200, team=self.eng.id).status_code, 201)
        self.assertEqual(self.create(title="x" * 201, team=self.eng.id).status_code, 400)

    def test_inner_spaces_in_title_are_kept(self):
        body = self.create(title="  Fix   login   page  ", team=self.eng.id).json()
        self.assertEqual(body["title"], "Fix   login   page")

    def test_invalid_status_and_priority(self):
        self.assertEqual(self.create(title="x", team=self.eng.id, status="blocked").status_code, 400)
        self.assertEqual(self.create(title="x", team=self.eng.id, priority="critical").status_code, 400)

    def test_unknown_assignee(self):
        self.assertEqual(self.create(title="x", team=self.eng.id, assignee=9999).status_code, 400)

    def test_team_must_be_an_id(self):
        self.assertEqual(self.create(title="x", team="ENG").status_code, 400)

    def test_anonymous_requests_are_rejected(self):
        anon = APIClient()
        self.assertIn(anon.post("/api/issues/", {"title": "x", "team": self.eng.id}, format="json").status_code, (401, 403))

    # --- optional fields ---
    def test_null_parent_is_allowed(self):
        body = self.create(title="Top level", team=self.eng.id, parent=None).json()
        self.assertIsNone(body["parent"])

    def test_empty_label_list(self):
        self.assertEqual(self.create(title="x", team=self.eng.id, labels=[]).json()["labels"], [])

    def test_repeated_label_id_is_stored_once(self):
        self.assertEqual(self.create(title="x", team=self.eng.id, labels=[self.bug.id, self.bug.id]).json()["labels"], ["bug"])

    def test_explicit_defaults(self):
        body = self.create(title="x", team=self.eng.id, status="todo", priority="none", description="").json()
        self.assertEqual((body["status"], body["priority"], body["description"]), ("todo", "none", ""))

    # --- numbering & hierarchy ---
    def test_grandchild_issue(self):
        a = self.create(title="Epic", team=self.eng.id).json()
        b = self.create(title="Story", team=self.eng.id, parent=a["id"]).json()
        c = self.create(title="Task", team=self.eng.id, parent=b["id"]).json()
        self.assertEqual((b["parent"], c["parent"], c["identifier"]), ("ENG-1", "ENG-2", "ENG-3"))
        self.assertEqual(self.client.get("/api/issues/ENG-2/").json()["sub_issues"], ["ENG-3"])
        self.assertEqual(self.client.get("/api/issues/ENG-1/").json()["sub_issues"], ["ENG-2"])

    def test_three_teams_interleaved(self):
        order = [self.eng, self.des, self.eng, self.ops, self.des, self.eng]
        ids = [self.create(title="t", team=t.id).json()["identifier"] for t in order]
        self.assertEqual(ids, ["ENG-1", "DES-1", "ENG-2", "OPS-1", "DES-2", "ENG-3"])

    def test_failed_create_does_not_use_up_a_number(self):
        self.assertEqual(self.create(title="x", team=self.eng.id, parent=9999).status_code, 400)
        self.assertEqual(self.create(title="", team=self.eng.id).status_code, 400)
        self.assertEqual(self.create(title="ok", team=self.eng.id).json()["identifier"], "ENG-1")
        self.assertEqual(Activity.objects.count(), 1)

    def test_one_activity_per_issue(self):
        for i in range(3):
            self.create(title=f"t{i}", team=self.ops.id)
        self.assertEqual(list(Activity.objects.order_by("id").values_list("message", flat=True)),
                         ["alice created OPS-1", "alice created OPS-2", "alice created OPS-3"])

    # --- lookups ---
    def test_unknown_team_filter_returns_empty_list(self):
        self.create(title="x", team=self.eng.id)
        self.assertEqual(self.client.get("/api/issues/", {"team": "XYZ"}).json(), [])

    def test_malformed_identifiers_are_404(self):
        self.create(title="x", team=self.eng.id)
        for ident in ("ENG", "ENG-", "ENG-abc", "-1", "ENG-0"):
            self.assertEqual(self.client.get(f"/api/issues/{ident}/").status_code, 404, ident)

    def test_list_returns_every_team_in_order(self):
        self.create(title="a", team=self.ops.id)
        self.create(title="b", team=self.des.id)
        self.create(title="c", team=self.des.id)
        self.assertEqual([i["identifier"] for i in self.client.get("/api/issues/").json()], ["DES-1", "DES-2", "OPS-1"])
