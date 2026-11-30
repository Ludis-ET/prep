"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from tracker.models import Checkpoint, Package

User = get_user_model()


class HiddenTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.eve = User.objects.create_user("eve", password="x")
        cls.scanner = User.objects.create_user("scanner", password="x", is_staff=True)
        cls.pkg = Package.objects.create(tracking_number="HID1", sender=cls.alice, recipient_name="Bob")

    def setUp(self):
        self.client.force_authenticate(self.scanner)

    def scan(self, status, at, location="Hub"):
        return self.client.post("/api/packages/HID1/checkpoints/", {"location": location, "status": status, "timestamp": at}, format="json")

    def test_created_cannot_jump_to_delivered(self):
        r = self.scan("DELIVERED", "2027-02-01T10:00:00Z")
        self.assertEqual((r.status_code, r.json()), (400, {"detail": "Cannot go from CREATED to DELIVERED."}))

    def test_recovering_from_an_exception(self):
        for i, s in enumerate(["PICKED_UP", "IN_TRANSIT", "EXCEPTION", "OUT_FOR_DELIVERY", "DELIVERED"]):
            self.assertEqual(self.scan(s, f"2027-02-01T1{i}:00:00Z").status_code, 201, s)
        self.pkg.refresh_from_db()
        self.assertEqual(self.pkg.current_status, "DELIVERED")

    def test_unknown_status_is_rejected(self):
        self.assertEqual(self.scan("LOST", "2027-02-01T10:00:00Z").status_code, 400)
        self.assertEqual(Checkpoint.objects.count(), 0)

    def test_unreadable_timestamp_is_rejected(self):
        self.assertEqual(self.scan("PICKED_UP", "yesterday").status_code, 400)

    def test_same_timestamp_as_the_latest_is_allowed(self):
        self.scan("PICKED_UP", "2027-02-01T10:00:00Z")
        self.scan("IN_TRANSIT", "2027-02-01T11:00:00Z", "Hub A")
        self.assertEqual(self.scan("IN_TRANSIT", "2027-02-01T11:00:00Z", "Hub B").status_code, 201)

    def test_rejected_scan_changes_nothing(self):
        self.scan("PICKED_UP", "2027-02-01T10:00:00Z")
        self.scan("OUT_FOR_DELIVERY", "2027-02-01T11:00:00Z")
        self.pkg.refresh_from_db()
        self.assertEqual((self.pkg.current_status, self.pkg.checkpoints.count()), ("PICKED_UP", 1))

    def test_late_scan_is_rejected_even_when_the_transition_is_valid(self):
        self.scan("PICKED_UP", "2027-02-01T10:00:00Z")
        self.scan("IN_TRANSIT", "2027-02-01T12:00:00Z")
        r = self.scan("IN_TRANSIT", "2027-02-01T11:00:00Z", "Delayed Hub")
        self.assertEqual(r.json(), {"detail": "Scan is older than the latest checkpoint."})

    def test_private_package_access(self):
        self.pkg.is_private = True
        self.pkg.save()
        eve = APIClient()
        eve.force_authenticate(self.eve)
        self.assertEqual(eve.get("/api/packages/HID1/").status_code, 403)
        self.assertEqual(self.client.get("/api/packages/HID1/").status_code, 200)

    def test_delivered_at_stays_empty_until_delivery(self):
        r = self.scan("PICKED_UP", "2027-02-01T10:00:00Z")
        self.assertIsNone(r.json()["delivered_at"])
