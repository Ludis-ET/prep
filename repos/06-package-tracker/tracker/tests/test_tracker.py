from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from tracker.models import Package

User = get_user_model()
URL = "/api/packages/AMZ1001/checkpoints/"


class TrackingTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.scanner = User.objects.create_user("scanner", password="x", is_staff=True)
        cls.pkg = Package.objects.create(tracking_number="AMZ1001", sender=cls.alice, recipient_name="Bob")

    def setUp(self):
        self.client.force_authenticate(self.scanner)

    def scan(self, status, at, location="Seattle FC"):
        return self.client.post(URL, {"location": location, "status": status, "timestamp": at}, format="json")

    def test_scans_move_the_package_along(self):
        self.assertEqual(self.scan("PICKED_UP", "2027-01-10T08:00:00Z").status_code, 201)
        r = self.scan("IN_TRANSIT", "2027-01-10T12:00:00Z", "Portland Hub")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["current_status"], "IN_TRANSIT")
        self.assertEqual([c["location"] for c in r.json()["checkpoints"]], ["Seattle FC", "Portland Hub"])

    def test_delivered_package_cannot_go_back_in_transit(self):
        self.pkg.current_status = Package.Status.DELIVERED
        self.pkg.save()
        r = self.scan("IN_TRANSIT", "2027-01-11T09:00:00Z")
        self.assertEqual((r.status_code, r.json()), (400, {"detail": "Cannot go from DELIVERED to IN_TRANSIT."}))
        self.pkg.refresh_from_db()
        self.assertEqual(self.pkg.current_status, "DELIVERED")

    def test_scan_older_than_the_latest_is_rejected(self):
        self.scan("PICKED_UP", "2027-01-10T10:00:00Z")
        r = self.scan("IN_TRANSIT", "2027-01-10T09:00:00Z")
        self.assertEqual((r.status_code, r.json()), (400, {"detail": "Scan is older than the latest checkpoint."}))

    def test_delivered_at_is_the_scan_time(self):
        self.pkg.current_status = Package.Status.OUT_FOR_DELIVERY
        self.pkg.save()
        r = self.scan("DELIVERED", "2027-01-12T15:30:00Z", "Doorstep")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["delivered_at"], "2027-01-12T15:30:00Z")

    def test_private_package_is_only_visible_to_its_sender(self):
        Package.objects.create(tracking_number="AMZ9999", sender=self.alice, recipient_name="Carol", is_private=True)
        self.assertEqual(APIClient().get("/api/packages/AMZ9999/").status_code, 403)
        sender = APIClient()
        sender.force_authenticate(self.alice)
        self.assertEqual(sender.get("/api/packages/AMZ9999/").status_code, 200)

    def test_retried_scan_is_rejected_as_a_duplicate(self):
        self.assertEqual(self.scan("PICKED_UP", "2027-01-15T12:00:00Z").status_code, 201)
        r = self.scan("PICKED_UP", "2027-01-15T12:00:00Z")
        self.assertEqual((r.status_code, r.json()), (400, {"detail": "Duplicate scan."}))
