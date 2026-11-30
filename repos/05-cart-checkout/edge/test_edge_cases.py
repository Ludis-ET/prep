"""Edge cases for the cart API. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from cart.models import Coupon, Item

User = get_user_model()


class EdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.bob = User.objects.create_user("bob", password="x")
        cls.pen = Item.objects.create(title="Pen", price=Decimal("0.10"), stock=4)
        cls.mug = Item.objects.create(title="Mug", price=Decimal("29.99"), stock=2)
        cls.book = Item.objects.create(title="Algorithms", price=Decimal("50.00"), stock=5)
        Coupon.objects.create(code="SAVE10", discount_type="fixed", discount_value=Decimal("10.00"), min_spend=Decimal("30.00"))
        Coupon.objects.create(code="PROMO15", discount_type="percent", discount_value=Decimal("15.00"))
        Coupon.objects.create(code="TENNER", discount_type="fixed", discount_value=Decimal("50.00"))

    def setUp(self):
        self.client.force_authenticate(self.alice)

    def add(self, body):
        return self.client.post("/api/cart/", body, format="json")

    def cart(self):
        return self.client.get("/api/cart/").json()

    def test_quantity_defaults_to_one(self):
        self.assertEqual(self.add({"item_id": self.pen.id}).json()["quantity"], 1)

    def test_numeric_string_quantity_is_accepted(self):
        self.assertEqual(self.add({"item_id": self.pen.id, "quantity": "3"}).json()["quantity"], 3)

    def test_bad_quantities(self):
        for q in (-1, 2.5, None, "", "1e3"):
            self.assertEqual(self.add({"item_id": self.pen.id, "quantity": q}).status_code, 400, q)
        self.assertEqual(self.cart()["items"], [])

    def test_bad_item_ids(self):
        self.assertEqual(self.add({"quantity": 1}).status_code, 400)
        self.assertEqual(self.add({"item_id": "abc"}).status_code, 400)
        self.assertEqual(self.add({"item_id": 999}).status_code, 404)

    def test_coupon_with_tabs_and_mixed_case(self):
        self.add({"item_id": self.book.id})
        self.assertEqual(self.client.post("/api/cart/coupon/", {"code": "\tPrOmO15  "}, format="json").json(), {"coupon": "PROMO15"})

    def test_blank_or_missing_coupon(self):
        self.assertEqual(self.client.post("/api/cart/coupon/", {"code": "   "}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/cart/coupon/", {}, format="json").status_code, 400)

    def test_second_coupon_replaces_the_first(self):
        self.add({"item_id": self.book.id})
        self.client.post("/api/cart/coupon/", {"code": "SAVE10"}, format="json")
        self.client.post("/api/cart/coupon/", {"code": "PROMO15"}, format="json")
        self.assertEqual((self.cart()["coupon"], self.cart()["discount"]), ("PROMO15", "7.50"))

    def test_one_cent_below_min_spend(self):
        self.add({"item_id": self.mug.id})
        self.client.post("/api/cart/coupon/", {"code": "SAVE10"}, format="json")
        self.assertEqual((self.cart()["discount"], self.cart()["total"]), ("0.00", "29.99"))

    def test_fixed_discount_equal_to_subtotal(self):
        self.add({"item_id": self.book.id})
        self.client.post("/api/cart/coupon/", {"code": "TENNER"}, format="json")
        self.assertEqual((self.cart()["discount"], self.cart()["total"]), ("50.00", "0.00"))

    def test_percent_of_a_tiny_amount(self):
        self.add({"item_id": self.pen.id})
        self.client.post("/api/cart/coupon/", {"code": "PROMO15"}, format="json")
        self.assertEqual((self.cart()["discount"], self.cart()["total"]), ("0.02", "0.08"))

    def test_buying_the_last_units(self):
        self.add({"item_id": self.mug.id, "quantity": 2})
        self.assertEqual(self.client.post("/api/cart/checkout/").status_code, 201)
        self.mug.refresh_from_db()
        self.assertEqual(self.mug.stock, 0)

    def test_one_more_than_stock(self):
        self.add({"item_id": self.pen.id, "quantity": 5})
        self.assertEqual(self.client.post("/api/cart/checkout/").json(), {"detail": "Not enough stock for Pen."})

    def test_stock_is_checked_against_the_combined_quantity(self):
        self.add({"item_id": self.mug.id, "quantity": 1})
        self.add({"item_id": self.mug.id, "quantity": 2})
        self.assertEqual(self.client.post("/api/cart/checkout/").status_code, 400)

    def test_checking_out_twice(self):
        self.add({"item_id": self.pen.id})
        self.assertEqual(self.client.post("/api/cart/checkout/").status_code, 201)
        self.assertEqual(self.client.post("/api/cart/checkout/").json(), {"detail": "Cart is empty."})

    def test_carts_are_per_user(self):
        self.add({"item_id": self.book.id, "quantity": 2})
        bob = APIClient()
        bob.force_authenticate(self.bob)
        self.assertEqual(bob.get("/api/cart/").json()["items"], [])
        self.assertEqual(self.cart()["subtotal"], "100.00")

    def test_lines_keep_the_order_they_were_added(self):
        for item in (self.mug, self.pen, self.book):
            self.add({"item_id": item.id})
        self.assertEqual([i["title"] for i in self.cart()["items"]], ["Mug", "Pen", "Algorithms"])

    def test_anonymous_requests_are_rejected(self):
        self.assertIn(APIClient().get("/api/cart/").status_code, (401, 403))
