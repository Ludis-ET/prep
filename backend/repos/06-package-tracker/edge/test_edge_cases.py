"""Edge cases for the tracking API. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from tracker.models import Package

User = get_user_model()
URL = "/api/packages/EDGE1/checkpoints/"


class EdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.scanner = User.objects.create_user("scanner", password="x", is_staff=True)
        cls.pkg = Package.objects.create(tracking_number="EDGE1", sender=cls.alice, recipient_name="Bob")

    def setUp(self):
        self.client.force_authenticate(self.scanner)

    def post(self, body):
        return self.client.post(URL, body, format="json")

    def scan(self, status, at=None, location="Hub", **extra):
        body = {"location": location, "status": status, **extra}
        if at is not None:
            body["timestamp"] = at
        return self.post(body)

    def test_unknown_tracking_number(self):
        self.assertEqual(APIClient().get("/api/packages/NOPE/").status_code, 404)
        self.assertEqual(self.client.post("/api/packages/NOPE/checkpoints/", {"location": "Hub", "status": "PICKED_UP"}, format="json").status_code, 404)

    def test_public_package_is_visible_to_anonymous_users(self):
        self.assertEqual(APIClient().get("/api/packages/EDGE1/").status_code, 200)

    def test_only_staff_can_scan(self):
        alice = APIClient()
        alice.force_authenticate(self.alice)
        self.assertEqual(alice.post(URL, {"location": "Hub", "status": "PICKED_UP"}, format="json").status_code, 403)
        self.assertEqual(APIClient().post(URL, {"location": "Hub", "status": "PICKED_UP"}, format="json").status_code, 403)

    def test_missing_or_blank_fields(self):
        for body in ({"status": "PICKED_UP"}, {"location": "   ", "status": "PICKED_UP"}, {"location": "Hub"}, {"location": "Hub", "status": "picked_up"}):
            self.assertEqual(self.post(body).status_code, 400, body)
        self.assertEqual(self.pkg.checkpoints.count(), 0)

    def test_details_are_optional_but_limited(self):
        self.assertEqual(self.scan("PICKED_UP", "2027-03-01T10:00:00Z", details="x" * 256).status_code, 400)
        r = self.scan("PICKED_UP", "2027-03-01T10:00:00Z")
        self.assertEqual(r.json()["checkpoints"][0]["details"], "")

    def test_timestamp_without_offset_is_utc(self):
        self.scan("PICKED_UP", "2027-03-01T10:00:00")
        self.assertEqual(self.scan("IN_TRANSIT", "2027-03-01T09:30:00+00:00").status_code, 400)

    def test_offsets_are_compared_as_instants(self):
        self.scan("PICKED_UP", "2027-03-01T10:30:00Z")
        self.assertEqual(self.scan("IN_TRANSIT", "2027-03-01T12:00:00+02:00").status_code, 400)
        self.assertEqual(self.scan("IN_TRANSIT", "2027-03-01T13:00:00+02:00").status_code, 201)

    def test_delivered_at_is_reported_in_utc(self):
        for i, s in enumerate(["PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY"]):
            self.scan(s, f"2027-03-01T0{i}:00:00Z")
        self.assertEqual(self.scan("DELIVERED", "2027-03-01T12:00:00+02:00").json()["delivered_at"], "2027-03-01T10:00:00Z")

    def test_missing_timestamp_means_now(self):
        self.assertEqual(self.scan("PICKED_UP").status_code, 201)
        self.assertEqual(self.scan("IN_TRANSIT", "2020-01-01T00:00:00Z").status_code, 400)

    def test_duplicate_with_different_details_is_still_a_duplicate(self):
        self.scan("PICKED_UP", "2027-03-01T10:00:00Z", details="first")
        self.assertEqual(self.scan("PICKED_UP", "2027-03-01T10:00:00Z", details="retry").json(), {"detail": "Duplicate scan."})

    def test_same_hub_later_is_not_a_duplicate(self):
        self.scan("PICKED_UP", "2027-03-01T10:00:00Z")
        self.scan("IN_TRANSIT", "2027-03-01T11:00:00Z")
        self.assertEqual(self.scan("IN_TRANSIT", "2027-03-01T12:00:00Z").status_code, 201)

    def test_nothing_follows_delivered(self):
        self.pkg.current_status = Package.Status.DELIVERED
        self.pkg.save()
        for s in ("EXCEPTION", "DELIVERED", "OUT_FOR_DELIVERY"):
            self.assertEqual(self.scan(s, "2027-03-02T10:00:00Z", location=s).json(), {"detail": f"Cannot go from DELIVERED to {s}."})

    def test_exception_cannot_skip_to_delivered(self):
        self.scan("EXCEPTION", "2027-03-01T10:00:00Z")
        self.assertEqual(self.scan("DELIVERED", "2027-03-01T11:00:00Z").status_code, 400)

    def test_checkpoints_are_listed_oldest_first(self):
        self.scan("PICKED_UP", "2027-03-01T10:00:00Z", location="A")
        self.scan("IN_TRANSIT", "2027-03-01T10:00:00Z", location="B")
        self.scan("IN_TRANSIT", "2027-03-01T11:00:00Z", location="C")
        self.assertEqual([c["location"] for c in APIClient().get("/api/packages/EDGE1/").json()["checkpoints"]], ["A", "B", "C"])
