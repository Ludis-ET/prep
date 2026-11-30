from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from cart.models import Coupon, Item, Order

User = get_user_model()


class CartTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.alice = User.objects.create_user("alice", password="x")
        cls.book = Item.objects.create(title="Algorithms", price=Decimal("50.00"), stock=5)
        cls.cable = Item.objects.create(title="USB Cable", price=Decimal("15.00"), stock=10)
        cls.lamp = Item.objects.create(title="Lamp", price=Decimal("20.30"), stock=3)
        Coupon.objects.create(code="SAVE10", discount_type="fixed", discount_value=Decimal("10.00"), min_spend=Decimal("30.00"))
        Coupon.objects.create(code="PROMO15", discount_type="percent", discount_value=Decimal("15.00"), min_spend=Decimal("20.00"))
        Coupon.objects.create(code="BIG100", discount_type="fixed", discount_value=Decimal("100.00"))

    def setUp(self):
        self.client.force_authenticate(self.alice)

    def add(self, item, quantity=1):
        return self.client.post("/api/cart/", {"item_id": item.id, "quantity": quantity}, format="json")

    def test_quantity_must_be_a_positive_integer(self):
        self.assertEqual(self.add(self.book, 0).status_code, 400)
        self.assertEqual(self.add(self.book, "two").status_code, 400)
        self.assertEqual(self.client.get("/api/cart/").json()["items"], [])

    def test_coupon_code_ignores_case_and_spaces(self):
        self.add(self.book)
        resp = self.client.post("/api/cart/coupon/", {"code": " save10 "}, format="json")
        self.assertEqual(resp.status_code, 200)
        cart = self.client.get("/api/cart/").json()
        self.assertEqual((cart["coupon"], cart["discount"], cart["total"]), ("SAVE10", "10.00", "40.00"))

    def test_percent_discount_is_rounded_half_up_and_adds_up(self):
        self.add(self.lamp)
        self.client.post("/api/cart/coupon/", {"code": "PROMO15"}, format="json")
        cart = self.client.get("/api/cart/").json()
        self.assertEqual((cart["subtotal"], cart["discount"], cart["total"]), ("20.30", "3.05", "17.25"))

    def test_discount_cannot_make_total_negative(self):
        self.add(self.cable)
        self.client.post("/api/cart/coupon/", {"code": "BIG100"}, format="json")
        cart = self.client.get("/api/cart/").json()
        self.assertEqual((cart["discount"], cart["total"]), ("15.00", "0.00"))

    def test_checkout_with_too_little_stock_is_rejected(self):
        self.add(self.book, 10)
        resp = self.client.post("/api/cart/checkout/")
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(resp.json(), {"detail": "Not enough stock for Algorithms."})
        self.assertEqual(Order.objects.count(), 0)

    def test_successful_checkout_updates_stock_and_clears_cart(self):
        self.add(self.book, 2)
        resp = self.client.post("/api/cart/checkout/")
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json()["total_amount"], "100.00")
        self.book.refresh_from_db()
        self.assertEqual(self.book.stock, 3)
        self.assertEqual(self.client.get("/api/cart/").json()["items"], [])
