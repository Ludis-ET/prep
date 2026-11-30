"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from reviews.models import Product, Review

User = get_user_model()


class HiddenTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.staff = User.objects.create_user("mod", password="x", is_staff=True)
        cls.products = [Product.objects.create(name=f"P{i}") for i in range(6)]

    def as_user(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def review(self, user, product, rating=4, body="Solid"):
        return self.as_user(user).post(f"/api/products/{product.id}/reviews/", {"rating": rating, "body": body}, format="json")

    def test_hidden_reviews_are_left_out_of_the_summary(self):
        r = self.review(self.alice, self.products[0], rating=1).json()
        self.review(self.bob, self.products[0], rating=5)
        self.as_user(self.staff).post(f"/api/reviews/{r['id']}/hide/")
        self.assertEqual(self.as_user(self.bob).get(f"/api/products/{self.products[0].id}/summary/").json(), {"count": 1, "average": 5.0})

    def test_hidden_reviews_are_not_listed_and_cannot_be_replied_to(self):
        r = self.review(self.alice, self.products[1]).json()
        self.as_user(self.staff).post(f"/api/reviews/{r['id']}/hide/")
        self.assertEqual(self.as_user(self.bob).get(f"/api/products/{self.products[1].id}/reviews/").json(), [])
        self.assertEqual(self.as_user(self.bob).post(f"/api/reviews/{r['id']}/replies/", {"body": "hi"}, format="json").status_code, 404)

    def test_old_reviews_do_not_count_towards_the_rate_limit(self):
        for p in self.products[:3]:
            self.review(self.alice, p)
        Review.objects.filter(author=self.alice).update(created_at=timezone.now() - timedelta(seconds=90))
        self.assertEqual(self.review(self.alice, self.products[3]).status_code, 201)

    def test_rate_limit_is_per_user(self):
        for p in self.products[:3]:
            self.review(self.alice, p)
        self.assertEqual(self.review(self.bob, self.products[0]).status_code, 201)

    def test_language_filter_cases(self):
        self.assertEqual(self.review(self.alice, self.products[0], body="This is FAKE.").status_code, 400)
        self.assertEqual(self.review(self.alice, self.products[0], body="garbage").status_code, 400)
        self.assertEqual(self.review(self.alice, self.products[0], body="No fakery here").status_code, 201)

    def test_invalid_input_is_rejected(self):
        for body in ({"rating": 0, "body": "x"}, {"rating": 6, "body": "x"}, {"rating": "five", "body": "x"}, {"rating": 4, "body": "   "}, {"body": "x"}):
            self.assertEqual(self.as_user(self.bob).post(f"/api/products/{self.products[5].id}/reviews/", body, format="json").status_code, 400, body)

    def test_summary_without_visible_reviews(self):
        self.assertEqual(self.as_user(self.bob).get(f"/api/products/{self.products[4].id}/summary/").json(), {"count": 0, "average": None})

    def test_hiding_twice_is_rejected(self):
        r = self.review(self.alice, self.products[2]).json()
        self.assertEqual(self.as_user(self.staff).post(f"/api/reviews/{r['id']}/hide/").status_code, 200)
        self.assertEqual(self.as_user(self.staff).post(f"/api/reviews/{r['id']}/hide/").status_code, 400)
