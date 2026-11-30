"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from catalog.models import Actor, Notification

User = get_user_model()


class HiddenTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user("admin", password="x", is_staff=True)
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.actor = Actor.objects.create(name="Zendaya")
        cls.other = Actor.objects.create(name="Dev Patel")

    def as_user(self, user):
        client = APIClient()
        client.force_authenticate(user)
        return client

    def launch_and_publish(self, title, actors):
        admin = self.as_user(self.admin)
        movie_id = admin.post("/api/admin/movies/", {"title": title, "actor_ids": [a.id for a in actors]}, format="json").json()["id"]
        return admin.post(f"/api/admin/movies/{movie_id}/publish/")

    def test_follow_unknown_actor_is_404(self):
        self.assertEqual(self.as_user(self.alice).post("/api/actors/9999/follow/").status_code, 404)

    def test_non_admin_cannot_create_or_publish(self):
        alice = self.as_user(self.alice)
        self.assertEqual(alice.post("/api/admin/movies/", {"title": "X", "actor_ids": []}, format="json").status_code, 403)
        movie_id = self.as_user(self.admin).post("/api/admin/movies/", {"title": "Y", "actor_ids": [self.actor.id]}, format="json").json()["id"]
        self.assertEqual(alice.post(f"/api/admin/movies/{movie_id}/publish/").status_code, 403)

    def test_notification_message_text(self):
        self.as_user(self.alice).post(f"/api/actors/{self.actor.id}/follow/")
        self.launch_and_publish("Spider-Man 4", [self.actor])
        body = self.as_user(self.alice).get("/api/me/notifications/").json()
        self.assertEqual(body["results"][0]["message"], "Zendaya has a new movie: Spider-Man 4")
        self.assertEqual(body["unread_count"], 1)

    def test_notifications_are_private_and_newest_first(self):
        self.as_user(self.alice).post(f"/api/actors/{self.actor.id}/follow/")
        self.launch_and_publish("First", [self.actor])
        self.launch_and_publish("Second", [self.actor])
        alice = self.as_user(self.alice).get("/api/me/notifications/").json()
        self.assertEqual([n["movie"] for n in alice["results"]], ["Second", "First"])
        bob = self.as_user(self.bob).get("/api/me/notifications/").json()
        self.assertEqual(bob["results"], [])

    def test_cannot_read_someone_elses_notification(self):
        self.as_user(self.alice).post(f"/api/actors/{self.actor.id}/follow/")
        self.launch_and_publish("Private", [self.actor])
        note = Notification.objects.get(user=self.alice)
        self.assertEqual(self.as_user(self.bob).post(f"/api/me/notifications/{note.id}/read/").status_code, 404)
        self.assertFalse(Notification.objects.get(pk=note.pk).is_read)

    def test_reading_one_notification_leaves_others_from_same_movie_unread(self):
        alice = self.as_user(self.alice)
        alice.post(f"/api/actors/{self.actor.id}/follow/")
        alice.post(f"/api/actors/{self.other.id}/follow/")
        self.launch_and_publish("Two Stars", [self.actor, self.other])
        first = Notification.objects.filter(user=self.alice).first()
        alice.post(f"/api/me/notifications/{first.id}/read/")
        self.assertEqual(alice.get("/api/me/notifications/unread-count/").json()["unread_count"], 1)

    def test_unfollowed_actor_does_not_notify(self):
        alice = self.as_user(self.alice)
        alice.post(f"/api/actors/{self.actor.id}/follow/")
        alice.delete(f"/api/actors/{self.actor.id}/follow/")
        self.launch_and_publish("Quiet", [self.actor])
        self.assertEqual(Notification.objects.filter(user=self.alice).count(), 0)
