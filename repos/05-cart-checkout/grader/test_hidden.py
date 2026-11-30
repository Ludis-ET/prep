"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from cart.models import Cart, Coupon, Item, Order

User = get_user_model()


class HiddenTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user("grader", password="x")
        cls.book = Item.objects.create(title="Algorithms", price=Decimal("50.00"), stock=5)
        cls.cable = Item.objects.create(title="USB Cable", price=Decimal("15.00"), stock=10)
        Coupon.objects.create(code="SAVE10", discount_type="fixed", discount_value=Decimal("10.00"), min_spend=Decimal("30.00"))
        Coupon.objects.create(code="OLD20", discount_type="percent", discount_value=Decimal("20.00"), is_active=False)
        Coupon.objects.create(code="FREE", discount_type="percent", discount_value=Decimal("100.00"))

    def setUp(self):
        self.client.force_authenticate(self.user)

    def add(self, item, quantity=1):
        return self.client.post("/api/cart/", {"item_id": item.id, "quantity": quantity}, format="json")

    def coupon(self, code):
        return self.client.post("/api/cart/coupon/", {"code": code}, format="json")

    def cart(self):
        return self.client.get("/api/cart/").json()

    def test_inactive_coupon_is_rejected(self):
        self.add(self.book)
        resp = self.coupon("old20")
        self.assertEqual((resp.status_code, resp.json()), (400, {"detail": "Invalid coupon."}))
        self.assertEqual((self.cart()["coupon"], self.cart()["total"]), (None, "50.00"))

    def test_invalid_coupon_keeps_the_current_one(self):
        self.add(self.book)
        self.coupon("SAVE10")
        self.assertEqual(self.coupon("NOPE").status_code, 400)
        self.assertEqual(self.cart()["coupon"], "SAVE10")

    def test_failed_checkout_changes_nothing(self):
        self.add(self.book, 2)
        self.add(self.cable, 11)
        self.coupon("SAVE10")
        resp = self.client.post("/api/cart/checkout/")
        self.assertEqual((resp.status_code, resp.json()), (400, {"detail": "Not enough stock for USB Cable."}))
        self.book.refresh_from_db()
        self.cable.refresh_from_db()
        self.assertEqual((self.book.stock, self.cable.stock, Order.objects.count()), (5, 10, 0))
        cart = self.cart()
        self.assertEqual(([(i["title"], i["quantity"]) for i in cart["items"]], cart["coupon"]), ([("Algorithms", 2), ("USB Cable", 11)], "SAVE10"))

    def test_min_spend_is_inclusive(self):
        self.add(self.cable, 2)
        self.coupon("SAVE10")
        self.assertEqual((self.cart()["discount"], self.cart()["total"]), ("10.00", "20.00"))

    def test_coupon_starts_to_apply_when_subtotal_reaches_min_spend(self):
        self.add(self.cable)
        self.assertEqual(self.coupon("SAVE10").status_code, 200)
        self.assertEqual(self.cart()["discount"], "0.00")
        self.add(self.cable)
        self.assertEqual(self.cart()["discount"], "10.00")

    def test_order_records_the_discount_and_clears_the_coupon(self):
        self.add(self.book)
        self.coupon("SAVE10")
        resp = self.client.post("/api/cart/checkout/").json()
        self.assertEqual((resp["total_amount"], resp["discount_applied"]), ("40.00", "10.00"))
        self.assertEqual(Cart.objects.get(user=self.user).coupon, None)

    def test_hundred_percent_coupon(self):
        self.add(self.book, 3)
        self.coupon("free")
        self.assertEqual((self.cart()["discount"], self.cart()["total"]), ("150.00", "0.00"))

    def test_adding_the_same_item_twice_adds_up(self):
        self.add(self.cable, 2)
        resp = self.add(self.cable, 3)
        self.assertEqual((resp.status_code, resp.json()["quantity"]), (201, 5))
        self.assertEqual(len(self.cart()["items"]), 1)

    def test_bad_lines_are_rejected(self):
        self.assertEqual(self.add(self.book, -1).status_code, 400)
        self.assertEqual(self.client.post("/api/cart/", {"item_id": 999}, format="json").status_code, 404)
        self.assertEqual(self.client.post("/api/cart/checkout/").status_code, 400)
