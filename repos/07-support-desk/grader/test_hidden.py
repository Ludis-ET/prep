"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from tickets.models import Reply, Ticket

User = get_user_model()


class HiddenTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.agent = User.objects.create_user("agent", password="x", is_staff=True)

    def as_user(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def test_another_customers_ticket_does_not_exist_for_you(self):
        t = Ticket.objects.create(title="Private", author=self.alice)
        bob = self.as_user(self.bob)
        self.assertEqual(bob.get(f"/api/tickets/{t.id}/").status_code, 404)
        self.assertEqual(bob.post(f"/api/tickets/{t.id}/replies/", {"body": "hi"}, format="json").status_code, 404)
        self.assertEqual(bob.post(f"/api/tickets/{t.id}/close/").status_code, 404)
        t.refresh_from_db()
        self.assertEqual((t.status, t.replies.count()), ("open", 0))

    def test_agent_can_close_any_ticket(self):
        t = Ticket.objects.create(title="Login", author=self.alice)
        self.assertEqual(self.as_user(self.agent).post(f"/api/tickets/{t.id}/close/").status_code, 200)
        t.refresh_from_db()
        self.assertEqual(t.status, "closed")

    def test_closing_twice(self):
        t = Ticket.objects.create(title="Login", author=self.alice)
        alice = self.as_user(self.alice)
        alice.post(f"/api/tickets/{t.id}/close/")
        r = alice.post(f"/api/tickets/{t.id}/close/")
        self.assertEqual((r.status_code, r.json()), (400, {"detail": "Ticket is already closed."}))

    def test_owner_can_reply_to_their_own_ticket(self):
        t = Ticket.objects.create(title="Login", author=self.alice)
        r = self.as_user(self.alice).post(f"/api/tickets/{t.id}/replies/", {"body": "More info"}, format="json")
        self.assertEqual((r.status_code, r.json()["author"]), (201, "alice"))

    def test_reply_count_per_ticket_in_the_list(self):
        a = Ticket.objects.create(title="A", author=self.alice)
        Ticket.objects.create(title="B", author=self.alice)
        for body in ("one", "two"):
            Reply.objects.create(ticket=a, author=self.agent, body=body)
        counts = {t["title"]: t["reply_count"] for t in self.as_user(self.alice).get("/api/tickets/").json()}
        self.assertEqual(counts, {"A": 2, "B": 0})

    def test_status_filter_still_works_for_customers(self):
        Ticket.objects.create(title="Open one", author=self.alice)
        Ticket.objects.create(title="Closed one", author=self.alice, status=Ticket.Status.CLOSED)
        Ticket.objects.create(title="Bob closed", author=self.bob, status=Ticket.Status.CLOSED)
        self.assertEqual([t["title"] for t in self.as_user(self.alice).get("/api/tickets/?status=closed").json()], ["Closed one"])

    def test_priority_rules(self):
        alice = self.as_user(self.alice)
        self.assertEqual(alice.post("/api/tickets/", {"title": "x"}, format="json").json()["priority"], "normal")
        self.assertEqual(alice.post("/api/tickets/", {"title": "x", "priority": "urgent"}, format="json").status_code, 400)

    def test_blank_reply_is_rejected(self):
        t = Ticket.objects.create(title="Login", author=self.alice)
        self.assertEqual(self.as_user(self.agent).post(f"/api/tickets/{t.id}/replies/", {"body": "  "}, format="json").status_code, 400)
        self.assertEqual(Reply.objects.count(), 0)

    def test_agent_cannot_reply_to_a_closed_ticket(self):
        t = Ticket.objects.create(title="Login", author=self.alice, status=Ticket.Status.CLOSED)
        self.assertEqual(self.as_user(self.agent).post(f"/api/tickets/{t.id}/replies/", {"body": "hi"}, format="json").status_code, 400)
