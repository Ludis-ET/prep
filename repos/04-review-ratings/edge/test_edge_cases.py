"""Edge cases for the reviews API. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from reviews.models import Product, Review

User = get_user_model()


class EdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.p = Product.objects.create(name="Kettle")
        cls.q = Product.objects.create(name="Toaster")

    def as_user(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def review(self, user, product, rating=4, body="Solid"):
        return self.as_user(user).post(f"/api/products/{product.id}/reviews/", {"rating": rating, "body": body}, format="json")

    def ratings_summary(self, ratings):
        for i, r in enumerate(ratings):
            self.review(User.objects.create_user(f"r{i}", password="x"), self.p, rating=r)
        return self.as_user(self.alice).get(f"/api/products/{self.p.id}/summary/").json()

    def test_unknown_product_is_404(self):
        c = self.as_user(self.alice)
        self.assertEqual(c.post("/api/products/999/reviews/", {"rating": 3, "body": "x"}, format="json").status_code, 404)
        self.assertEqual(c.get("/api/products/999/summary/").status_code, 404)
        self.assertEqual(c.get("/api/products/999/reviews/").status_code, 404)

    def test_anonymous_requests_are_rejected(self):
        self.assertIn(APIClient().get(f"/api/products/{self.p.id}/reviews/").status_code, (401, 403))

    def test_rounding_four_point_three(self):
        self.assertEqual(self.ratings_summary([4, 4, 4, 4, 4, 5, 5, 4, 5, 4, 4, 5, 4, 4, 4, 5, 4, 5, 4, 4])["average"], 4.3)

    def test_rounding_half_up_at_x_x5(self):
        self.assertEqual(self.ratings_summary([5, 4, 4, 5, 5, 4, 4, 4, 5, 4, 4, 4, 4, 5, 5, 4, 4, 5, 4, 4])["average"], 4.4)

    def test_rounding_of_a_repeating_decimal(self):
        self.assertEqual(self.ratings_summary([4, 4, 5])["average"], 4.3)

    def test_single_review_average(self):
        self.assertEqual(self.ratings_summary([3]), {"count": 1, "average": 3.0})

    def test_exactly_three_reviews_are_allowed(self):
        products = [Product.objects.create(name=f"X{i}") for i in range(3)]
        self.assertEqual([self.review(self.bob, p).status_code for p in products], [201, 201, 201])

    def test_rejected_reviews_do_not_use_up_the_rate_limit(self):
        for _ in range(3):
            self.assertEqual(self.review(self.alice, self.p, body="spam spam").status_code, 400)
        products = [self.p, self.q, Product.objects.create(name="Blender")]
        self.assertEqual([self.review(self.alice, p).status_code for p in products], [201, 201, 201])

    def test_banned_word_next_to_punctuation(self):
        self.assertEqual(self.review(self.alice, self.p, body="(scam)").status_code, 400)
        self.assertEqual(self.review(self.alice, self.p, body="scam-free? no: scammer").status_code, 400)

    def test_banned_word_inside_other_words_is_fine(self):
        self.assertEqual(self.review(self.alice, self.p, body="Spammy-looking box, but a great scampi pan").status_code, 201)

    def test_reviews_are_newest_first(self):
        self.review(self.alice, self.p, body="first")
        self.review(self.bob, self.p, body="second")
        bodies = [r["body"] for r in self.as_user(self.alice).get(f"/api/products/{self.p.id}/reviews/").json()]
        self.assertEqual(bodies, ["second", "first"])

    def test_blank_reply_and_unknown_review(self):
        r = self.review(self.alice, self.p).json()
        self.assertEqual(self.as_user(self.bob).post(f"/api/reviews/{r['id']}/replies/", {"body": " "}, format="json").status_code, 400)
        self.assertEqual(self.as_user(self.bob).post("/api/reviews/999/replies/", {"body": "hi"}, format="json").status_code, 404)

    def test_reply_shape(self):
        r = self.review(self.alice, self.p).json()
        reply = self.as_user(self.bob).post(f"/api/reviews/{r['id']}/replies/", {"body": "Thanks!"}, format="json")
        self.assertEqual(reply.status_code, 201)
        self.assertEqual({k: reply.json()[k] for k in ("author", "body")}, {"author": "bob", "body": "Thanks!"})
