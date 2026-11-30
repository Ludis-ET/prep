from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from catalog.models import Actor, Follow, Notification

User = get_user_model()


class FollowsAndNotificationsTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user("admin", password="x", is_staff=True)
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.carol = User.objects.create_user("carol", password="x")
        cls.zendaya = Actor.objects.create(name="Zendaya")
        cls.dev = Actor.objects.create(name="Dev Patel")
        cls.cate = Actor.objects.create(name="Cate Blanchett")

    def as_user(self, user):
        client = APIClient()
        client.force_authenticate(user)
        return client

    def follow(self, user, actor):
        return self.as_user(user).post(f"/api/actors/{actor.id}/follow/")

    def launch(self, title, actors):
        admin = self.as_user(self.admin)
        created = admin.post("/api/admin/movies/", {"title": title, "actor_ids": [a.id for a in actors]}, format="json")
        self.assertEqual(created.status_code, 201)
        movie_id = created.json()["id"]
        return admin, movie_id

    def test_follow_persists(self):
        response = self.follow(self.alice, self.zendaya)
        self.assertEqual(response.status_code, 201)
        self.assertTrue(Follow.objects.filter(user=self.alice, actor=self.zendaya).exists())

        following = self.as_user(self.alice).get("/api/me/following/")
        self.assertEqual([a["name"] for a in following.json()], ["Zendaya"])

    def test_cannot_follow_the_same_actor_twice(self):
        self.assertEqual(self.follow(self.alice, self.dev).status_code, 201)
        second = self.follow(self.alice, self.dev)
        self.assertEqual(second.status_code, 400)
        self.assertEqual(Follow.objects.filter(user=self.alice, actor=self.dev).count(), 1)

    def test_unfollow_only_removes_your_own_follow(self):
        self.follow(self.alice, self.zendaya)
        self.follow(self.bob, self.zendaya)

        response = self.as_user(self.alice).delete(f"/api/actors/{self.zendaya.id}/follow/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Follow.objects.filter(user=self.alice, actor=self.zendaya).exists())
        self.assertTrue(Follow.objects.filter(user=self.bob, actor=self.zendaya).exists())

        again = self.as_user(self.alice).delete(f"/api/actors/{self.zendaya.id}/follow/")
        self.assertEqual(again.status_code, 400)

    def test_publishing_notifies_followers_once_per_followed_actor(self):
        self.follow(self.alice, self.zendaya)
        self.follow(self.alice, self.dev)
        self.follow(self.bob, self.zendaya)
        # carol follows nobody in the cast
        self.follow(self.carol, self.cate)

        admin, movie_id = self.launch("Dune: Part Three", [self.zendaya, self.dev])
        self.assertEqual(Notification.objects.count(), 0, "Unpublished movies must not notify anyone")

        published = admin.post(f"/api/admin/movies/{movie_id}/publish/")
        self.assertEqual(published.status_code, 200)

        self.assertEqual(Notification.objects.filter(user=self.alice).count(), 2)
        self.assertEqual(Notification.objects.filter(user=self.bob).count(), 1)
        self.assertEqual(Notification.objects.filter(user=self.carol).count(), 0)

        again = admin.post(f"/api/admin/movies/{movie_id}/publish/")
        self.assertEqual(again.status_code, 400)
        self.assertEqual(Notification.objects.count(), 3)

    def test_unread_count_drops_after_reading(self):
        self.follow(self.alice, self.zendaya)
        self.follow(self.alice, self.dev)
        admin, movie_id = self.launch("Challengers 2", [self.zendaya])
        admin.post(f"/api/admin/movies/{movie_id}/publish/")
        admin, movie_id = self.launch("Monkey Man 2", [self.dev])
        admin.post(f"/api/admin/movies/{movie_id}/publish/")

        alice = self.as_user(self.alice)
        self.assertEqual(alice.get("/api/me/notifications/unread-count/").json()["unread_count"], 2)

        first = Notification.objects.filter(user=self.alice).first()
        self.assertEqual(alice.post(f"/api/me/notifications/{first.id}/read/").status_code, 200)
        self.assertEqual(alice.get("/api/me/notifications/unread-count/").json()["unread_count"], 1)

    def test_reading_a_notification_does_not_affect_other_users(self):
        self.follow(self.alice, self.zendaya)
        self.follow(self.bob, self.zendaya)
        admin, movie_id = self.launch("Euphoria: The Movie", [self.zendaya])
        admin.post(f"/api/admin/movies/{movie_id}/publish/")

        alice_note = Notification.objects.get(user=self.alice)
        self.as_user(self.alice).post(f"/api/me/notifications/{alice_note.id}/read/")

        bob = self.as_user(self.bob)
        self.assertEqual(bob.get("/api/me/notifications/unread-count/").json()["unread_count"], 1)
        self.assertFalse(Notification.objects.get(user=self.bob).is_read)
