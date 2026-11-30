from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from reviews.models import Product, Review

User = get_user_model()


class ReviewTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.staff = User.objects.create_user("mod", password="x", is_staff=True)
        cls.products = [Product.objects.create(name=f"Product {i}") for i in range(5)]

    def as_user(self, user):
        client = APIClient()
        client.force_authenticate(user)
        return client

    def review(self, user, product, rating=5, body="Great value"):
        return self.as_user(user).post(f"/api/products/{product.id}/reviews/", {"rating": rating, "body": body}, format="json")

    def test_fourth_review_within_a_minute_is_rate_limited(self):
        for p in self.products[:3]:
            self.assertEqual(self.review(self.alice, p).status_code, 201)
        fourth = self.review(self.alice, self.products[3])
        self.assertEqual(fourth.status_code, 429)
        self.assertEqual(Review.objects.filter(author=self.alice).count(), 3)

    def test_language_filter_matches_whole_words_only(self):
        self.assertEqual(self.review(self.alice, self.products[0], body="Best scampi in town").status_code, 201)
        blocked = self.review(self.bob, self.products[0], body="Total SCAM, avoid!")
        self.assertEqual(blocked.status_code, 400)

    def test_average_rounds_half_up(self):
        users = [User.objects.create_user(f"u{i}", password="x") for i in range(4)]
        for user, rating in zip(users, [2, 2, 2, 3]):
            self.review(user, self.products[0], rating=rating)
        summary = self.as_user(self.alice).get(f"/api/products/{self.products[0].id}/summary/").json()
        self.assertEqual(summary, {"count": 4, "average": 2.3})

    def test_reply_count_is_per_review(self):
        first = self.review(self.alice, self.products[0]).json()
        self.review(self.bob, self.products[0])
        for text in ("Agreed", "Same here"):
            self.as_user(self.bob).post(f"/api/reviews/{first['id']}/replies/", {"body": text}, format="json")
        listing = self.as_user(self.alice).get(f"/api/products/{self.products[0].id}/reviews/").json()
        counts = {r["author"]: r["reply_count"] for r in listing}
        self.assertEqual(counts, {"alice": 2, "bob": 0})

    def test_second_review_of_same_product_is_rejected(self):
        self.assertEqual(self.review(self.alice, self.products[1]).status_code, 201)
        again = self.review(self.alice, self.products[1], body="Changed my mind")
        self.assertEqual(again.status_code, 400)
        self.assertEqual(again.json(), {"detail": "You already reviewed this product."})

    def test_only_staff_can_hide_reviews(self):
        review = self.review(self.alice, self.products[2]).json()
        self.assertEqual(self.as_user(self.bob).post(f"/api/reviews/{review['id']}/hide/").status_code, 403)
        self.assertFalse(Review.objects.get(pk=review["id"]).is_hidden)
        self.assertEqual(self.as_user(self.staff).post(f"/api/reviews/{review['id']}/hide/").status_code, 200)
