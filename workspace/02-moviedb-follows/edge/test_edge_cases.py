"""Edge cases for follows, launches and notifications. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from catalog.models import Actor, Follow, Notification

User = get_user_model()


class EdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user("admin", password="x", is_staff=True)
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.zendaya = Actor.objects.create(name="Zendaya")
        cls.dev = Actor.objects.create(name="Dev Patel")
        cls.cate = Actor.objects.create(name="Cate Blanchett")

    def as_user(self, user):
        client = APIClient()
        if user:
            client.force_authenticate(user)
        return client

    def create_movie(self, title, actors):
        r = self.as_user(self.admin).post("/api/admin/movies/", {"title": title, "actor_ids": [a.id for a in actors]}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        return r.json()["id"]

    def publish(self, movie_id):
        return self.as_user(self.admin).post(f"/api/admin/movies/{movie_id}/publish/")

    # --- authentication & missing objects ---
    def test_anonymous_requests_are_rejected(self):
        anon = self.as_user(None)
        self.assertIn(anon.post(f"/api/actors/{self.zendaya.id}/follow/").status_code, (401, 403))
        self.assertIn(anon.get("/api/me/notifications/").status_code, (401, 403))
        self.assertIn(anon.get("/api/me/following/").status_code, (401, 403))

    def test_unfollow_unknown_actor_is_404(self):
        self.assertEqual(self.as_user(self.alice).delete("/api/actors/9999/follow/").status_code, 404)

    def test_publish_unknown_movie_is_404(self):
        self.assertEqual(self.publish(9999).status_code, 404)

    def test_read_unknown_notification_is_404(self):
        self.assertEqual(self.as_user(self.alice).post("/api/me/notifications/9999/read/").status_code, 404)

    # --- follows ---
    def test_follow_again_after_unfollowing(self):
        alice = self.as_user(self.alice)
        self.assertEqual(alice.post(f"/api/actors/{self.dev.id}/follow/").status_code, 201)
        self.assertEqual(alice.delete(f"/api/actors/{self.dev.id}/follow/").status_code, 204)
        self.assertEqual(alice.post(f"/api/actors/{self.dev.id}/follow/").status_code, 201)
        self.assertEqual(Follow.objects.filter(user=self.alice, actor=self.dev).count(), 1)

    def test_following_list_is_sorted_and_private(self):
        alice = self.as_user(self.alice)
        for actor in (self.zendaya, self.cate, self.dev):
            alice.post(f"/api/actors/{actor.id}/follow/")
        self.as_user(self.bob).post(f"/api/actors/{self.zendaya.id}/follow/")
        self.assertEqual([a["name"] for a in alice.get("/api/me/following/").json()], ["Cate Blanchett", "Dev Patel", "Zendaya"])
        self.assertEqual([a["name"] for a in self.as_user(self.bob).get("/api/me/following/").json()], ["Zendaya"])

    def test_empty_following_list(self):
        self.assertEqual(self.as_user(self.alice).get("/api/me/following/").json(), [])

    # --- movie creation validation ---
    def test_create_movie_needs_title_and_known_actors(self):
        admin = self.as_user(self.admin)
        self.assertEqual(admin.post("/api/admin/movies/", {"actor_ids": [self.dev.id]}, format="json").status_code, 400)
        self.assertEqual(admin.post("/api/admin/movies/", {"title": "X", "actor_ids": [9999]}, format="json").status_code, 400)

    def test_movie_without_cast_can_be_published(self):
        movie_id = self.create_movie("Documentary", [])
        self.assertEqual(self.publish(movie_id).status_code, 200)
        self.assertEqual(Notification.objects.count(), 0)

    # --- notifications ---
    def test_nobody_follows_the_cast(self):
        self.as_user(self.alice).post(f"/api/actors/{self.cate.id}/follow/")
        self.publish(self.create_movie("Solo", [self.dev]))
        self.assertEqual(Notification.objects.count(), 0)

    def test_two_movies_two_notifications(self):
        self.as_user(self.alice).post(f"/api/actors/{self.zendaya.id}/follow/")
        self.publish(self.create_movie("One", [self.zendaya]))
        self.publish(self.create_movie("Two", [self.zendaya]))
        self.assertEqual(self.as_user(self.alice).get("/api/me/notifications/unread-count/").json()["unread_count"], 2)

    def test_following_after_publish_does_not_backfill(self):
        movie_id = self.create_movie("Early", [self.zendaya])
        self.publish(movie_id)
        self.as_user(self.alice).post(f"/api/actors/{self.zendaya.id}/follow/")
        self.assertEqual(Notification.objects.filter(user=self.alice).count(), 0)

    def test_unread_count_starts_at_zero(self):
        self.assertEqual(self.as_user(self.alice).get("/api/me/notifications/unread-count/").json(), {"unread_count": 0})

    def test_marking_read_twice_is_harmless(self):
        alice = self.as_user(self.alice)
        alice.post(f"/api/actors/{self.zendaya.id}/follow/")
        self.publish(self.create_movie("Twice", [self.zendaya]))
        note = Notification.objects.get(user=self.alice)
        self.assertEqual(alice.post(f"/api/me/notifications/{note.id}/read/").status_code, 200)
        self.assertEqual(alice.post(f"/api/me/notifications/{note.id}/read/").status_code, 200)
        self.assertEqual(alice.get("/api/me/notifications/unread-count/").json()["unread_count"], 0)

    def test_list_count_matches_unread_endpoint(self):
        alice = self.as_user(self.alice)
        alice.post(f"/api/actors/{self.zendaya.id}/follow/")
        alice.post(f"/api/actors/{self.dev.id}/follow/")
        self.publish(self.create_movie("Ensemble", [self.zendaya, self.dev]))
        listing = alice.get("/api/me/notifications/").json()
        self.assertEqual(listing["unread_count"], alice.get("/api/me/notifications/unread-count/").json()["unread_count"])
        self.assertEqual(len(listing["results"]), 2)
        self.assertTrue(all(n["is_read"] is False for n in listing["results"]))
