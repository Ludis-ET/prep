from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from issues.models import Activity, Issue, Team

User = get_user_model()


class CreateIssueTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.eng = Team.objects.create(name="Engineering", key="ENG")
        cls.design = Team.objects.create(name="Design", key="DES")

    def setUp(self):
        self.client.force_authenticate(self.alice)

    def create(self, **body):
        return self.client.post("/api/issues/", body, format="json")

    def test_create_issue_returns_the_saved_issue(self):
        response = self.create(title="Login button misaligned", team=self.eng.id)
        self.assertEqual(response.status_code, 201, response.content)
        body = response.json()
        self.assertEqual(body["identifier"], "ENG-1")
        self.assertEqual(body["status"], "todo")
        self.assertEqual(body["priority"], "none")
        self.assertTrue(Issue.objects.filter(pk=body["id"], title="Login button misaligned").exists())

    def test_numbers_count_up_separately_per_team(self):
        ids = [
            self.create(title="a", team=self.eng.id).json()["identifier"],
            self.create(title="b", team=self.eng.id).json()["identifier"],
            self.create(title="c", team=self.design.id).json()["identifier"],
            self.create(title="d", team=self.eng.id).json()["identifier"],
        ]
        self.assertEqual(ids, ["ENG-1", "ENG-2", "DES-1", "ENG-3"])

    def test_title_is_required_and_cannot_be_blank(self):
        missing = self.create(team=self.eng.id)
        self.assertEqual(missing.status_code, 400)
        self.assertIn("title", missing.json())

        blank = self.create(title="   ", team=self.eng.id)
        self.assertEqual(blank.status_code, 400)
        self.assertIn("title", blank.json())
        self.assertEqual(Issue.objects.count(), 0)

    def test_sub_issue_is_linked_to_its_parent(self):
        parent = self.create(title="Checkout redesign", team=self.eng.id).json()
        child = self.create(title="Update cart icon", team=self.eng.id, parent=parent["id"])
        self.assertEqual(child.status_code, 201, child.content)
        self.assertEqual(child.json()["parent"], "ENG-1")
        self.assertEqual(child.json()["identifier"], "ENG-2")

        detail = self.client.get("/api/issues/ENG-1/").json()
        self.assertEqual(detail["sub_issues"], ["ENG-2"])

    def test_parent_must_belong_to_the_same_team(self):
        parent = self.create(title="Brand refresh", team=self.design.id).json()
        response = self.create(title="Fix API", team=self.eng.id, parent=parent["id"])
        self.assertEqual(response.status_code, 400)
        self.assertIn("parent", response.json())
        self.assertEqual(Issue.objects.filter(team=self.eng).count(), 0)

    def test_creation_is_logged(self):
        self.create(title="Crash on launch", team=self.eng.id)
        activity = Activity.objects.get()
        self.assertEqual(activity.verb, "created")
        self.assertEqual(activity.message, "alice created ENG-1")
        self.assertEqual(activity.actor, self.alice)
