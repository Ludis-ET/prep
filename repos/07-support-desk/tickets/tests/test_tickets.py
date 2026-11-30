from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from tickets.models import Ticket

User = get_user_model()


class TicketTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.agent = User.objects.create_user("agent", password="x", is_staff=True)

    def as_user(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def test_created_ticket_is_saved(self):
        alice = self.as_user(self.alice)
        r = alice.post("/api/tickets/", {"title": "Order arrived damaged", "priority": "high"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertIsNotNone(r.json().get("id"))
        self.assertEqual((r.json()["author"], r.json()["status"]), ("alice", "open"))
        self.assertEqual([t["title"] for t in alice.get("/api/tickets/").json()], ["Order arrived damaged"])

    def test_blank_title_is_rejected(self):
        alice = self.as_user(self.alice)
        self.assertEqual(alice.post("/api/tickets/", {"title": "   "}, format="json").status_code, 400)
        self.assertEqual(alice.post("/api/tickets/", {"description": "no title"}, format="json").status_code, 400)

    def test_agent_reply_is_saved_with_the_agent_as_author(self):
        ticket = Ticket.objects.create(title="Refund", author=self.alice)
        r = self.as_user(self.agent).post(f"/api/tickets/{ticket.id}/replies/", {"body": "Refund issued."}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["author"], "agent")
        detail = self.as_user(self.alice).get(f"/api/tickets/{ticket.id}/").json()
        self.assertEqual(([x["body"] for x in detail["replies"]], detail["reply_count"]), (["Refund issued."], 1))

    def test_closed_ticket_takes_no_replies(self):
        ticket = Ticket.objects.create(title="Login", author=self.alice, status=Ticket.Status.CLOSED)
        r = self.as_user(self.alice).post(f"/api/tickets/{ticket.id}/replies/", {"body": "Still broken"}, format="json")
        self.assertEqual((r.status_code, r.json()), (400, {"detail": "Ticket is closed."}))

    def test_closing_a_ticket_is_saved(self):
        ticket = Ticket.objects.create(title="Login", author=self.alice)
        alice = self.as_user(self.alice)
        self.assertEqual(alice.post(f"/api/tickets/{ticket.id}/close/").status_code, 200)
        detail = alice.get(f"/api/tickets/{ticket.id}/").json()
        self.assertEqual(detail["status"], "closed")
        self.assertIsNotNone(detail["closed_at"])

    def test_customers_only_see_their_own_tickets(self):
        Ticket.objects.create(title="Alice's ticket", author=self.alice)
        Ticket.objects.create(title="Bob's ticket", author=self.bob)
        self.assertEqual([t["title"] for t in self.as_user(self.bob).get("/api/tickets/").json()], ["Bob's ticket"])
        self.assertEqual(len(self.as_user(self.agent).get("/api/tickets/").json()), 2)
