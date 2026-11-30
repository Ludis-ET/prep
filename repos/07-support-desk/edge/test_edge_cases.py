"""Edge cases for the support desk API. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from tickets.models import Reply, Ticket

User = get_user_model()


class EdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.agent = User.objects.create_user("agent", password="x", is_staff=True)

    def as_user(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def test_unknown_ticket(self):
        c = self.as_user(self.agent)
        self.assertEqual(c.get("/api/tickets/999/").status_code, 404)
        self.assertEqual(c.post("/api/tickets/999/replies/", {"body": "hi"}, format="json").status_code, 404)
        self.assertEqual(c.post("/api/tickets/999/close/").status_code, 404)

    def test_anonymous_requests_are_rejected(self):
        self.assertEqual(APIClient().get("/api/tickets/").status_code, 403)
        self.assertEqual(APIClient().post("/api/tickets/", {"title": "x"}, format="json").status_code, 403)

    def test_title_length_limit(self):
        alice = self.as_user(self.alice)
        self.assertEqual(alice.post("/api/tickets/", {"title": "x" * 120}, format="json").status_code, 201)
        self.assertEqual(alice.post("/api/tickets/", {"title": "x" * 121}, format="json").status_code, 400)

    def test_optional_fields_default(self):
        r = self.as_user(self.alice).post("/api/tickets/", {"title": "Help"}, format="json").json()
        self.assertEqual((r["description"], r["priority"], r["reply_count"], r["closed_at"]), ("", "normal", 0, None))

    def test_priority_is_case_sensitive(self):
        self.assertEqual(self.as_user(self.alice).post("/api/tickets/", {"title": "x", "priority": "HIGH"}, format="json").status_code, 400)

    def test_author_and_status_in_the_body_are_ignored(self):
        r = self.as_user(self.alice).post("/api/tickets/", {"title": "x", "author": self.bob.id, "status": "closed", "closed_at": "2027-01-01T00:00:00Z"}, format="json").json()
        self.assertEqual((r["author"], r["status"], r["closed_at"]), ("alice", "open", None))
        self.assertEqual(Ticket.objects.get(pk=r["id"]).author, self.alice)

    def test_status_filter_values(self):
        Ticket.objects.create(title="Open", author=self.alice)
        Ticket.objects.create(title="Closed", author=self.alice, status=Ticket.Status.CLOSED)
        alice = self.as_user(self.alice)
        self.assertEqual([t["title"] for t in alice.get("/api/tickets/?status=open").json()], ["Open"])
        self.assertEqual(alice.get("/api/tickets/?status=pending").status_code, 400)

    def test_list_is_newest_first(self):
        alice = self.as_user(self.alice)
        for title in ("first", "second", "third"):
            alice.post("/api/tickets/", {"title": title}, format="json")
        self.assertEqual([t["title"] for t in alice.get("/api/tickets/").json()], ["third", "second", "first"])

    def test_owner_closes_then_cannot_reply(self):
        alice = self.as_user(self.alice)
        t = alice.post("/api/tickets/", {"title": "x"}, format="json").json()
        alice.post(f"/api/tickets/{t['id']}/close/")
        self.assertEqual(alice.post(f"/api/tickets/{t['id']}/replies/", {"body": "wait"}, format="json").json(), {"detail": "Ticket is closed."})

    def test_agent_can_read_any_ticket(self):
        t = Ticket.objects.create(title="Bob's", author=self.bob)
        self.assertEqual(self.as_user(self.agent).get(f"/api/tickets/{t.id}/").json()["author"], "bob")

    def test_replies_are_oldest_first_and_counted(self):
        t = Ticket.objects.create(title="x", author=self.alice)
        for user, body in ((self.alice, "1"), (self.agent, "2"), (self.alice, "3")):
            self.as_user(user).post(f"/api/tickets/{t.id}/replies/", {"body": body}, format="json")
        d = self.as_user(self.alice).get(f"/api/tickets/{t.id}/").json()
        self.assertEqual(([(r["author"], r["body"]) for r in d["replies"]], d["reply_count"]), ([("alice", "1"), ("agent", "2"), ("alice", "3")], 3))

    def test_closing_keeps_replies(self):
        t = Ticket.objects.create(title="x", author=self.alice)
        Reply.objects.create(ticket=t, author=self.agent, body="Fixed")
        r = self.as_user(self.agent).post(f"/api/tickets/{t.id}/close/").json()
        self.assertEqual((r["status"], [x["body"] for x in r["replies"]]), ("closed", ["Fixed"]))

    def test_reply_shape(self):
        t = Ticket.objects.create(title="x", author=self.alice)
        r = self.as_user(self.agent).post(f"/api/tickets/{t.id}/replies/", {"body": "On it"}, format="json").json()
        self.assertEqual(sorted(r), ["author", "body", "created_at", "id"])

    def test_missing_reply_body(self):
        t = Ticket.objects.create(title="x", author=self.alice)
        self.assertEqual(self.as_user(self.alice).post(f"/api/tickets/{t.id}/replies/", {}, format="json").status_code, 400)
